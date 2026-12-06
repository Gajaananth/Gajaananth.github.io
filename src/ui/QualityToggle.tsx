import { useEffect, useRef, useState } from "react";
import { useQualityTier, type QualityOverride } from "../lib/qualityTier";

const OPTIONS: { value: QualityOverride; label: string; hint: string }[] = [
  { value: "auto", label: "Auto", hint: "Adaptive" },
  { value: "high", label: "High", hint: "Full 3D + FX" },
  { value: "low", label: "Low", hint: "Lite 3D" },
  { value: "off", label: "Off", hint: "2D Stills" },
];

export default function QualityToggle() {
  const { override, tier, setOverride } = useQualityTier();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  const badgeText =
    override === "auto"
      ? `FX ${tier === "fallback" ? "OFF" : tier.toUpperCase()}`
      : override === "off"
        ? "FX OFF"
        : `FX ${override.toUpperCase()}`;

  return (
    <div ref={rootRef} className="quality-toggle-wrap">
      {open && (
        <div className="quality-menu" role="menu" aria-label="Graphics quality">
          {OPTIONS.map((opt) => {
            const selected = override === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                className={`quality-option ${selected ? "active" : ""}`}
                onClick={() => {
                  setOverride(opt.value);
                  setOpen(false);
                }}
              >
                <span className="quality-option-label">{opt.label}</span>
                <span className="quality-option-hint">
                  {opt.value === "auto" ? tier.toUpperCase() : opt.hint}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <button
        type="button"
        className="quality-trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Graphics quality: ${override} (active ${tier})`}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="quality-dot" data-tier={tier} aria-hidden="true" />
        <span className="quality-trigger-text">{badgeText}</span>
      </button>
    </div>
  );
}
