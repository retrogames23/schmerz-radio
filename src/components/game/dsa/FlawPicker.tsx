import { useT } from "@/i18n";
import { FLAW_COUNT, FLAWS, pickFlaw, type FlawId } from "@/game/dsa/flaws";

/** Auswahl der zwei Schwächen, bei der Erschaffung und im Heldenbogen. */
export function FlawPicker({ chosen, onChange }: { chosen: FlawId[]; onChange: (next: FlawId[]) => void }) {
  const t = useT();
  return (
    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2" role="group" aria-label={t("Schwächen, {n} wählen", { vars: { n: FLAW_COUNT } })}>
      {FLAWS.map((f) => {
        const on = chosen.includes(f.id);
        return (
          <button
            key={f.id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(pickFlaw(chosen, f.id))}
            className={
              "dsa-typed min-h-11 border px-2 py-1.5 text-left text-sm dsa-ink transition " +
              (on
                ? "border-2 border-[#6b1a0e] bg-[rgba(180,60,40,0.18)]"
                : "border-[rgba(30,18,8,0.6)] hover:bg-[rgba(255,250,230,0.5)]")
            }
          >
            <span className="font-bold">{on ? "✓ " : ""}{t(f.name)}</span>
            <span className="block text-xs leading-snug">{t(f.hint)}</span>
          </button>
        );
      })}
    </div>
  );
}
