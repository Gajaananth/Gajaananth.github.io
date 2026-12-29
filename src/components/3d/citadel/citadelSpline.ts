import * as THREE from "three";
import { CITADEL_STATIONS, type ChapterId, type StationMeta } from "../../../data/stations";

export interface StationKnot {
  stationIndex: number;
  startNorm: number;
  endNorm: number;
  splineT: number;
}

type StationListener = (stationIndex: number, station: StationMeta) => void;
const listeners = new Set<StationListener>();

export const citadelState = {
  scrollProgress: 0,
  splineT: 0,
  activeStationIndex: 0,
  activeChapterId: "hero" as ChapterId,
  hoveredSkillCategory: null as string | null,
  flyBoostUntil: 0,
};

export function subscribeStationChange(fn: StationListener) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function setActiveStation(index: number) {
  const clamped = Math.max(0, Math.min(CITADEL_STATIONS.length - 1, index));
  if (clamped !== citadelState.activeStationIndex) {
    citadelState.activeStationIndex = clamped;
    citadelState.activeChapterId = CITADEL_STATIONS[clamped].chapterId;
    const station = CITADEL_STATIONS[clamped];
    listeners.forEach((fn) => fn(clamped, station));
  }
}

/**
 * Smooth ease-in-hold-out dwell curve inside a single station's scroll band [0..1].
 * Camera arrives near u=0.2, holds gently across u=0.25..0.75 while the visitor reads,
 * and glides to the next station across u=0.75..1.0 without hijacking scroll.
 */
function dwellCurve(u: number): number {
  const t = Math.max(0, Math.min(1, u));
  if (t < 0.25) {
    const p = t / 0.25;
    return 0.45 * (1 - Math.pow(1 - p, 2));
  }
  if (t < 0.75) {
    const p = (t - 0.25) / 0.5;
    return 0.45 + p * 0.1;
  }
  const p = (t - 0.75) / 0.25;
  return 0.55 + 0.45 * (p * p);
}

export function computeStationKnots(): StationKnot[] {
  const docHeight = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const totalWaypoints = CITADEL_STATIONS.length; // +1 inserted Hero->Archive arc waypoint => total length = N + 1, max idx = N

  // Group stations by sectionId to measure each section's DOM scroll span
  const sectionBounds = new Map<string, { startNorm: number; endNorm: number; count: number }>();
  CITADEL_STATIONS.forEach((st) => {
    const existing = sectionBounds.get(st.sectionId);
    if (existing) {
      existing.count += 1;
      return;
    }
    const el = document.getElementById(st.sectionId);
    if (!el) {
      sectionBounds.set(st.sectionId, { startNorm: 0, endNorm: 1, count: 1 });
      return;
    }
    const rect = el.getBoundingClientRect();
    const topAbs = Math.max(0, rect.top + window.scrollY);
    const height = Math.max(window.innerHeight * 0.5, rect.height);
    const stickyStage = el.classList.contains("station-track-camera-fit")
      ? el.querySelector<HTMLElement>(".station-sticky-stage")
      : null;
    const scrollableHeight = stickyStage
      ? Math.max(window.innerHeight * 0.5, height - stickyStage.offsetHeight)
      : Math.max(window.innerHeight * 0.5, height - window.innerHeight * 0.35);
    const startNorm = Math.max(0, Math.min(1, topAbs / docHeight));
    const endNorm = Math.max(
      startNorm + 0.005,
      Math.min(1, (topAbs + scrollableHeight) / docHeight),
    );
    sectionBounds.set(st.sectionId, { startNorm, endNorm, count: 1 });
  });

  const knots: StationKnot[] = [];
  CITADEL_STATIONS.forEach((st, idx) => {
    const bounds = sectionBounds.get(st.sectionId)!;
    const slice = (bounds.endNorm - bounds.startNorm) / Math.max(1, st.totalInChapter);
    const finalStationLeadIn =
      idx === CITADEL_STATIONS.length - 1 ? (window.innerHeight * 0.4) / docHeight : 0;
    const startNorm =
      idx === 0
        ? 0
        : Math.max(0, bounds.startNorm + st.indexInChapter * slice - finalStationLeadIn);
    const endNorm =
      idx === CITADEL_STATIONS.length - 1
        ? 1
        : bounds.startNorm + (st.indexInChapter + 1) * slice;
    const totalSegments = totalWaypoints; // posPoints.length - 1 === CITADEL_STATIONS.length
    const splineT = idx === 0 ? 0 : (idx + 1) / totalSegments;
    knots.push({ stationIndex: idx, startNorm, endNorm, splineT });
  });

  return knots;
}

export function resolveStationProgress(
  scrollNorm: number,
  knots: StationKnot[],
): { splineT: number; activeIndex: number } {
  if (knots.length === 0) return { splineT: 0, activeIndex: 0 };

  for (let i = 0; i < knots.length; i++) {
    const k = knots[i];
    if (scrollNorm <= k.endNorm || i === knots.length - 1) {
      const span = Math.max(0.0001, k.endNorm - k.startNorm);
      const u = Math.max(0, Math.min(1, (scrollNorm - k.startNorm) / span));
      const prevT = i === 0 ? k.splineT : (knots[i - 1].splineT + k.splineT) * 0.5;
      const nextT = i === knots.length - 1 ? k.splineT : (k.splineT + knots[i + 1].splineT) * 0.5;
      const stationProgress = i === knots.length - 1 ? Math.min(1, u / 0.2) : u;
      const eased = dwellCurve(stationProgress);
      const splineT = THREE.MathUtils.lerp(prevT, nextT, eased);
      return { splineT, activeIndex: i };
    }
  }

  return { splineT: 1, activeIndex: knots.length - 1 };
}

export function buildCitadelSplines(isPortrait: boolean) {
  const posPoints = CITADEL_STATIONS.map((c) => {
    const [x, y, z] = isPortrait ? c.portraitPos : c.landscapePos;
    return new THREE.Vector3(x, y, z);
  });
  // Elevated arc waypoint between Hero (Z: 11.4..13.4) and Archive Gate (Z: -7)
  posPoints.splice(
    1,
    0,
    isPortrait ? new THREE.Vector3(0, 1.9, 2.5) : new THREE.Vector3(-2.1, 2.2, 2.6),
  );

  const lookPoints = CITADEL_STATIONS.map((c) => {
    const [x, y, z] = isPortrait ? c.portraitLook : c.landscapeLook;
    return new THREE.Vector3(x, y, z);
  });
  lookPoints.splice(1, 0, new THREE.Vector3(0, isPortrait ? -1.4 : 0.9, -9.0));

  return {
    positionCurve: new THREE.CatmullRomCurve3(posPoints, false, "catmullrom", 0.4),
    lookCurve: new THREE.CatmullRomCurve3(lookPoints, false, "catmullrom", 0.4),
  };
}
