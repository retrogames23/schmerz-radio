import { useT } from "@/i18n";
import { Satz } from "@/i18n/Satz";
import { queueMasterNote } from "@/game/dsa/pendingMasterNotes";
import { useEffect, useRef, useState } from "react";
import { useDsaHost } from "@/game/dsa/DsaHostContext";
import { CloseButton } from "./CloseButton";
import { ATTR_LABEL, ATTR_ORDER, type Attr } from "@/game/dsa/dice";
import { DSA_CLASSES, classBlurb, classDisplayName } from "@/game/dsa/classes";
import {
  CLASS_COMBAT_PROFILES,
  heroCombatantFromCharacter,
} from "@/game/dsa/combat";
import { SPELLS } from "@/game/dsa/rules/spells";
import { TALENTS } from "@/game/dsa/rules/talents";
import { upgradeToHero, availableAp } from "@/game/dsa/advancement";
import { WEAPONS } from "@/game/dsa/rules/weapons";
import { ARMORS } from "@/game/dsa/rules/armor";
import {
  equipWeapon,
  withWeaponIds,
  unequipWeapon,
  equipArmor,
  gearRestriction,
  unequipArmor,
  equipShield,
  unequipShield,
  discardItemById,
  type HeroGear,
} from "@/game/dsa/gear";
import { portraitFor } from "@/game/dsa/portraits";
import { DsaHeroAdvancement } from "./DsaHeroAdvancement";
import { HeroChronicle } from "./dsa/HeroChronicle";
import { FlawPicker } from "./dsa/FlawPicker";
import { flawById, flawsOf, flawValue, rollFlawValues, type FlawId } from "@/game/dsa/flaws";
import type { DsaHero } from "@/game/types";

/**
 * Vollbild-Overlay, das den aktuellen DSA-Charakterbogen zeigt — im
 * gleichen Pergament-Stil wie der Charakter-Erstell-Bogen, aber rein
 * lesend. Lässt sich per Knopf (TopBar) oder Taste „C" öffnen/schließen.
 */
export function DsaCharacterSheet() {
  const t = useT();
  const { dsaSheetOpen, closeDsaSheet, dsaCharacter, updateHero, notifyMaster, dsaRuntimeMode } =
    useDsaHost();
  const [flawsDraft, setFlawsDraft] = useState<FlawId[] | null>(null);
  const [advanceOpen, setAdvanceOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Tastenkürzel C zum Ein-/Ausblenden — wird zentral in Game.tsx gehandhabt,
  // hier nur ESC zum Schließen.
  useEffect(() => {
    if (!dsaSheetOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDsaSheet();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dsaSheetOpen, closeDsaSheet]);

  if (!dsaSheetOpen) return null;
  if (!dsaCharacter) {
    closeDsaSheet();
    return null;
  }

  const cls = DSA_CLASSES.find((c) => c.id === dsaCharacter.classId);
  const profile =
    (CLASS_COMBAT_PROFILES as Record<string, unknown>)[dsaCharacter.classId] ??
    null;

  // DsaHero ist Erweiterung von DsaCharacterSummary; im Standalone führen
  // wir den Helden bereits als Hero, im Hauptspiel wird er beim Anzeigen
  // promotet (AP-Felder dann 0, bis das Hauptspiel sie befüllt).
  const hero = upgradeToHero(dsaCharacter as DsaHero) as DsaHero;
  const combatant = heroCombatantFromCharacter(dsaCharacter, hero);
  const ap = availableAp(hero);
  const canAdvance = !!updateHero;
  // Bilder würden jeden Spielstand des Hauptspiels stark vergrößern.
  const canUploadPortrait = canAdvance && dsaRuntimeMode === "standalone";
  const canEditGear = !!updateHero && !!hero.gear;
  const geschlecht =
    (dsaCharacter as unknown as { geschlecht?: string }).geschlecht ?? "m";
  const portraitUrl =
    (dsaCharacter as unknown as { portraitDataUrl?: string }).portraitDataUrl ??
    portraitFor(dsaCharacter.classId, geschlecht);

  function applyGear(next: HeroGear, note: string) {
    if (!updateHero) return;
    updateHero({ ...hero, gear: next });
    (notifyMaster ?? queueMasterNote)(note);
  }

  function onPortraitFile(file: File) {
    if (!updateHero) return;
    if (!file.type.startsWith("image/")) return;
    const heroName = dsaCharacter?.name ?? t("Der Held");
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = 512;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
        updateHero({ ...hero, portraitDataUrl: dataUrl });
        (notifyMaster ?? queueMasterNote)(
          t("{held} hat ein neues Porträt am Heldenbrief befestigt.", { vars: { held: heroName } }),
        );
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  function resetPortrait() {
    if (!updateHero) return;
    const next = { ...hero };
    delete (next as { portraitDataUrl?: string }).portraitDataUrl;
    updateHero(next);
  }
  const learnedSpells = Object.entries(hero.spells ?? {})
    .map(([id, value]) => {
      const def = SPELLS.find((s) => s.id === id);
      return def ? { def, value } : null;
    })
    .filter((s): s is { def: typeof SPELLS[number]; value: number } => !!s)
    .sort((a, b) => b.value - a.value || a.def.name.localeCompare(b.def.name));

  return (
    <div
      className="fixed inset-0 z-[60] overflow-y-auto bg-black/85 p-3 sm:p-6"
      onClick={(e) => {
        // Klick aufs Backdrop schließt — Klick im Bogen selbst nicht.
        if (e.target === e.currentTarget) closeDsaSheet();
      }}
    >
      <div className="dsa-adventure-shell relative mx-auto w-full max-w-3xl rounded-md shadow-2xl">
        <div className="sticky top-2 z-[90] flex justify-end pr-14 pt-2 -mb-8">
          <CloseButton onClick={closeDsaSheet} />
        </div>

        {/* Header */}
        <div className="dsa-adventure-header px-5 sm:px-6 pt-5 pb-3 border-b-2 border-[rgba(30,18,8,0.85)]">
          <div className="dsa-typed text-[11px] uppercase tracking-[0.3em] dsa-ink font-bold">
            {t("Charakterbogen · DSA 3")}
          </div>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="font-display text-2xl sm:text-3xl dsa-ink font-extrabold">
              {dsaCharacter.name}
            </h2>
            <span className="dsa-typed text-sm dsa-ink font-bold">
              · {t(cls ? classDisplayName(cls, dsaCharacter.geschlecht) : dsaCharacter.className)}
              {cls?.magic ? ` · ${t("magiebegabt")}` : ""}
            </span>
          </div>
          {cls?.blurb && (
            <p className="dsa-typed mt-2 text-sm italic dsa-ink leading-snug font-semibold">
              {t(classBlurb(cls, dsaCharacter.geschlecht))}
            </p>
          )}
          {canAdvance && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded border-2 border-[rgba(30,18,8,0.65)] bg-[rgba(30,18,8,0.08)] px-3 py-2">
              <div className="dsa-typed text-[12px] dsa-ink font-bold">
                <Satz teile={{ ap: <span className="font-display text-lg">{ap}</span> }}>{t("Verfügbare AP: {ap}")}</Satz>
                <span className="ml-2 opacity-70 text-[10px] uppercase tracking-widest">
                  {t("· gespielt {adventuresPlayed} · siegreich {adventuresWon}", { vars: { adventuresPlayed: hero.adventuresPlayed, adventuresWon: hero.adventuresWon } })}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setAdvanceOpen(true)}
                disabled={ap <= 0}
                className={
                  "dsa-typed text-[12px] uppercase tracking-widest font-bold px-3 py-1.5 border-2 rounded-sm " +
                  (ap > 0
                    ? "bg-[#1e1208] text-[#fff8e1]! border-[#1e1208] hover:bg-black [text-shadow:0_1px_0_rgba(0,0,0,0.6)]"
                    : "dsa-ink border-[rgba(30,18,8,0.4)] opacity-50 cursor-not-allowed")
                }
              >
                {t("Held steigern")}
              </button>
            </div>
          )}
        </div>

        {/* Body — gesamter Bogen scrollt (kein inneres Scrollen mehr) */}
        <div className="dsa-adventure-body p-5 sm:p-6 space-y-5">
          {/* Porträt + Stammdaten */}
          <section className="flex flex-col sm:flex-row gap-4 sm:gap-5 items-center sm:items-start">
            <div className="flex flex-col items-center gap-2">
              <div className="dsa-portrait-frame h-40 w-32 sm:h-44 sm:w-36 overflow-hidden">
                <img src={portraitUrl} alt={t("Porträt von {name}", { vars: { name: dsaCharacter.name } })} />
              </div>
              {canUploadPortrait && (
                <div className="flex flex-col items-center gap-1">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onPortraitFile(f);
                      e.target.value = "";
                    }}
                  />
                  <button
                    type="button"
                    className="dsa-mini-btn"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {t("Eigenes Bild")}
                  </button>
                  {(dsaCharacter as unknown as { portraitDataUrl?: string })
                    .portraitDataUrl && (
                    <button
                      type="button"
                      className="dsa-mini-btn"
                      onClick={resetPortrait}
                    >
                      {t("Standard")}
                    </button>
                  )}
                </div>
              )}
            </div>
            <div className="flex-1 min-w-0 w-full">
              <div className="dsa-typed text-[11px] uppercase tracking-[0.3em] dsa-ink font-bold mb-2 border-b-2 border-[rgba(20,12,4,0.85)] pb-1">
                {t("Eigenschaftswerte")}
              </div>
              <div className="grid grid-cols-7 gap-1 sm:gap-2">
                {ATTR_ORDER.map((a) => (
                  <ReadAttr
                    key={a}
                    attr={a}
                    value={(dsaCharacter.attrs as Record<string, number>)[a] ?? 0}
                  />
                ))}
              </div>
            </div>
          </section>

          {/* Eigenschaften + LE/AE */}
          <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Stat
              label={t("Lebensenergie")}
              value={
                dsaCharacter.leMax && dsaCharacter.leMax !== dsaCharacter.le
                  ? `${dsaCharacter.le} / ${dsaCharacter.leMax}`
                  : `${dsaCharacter.le}`
              }
              accent
            />
            {dsaCharacter.ae !== null ? (
              <Stat
                label={t("Astralenergie")}
                value={`${dsaCharacter.ae} / ${Math.max(dsaCharacter.ae, dsaCharacter.aeMax ?? dsaCharacter.ae)}`}
              />
            ) : (
              <Stat label={t("Astralenergie")} value="—" />
            )}
            <Stat
              label={t("Geschlecht")}
              value={
                t((dsaCharacter as unknown as { geschlecht?: string }).geschlecht ?? "") || "—"
              }
              small
            />
            <Stat
              label={t("Status")}
              value={
                hero.wounds
                  ? hero.wounds === 1 ? t("1 Wunde") : t("{n} Wunden", { vars: { n: hero.wounds } })
                  : dsaCharacter.le <= Math.max(5, Math.floor((dsaCharacter.leMax ?? 30) * 0.3))
                  ? t("angeschlagen")
                  : t("kampftauglich")
              }
              small
            />
          </section>

          {/* Kampfwerte (Held in der Tafelrunde) */}
          <section>
            <div className="dsa-typed text-[11px] uppercase tracking-[0.3em] dsa-ink font-bold mb-2 border-b-2 border-[rgba(20,12,4,0.85)] pb-1">
              {t("Kampfwerte (im Abenteuer)")}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Stat label={t("Attacke (AT)")} value={`${combatant.at}`} small />
              <Stat label={t("Parade (PA)")} value={`${combatant.pa}`} small />
              <Stat
                label={t("Trefferpunkte")}
                value={`${combatant.tpDice}${t("W6")}${
                  combatant.tpBonus ? `+${combatant.tpBonus}` : ""
                }`}
                small
              />
              <Stat
                label={t("Rüstungsschutz")}
                value={`${combatant.rs}`}
                small
              />
            </div>
            <div className="dsa-typed mt-2 text-sm dsa-ink font-semibold">
              <Satz teile={{ waffe: <span className="dsa-ink font-extrabold">{t(combatant.weapon)}</span> }}>{t("Bewaffnung: {waffe}")}</Satz>
            </div>
          </section>

          {/* Schwächen; wer nie gewählt hat, darf es hier nachholen. */}
          <section>
            <div className="dsa-typed text-[11px] uppercase tracking-[0.3em] dsa-ink font-bold mb-2 border-b-2 border-[rgba(20,12,4,0.85)] pb-1">
              {t("Schwächen")}
            </div>
            <div className="space-y-1 dsa-typed text-sm dsa-ink">
              {flawsOf(hero).map((id) => (
                <div key={id}><span className="font-bold">{t(flawById(id)?.name ?? "")} {flawValue(hero.flawValues, id)}:</span> {t(flawById(id)?.hint ?? "")}</div>
              ))}
              <p className="text-xs">
                {t("Reizt etwas eine Schwäche, würfelst du einen W20. Bis zu ihrem Wert gibt {name} ihr nach.", { vars: { name: dsaCharacter.name } })}
              </p>
            </div>
            {!hero.flaws && updateHero && (
              <details className="mt-2">
                <summary className="dsa-typed min-h-11 cursor-pointer py-2 text-sm font-bold dsa-ink">{t("Andere Schwächen wählen")}</summary>
                <FlawPicker chosen={flawsDraft ?? flawsOf(hero)} onChange={setFlawsDraft} />
                <button type="button" className="dsa-mini-btn mt-2 min-h-11" onClick={() => {
                  const picked = flawsDraft ?? flawsOf(hero);
                  updateHero({ ...hero, flaws: picked, flawValues: rollFlawValues(hero.classId, picked) });
                }}>
                  {t("Endgültig übernehmen")}
                </button>
              </details>
            )}
          </section>

          {/* Ausrüstung — vom Meister vergeben/gestrichen */}
          {hero.gear && (
            <section>
              <div className="dsa-typed text-[11px] uppercase tracking-[0.3em] dsa-ink font-bold mb-2 border-b-2 border-[rgba(20,12,4,0.85)] pb-1">
                {t("Ausrüstung")}
              </div>
              {(() => {
                if (!hero.gear) return null;
                const g = withWeaponIds(hero.gear);
                const weapon = g.weaponId ? WEAPONS[g.weaponId] : null;
                const armor = g.armorId ? ARMORS[g.armorId] : null;
                const shield = g.shieldId ? ARMORS[g.shieldId] : null;
                return (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-3 dsa-typed text-[13px] dsa-ink font-semibold">
                      <GearSlot
                        label={t("Waffe")}
                        value={weapon ? t("{name} (TP {tp})", { vars: { name: t(weapon.name), tp: weapon.tp.replace("W", t("W")) } }) : t("— unbewaffnet —")}
                        onUnequip={
                          canEditGear && g.weaponId
                            ? () =>
                                applyGear(
                                  unequipWeapon(g),
                                  t("{held} legt {ding} ab.", { vars: { held: dsaCharacter.name, ding: t(weapon?.name ?? "die Waffe") } }),
                                )
                            : undefined
                        }
                      />
                      <GearSlot
                        label={t("Rüstung")}
                        value={armor ? t("{name} (RS {rs})", { vars: { name: t(armor.name), rs: armor.rs } }) : t("— keine —")}
                        onUnequip={
                          canEditGear && g.armorId
                            ? () =>
                                applyGear(
                                  unequipArmor(g),
                                  t("{held} legt {ding} ab.", { vars: { held: dsaCharacter.name, ding: t(armor?.name ?? "die Rüstung") } }),
                                )
                            : undefined
                        }
                      />
                      <GearSlot
                        label={t("Schild")}
                        value={shield ? t("{name} (PA +{pa})", { vars: { name: t(shield.name), pa: shield.paBonus ?? 0 } }) : "—"}
                        onUnequip={
                          canEditGear && g.shieldId
                            ? () =>
                                applyGear(
                                  unequipShield(g),
                                  t("{held} hängt {ding} an den Gürtel.", { vars: { held: dsaCharacter.name, ding: t(shield?.name ?? "den Schild") } }),
                                )
                            : undefined
                        }
                      />
                    </div>
                    <div className="dsa-typed text-[11px] uppercase tracking-widest dsa-ink-faded font-bold mb-1">
                      {t("Inventar")}
                    </div>
                    {g.items.length === 0 ? (
                      <div className="dsa-typed text-[13px] dsa-ink italic font-semibold">
                        {t("Die Taschen sind leer.")}
                      </div>
                    ) : (
                      <ul className="dsa-typed text-[13px] dsa-ink font-semibold space-y-1">
                        {g.items.map((it) => (
                          <li
                            key={it.id}
                            className="flex items-center justify-between gap-3 border-b border-[rgba(20,12,4,0.45)] py-1"
                          >
                            <span className="min-w-0">
                              <span className="font-extrabold">{t(it.name)}</span>
                              {(it.count ?? 1) > 1 && (
                                <span className="ml-1 opacity-70">×{it.count}</span>
                              )}
                              {it.description && (
                                <span className="italic ml-2 opacity-80">— {t(it.description)}</span>
                              )}
                            </span>
                            {canEditGear && (
                              <span className="flex shrink-0 gap-1">
                                {it.weaponId && (
                                  <button
                                    type="button"
                                    className="dsa-mini-btn"
                                    disabled={!!gearRestriction(dsaCharacter.classId, g, { weaponId: it.weaponId })}
                                    title={t(gearRestriction(dsaCharacter.classId, g, { weaponId: it.weaponId }) ?? "") || undefined}
                                    onClick={() =>
                                      applyGear(
                                        equipWeapon(g, it.id),
                                        t("{held} rüstet {ding} als Waffe aus.", { vars: { held: dsaCharacter.name, ding: t(it.name) } }),
                                      )
                                    }
                                  >
                                    {t("Anlegen")}
                                  </button>
                                )}
                                {it.armorId && (
                                  <button
                                    type="button"
                                    className="dsa-mini-btn"
                                    disabled={!!gearRestriction(dsaCharacter.classId, g, { armorId: it.armorId })}
                                    title={t(gearRestriction(dsaCharacter.classId, g, { armorId: it.armorId }) ?? "") || undefined}
                                    onClick={() =>
                                      applyGear(
                                        equipArmor(g, it.id),
                                        t("{held} zieht {ding} an.", { vars: { held: dsaCharacter.name, ding: t(it.name) } }),
                                      )
                                    }
                                  >
                                    {t("Anlegen")}
                                  </button>
                                )}
                                {it.shieldId && (
                                  <button
                                    type="button"
                                    className="dsa-mini-btn"
                                    disabled={!!gearRestriction(dsaCharacter.classId, g, { shieldId: it.shieldId })}
                                    title={t(gearRestriction(dsaCharacter.classId, g, { shieldId: it.shieldId }) ?? "") || undefined}
                                    onClick={() =>
                                      applyGear(
                                        equipShield(g, it.id),
                                        t("{held} nimmt {ding} in die Hand.", { vars: { held: dsaCharacter.name, ding: t(it.name) } }),
                                      )
                                    }
                                  >
                                    {t("Anlegen")}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  className="dsa-mini-btn is-danger"
                                  title={t("Item wegwerfen")}
                                  onClick={() => {
                                    if (!window.confirm(t("„{name}“ wirklich wegwerfen?", { vars: { name: t(it.name) } }))) return;
                                    applyGear(
                                      discardItemById(g, it.id),
                                      t("{held} wirft {ding} weg.", { vars: { held: dsaCharacter.name, ding: t(it.name) } }),
                                    );
                                  }}
                                >
                                  {t("Weg")}
                                </button>
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="dsa-typed text-[10px] uppercase tracking-widest dsa-ink-faded font-bold mt-2 opacity-70">
                      {t("Der Meister erfährt jede Änderung am Inventar.")}
                    </div>
                  </>
                );
              })()}
            </section>
          )}

          {hero.memory && <HeroChronicle memory={hero.memory} />}

          {/* Zauber (nur magisch begabte Klassen) */}
          {cls?.magic && (
            <section>
              <div className="dsa-typed text-[11px] uppercase tracking-[0.3em] dsa-ink font-bold mb-2 border-b-2 border-[rgba(20,12,4,0.85)] pb-1">
                {t("Zauber · Gelernt")}
              </div>
              {(() => {
                const list = learnedSpells.length > 0
                  ? learnedSpells
                  : SPELLS.filter((s) => s.schools.includes(dsaCharacter.classId)).map(
                      (def) => ({ def, value: 0 }),
                    );
                if (list.length === 0) {
                  return (
                    <div className="dsa-typed text-[13px] dsa-ink italic font-semibold">
                      {t("Keine Hauszauber für diese Klasse verzeichnet.")}
                    </div>
                  );
                }
                return (
                  <div className="space-y-2">
                    {list.map(({ def: s, value }) => (
                      <div
                        key={s.id}
                        className="dsa-typed text-[13px] dsa-ink font-semibold border-b border-[rgba(20,12,4,0.55)] pb-1.5"
                      >
                        <div className="flex flex-wrap items-baseline gap-x-2">
                          <span className="font-display dsa-ink font-extrabold text-[15px]">
                            {t(s.name)} <span className="text-[12px] opacity-80">{t("(ZfW {value})", { vars: { value } })}</span>
                          </span>
                          <span className="text-[11px] uppercase tracking-widest">
                            {t("Probe {n} · {cost} AsP · {target}", { vars: { n: s.probe.map((a) => t(a)).join("/"), cost: t(s.cost), target: t(s.target) } })}
                          </span>
                        </div>
                        <div className="italic mt-0.5">{t(s.effect)}</div>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </section>
          )}

          {/* Talente nach DSA3-Kategorien */}
          <section>
            <div className="dsa-typed text-[11px] uppercase tracking-[0.3em] dsa-ink font-bold mb-2 border-b-2 border-[rgba(20,12,4,0.85)] pb-1">
              {t("Talente")}
            </div>
            <div className="space-y-3">
              {TALENT_CATEGORIES.map(([cat, label]) => {
                const list = TALENTS.filter((t) => t.category === cat);
                if (list.length === 0) return null;
                return (
                  <div key={cat}>
                    <div className="dsa-typed text-[10px] uppercase tracking-widest dsa-ink-faded font-bold mb-0.5">
                      {t(label)}
                    </div>
                    <div className="dsa-typed text-[13px] dsa-ink font-semibold grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-0.5">
                      {list.map((x) => (
                        <div
                          key={x.id}
                          className="flex items-center justify-between border-b border-[rgba(20,12,4,0.55)] py-0.5"
                        >
                          <span>
                            {t(x.name)}{" "}
                            <span className="text-[10px] opacity-60 uppercase tracking-wider">
                              {x.probe.map((a) => t(a)).join("/")}
                            </span>
                          </span>
                          <span className="dsa-ink font-bold">{hero.talents[x.id] ?? 0}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="dsa-adventure-footer flex items-center justify-between px-5 sm:px-6 py-3 text-xs">
          <span className="opacity-80">
            <Satz teile={{ c: <kbd className="px-1 border border-current rounded">C</kbd>, esc: <kbd className="px-1 border border-current rounded">Esc</kbd> }}>{t("Drücke {c} oder {esc} zum Schließen.")}</Satz>
          </span>
          <button
            onClick={closeDsaSheet}
            className="underline-offset-2 hover:underline"
          >
            {t("Bogen weglegen")}
          </button>
        </div>
      </div>

      {advanceOpen && canAdvance && (
        <DsaHeroAdvancement
          hero={hero}
          onChange={(h) => updateHero?.(h)}
          onClose={() => setAdvanceOpen(false)}
        />
      )}
    </div>
  );
}

function ReadAttr({ attr, value }: { attr: Attr; value: number }) {
  const t = useT();
  return (
    <div className="flex flex-col items-center min-w-0">
      <div className="dsa-typed text-[10px] uppercase tracking-widest dsa-ink font-bold">
        {t(attr)}
      </div>
      <div className="dsa-box-thick mt-1 flex h-12 w-full items-center justify-center">
        <span className="font-display text-2xl dsa-ink font-extrabold">{value}</span>
      </div>
      <div className="dsa-typed text-[10px] dsa-ink font-semibold mt-1 truncate hidden sm:block w-full text-center">
        {t(ATTR_LABEL[attr])}
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  accent,
  small,
}: {
  label: string;
  value: string;
  accent?: boolean;
  small?: boolean;
}) {
  return (
    <div>
      <div className="dsa-typed text-[10px] uppercase tracking-widest dsa-ink font-bold mb-1">
        {label}
      </div>
      <div
        className={
          "dsa-box-thick flex items-center justify-center " +
          (small ? "h-10" : "h-12")
        }
      >
        <span
          className={
            "font-display dsa-ink font-extrabold " +
            (accent ? "text-2xl" : small ? "text-base" : "text-xl")
          }
        >
          {value}
        </span>
      </div>
    </div>
  );
}

const TALENT_CATEGORIES: [string, string][] = [
  ["koerper", "Körper"],
  ["gesellschaft", "Gesellschaft"],
  ["natur", "Natur"],
  ["wissen", "Wissen"],
  ["handwerk", "Handwerk"],
];

function GearSlot({
  label,
  value,
  onUnequip,
}: {
  label: string;
  value: string;
  onUnequip?: () => void;
}) {
  const t = useT();
  return (
    <div>
      <div className="dsa-typed text-[10px] uppercase tracking-widest dsa-ink-faded font-bold mb-1 flex items-center justify-between gap-2">
        <span>{label}</span>
        {onUnequip && (
          <button type="button" className="dsa-mini-btn" onClick={onUnequip}>
            {t("Ablegen")}
          </button>
        )}
      </div>
      <div className="dsa-box-thick flex h-10 items-center justify-center px-2">
        <span className="font-display dsa-ink font-extrabold text-[13px] truncate">
          {value}
        </span>
      </div>
    </div>
  );
}
