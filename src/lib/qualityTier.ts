import { useEffect, useState } from "react";
import { detectWebGL } from "../utils/webgl";

export type QualityTier = "high" | "medium" | "low" | "fallback";
export type QualityOverride = "auto" | "high" | "low" | "off";

export interface TierSpec {
  tier: QualityTier;
  heroLod: "high" | "low";
  chapterLod: "high" | "low";
  dprCap: number;
  effectiveDpr: [number, number];
  postprocessing: "full" | "light-bloom" | "none";
  reducedInstances: boolean;
  reducedEffects: boolean;
  maxBundles: 2 | 3;
  antialias: boolean;
}

export interface QualityState {
  tier: QualityTier;
  override: QualityOverride;
  autoTier: QualityTier;
  ceilingTier: QualityTier;
  dprScale: number;
  lowStruggling: boolean;
  webglSupported: boolean;
  contextLost: boolean;
  contextLossCount: number;
  repeatedContextLoss: boolean;
  gpuLabel: string | null;
}

const STORAGE_KEY = "citadel-quality-override";
const DECLINE_HOLD_MS = 5500;
const INCLINE_HOLD_MS = 10000;
const STEP_COOLDOWN_MS = 9000;
const SCROLL_IDLE_MS = 900;

interface NavigatorPerf extends Navigator {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
  getBattery?: () => Promise<{ charging: boolean; level: number }>;
}

function readStoredOverride(): QualityOverride {
  if (typeof window === "undefined") return "auto";
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === "auto" || raw === "high" || raw === "low" || raw === "off") {
      return raw;
    }
  } catch {
    // localStorage can throw in restricted contexts
  }
  return "auto";
}

function readQueryTier(): QualityTier | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = new URLSearchParams(window.location.search).get("tier")?.toLowerCase();
    if (raw === "high" || raw === "medium" || raw === "low" || raw === "fallback") {
      return raw;
    }
  } catch {
    // ignore malformed URL
  }
  return null;
}

function isReducedDataPreferred(): boolean {
  if (typeof window === "undefined") return false;
  const nav = navigator as NavigatorPerf;
  if (nav.connection?.saveData) return true;
  try {
    return window.matchMedia("(prefers-reduced-data: reduce)").matches;
  } catch {
    return false;
  }
}

function computeSyncInitialTier(webglSupported: boolean): QualityTier {
  if (typeof window === "undefined") return "high";
  if (!webglSupported) return "fallback";
  if (isReducedDataPreferred()) return "fallback";

  const nav = navigator as NavigatorPerf;
  const width = window.innerWidth;
  const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
  const cores = typeof nav.hardwareConcurrency === "number" ? nav.hardwareConcurrency : 6;
  const mem = typeof nav.deviceMemory === "number" ? nav.deviceMemory : 8;
  const dpr = typeof window.devicePixelRatio === "number" ? window.devicePixelRatio : 1;

  if (cores <= 2 && mem <= 2) return "fallback";
  if (width <= 720 || (coarsePointer && width < 900)) return "low";
  if (width < 1180 || coarsePointer || cores <= 4 || mem <= 4 || (dpr > 2 && cores <= 6)) {
    return "medium";
  }
  return "high";
}

function resolveEffectiveTier(
  override: QualityOverride,
  autoTier: QualityTier,
  webglSupported: boolean,
  repeatedLoss: boolean,
  queryTier: QualityTier | null,
): QualityTier {
  if (queryTier) return queryTier;
  if (override === "off") return "fallback";
  if (!webglSupported || repeatedLoss) return "fallback";
  if (override === "high") return "high";
  if (override === "low") return "low";
  return autoTier;
}

const initialWebGL = detectWebGL();
const initialOverride = readStoredOverride();
const initialQueryTier = readQueryTier();
const initialAuto = computeSyncInitialTier(initialWebGL);

let store: QualityState = {
  tier: resolveEffectiveTier(initialOverride, initialAuto, initialWebGL, false, initialQueryTier),
  override: initialOverride,
  autoTier: initialAuto,
  ceilingTier: initialAuto,
  dprScale: 1,
  lowStruggling: false,
  webglSupported: initialWebGL,
  contextLost: false,
  contextLossCount: 0,
  repeatedContextLoss: false,
  gpuLabel: null,
};

let probeStarted = false;
let declineSince = 0;
let inclineSince = 0;
let lastStepAt = 0;
let lastScrollAt = 0;
let pendingPerformanceUpdate: (() => void) | null = null;
let performanceUpdateTimer = 0;

const listeners = new Set<() => void>();

function flushPendingPerformanceUpdate() {
  performanceUpdateTimer = 0;
  if (!pendingPerformanceUpdate) return;

  const remaining = SCROLL_IDLE_MS - (performance.now() - lastScrollAt);
  if (remaining > 0) {
    performanceUpdateTimer = window.setTimeout(flushPendingPerformanceUpdate, remaining);
    return;
  }

  const update = pendingPerformanceUpdate;
  pendingPerformanceUpdate = null;
  update();
}

function deferUntilScrollIdle(update: () => void): boolean {
  const remaining = SCROLL_IDLE_MS - (performance.now() - lastScrollAt);
  if (!lastScrollAt || remaining <= 0) return false;

  pendingPerformanceUpdate = update;
  if (performanceUpdateTimer) window.clearTimeout(performanceUpdateTimer);
  performanceUpdateTimer = window.setTimeout(flushPendingPerformanceUpdate, remaining);
  return true;
}

export function noteScrollActivity() {
  lastScrollAt = performance.now();
  if (pendingPerformanceUpdate) {
    if (performanceUpdateTimer) window.clearTimeout(performanceUpdateTimer);
    performanceUpdateTimer = window.setTimeout(flushPendingPerformanceUpdate, SCROLL_IDLE_MS);
  }
}

function emit() {
  store = {
    ...store,
    tier: resolveEffectiveTier(
      store.override,
      store.autoTier,
      store.webglSupported,
      store.repeatedContextLoss,
      readQueryTier(),
    ),
  };
  listeners.forEach((fn) => fn());
}

function startStartupProbes() {
  if (probeStarted || typeof window === "undefined") return;
  probeStarted = true;

  // Non-blocking battery saver heuristic
  const nav = navigator as NavigatorPerf;
  if (typeof nav.getBattery === "function") {
    nav
      .getBattery()
      .then((bat) => {
        if (!bat.charging && bat.level <= 0.15) {
          const applyBatteryTier = () => {
            store = { ...store, autoTier: "fallback", ceilingTier: "fallback" };
            emit();
          };
          if (!deferUntilScrollIdle(applyBatteryTier)) applyBatteryTier();
        }
      })
      .catch(() => {
        // Ignore blocked Battery API
      });
  }

  if (!store.webglSupported) return;

  // Timeboxed detect-gpu lookup: never blocks first paint
  const timeout = new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 1500));
  import("detect-gpu")
    .then(({ getGPUTier }) => Promise.race([getGPUTier({ failIfMajorPerformanceCaveat: false }), timeout]))
    .then((res) => {
      if (!res || store.override !== "auto" || readQueryTier()) return;
      const gpuName = res.gpu ?? "";
      const isSwiftShader = /swiftshader/i.test(gpuName);
      const width = window.innerWidth;
      const coarse = window.matchMedia("(pointer: coarse)").matches;
      const cores = typeof nav.hardwareConcurrency === "number" ? nav.hardwareConcurrency : 6;
      const mem = typeof nav.deviceMemory === "number" ? nav.deviceMemory : 8;

      let detected: QualityTier = store.autoTier;
      if (isSwiftShader) {
        // Keep viewport heuristic for headless/software QA so desktop HIGH & mobile LOW stay testable
        detected = width <= 720 || coarse ? "low" : store.autoTier;
      } else if (res.tier === 0) {
        detected = mem <= 2 || cores <= 2 ? "fallback" : "low";
      } else if (res.tier === 1) {
        detected = width <= 720 || coarse ? "low" : "medium";
      } else if (res.tier === 2) {
        detected = width <= 720 || coarse ? "low" : cores <= 4 || width < 1080 ? "medium" : "high";
      } else if (res.tier >= 3) {
        detected = width <= 720 || coarse ? "low" : width < 1024 ? "medium" : "high";
      }

      const applyDetectedTier = () => {
        store = {
          ...store,
          autoTier: detected,
          ceilingTier: detected,
          gpuLabel: gpuName || `tier-${res.tier}`,
        };
        emit();
      };
      if (!deferUntilScrollIdle(applyDetectedTier)) applyDetectedTier();
    })
    .catch(() => {
      // Fail safely on sync heuristic
    });
}

export function setQualityOverride(next: QualityOverride) {
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Ignore storage quota / privacy mode errors
  }
  store = {
    ...store,
    override: next,
    dprScale: 1,
    lowStruggling: false,
  };
  emit();
}

const TIER_RANK: Record<QualityTier, number> = {
  fallback: 0,
  low: 1,
  medium: 2,
  high: 3,
};

export function reportPerformanceDecline() {
  if (store.override !== "auto" || readQueryTier()) return;
  const now = performance.now();
  inclineSince = 0;
  if (!declineSince) {
    declineSince = now;
    return;
  }
  if (now - declineSince < DECLINE_HOLD_MS || now - lastStepAt < STEP_COOLDOWN_MS) return;
  if (deferUntilScrollIdle(reportPerformanceDecline)) return;

  declineSince = now;
  lastStepAt = now;

  // Reduce DPR first before stepping tier down
  if (store.dprScale > 0.85) {
    store = { ...store, dprScale: 0.78 };
    emit();
    return;
  }

  if (store.autoTier === "high") {
    store = { ...store, autoTier: "medium", dprScale: 1 };
    emit();
  } else if (store.autoTier === "medium") {
    store = { ...store, autoTier: "low", dprScale: 1 };
    emit();
  } else if (store.autoTier === "low" && !store.lowStruggling) {
    store = { ...store, lowStruggling: true };
    emit();
  }
}

export function reportPerformanceIncline() {
  if (store.override !== "auto" || readQueryTier()) return;
  const now = performance.now();
  declineSince = 0;
  if (!inclineSince) {
    inclineSince = now;
    return;
  }
  if (now - inclineSince < INCLINE_HOLD_MS || now - lastStepAt < STEP_COOLDOWN_MS) return;
  if (deferUntilScrollIdle(reportPerformanceIncline)) return;

  inclineSince = now;
  lastStepAt = now;

  if (store.lowStruggling) {
    store = { ...store, lowStruggling: false };
    emit();
    return;
  }
  if (store.dprScale < 1) {
    store = { ...store, dprScale: 1 };
    emit();
    return;
  }

  const ceilingRank = TIER_RANK[store.ceilingTier];
  if (store.autoTier === "low" && ceilingRank >= TIER_RANK.medium) {
    store = { ...store, autoTier: "medium", dprScale: 1 };
    emit();
  } else if (store.autoTier === "medium" && ceilingRank >= TIER_RANK.high) {
    store = { ...store, autoTier: "high", dprScale: 1 };
    emit();
  }
}

export function reportWebGLContextLost() {
  const nextCount = store.contextLossCount + 1;
  const repeated = nextCount >= 2;
  store = {
    ...store,
    contextLost: true,
    contextLossCount: nextCount,
    repeatedContextLoss: repeated,
  };
  emit();
}

export function reportWebGLContextRestored() {
  store = {
    ...store,
    contextLost: false,
  };
  emit();
}

export function getTierSpec(tier: QualityTier, dprScale = 1): TierSpec {
  if (tier === "high") {
    const cap = Math.max(1, Math.round(2 * dprScale * 100) / 100);
    return {
      tier,
      heroLod: "high",
      chapterLod: "high",
      dprCap: cap,
      effectiveDpr: [1, cap],
      postprocessing: "full",
      reducedInstances: false,
      reducedEffects: false,
      maxBundles: 3,
      antialias: true,
    };
  }
  if (tier === "medium") {
    const cap = Math.max(1, Math.round(1.5 * dprScale * 100) / 100);
    return {
      tier,
      heroLod: "high",
      chapterLod: "low",
      dprCap: cap,
      effectiveDpr: [1, cap],
      postprocessing: "light-bloom",
      reducedInstances: true,
      reducedEffects: false,
      maxBundles: 3,
      antialias: true,
    };
  }
  if (tier === "low") {
    const cap = 0.75;
    return {
      tier,
      heroLod: "low",
      chapterLod: "low",
      dprCap: cap,
      effectiveDpr: [0.75, 0.75],
      postprocessing: "none",
      reducedInstances: true,
      reducedEffects: true,
      maxBundles: 2,
      antialias: false,
    };
  }
  return {
    tier: "fallback",
    heroLod: "low",
    chapterLod: "low",
    dprCap: 1,
    effectiveDpr: [1, 1],
    postprocessing: "none",
    reducedInstances: true,
    reducedEffects: true,
    maxBundles: 2,
    antialias: false,
  };
}

export function useQualityTier() {
  const [snap, setSnap] = useState<QualityState>(store);

  useEffect(() => {
    startStartupProbes();
    const sync = () => setSnap({ ...store });
    listeners.add(sync);
    sync();
    return () => {
      listeners.delete(sync);
    };
  }, []);

  const spec = getTierSpec(snap.tier, snap.dprScale);

  return {
    ...snap,
    spec,
    setOverride: setQualityOverride,
  };
}
