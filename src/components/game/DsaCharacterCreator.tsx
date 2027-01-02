import { getLang, useT } from "@/i18n";
import { Satz } from "@/i18n/Satz";
import { useEffect, useMemo, useRef, useState } from "react";
import { Dices } from "lucide-react";
import { useDsaHost } from "@/game/dsa/DsaHostContext";
import { CloseButton } from "./CloseButton";
import {
  ATTR_LABEL,
  ATTR_ORDER,
  rollAE,
  rollLE,
  roll1d6plus7,
  type Attr,
  type Attrs,
} from "@/game/dsa/dice";
import {
  DEFAULT_NAME,
  DSA_CLASSES,
  classDisplayName,
  qualifiesFor,
  type DsaClass,
  type DsaClassId,
} from "@/game/dsa/classes";
import {
  CLASS_FLAVOR,
  SNIPPY_COMMENTS,
  balancedAttrsFor,
  emptyAttrs,
  pickRandomName,
  talentsFor,
  type Geschlecht,
} from "@/game/dsa/creator/data";
import { AttrBox, Field } from "./dsa/AttrBox";
import { FlawPicker } from "./dsa/FlawPicker";
import { defaultFlaws, rollFlawValues, type FlawId } from "@/game/dsa/flaws";

type Phase = "class" | "rolling" | "review" | "done";

export function DsaCharacterCreator() {
  const t = useT();
  const {
    dsaCreatorOpen,
    closeDsaCreator,
    setDsaCharacter,
    flagsToken,
    setFlag,
    openDsaAdventure,
  } = useDsaHost();
  const [phase, setPhase] = useState<Phase>("class");
  const [attrs, setAttrs] = useState<Partial<Attrs>>(emptyAttrs());
  const [le, setLe] = useState<number | null>(null);
  const [rollingIdx, setRollingIdx] = useState<number>(-1);
  /** Pool gewürfelter Werte, die noch keiner Eigenschaft zugewiesen sind. */
  const [pool, setPool] = useState<number[]>([]);
  /** Aktuell rollender Würfel-Wert (vor Zuweisung). null = bereit zum Wurf. */
  const [pendingRoll, setPendingRoll] = useState<number | null>(null);
  const [diceRolling, setDiceRolling] = useState<boolean>(false);
  const [chosenClassId, setChosenClassId] = useState<DsaClassId | null>(null);
  const [rollCount, setRollCount] = useState<number>(0);
  const [snippy, setSnippy] = useState<{ speaker: string; text: string } | null>(null);
  const [chosenName, setChosenName] = useState<string>("");
  /** null = noch der Vorschlag der Klasse. */
  const [flaws, setFlaws] = useState<FlawId[] | null>(null);
  const [chosenGender, setChosenGender] = useState<Geschlecht>("männlich");
  const [nameTouched, setNameTouched] = useState<boolean>(false);
  const topRef = useRef<HTMLDivElement | null>(null);
  const cancelRef = useRef(false);

  useEffect(() => {
    if (!dsaCreatorOpen) return;
    cancelRef.current = false;
    setPhase("class");
    setAttrs(emptyAttrs());
    setLe(null);
    setRollingIdx(-1);
    setPool([]);
    setPendingRoll(null);
    setDiceRolling(false);
    setChosenClassId(null);
    setRollCount(0);
    setSnippy(null);
    setChosenName("");
    setFlaws(null);
    setChosenGender("männlich");
    setNameTouched(false);
  }, [dsaCreatorOpen, flagsToken]);

  const fullAttrs: Attrs | null = useMemo(() => {
    const filled = ATTR_ORDER.every((a) => typeof attrs[a] === "number");
    if (!filled) return null;
    return ATTR_ORDER.reduce((acc, a) => {
      acc[a] = attrs[a]!;
      return acc;
    }, {} as Attrs);
  }, [attrs]);

  const qualifying: DsaClass[] = useMemo(() => {
    if (!fullAttrs) return [];
    return DSA_CLASSES.filter((c) => qualifiesFor(c, fullAttrs));
  }, [fullAttrs]);

  const kriegerOk = useMemo(() => {
    if (!fullAttrs) return false;
    const k = DSA_CLASSES.find((c) => c.id === "krieger")!;
    return qualifiesFor(k, fullAttrs);
  }, [fullAttrs]);

  const chosenClass = chosenClassId
    ? DSA_CLASSES.find((c) => c.id === chosenClassId) ?? null
    : null;

  // Sobald der Bogen geprüft wird, schlagen wir einen passenden
  // Default-Namen vor (aus der Krieger-Liste, bis eine Klasse gewählt wird).
  // Wechselt die Klasse oder das Geschlecht und der Spieler hat den Namen
  // noch nicht selbst getippt, wird der Vorschlag aktualisiert.
  useEffect(() => {
    if (phase !== "review") return;
    if (nameTouched) return;
    const cid = chosenClass?.id ?? "krieger";
    setChosenName(pickRandomName(cid, chosenGender, getLang()));
  }, [phase, chosenClass, chosenGender, nameTouched]);

  const ae = useMemo(() => {
    if (!fullAttrs || !chosenClass) return null;
    if (!chosenClass.magic) return null;
    return rollAE(fullAttrs.MU, fullAttrs.IN);
  }, [fullAttrs, chosenClass]);

  /** Klasse gewählt → wechselt in die Würfel-Phase, Pool wird leer initialisiert. */
  function handleConfirmClass() {
    if (!chosenClassId) return;
    setAttrs(emptyAttrs());
    setLe(null);
    setPool([]);
    setPendingRoll(null);
    setDiceRolling(false);
    setPhase("rolling");
  }

  /** Einen einzelnen Wurf (1W6+7) ausführen. Animiert kurz, dann liegt
   *  der Wert im pendingRoll und wartet auf Zuweisung. */
  async function rollOne() {
    if (pendingRoll !== null || diceRolling) return;
    setDiceRolling(true);
    // Kurze Animation (~500ms) mit wechselnden Zwischenwerten.
    const start = Date.now();
    while (Date.now() - start < 500) {
      if (cancelRef.current) return;
      await new Promise((r) => window.setTimeout(r, 60));
    }
    const v = roll1d6plus7();
    setPendingRoll(v);
    setDiceRolling(false);
  }

  /** Aktuellen Wurf einer freien Eigenschaft zuweisen. */
  function assignRollTo(attr: Attr) {
    if (pendingRoll === null) return;
    if (typeof attrs[attr] === "number") return; // schon belegt
    const next = { ...attrs, [attr]: pendingRoll };
    setAttrs(next);
    setPendingRoll(null);
    // Wenn alle 7 belegt sind → in Review wechseln.
    if (ATTR_ORDER.every((a) => typeof next[a] === "number")) {
      const filled = next as Attrs;
      setLe(rollLE(filled.KK, chosenClassId ?? undefined));
      setPhase("review");
      setRollCount((prev) => {
        const n = prev + 1;
        if (n > 1) {
          const rerolls = n - 1;
          if (rerolls > 0 && rerolls % 10 === 0) {
            const idx = Math.floor((rerolls / 10 - 1) % SNIPPY_COMMENTS.length);
            setSnippy(SNIPPY_COMMENTS[idx]);
          }
        }
        return n;
      });
    }
  }

  /** Alle Würfe verwerfen und neu beginnen (gleiche Klasse). */
  function handleReroll() {
    setAttrs(emptyAttrs());
    setLe(null);
    setPool([]);
    setPendingRoll(null);
    setDiceRolling(false);
    setPhase("rolling");
  }

  /** Erfüllt die aktuelle (Teil-)Verteilung die Mindestwerte der Klasse? */
  function meetsMinimums(): boolean {
    if (!chosenClass) return true;
    const cls = chosenClass;
    if (!cls.min) return true;
    for (const k of Object.keys(cls.min) as Array<keyof Attrs>) {
      const need = cls.min[k];
      const have = attrs[k];
      if (need !== undefined && (typeof have !== "number" || have < need)) return false;
    }
    if (cls.max) {
      for (const k of Object.keys(cls.max) as Array<keyof Attrs>) {
        const cap = cls.max[k];
        const have = attrs[k];
        if (cap !== undefined && typeof have === "number" && have > cap) return false;
      }
    }
    return true;
  }

  /**
   * Direktwahl: vorgefertigter, gebalancter Charakter ohne Würfeln.
   * Setzt Werte, LE/AE, Klasse — und springt direkt zum letzten Schritt.
   */
  function handlePickPremade(cid: DsaClassId) {
    const cls = DSA_CLASSES.find((c) => c.id === cid);
    if (!cls) return;
    const a = balancedAttrsFor(cls);
    setAttrs(a);
    setLe(rollLE(a.KK, cid));
    setChosenClassId(cid);
    setRollingIdx(-1);
    setSnippy(null);
    setRollCount(1);
    setPhase("review");
    // Namensvorschlag passend zur Klasse + aktuellem Geschlecht.
    setChosenName(pickRandomName(cid, chosenGender, getLang()));
    setNameTouched(false);
  }

  function handleConfirm() {
    if (!fullAttrs || !chosenClass || le === null) return;
    const finalName = chosenName.trim() || DEFAULT_NAME[chosenClass.id];
    setDsaCharacter({
      classId: chosenClass.id,
      className: classDisplayName(chosenClass, chosenGender),
      name: finalName,
      attrs: { ...fullAttrs },
      le,
      leMax: le,
      ae,
      aeMax: ae ?? undefined,
      rerolled: rollCount > 1,
      geschlecht: chosenGender,
      flaws: flaws ?? defaultFlaws(chosenClass.id),
      flawValues: rollFlawValues(chosenClass.id, flaws ?? defaultFlaws(chosenClass.id)),
    });
    setFlag("dsaCharacterRolled");
    setFlag("dsaSeatedAtTable");
    if (rollCount > 1) setFlag("dsaCharacterRerolled");
    closeDsaCreator();
    // Abenteuer sofort starten, sobald der Bogen unterschrieben ist.
    openDsaAdventure();
  }

  function handleCancel() {
    cancelRef.current = true;
    closeDsaCreator();
  }

  // Jeder Schritt beginnt oben, sonst landet man auf dem Handy mittendrin.
  useEffect(() => {
    topRef.current?.scrollTo?.(0, 0);
  }, [phase]);

  if (!dsaCreatorOpen) return null;

  const flavor = chosenClass ? CLASS_FLAVOR[chosenClass.id] : null;
  const persona = {
    name: chosenName,
    typus: chosenClass ? classDisplayName(chosenClass, chosenGender) : "",
    stand: (chosenGender === "weiblich" && flavor?.standW) || flavor?.stand || "",
    heimat: flavor?.heimat ?? "",
    goetter: flavor?.goetter ?? "",
    haar: flavor?.haar ?? "",
    augen: flavor?.augen ?? "",
    geschlecht: chosenGender,
  };
  const rerollLabel =
    rollCount === 0
      ? t("Würfeln")
      : t("Nochmal würfeln ({n}× geworfen)", { vars: { n: rollCount } });

  return (
    <div ref={topRef} className="fixed inset-0 z-50 flex items-start justify-center overflow-x-hidden overflow-y-auto bg-black/85 px-2 py-2 sm:absolute sm:items-center sm:px-4 sm:py-4">
      <div className="relative my-2 w-full max-w-4xl sm:my-auto">
        <CloseButton
          onClick={handleCancel}
          label={t("Charakter-Erschaffung abbrechen")}
          // Handy: links, rechts oben sitzt dort der Musikknopf.
          className="absolute -left-1 -top-1 z-20 sm:left-auto sm:-right-1"
        />

        {/* Der Bogen */}
        <div className="dsa-paper relative w-full max-w-full overflow-hidden px-3 py-4 sm:px-10 sm:py-7">
          {/* Kopfzeile */}
          <div className="flex min-w-0 items-start justify-between border-b-2 border-[rgba(30,18,8,0.85)] pb-3 mb-4">
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[rgba(30,18,8,0.85)] dsa-ink sm:h-12 sm:w-12">
                <span className="font-display text-xl sm:text-2xl">◉</span>
              </div>
              <div className="min-w-0">
                <div className="dsa-typed truncate text-[8px] uppercase tracking-[0.18em] dsa-ink-faded sm:text-[10px] sm:tracking-[0.35em]">
                  {t("Schmidt-Spiele · Verlag")}
                </div>
                <div className="font-display text-xl sm:text-3xl dsa-ink leading-tight">
                  {t("HELDEN-DOKUMENT")}
                </div>
                <div className="dsa-typed truncate text-[9px] tracking-normal dsa-ink-faded sm:text-[11px] sm:tracking-widest">
                  {t("DAS SCHWARZE AUGE · Dritte Edition")}
                </div>
              </div>
            </div>
            {phase === "review" && chosenClass && (
              <div className="dsa-stamp hidden text-sm sm:block">
                {t(chosenClass.name)}
              </div>
            )}
            {rollCount > 1 && (
              <div className="absolute right-12 top-3 dsa-stamp text-[10px] opacity-70">
                {t("{n}. Wurf", { vars: { n: rollCount } })}
              </div>
            )}
          </div>

          <StepLine phase={phase} />

          {/* Persönliche Angaben */}
          {phase === "review" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 mb-5">
            {/* Name — editierbar, sobald eine Klasse gewählt wurde */}
            <div className="flex min-w-0 items-end gap-2">
              <span className="dsa-typed text-[9px] uppercase tracking-widest dsa-ink-faded shrink-0">
                {t("Name")}
              </span>
              {phase === "review" ? (
                <>
                  <input
                    type="text"
                    value={chosenName}
                    onChange={(e) => {
                      setChosenName(e.target.value);
                      setNameTouched(true);
                    }}
                    placeholder={t("Charaktername eintragen …")}
                    className="dsa-rule min-w-0 flex-1 dsa-typed text-sm dsa-ink pb-0.5 bg-transparent outline-none focus:bg-[rgba(255,250,230,0.4)]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const cid = chosenClass?.id ?? "krieger";
                      setChosenName(pickRandomName(cid, chosenGender, getLang()));
                      setNameTouched(true);
                    }}
                    title={t("Zufallsname")}
                    className="dsa-typed text-[10px] uppercase tracking-widest dsa-ink underline shrink-0"
                  >
                    🎲
                  </button>
                </>
              ) : (
                <span className="dsa-rule min-w-0 flex-1 dsa-typed text-sm dsa-ink pb-0.5 truncate">
                  {persona.name || "\u00A0"}
                </span>
              )}
            </div>
            <Field label={t("Typus")} value={t(persona.typus)} />
            <Field label={t("Stand")} value={t(persona.stand)} />
            {/* Geschlecht — Auswahl */}
            <div className="flex min-w-0 items-end gap-2">
              <span className="dsa-typed text-[9px] uppercase tracking-widest dsa-ink-faded shrink-0">
                {t("Geschlecht")}
              </span>
              {phase === "review" ? (
                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 pb-0.5">
                  {(["männlich", "weiblich"] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setChosenGender(g)}
                      className={`dsa-typed text-xs px-2 py-0.5 border transition ${
                        chosenGender === g
                          ? "border-[#6b1a0e] bg-[rgba(180,60,40,0.15)] dsa-ink"
                          : "border-[rgba(30,18,8,0.45)] dsa-ink-faded hover:bg-[rgba(255,250,230,0.5)]"
                      }`}
                    >
                      {t(g)}
                    </button>
                  ))}
                </div>
              ) : (
                <span className="dsa-rule min-w-0 flex-1 dsa-typed text-sm dsa-ink pb-0.5 truncate">
                  {t(persona.geschlecht)}
                </span>
              )}
            </div>
            <Field label={t("Heimat")} value={t(persona.heimat)} />
            <Field label={t("Götter")} value={t(persona.goetter)} />
            <Field label={t("Haar")} value={t(persona.haar)} />
            <Field label={t("Augen")} value={t(persona.augen)} />
          </div>
          )}

          {/* Eigenschaften + LE/AE */}
          {phase !== "class" && (
          <div className="flex flex-col lg:flex-row gap-5 mb-5">
            <div className="flex-1">
              <div className="dsa-typed text-[10px] uppercase tracking-[0.3em] dsa-ink-faded mb-2 border-b border-[rgba(30,18,8,0.55)] pb-1">
                {t("Eigenschaftswerte (1W6 + 7)")}
              </div>
              <div className="grid min-w-0 grid-cols-7 gap-1 sm:gap-2">
                {ATTR_ORDER.map((a, idx) => (
                  <AttrBox
                    key={a}
                    attr={a}
                    finalValue={attrs[a] ?? null}
                    rolling={phase === "rolling" && rollingIdx === idx}
                  />
                ))}
              </div>
            </div>

            {phase === "review" && (
            <div className="flex flex-row lg:flex-col gap-3 lg:w-32">
              <div className="flex-1">
                <div className="dsa-typed text-[9px] uppercase tracking-widest dsa-ink-faded text-center mb-1">
                  {t("Lebensenergie")}
                </div>
                <div className="dsa-box-thick flex h-14 items-center justify-center">
                  <span className="font-display text-3xl dsa-ink">
                    {le ?? "—"}
                  </span>
                </div>
              </div>
              <div className="flex-1">
                <div className="dsa-typed text-[9px] uppercase tracking-widest dsa-ink-faded text-center mb-1">
                  {t("Astralenergie")}
                </div>
                <div className="dsa-box-thick flex h-14 items-center justify-center">
                  <span className="font-display text-3xl dsa-ink">
                    {ae ?? "—"}
                  </span>
                </div>
              </div>
            </div>
            )}
          </div>
          )}

          {/* Schwächen und Talente */}
          {phase === "review" && (
          <div className="grid grid-cols-1 sm:grid-cols-[2fr_1fr] gap-5 mb-5">
            <div>
              <div className="dsa-typed text-[10px] uppercase tracking-[0.3em] dsa-ink-faded mb-2 border-b border-[rgba(30,18,8,0.55)] pb-1">
                {t("Schwächen (wähle zwei)")}
              </div>
              <p className="dsa-typed text-xs dsa-ink mb-2">{t("Wie stark jede ist, wird beim Unterschreiben ausgewürfelt: 2 bis 7, je nach Klasse.")}</p>
              <FlawPicker chosen={flaws ?? defaultFlaws(chosenClass?.id)} onChange={setFlaws} />
            </div>
            <div className="hidden sm:block">
              <div className="dsa-typed text-[10px] uppercase tracking-[0.3em] dsa-ink-faded mb-2 border-b border-[rgba(30,18,8,0.55)] pb-1">
                {t("Talente · Auswahl")}
              </div>
              <div className="dsa-typed text-[11px] dsa-ink space-y-1">
                {talentsFor(chosenClass?.id).map((x) => (
                  <div key={x} className="flex items-center justify-between border-b border-[rgba(40,25,5,0.35)]">
                    <span>{t(x.split(" ").slice(0, -1).join(" ") || x)}</span>
                    <span className="dsa-ink-faded">{x.split(" ").slice(-1)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          )}

          {/* Aktions-Bereich (am Tisch) */}
          <div
            className={
              phase === "class"
                ? "space-y-3"
                : "border-t-2 border-[rgba(30,18,8,0.85)] pt-4 space-y-3"
            }
          >
            {phase === "class" && (
              <>
                <p className="dsa-typed text-sm dsa-ink leading-relaxed">
                  {t("„Bevor wir würfeln,\" sagt Tjark, „sag mir, wen du spielen willst. Klasse zuerst, Werte danach. So weißt du, worauf du hinwürfelst.\" Er klopft auf das Regelheft.")}
                </p>
                <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-4">
                  {DSA_CLASSES.map((c) => {
                    const selected = chosenClassId === c.id;
                    const minBits = c.min
                      ? Object.entries(c.min)
                          .map(([k, v]) => `${t(k)} ≥ ${v}`)
                          .join(" · ")
                      : "";
                    const maxBits = c.max
                      ? Object.entries(c.max)
                          .map(([k, v]) => `${t(k)} ≤ ${v}`)
                          .join(" · ")
                      : "";
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setChosenClassId(c.id)}
                        title={t(c.blurb)}
                        className={`dsa-typed text-xs px-2 py-1.5 text-left transition border ${
                          selected
                            ? "border-[#6b1a0e] bg-[rgba(180,60,40,0.18)] dsa-ink"
                            : "border-[rgba(30,18,8,0.6)] dsa-ink hover:bg-[rgba(255,250,230,0.5)]"
                        }`}
                      >
                        <div className="font-semibold">{t(c.name)}</div>
                        {(minBits || maxBits) && (
                          <div className="text-[10px] dsa-ink-faded mt-0.5">
                            {minBits}
                            {minBits && maxBits ? " · " : ""}
                            {maxBits}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
                {chosenClass && (
                  <>
                    <p className="dsa-typed text-sm dsa-ink italic">{t(chosenClass.blurb)}</p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => handlePickPremade(chosenClass.id)}
                        className="dsa-typed min-h-11 border-2 border-[#6b1a0e] px-3 py-2 text-left hover:bg-[rgba(180,60,40,0.12)]"
                      >
                        <span className="block text-sm font-bold">{t("Fertigen Helden nehmen")}</span>
                        <span className="block text-xs">{t("Ausgewogene Werte, gleich weiter zum Namen.")}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmClass}
                        className="dsa-typed min-h-11 border-2 border-[#6b1a0e] px-3 py-2 text-left hover:bg-[rgba(180,60,40,0.12)]"
                      >
                        <span className="block text-sm font-bold">{t("Selbst würfeln")}</span>
                        <span className="block text-xs">{t("Sieben Würfe mit 1W6+7, die du frei verteilst.")}</span>
                      </button>
                    </div>
                  </>
                )}
                <button
                  type="button"
                  onClick={handleCancel}
                  className="dsa-typed text-xs uppercase tracking-widest dsa-ink-faded underline px-2 py-2"
                >
                  {t("Doch nicht")}
                </button>
              </>
            )}

            {phase === "rolling" && (
              <>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={rollOne}
                    disabled={pendingRoll !== null || diceRolling}
                    className="dsa-stamp inline-flex items-center gap-2 text-base px-4 py-2 cursor-pointer hover:bg-[rgba(255,250,230,0.5)] disabled:opacity-40 disabled:cursor-not-allowed"
                    title={t("Einen Wurf (1W6+7) machen")}
                  >
                    <Dices className="h-5 w-5" aria-hidden="true" />
                    <span>{diceRolling ? t("Würfel rollt …") : t("1W6 + 7 würfeln")}</span>
                  </button>
                  {pendingRoll !== null && (
                    <div className="flex items-center gap-2">
                      <span className="dsa-typed text-[10px] uppercase tracking-widest dsa-ink-faded">
                        {t("Ergebnis:")}
                      </span>
                      <div className="dsa-box-thick flex h-12 w-12 items-center justify-center bg-amber-100/60">
                        <span className="font-display text-2xl dsa-ink">{pendingRoll}</span>
                      </div>
                      <span className="dsa-typed text-xs dsa-ink italic">
                        {t("→ einer Eigenschaft zuweisen:")}
                      </span>
                    </div>
                  )}
                </div>
                {pendingRoll !== null && (
                  <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
                    {ATTR_ORDER.map((a) => {
                      const taken = typeof attrs[a] === "number";
                      const need = chosenClass?.min?.[a];
                      const cap = chosenClass?.max?.[a];
                      const wouldFailMin = need !== undefined && pendingRoll < need;
                      const wouldFailMax = cap !== undefined && pendingRoll > cap;
                      return (
                        <button
                          key={a}
                          type="button"
                          disabled={taken}
                          onClick={() => assignRollTo(a)}
                          title={
                            taken
                              ? t("{n} schon belegt", { vars: { n: t(ATTR_LABEL[a]) } })
                              : wouldFailMin
                              ? t("{n} verlangt ≥ {need}", { vars: { n: t(ATTR_LABEL[a]), need } })
                              : wouldFailMax
                              ? t("{n} maximal {cap}", { vars: { n: t(ATTR_LABEL[a]), cap } })
                              : `${pendingRoll} → ${t(ATTR_LABEL[a])}`
                          }
                          className={`dsa-typed text-xs px-1 py-2 border transition ${
                            taken
                              ? "border-[rgba(30,18,8,0.2)] dsa-ink-faded opacity-30 cursor-not-allowed"
                              : wouldFailMin || wouldFailMax
                              ? "border-[#6b1a0e]/60 dsa-ink hover:bg-[rgba(180,60,40,0.12)]"
                              : "border-[rgba(30,18,8,0.6)] dsa-ink hover:bg-[rgba(255,250,230,0.6)]"
                          }`}
                        >
                          <div className="font-bold">{t(a)}</div>
                          {need !== undefined && (
                            <div className="text-[9px] dsa-ink-faded">≥{need}</div>
                          )}
                          {cap !== undefined && need === undefined && (
                            <div className="text-[9px] dsa-ink-faded">≤{cap}</div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
                <div className="dsa-typed text-[11px] dsa-ink-faded">
                  <Satz teile={{ klasse: <span className="dsa-ink font-semibold">{t(chosenClass?.name ?? "")}</span> }}>{t("Klasse: {klasse}")}</Satz>
                  {chosenClass?.min &&
                    ` (${Object.entries(chosenClass.min).map(([k, v]) => `${t(k)} ≥ ${v}`).join(", ")})`}
                  {" · "}
                  {t("Geworfen: {n} / 7", { vars: { n: ATTR_ORDER.filter((a) => typeof attrs[a] === "number").length } })}
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleReroll}
                    className="dsa-typed text-xs uppercase tracking-widest dsa-ink-faded underline px-2"
                  >
                    {t("Alles zurücksetzen")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhase("class")}
                    className="dsa-typed text-xs uppercase tracking-widest dsa-ink-faded underline px-2"
                  >
                    {t("Klasse ändern")}
                  </button>
                </div>
              </>
            )}

            {phase === "review" && fullAttrs && (
              <>
                {snippy && (
                  <div className="dsa-table-aside text-sm italic">
                    <span className="font-semibold not-italic mr-1">
                      {t(snippy.speaker, { ctx: "sprecher" })}:
                    </span>
                    {t(`„${snippy.text}"`)}
                  </div>
                )}
                {!meetsMinimums() && chosenClass && (
                  <div className="dsa-typed text-sm" style={{ color: "#6b1a0e" }}>
                    {t("Die Werte erfüllen die Voraussetzungen für „{name}\" nicht. Du kannst nochmal würfeln oder die Klasse ändern.", { vars: { name: t(chosenClass.name) } })}
                  </div>
                )}

                {chosenClassId && meetsMinimums() && (
                  <button
                    type="button"
                    onClick={handleConfirm}
                    disabled={!chosenName.trim()}
                    className="dsa-typed min-h-11 w-full border-2 border-[#6b1a0e] bg-[#6b1a0e] px-4 text-base font-bold hover:bg-[#4f1209] disabled:opacity-40"
                    style={{ color: "#f1e6c8" }}
                  >
                    {t("Unterschreiben und losspielen")}
                  </button>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleReroll}
                    className="dsa-stamp inline-flex items-center gap-2 text-base px-4 py-2 cursor-pointer hover:bg-[rgba(255,250,230,0.5)]"
                    title={t("Eigenschaften neu auswürfeln")}
                  >
                    <Dices className="h-5 w-5" aria-hidden="true" />
                    <span>{rerollLabel}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhase("class")}
                    className="dsa-typed text-xs uppercase tracking-widest dsa-ink-faded underline px-2"
                  >
                    {t("Klasse ändern")}
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Fußzeile */}
          <div className="mt-4 pt-2 border-t border-[rgba(30,18,8,0.4)] flex items-center justify-between dsa-typed text-[9px] dsa-ink-faded uppercase tracking-widest">
            <span>{t("Formular HD-2 / 1988")}</span>
            <span>{t("© Schmidt-Spiele · Ulisses")}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Zeigt, welcher der drei Schritte gerade dran ist. */
function StepLine({ phase }: { phase: Phase }) {
  const t = useT();
  const current = phase === "class" ? 0 : phase === "rolling" ? 1 : 2;
  return (
    <ol className="dsa-typed mb-4 grid grid-cols-3 gap-2 text-xs sm:text-sm">
      {["1. Klasse", "2. Werte", "3. Person"].map((label, i) => (
        <li
          key={label}
          aria-current={i === current ? "step" : undefined}
          className={
            "border-b-[3px] pb-1 " +
            (i <= current ? "border-[#6b1a0e]" : "border-[rgba(30,18,8,0.25)]") +
            (i === current ? " font-bold" : " opacity-70")
          }
        >
          {t(label)}
        </li>
      ))}
    </ol>
  );
}
