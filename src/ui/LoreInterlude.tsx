import { CHAPTER_LORE } from "../data/lore";

interface LoreInterludeProps {
  chapterKey: keyof typeof CHAPTER_LORE;
}

/**
 * Pure ~50svh scroll gap between chapters displaying only the quiet lore caption
 * so the 3D Citadel receives an unobstructed reveal moment—especially on portrait phones.
 */
export default function LoreInterlude({ chapterKey }: LoreInterludeProps) {
  const lore = CHAPTER_LORE[chapterKey];
  if (!lore) return null;

  return (
    <div className="lore-interlude" aria-hidden="true">
      <div className="lore-interlude-pill">
        <span className="lore-code">{lore.code}</span>
        <span className="lore-sep" />
        <span className="lore-primary">{lore.primary}</span>
        <span className="lore-secondary">{lore.secondary}</span>
      </div>
    </div>
  );
}
