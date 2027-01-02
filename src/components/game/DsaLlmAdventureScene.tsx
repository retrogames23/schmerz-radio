import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ScrollText, Loader2, Send, LogOut, Dices, Swords, Maximize2, Minimize2, FileDown, Play, Lock, Sparkles, RotateCcw, Flag } from "lucide-react";
import { useDsaHost } from "@/game/dsa/DsaHostContext";
import { useSettings } from "@/audio/SettingsContext";
import { playDiceRoll } from "@/audio/sfx";
import { getDsaModel } from "@/lib/dsaModelPreference";
import { chatLiveEnd, chatLiveSeed, chatLiveTrack } from "@/dev/chatLive";
import { Cpu } from "lucide-react";
import { useMusic } from "@/audio/MusicPlayer";
import { useAuth } from "@/auth/AuthContext";
import { useDonationStatus } from "@/hooks/useDonationStatus";
import { CloseButton } from "./CloseButton";
import { CheckPrompt, PlayerTurn } from "./dsa/CheckViews";
import { HeroBar } from "./dsa/HeroBar";
import { AdventureBattle } from "./dsa/AdventureBattle";
import { drinkFrom, type BattleOutcome, type FightLevel } from "@/game/dsa/battleSetup";
import {
  DSA_SETTINGS,
  parseMasterTurn,
  getSetting,
  type ParsedMasterTurn,
  type SpokenLine,
  type DsaSettingId,
  type AdventureStatus,
} from "@/game/dsa/llmAdventure";
import { fallbackEnemyStat, type MasterCheck } from "@/game/dsa/llmAdventure";
import {
  drainMasterNotes,
  requeueMasterNotes,
} from "@/game/dsa/pendingMasterNotes";
import { giveIn, rollCheck } from "@/game/dsa/checkLine";
import { flawsOf, flawValue } from "@/game/dsa/flaws";
import { storedLang, type DsaLang } from "@/game/dsa/names";
import { getLang, useT } from "@/i18n";
import { readIdea, type IdeaAnswer } from "@/game/dsa/ideas";
import { fairCheck } from "@/game/dsa/difficulty";
import type { HeroMemory } from "@/game/dsa/heroMemory";
import {
  resolveSceneImage,
  sceneCaption,
  sceneFocus,
} from "@/game/dsa/sceneImages";
import {
  exportAdventureAsDocx,
  exportAdventureAsPdf,
  type ExportTurn,
} from "@/game/dsa/adventureExport";
import {
  ENEMY_STATS,
  companionCombatants,
  foeCombatantFromStat,
  heroCombatantFromCharacter,
  type Combatant,
} from "@/game/dsa/combat";
import { parseCombatIntent, type CombatIntent } from "@/game/dsa/combatIntent";
import { upgradeToHero, defaultTalents } from "@/game/dsa/advancement";
import type { HeroGear } from "@/game/dsa/gear";
import type { DsaHero } from "@/game/types";
import { useCoarsePointer } from "@/hooks/useCoarsePointer";

const ENTER_SUBMIT_KEY = "dsa:composer:enterSubmits";
function readEnterSubmits(): boolean {
  if (typeof localStorage === "undefined") return true;
  const v = localStorage.getItem(ENTER_SUBMIT_KEY);
  return v === null ? true : v === "1";
}
/**
 * LLM-Tafelrunde im Gemeinschaftsraum E67. Drei Modi:
 *   - "loading"    : Initiales Laden vom Server.
 *   - "picker"     : Setting wählen (neues Abenteuer).
 *   - "play"       : Transkript + Bild + Composer.
 * Kampfanforderungen ([COMBAT: ...]) öffnen das Kampffeld
 * (`AdventureBattle`). Nach Auflösung wird das Ergebnis per
 * `combat_result`-Aktion zurück an den Meister geschickt.
 */

interface ServerReply {
  /** Nur beim Start: die Sprache dieses Abenteuers. */
  lang?: DsaLang;
  reply: string;
  parsed: ParsedMasterTurn;
  imageTag: string;
  status: AdventureStatus;
  apAwarded?: number;
  apReason?: string;
  gear?: HeroGear | null;
  memory?: HeroMemory | null;
  heroLe?: number;
  heroWounds?: number;
  heroAe?: number | null;
  heroAeMax?: number | null;
}

interface LoadedAdventure {
  character_snapshot?: { lang?: DsaLang };
  setting: DsaSettingId;
  messages: { role: "user" | "assistant" | "system"; content: string }[];
  current_image_tag: string;
  status: AdventureStatus;
}

type Mode =
  | { kind: "loading" }
  | { kind: "picker" }
  /** Stand unbekannt: hier kein neues Abenteuer anbieten, es ersetzte das laufende. */
  | { kind: "loadError"; error: string }
  | { kind: "play" };

interface CombatBridge {
  heroes: Combatant[];
  foes: Combatant[];
  intent: CombatIntent | null;
  hero: DsaHero;
}

/** Was nach einem Fehler noch einmal an den Meister geschickt werden kann. */
type RetryAction =
  | { kind: "say"; outtime?: boolean; override?: string }
  | { kind: "combat"; body: Record<string, unknown> };

function lastPlayerText(turns: { kind: string; text?: string }[]): string | null {
  for (let i = turns.length - 1; i >= 0; i--) {
    if (turns[i].kind === "player") return turns[i].text ?? null;
  }
  return null;
}

/** Stellt den Kampf zusammen, den der Meister mit [COMBAT: …] verlangt. */
function buildCombat(
  enemyIds: string[],
  character: import("@/game/types").DsaCharacterSummary,
  playerText: string | null,
): CombatBridge | null {
  // Magische Klassen bekommen hier IMMER ihre Default-Zauber — sonst
  // startet z. B. ein Magier ohne `spells`-Block.
  const heroFull = upgradeToHero(character as DsaHero);
  const intent = playerText
    ? parseCombatIntent(playerText, heroFull?.spells ?? undefined)
    : null;
  const foes = enemyIds
    .map((id, i) => foeCombatantFromStat(ENEMY_STATS[id] ?? fallbackEnemyStat(id), i))
    .filter((f): f is Combatant => !!f);
  if (foes.length === 0 || !heroFull) return null;
  return {
    heroes: [heroCombatantFromCharacter(character, heroFull), ...companionCombatants(intent)],
    foes,
    intent,
    hero: heroFull,
  };
}

/**
 * Stabile, im Browser gespeicherte ID für anonyme DSA-Runden. Wird nur
 * mitgeschickt, wenn der Spieler nicht angemeldet ist.
 */
function getAnonId(): string {
  if (typeof window === "undefined") return "anon000000000000";
  try {
    let id = window.localStorage.getItem("dsa.anonId");
    if (!id || !/^[0-9a-zA-Z_-]{8,64}$/.test(id)) {
      id = crypto.randomUUID().replace(/-/g, "").slice(0, 32);
      window.localStorage.setItem("dsa.anonId", id);
    }
    return id;
  } catch {
    return "anon000000000000";
  }
}

async function authedPost(
  body: Record<string, unknown>,
  sessionId: string,
  expectsSignedInUser = false,
  runtimeMode: "e67" | "standalone" = "e67",
): Promise<Response> {
  const { getFreshAccessToken } = await import("@/auth/freshToken");
  const token = await getFreshAccessToken().catch(() => null);
  if (expectsSignedInUser && !token) {
    return new Response(JSON.stringify({ error: "Bitte melde dich erneut an." }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch("/api/public/dsa-master", {
    method: "POST",
    headers,
    body: JSON.stringify({
      ...body,
      sessionId,
      model: getDsaModel(),
      mode: runtimeMode,
      // Always send anonId so server can claim legacy anon rows for this
      // user (cross-device continuation of adventures that were started
      // before login).
      anonId: getAnonId(),
    }),
  });
  if (response.status !== 401 || !token) return response;
  const refreshedToken = await getFreshAccessToken(true).catch(() => null);
  if (!refreshedToken) return response;
  return fetch("/api/public/dsa-master", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${refreshedToken}` },
    body: JSON.stringify({
      ...body,
      sessionId,
      model: getDsaModel(),
      mode: runtimeMode,
      anonId: getAnonId(),
    }),
  });
}

/** Talente, Zauber und Ausrüstung für den Meister (ohne Porträt). */
function sheetOf(c: import("@/game/types").DsaCharacterSummary | null) {
  const h = upgradeToHero(c);
  return h ? { talents: h.talents, spells: h.spells, gear: h.gear, memory: h.memory, flaws: flawsOf(h) } : null;
}

function normalizeHeroSlot(value: number | undefined): 1 | 2 | 3 | 4 | 5 | 6 {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5 || value === 6
    ? value
    : 1;
}

/**
 * Read-only Anzeige des KI-Meister-Modells (für alle gleich).
 */
function DsaModelBadge() {
  const t = useT();
  return (
    <span
      className="hidden sm:inline-flex items-center gap-1.5 rounded border border-[#3a2c1a]/40 bg-[#f5e6c8]/60 px-2 py-1 text-[11px] font-serif text-[#2a1f10] shadow-sm"
      title={t("KI-Meister: DeepSeek V4.1 Flash")}
    >
      <Cpu className="h-3 w-3 opacity-70" strokeWidth={2} aria-hidden />
      <span className="opacity-70">{t("KI:")}</span>
      <span className="font-semibold">{t("DeepSeek")}</span>
    </span>
  );
}

export function DsaLlmAdventureScene() {
  const t = useT();
  const {
    dsaAdventureOpen,
    dsaCharacter,
    setDsaCharacter,
    closeDsaAdventure,
    toggleDsaSheet,
    dsaSheetOpen,
    getDsaSessionId,
    dsaHeroSlot,
    creditHeroAp,
    updateHero,
    confirmActiveSession,
    dsaRuntimeMode,
  } = useDsaHost();
  const { user, loading: authLoading } = useAuth();
  const { setMoodPool, setMood } = useMusic();
  const heroSlot = normalizeHeroSlot(dsaHeroSlot);
  const expectsSignedInUser = !!user;
  const runtimeMode = dsaRuntimeMode ?? "e67";

  const [mode, setMode] = useState<Mode>({ kind: "loading" });
  const [imageTag, setImageTag] = useState<string>("forest_path");
  const [turns, setTurns] = useState<
    Array<
      | { id: number; kind: "master"; lines: SpokenLine[]; sceneTag: string | null }
      | { id: number; kind: "player"; text: string }
    >
  >([]);
  const [composerText, setComposerText] = useState("");
  const [busy, setBusy] = useState(false);
  const isCoarse = useCoarsePointer();
  const [enterSubmits, setEnterSubmits] = useState<boolean>(() => readEnterSubmits());
  useEffect(() => {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(ENTER_SUBMIT_KEY, enterSubmits ? "1" : "0");
    }
  }, [enterSubmits]);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState<RetryAction | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [askEnd, setAskEnd] = useState(false);
  const composerRef = useRef<HTMLTextAreaElement | null>(null);
  const [combat, setCombat] = useState<CombatBridge | null>(null);
  const [pendingCombat, setPendingCombat] = useState<CombatBridge | null>(null);
  const [pendingCheck, setPendingCheck] = useState<MasterCheck | null>(null);
  const [endState, setEndState] = useState<AdventureStatus | null>(null);
  const [endAp, setEndAp] = useState<{ value: number; reason: string } | null>(null);
  const [settingId, setSettingId] = useState<DsaSettingId | null>(null);
  const [advLang, setAdvLang] = useState<DsaLang>("de");
  const [imageZoomed, setImageZoomed] = useState(false);
  const turnIdRef = useRef(0);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  // Nach dem Laden eines bestehenden Abenteuers einmal ans Ende springen,
  // damit der Spieler dort weiterliest, wo er aufgehört hat.
  const scrollToEndPendingRef = useRef(false);
  const followRef = useRef(false);

  // Vollbild (Desktop) – analog zur Stammspiel-TopBar.
  const [isFullscreen, setIsFullscreen] = useState(false);
  useEffect(() => {
    const onChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);
  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      /* Browser hat Vollbild verweigert – stillschweigend ignorieren. */
    }
  };

  const dsaCharacterRef = useRef(dsaCharacter);
  dsaCharacterRef.current = dsaCharacter;
  const turnsRef = useRef(turns);
  turnsRef.current = turns;

  const nextId = useCallback(() => {
    turnIdRef.current += 1;
    return turnIdRef.current;
  }, []);

  const appendMaster = useCallback(
    (parsed: ParsedMasterTurn, sceneTag: string | null) => {
      if (parsed.lines.length === 0) return;
      setTurns((t) => [
        ...t,
        { id: nextId(), kind: "master", lines: parsed.lines, sceneTag },
      ]);
    },
    [nextId],
  );

  // Initial: laufendes Abenteuer laden.
  // Hängt auch an der SessionId, weil eingeloggte Spielende nach dem
  // Mount die SID vom anderen Gerät (Cloud) übernehmen können — dann
  // muss der Load mit der NEUEN SID wiederholt werden.
  const sidForLoad = getDsaSessionId();
  useEffect(() => {
    if (!dsaAdventureOpen || authLoading) return;
    let cancelled = false;
    setMode({ kind: "loading" });
    setError(null);
    setTurns([]);
    setCombat(null);
    setPendingCombat(null);
    setPendingCheck(null);
    setRetry(null);
    setAskEnd(false);
    setEndState(null);
    (async () => {
      try {
        const r = await authedPost({ action: "load", heroSlot }, sidForLoad, expectsSignedInUser, runtimeMode);
        if (cancelled) return;
        if (!r.ok) {
          const j = await r.json().catch(() => ({ error: "Konnte Stand nicht laden." }));
          setMode({ kind: "loadError", error: j.error || "Konnte Stand nicht laden." });
          return;
        }
        const data = (await r.json()) as { none?: boolean; adventure?: LoadedAdventure };
        if (data.none || !data.adventure) {
          setMode({ kind: "picker" });
          return;
        }
        const adv = data.adventure;
        setImageTag(adv.current_image_tag || "forest_path");
        setSettingId(adv.setting);
        setAdvLang(storedLang(adv.character_snapshot));
        // Verlauf rekonstruieren — nur user/assistant, keine System-Cues.
        const restored: typeof turns = [];
        for (const m of adv.messages) {
          if (m.role === "assistant") {
            const parsed = parseMasterTurn(m.content);
            if (parsed.lines.length > 0) {
              turnIdRef.current += 1;
              restored.push({
                id: turnIdRef.current,
                kind: "master",
                lines: parsed.lines,
                sceneTag: parsed.sceneTag,
              });
            }
          } else if (m.role === "user") {
            // Spieler-Cues + COMBAT_RESULT ausblenden.
            const txt = m.content.trim();
            if (txt.startsWith("(SPIELLEITER-CUE") || txt.startsWith("[COMBAT_RESULT")) continue;
            turnIdRef.current += 1;
            restored.push({ id: turnIdRef.current, kind: "player", text: txt });
          }
        }
        setTurns(restored);
        // Bisherigen Verlauf in den LLM-Live-Monitor übernehmen.
        chatLiveSeed(
          `dsa:${heroSlot}`,
          "dsa",
          `DSA · ${dsaCharacterRef.current?.name ?? "Abenteuer"}`,
          restored.map((t) =>
            t.kind === "player"
              ? { role: "user" as const, text: t.text }
              : {
                  role: "assistant" as const,
                  text: t.lines.map((l) => (l.speaker ? `${l.speaker}: ${l.text}` : l.text)).join("\n"),
                },
          ),
        );
        if (adv.status !== "active") {
          setEndState(adv.status);
        } else {
          // Offene Probe oder offenen Kampf nach dem Neuladen wieder anbieten.
          const last = adv.messages[adv.messages.length - 1];
          const open = last?.role === "assistant" ? parseMasterTurn(last.content) : null;
          if (open?.combat && dsaCharacterRef.current) {
            setPendingCombat(
              buildCombat(
                open.combat.enemyIds,
                dsaCharacterRef.current,
                lastPlayerText(restored),
              ),
            );
          } else if (open?.check) {
            setPendingCheck(open.check);
          }
        }
        if (restored.length > 0) scrollToEndPendingRef.current = true;
        setMode({ kind: "play" });
        confirmActiveSession?.(sidForLoad);
      } catch (e) {
        if (cancelled) return;
        console.error("dsa-llm load failed", e);
        const msg = e instanceof Error ? e.message : "Verbindung fehlgeschlagen.";
        setMode({ kind: "loadError", error: msg });
      }
    })();
    return () => {
      cancelled = true;
      // Abenteuer verlassen → Live-Session sauber beenden.
      chatLiveEnd(`dsa:${heroSlot}`);
    };
  }, [dsaAdventureOpen, authLoading, sidForLoad, heroSlot, expectsSignedInUser, loadAttempt]);

  // Die eigene Zeile rückt nach oben, Tjarks Antwort steht darunter. So liest
  // man immer von der richtigen Stelle weiter. Nach einem Kampf gibt es keine
  // eigene Zeile, dann rückt die Antwort selbst nach oben.
  useEffect(() => {
    if (!followRef.current) return;
    const box = scrollRef.current;
    const answered = turns[turns.length - 1]?.kind === "master";
    const own = turns.length - (answered ? 2 : 1);
    const at = turns[own]?.kind === "player" ? own : turns.length - 1;
    const row = box?.children[at];
    if (!box || !row) return;
    box.scrollTop += row.getBoundingClientRect().top - box.getBoundingClientRect().top - 8;
    if (answered) followRef.current = false;
  }, [turns]);

  // Ausnahme: beim erneuten Öffnen eines fortgeschrittenen Abenteuers
  // einmalig ans Ende springen.
  useEffect(() => {
    if (!scrollToEndPendingRef.current) return;
    const el = scrollRef.current;
    if (!el) return;
    scrollToEndPendingRef.current = false;
    requestAnimationFrame(() => {
      el.scrollTop = el.scrollHeight;
    });
  }, [turns, mode]);

  const handleServerReply = useCallback(
    (data: ServerReply) => {
      const newTag = data.imageTag || data.parsed.sceneTag || null;
      appendMaster(data.parsed, newTag);
      // LLM-Live-Mitschrift (Cheat »chatlivecheat«).
      const liveText = data.parsed.lines
        .map((l) => (l.speaker ? `${l.speaker}: ${l.text}` : l.text))
        .join("\n");
      chatLiveTrack(
        `dsa:${heroSlot}`,
        "dsa",
        `DSA · ${dsaCharacterRef.current?.name ?? "Abenteuer"}`,
      ).assistant(liveText);
      if (data.imageTag) setImageTag(data.imageTag);
      if (data.parsed.mood) setMood(data.parsed.mood);
      // Inventar-Update vom Meister auf den Helden spiegeln.
      // LE/AE-Stand des Meisters übernehmen ([LE: ±N] / [AE: ±N]).
      if (dsaCharacterRef.current && typeof data.heroLe === "number") {
        const cur = dsaCharacterRef.current;
        const nextAe = typeof data.heroAe === "number" ? data.heroAe : cur.ae;
        // AsP-Maximum nie unter den aktuellen Wert fallen lassen: Sonst wird
        // ein reduzierter AsP-Stand beim nächsten Abenteuer fälschlich als
        // „voll" behandelt und das Maximum schrumpft dauerhaft.
        const nextAeMax =
          cur.ae === null
            ? cur.aeMax
            : Math.max(
                typeof data.heroAeMax === "number" ? data.heroAeMax : 0,
                cur.aeMax ?? 0,
                nextAe ?? 0,
              );
        const wounds = data.heroWounds ?? cur.wounds ?? 0;
        if (cur.le !== data.heroLe || (cur.wounds ?? 0) !== wounds || cur.ae !== nextAe || cur.aeMax !== nextAeMax) {
          const next = { ...cur, le: data.heroLe, wounds, ae: nextAe, aeMax: nextAeMax };
          // Gleich merken: Die Ausrüstung unten baut auf diesem Stand auf.
          dsaCharacterRef.current = next;
          setDsaCharacter(next);
        }
      }
      setPendingCheck(data.status === "active" && !data.parsed.combat ? data.parsed.check ?? null : null);
      if ((data.gear || data.memory) && updateHero && dsaCharacterRef.current) {
        const cur = upgradeToHero(dsaCharacterRef.current as DsaHero);
        if (cur) {
          updateHero({
            ...cur,
            gear: data.gear ?? cur.gear,
            memory: data.memory ?? cur.memory,
          });
        }
      }
      if (data.parsed.combat && dsaCharacterRef.current) {
        const next = buildCombat(
          data.parsed.combat.enemyIds,
          dsaCharacterRef.current,
          lastPlayerText(turnsRef.current),
        );
        if (next) {
          // Erst eine Zwischenstufe — Spieler bestätigt mit "Waffen ziehen!".
          setPendingCombat(next);
          return;
        }
      }
      if (data.status !== "active") {
        setEndState(data.status);
        if (typeof data.apAwarded === "number" && data.apAwarded > 0) {
          setEndAp({ value: data.apAwarded, reason: data.apReason ?? "" });
          creditHeroAp?.(data.apAwarded, data.apReason ?? "", data.status === "victory");
        }
      }
    },
    [appendMaster, setMood, creditHeroAp, updateHero, heroSlot],
  );

  // Mood-Pool aktivieren, solange die Tafelrunde offen ist. Beim Schließen
  // übernimmt die GameShell-Bridge wieder (-> dsaTavern).
  useEffect(() => {
    if (!dsaAdventureOpen) return;
    setMoodPool("intro");
    return () => {
      setMoodPool(null);
    };
  }, [dsaAdventureOpen, setMoodPool]);

  async function handlePickSetting(settingId: DsaSettingId, level: FightLevel, wishBrief?: string) {
    if (!dsaCharacter || busy) return;
    // Zwischen Abenteuern wird stets vollständig geheilt (LE/AsP auf Maximum).
    const healed = {
      ...dsaCharacter,
      le: dsaCharacter.leMax,
      wounds: 0,
      ae:
        dsaCharacter.ae === null
          ? null
          : Math.max(dsaCharacter.ae, dsaCharacter.aeMax ?? dsaCharacter.ae),
      // Gilt für alle Kämpfe dieses Abenteuers und wandert mit dem Helden mit.
      fightLevel: level,
    };
    if (levelOf(dsaCharacter) !== level || healed.le !== dsaCharacter.le || !!dsaCharacter.wounds || healed.ae !== dsaCharacter.ae) {
      setDsaCharacter(healed);
    }
    setBusy(true);
    setError(null);
    setMode({ kind: "loading" });
    try {
      const startedSid = getDsaSessionId();
      const r = await authedPost(
        {
          action: "start",
          setting: settingId,
          heroSlot,
          character: healed,
          lang: getLang(),
          sheet: sheetOf(healed),
          ...(wishBrief ? { wishBrief } : {}),
        },
        startedSid,
        expectsSignedInUser,
        runtimeMode,
      );
      if (!r.ok) {
        const j = await r.json().catch(() => ({ error: "Fehler." }));
        setError(j.error || "Fehler beim Start.");
        setMode({ kind: "picker" });
        return;
      }
      const data = (await r.json()) as ServerReply;
      setTurns([]);
      setSettingId(settingId);
      setAdvLang(storedLang(data));
      setMode({ kind: "play" });
      // SID gegen Cloud-Hydration sperren: ein verspätet eintreffender
      // `cloudFetchActiveSessionId`-Aufruf darf die SID nicht rotieren,
      // sonst landet der Spieler nach dem Start wieder im Picker.
      confirmActiveSession?.(startedSid);
      handleServerReply(data);
    } catch (e) {
      console.error("dsa-llm start failed", e);
      setMode({ kind: "picker" });
      setError(e instanceof Error ? e.message : "Verbindung fehlgeschlagen.");
    } finally {
      setBusy(false);
    }
  }

  const handleSend = useCallback(async (opts?: { outtime?: boolean; override?: string }) => {
    const raw = (opts?.override ?? composerText).trim();
    if (!raw || busy || endState) return;
    const spoken = opts?.outtime && !/^outtime[:\s]/i.test(raw) ? `Outtime: ${raw}` : raw;
    // Gesammelte Heldenbogen-Änderungen mitschicken (kostet keine eigene Wende).
    const notes = opts?.outtime ? "" : drainMasterNotes();
    const text = (notes ? `${notes}\n${spoken}` : spoken).slice(0, 500);
    followRef.current = true;
    const failed = (message: string, again: boolean) => {
      setError(message);
      // Eingabe, Wurf und Bogen-Notizen aufheben, damit nichts verloren geht.
      requeueMasterNotes(notes);
      if (!opts?.override) setComposerText(raw);
      setTurns((t) => t.filter((x) => x.id !== myId));
      if (again || opts?.override) setRetry({ kind: "say", ...opts });
    };
    if (!opts?.override) setComposerText("");
    setBusy(true);
    setError(null);
    setRetry(null);
    const myId = nextId();
    setTurns((t) => [...t, { id: myId, kind: "player", text }]);
    // LLM-Live-Mitschrift (Cheat »chatlivecheat«).
    chatLiveTrack(`dsa:${heroSlot}`, "dsa", `DSA · ${dsaCharacter?.name ?? "Abenteuer"}`).user(text);
    try {
      const r = await authedPost({ action: "say", text, heroSlot, sheet: sheetOf(dsaCharacterRef.current) }, getDsaSessionId(), expectsSignedInUser, runtimeMode);
      if (!r.ok) {
        const j = await r.json().catch(() => ({ error: "Fehler." }));
        failed(j.error || "Tjark schweigt.", r.status === 429 || r.status >= 500);
        return;
      }
      const data = (await r.json()) as ServerReply;
      handleServerReply(data);
    } catch (e) {
      console.error("dsa-llm say failed", e);
      failed("Die Verbindung zu Tjark ist abgerissen.", true);
    } finally {
      setBusy(false);
    }
  }, [composerText, busy, endState, nextId, handleServerReply, heroSlot, getDsaSessionId, expectsSignedInUser, runtimeMode]);

  const { sfxVolume } = useSettings();

  function heroTaw(talentId: string): number {
    const ch = dsaCharacter as unknown as { talents?: Record<string, number>; classId: string } | null;
    const table = ch?.talents ?? (ch ? defaultTalents(ch.classId) : {});
    const v = table[talentId];
    return typeof v === "number" ? v : 0;
  }

  /** Eine gereizte Schwäche wird gegen den eigenen Wert des Helden gewürfelt. */
  const heroCheck = pendingCheck?.flawId
    ? { ...pendingCheck, flawValue: flawValue(dsaCharacter?.flawValues, pendingCheck.flawId) }
    : pendingCheck;

  function handleRollCheck() {
    if (!heroCheck || !pendingCheck || !dsaCharacter) return;
    if (sfxVolume > 0) playDiceRoll(0.6 * sfxVolume);
    const taw = pendingCheck.talentId ? heroTaw(pendingCheck.talentId) : 0;
    const line = rollCheck(
      fairCheck(heroCheck, taw),
      dsaCharacter.attrs as Record<string, number>,
      taw,
      undefined,
      advLang,
    );
    setPendingCheck(null);
    void handleSend({ override: line });
  }

  function handleGiveIn() {
    if (!pendingCheck) return;
    setPendingCheck(null);
    void handleSend({ override: giveIn(pendingCheck, advLang) });
  }

  /** Tjark beurteilt eine eigene Idee im Kampf. null = nicht erreichbar, dann gilt die Wortliste. */
  async function askIdea(text: string, foe: string): Promise<IdeaAnswer | null> {
    const stop = new Promise<null>((done) => setTimeout(() => done(null), 9000));
    const ask = async () => {
      const r = await authedPost(
        { action: "combat_idea", heroSlot, text, foe, place: imageTag },
        getDsaSessionId(),
        expectsSignedInUser,
        runtimeMode,
      );
      if (!r.ok) return null;
      const { idea } = (await r.json()) as { idea?: unknown };
      return idea ? readIdea(idea, text, (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : ""), advLang) : null;
    };
    return Promise.race([ask().catch(() => null), stop]);
  }

  async function handleCombatDone(res: BattleOutcome) {
    if (!combat || !dsaCharacter) return;
    let nextChar: typeof dsaCharacter = { ...dsaCharacter, wounds: res.wounds };
    if (dsaCharacter.ae !== null && typeof res.heroAe === "number") {
      const aeMax = Math.max(dsaCharacter.ae, dsaCharacter.aeMax ?? dsaCharacter.ae);
      nextChar.aeMax = aeMax;
      nextChar.ae = Math.max(0, Math.min(aeMax, res.heroAe));
    }
    if (res.outcome === "victory" || res.outcome === "aborted") {
      nextChar.le = Math.max(1, res.heroLe);
    } else {
      nextChar.le = Math.max(1, Math.floor(dsaCharacter.leMax / 2));
      if (res.consequenceKind === "wound" && res.attrLowered) {
        const cur = dsaCharacter.attrs[res.attrLowered] ?? 11;
        nextChar = {
          ...nextChar,
          attrs: { ...dsaCharacter.attrs, [res.attrLowered]: Math.max(1, cur - 1) },
        };
      }
    }
    // Getrunkene Heiltränke sind weg.
    const full = res.potionsUsed > 0 ? upgradeToHero(nextChar as DsaHero) : null;
    if (full?.gear && updateHero) {
      const next = { ...full, aeMax: nextChar.aeMax, gear: drinkFrom(full.gear, res.potionsUsed) };
      nextChar = next;
      updateHero(next);
    } else setDsaCharacter(nextChar);
    dsaCharacterRef.current = nextChar;
    setCombat(null);
    await sendCombatResult({
      outcome: res.outcome,
      consequenceKind: res.consequenceKind,
      heroLe: nextChar.le,
      heroLeMax: nextChar.leMax,
      heroWounds: res.wounds,
      deeds: res.deeds,
      heroAe: nextChar.ae,
      heroAeMax: nextChar.aeMax,
      fallen: res.fallen,
      beaten: res.beaten,
      escaped: res.escaped,
      rounds: res.rounds,
      potionsUsed: res.potionsUsed,
      attrLowered: res.attrLowered,
    });
  }

  async function sendCombatResult(body: Record<string, unknown>) {
    followRef.current = true;
    setBusy(true);
    setError(null);
    setRetry(null);
    try {
      const r = await authedPost(
        { action: "combat_result", heroSlot, sheet: sheetOf(dsaCharacterRef.current), ...body },
        getDsaSessionId(),
        expectsSignedInUser,
        runtimeMode,
      );
      if (!r.ok) {
        const j = await r.json().catch(() => ({ error: "Fehler." }));
        setError(j.error || "Tjark schweigt.");
        setRetry({ kind: "combat", body });
        return;
      }
      handleServerReply((await r.json()) as ServerReply);
    } catch (e) {
      console.error("dsa-llm combat_result failed", e);
      setError("Die Verbindung zu Tjark ist abgerissen.");
      setRetry({ kind: "combat", body });
    } finally {
      setBusy(false);
    }
  }

  function handleRetry() {
    if (!retry) return;
    if (retry.kind === "combat") void sendCombatResult(retry.body);
    else void handleSend({ outtime: retry.outtime, override: retry.override });
  }

  /** Bricht das Abenteuer ab; der Schlussbildschirm bietet „Weiterspielen“ an. */
  async function handleEndAdventure() {
    setAskEnd(false);
    setBusy(true);
    setError(null);
    try {
      const r = await authedPost({ action: "abort", heroSlot }, getDsaSessionId(), expectsSignedInUser, runtimeMode);
      if (!r.ok) throw new Error(`abort ${r.status}`);
      setEndAp(null);
      setEndState("aborted");
    } catch (e) {
      console.error("dsa-llm abort failed", e);
      setError("Das Abenteuer konnte nicht beendet werden. Versuch es gleich noch einmal.");
    } finally {
      setBusy(false);
    }
  }

  function startPhrase(phrase: string) {
    setComposerText((t) => (t.trim() ? `${t.trimEnd()} ${phrase}` : phrase).slice(0, 500));
    requestAnimationFrame(() => {
      const el = composerRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    });
  }

  async function handleAbortAndPickNew() {
    setBusy(true);
    try {
      await authedPost({ action: "abort", heroSlot }, getDsaSessionId(), expectsSignedInUser, runtimeMode);
    } catch {
      /* ignore */
    }
    setTurns([]);
    setEndState(null);
    setEndAp(null);
    setPendingCheck(null);
    setPendingCombat(null);
    setRetry(null);
    setError(null);
    setImageTag("forest_path");
    setBusy(false);
    setMode({ kind: "picker" });
  }

  async function handleResume() {
    setBusy(true);
    try {
      await authedPost({ action: "resume", heroSlot }, getDsaSessionId(), expectsSignedInUser, runtimeMode);
      setEndState(null);
      setEndAp(null);
    } catch (e) {
      console.error("dsa-llm resume failed", e);
      setError(e instanceof Error ? e.message : "Konnte nicht fortsetzen.");
    } finally {
      setBusy(false);
    }
  }

  function handleStandUp() {
    closeDsaAdventure();
  }

  const imgSrc = useMemo(
    () => resolveSceneImage(imageTag),
    [imageTag],
  );

  // Beim Szenenwechsel oder Schließen automatisch Zoom zurücksetzen.
  useEffect(() => {
    setImageZoomed(false);
  }, [imageTag, dsaAdventureOpen]);

  // Escape schließt den Zoom.
  useEffect(() => {
    if (!imageZoomed) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.stopPropagation();
        setImageZoomed(false);
      }
    }
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [imageZoomed]);

  if (!dsaAdventureOpen) return null;
  if (!dsaCharacter) {
    closeDsaAdventure();
    return null;
  }

  // ──────────────────────────────────────────────────────────────
  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center overflow-y-auto bg-black/85 p-2 sm:p-6 phone:p-1">
      <div className="dsa-adventure-shell relative my-auto w-full max-w-5xl overflow-hidden rounded-md shadow-2xl flex flex-col max-h-[calc(100dvh-1rem)] sm:max-h-[calc(100dvh-3rem)] phone:max-h-full">
        <CloseButton onClick={handleStandUp} />

        {/* Header */}
        <div className="dsa-adventure-header shrink-0 px-4 sm:px-6 pt-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs uppercase tracking-[0.3em] opacity-70">
                {t("Tjark erzählt")}
              </div>
              <h2 className="font-serif text-xl sm:text-2xl mt-1 truncate">
                {dsaCharacter.name} · {t(dsaCharacter.className)}
              </h2>
            </div>
            <div className="flex shrink-0 items-center gap-2 mr-10">
              <DsaModelBadge />
              <button
                type="button"
                onClick={toggleFullscreen}
                title={isFullscreen ? t("Vollbild verlassen") : t("Vollbild")}
                aria-label={isFullscreen ? t("Vollbild verlassen") : t("Vollbild aktivieren")}
                className="hidden sm:inline-flex items-center justify-center rounded border-2 border-[#3a2c1a] bg-[#fbf2d8] px-2 py-1.5 text-[#2a1f10] hover:bg-[#f1d99a]"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-3.5 w-3.5" strokeWidth={2.5} />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" strokeWidth={2.5} />
                )}
              </button>
              <button
                type="button"
                onClick={toggleDsaSheet}
                title={t("Charakterbogen (C)")}
                className={
                  "inline-flex items-center gap-1.5 rounded border-2 px-2.5 py-1.5 text-xs font-bold uppercase tracking-wider transition-all " +
                  (dsaSheetOpen
                    ? "border-[#3a2c1a] bg-[#3a2c1a] text-[#f1e6c8]"
                    : "border-[#3a2c1a] bg-[#fbf2d8] text-[#2a1f10] hover:bg-[#f1d99a]")
                }
              >
                <ScrollText className="h-3.5 w-3.5" strokeWidth={2.5} />
                <span>{t("Bogen")}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Body */}
        {mode.kind === "loading" && (
          <div className="flex-1 flex items-center justify-center py-16 text-[#2a1f10]">
            <Loader2 className="h-6 w-6 animate-spin" />
            <span className="ml-3 font-serif text-lg">{t("Tjark blättert in seinen Notizen …")}</span>
          </div>
        )}

        {mode.kind === "picker" && (
          <SettingPicker
            error={error}
            busy={busy}
            startLevel={levelOf(dsaCharacter)}
            onPick={handlePickSetting}
            onStandUp={handleStandUp}
          />
        )}

        {mode.kind === "loadError" && (
          <div className="flex-1 px-6 py-16 text-center text-[#2a1f10]">
            <p className="font-serif text-lg">{t("Tjark findet seine Notizen gerade nicht.")}</p>
            <p className="mt-1 text-sm">{t(mode.error)}</p>
            <button
              type="button"
              onClick={() => setLoadAttempt((n) => n + 1)}
              className="mt-5 inline-flex min-h-11 items-center gap-2 rounded border-2 border-[#3a2c1a] bg-[#3a2c1a] px-4 text-xs font-bold uppercase tracking-wider text-[#f1e6c8] hover:bg-[#2a1f10]"
            >
              <RotateCcw className="h-4 w-4" strokeWidth={2.5} /> {t("Nochmal versuchen")}
            </button>
          </div>
        )}

        {mode.kind === "play" && (
          <>
            <HeroBar
              lang={advLang}
              character={dsaCharacter}
              onUse={busy || endState || pendingCombat || retry?.kind === "combat" ? undefined : startPhrase}
            />
            {imgSrc && (
              <figure className="shrink-0 m-0 px-3 sm:px-5 pt-3">
                <button
                  type="button"
                  onClick={() => setImageZoomed(true)}
                  title={t("Bild vergrößern")}
                  className="relative block w-full cursor-zoom-in focus:outline-none overflow-hidden rounded-sm"
                  style={{
                    WebkitMaskImage:
                      "radial-gradient(ellipse 72% 78% at 50% 50%, #000 58%, transparent 100%)",
                    maskImage:
                      "radial-gradient(ellipse 72% 78% at 50% 50%, #000 58%, transparent 100%)",
                  }}
                >
                  <img
                    src={imgSrc}
                    alt={t(sceneCaption(imageTag) ?? "Szene")}
                    loading="lazy"
                    className="w-full h-24 sm:h-40 object-cover sepia-[.25] saturate-[.85]"
                    style={{ objectPosition: `50% ${sceneFocus(imageTag)}%` }}
                  />
                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-0"
                    style={{ boxShadow: "inset 0 0 40px 12px rgba(120, 85, 40, 0.35)" }}
                  />
                </button>
                {sceneCaption(imageTag) && (
                  <figcaption className="mt-1 text-center font-serif italic text-xs sm:text-sm tracking-wide text-[#2a1f10]/70">
                    ❧ {t(sceneCaption(imageTag) ?? "")} ❧
                  </figcaption>
                )}
              </figure>
            )}

            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-3 text-[#2a1f10]"
            >
              {turns.map((t) =>
                t.kind === "master" ? (
                  <MasterTurn key={t.id} lines={t.lines} />
                ) : (
                  <PlayerTurn key={t.id} text={t.text} name={dsaCharacter.name} />
                ),
              )}
            </div>

            {/* Composer / End-State */}
            {endState ? (
              <EndBanner
                status={endState}
                turns={turns}
                character={dsaCharacter}
                settingId={settingId}
                ap={endAp}
                onNew={handleAbortAndPickNew}
                onStandUp={handleStandUp}
                onResume={endState === "aborted" ? handleResume : undefined}
                resuming={busy}
              />
            ) : (
              <div className="dsa-adventure-header shrink-0 border-t border-[#3a2c1a]/30 px-3 sm:px-4 py-3">
                {busy && (
                  <div className="mb-2 flex items-center gap-2 italic text-[#2a1f10]/70 font-serif">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {t("Tjark überlegt …")}
                  </div>
                )}
                {error && !busy && (
                  <div
                    role="alert"
                    className="mb-2 flex items-center justify-between gap-3 rounded border-2 border-red-900/40 bg-red-100/60 px-3 py-2 text-sm text-red-900"
                  >
                    <span>{t(error)}</span>
                    {retry && (
                      <button
                        type="button"
                        onClick={handleRetry}
                        className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded border-2 border-red-900/60 bg-[#fbf2d8] px-3 text-xs font-bold uppercase tracking-wider hover:bg-[#f1d99a]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" strokeWidth={2.5} /> {t("Nochmal")}
                      </button>
                    )}
                  </div>
                )}
                {pendingCheck && heroCheck && !pendingCombat && !busy && (
                  <div className="mb-3">
                    <CheckPrompt
                      check={heroCheck}
                      attrs={dsaCharacter.attrs as Record<string, number>}
                      taw={pendingCheck.talentId ? heroTaw(pendingCheck.talentId) : 0}
                      onRoll={handleRollCheck}
                      onGiveIn={handleGiveIn}
                    />
                  </div>
                )}
                {pendingCombat && !busy && (
                  <button
                    type="button"
                    onClick={() => {
                      setCombat(pendingCombat);
                      setPendingCombat(null);
                      // Während des interaktiven Kampfes auf Kampfmusik
                      // umschalten. Tjark setzt im Combat-Zug oft kein
                      // eigenes [MOOD: combat], also forcieren wir das
                      // hier; nach dem Kampf liefert der nächste Master-
                      // Zug ohnehin einen neuen Mood.
                      try { setMood("combat"); } catch { /* pool inaktiv */ }
                    }}
                    className="mb-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded border-2 border-[#6b1a0e] bg-[#6b1a0e] px-4 py-2.5 text-sm font-bold uppercase tracking-wider text-[#f1e6c8] hover:bg-[#4f1209]"
                  >
                    <Swords className="h-4 w-4" strokeWidth={2.5} />
                    {t("Die Waffen ziehen!")}
                  </button>
                )}
                <div className="flex items-end gap-2">
                  <textarea
                    ref={composerRef}
                    value={composerText}
                    onChange={(e) => setComposerText(e.target.value.slice(0, 500))}
                    onKeyDown={(e) => {
                      if (
                        e.key === "Enter" &&
                        !e.shiftKey &&
                        !e.nativeEvent.isComposing &&
                        !isCoarse &&
                        enterSubmits &&
                        !busy &&
                        !pendingCombat &&
                        composerText.trim()
                      ) {
                        e.preventDefault();
                        void handleSend();
                      }
                    }}
                    placeholder={
                      pendingCombat
                        ? t("Erst der Kampf …")
                        : t("Was tut {name}?", { vars: { name: dsaCharacter.name } })
                    }
                    rows={2}
                    disabled={busy || !!pendingCombat || retry?.kind === "combat"}
                    className="flex-1 resize-none rounded border-2 border-[#3a2c1a] bg-[#fbf2d8] px-3 py-2 font-sans text-base leading-relaxed text-[#2a1f10] placeholder:text-[#2a1f10]/40 focus:outline-none focus:ring-2 focus:ring-[#3a2c1a]/40 disabled:opacity-50"
                  />
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => void handleSend({ outtime: true })}
                      disabled={busy || !composerText.trim() || !!pendingCombat || retry?.kind === "combat"}
                      title={t("Als Outtime-Frage an Tjark (Regeln, Welt, Meta) schicken")}
                      className="inline-flex items-center justify-center gap-1.5 rounded border-2 border-[#3a2c1a] bg-[#fbf2d8] px-3 py-2 text-xs font-bold uppercase tracking-wider text-[#2a1f10] hover:bg-[#f1d99a] disabled:opacity-50"
                    >
                      {t("Outtime")}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSend()}
                      disabled={busy || !composerText.trim() || !!pendingCombat || retry?.kind === "combat"}
                      className="inline-flex items-center justify-center gap-1.5 rounded border-2 border-[#3a2c1a] bg-[#3a2c1a] px-3 py-2 text-xs font-bold uppercase tracking-wider text-[#f1e6c8] hover:bg-[#2a1f10] disabled:opacity-50"
                    >
                      <Send className="h-3.5 w-3.5" strokeWidth={2.5} />
                      {t("Sagen")}
                    </button>
                  </div>
                </div>
                {askEnd && (
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded border-2 border-[#3a2c1a]/50 bg-[#fbf2d8] px-3 py-2 text-sm text-[#2a1f10]">
                    <span className="font-serif">
                      {t("Abenteuer abbrechen? Dafür gibt es keine Abenteuerpunkte.")}
                    </span>
                    <span className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => void handleEndAdventure()}
                        className="min-h-11 rounded border-2 border-[#6b1a0e] bg-[#6b1a0e] px-3 text-xs font-bold uppercase tracking-wider text-[#f1e6c8]"
                      >
                        {t("Abbrechen")}
                      </button>
                      <button
                        type="button"
                        onClick={() => setAskEnd(false)}
                        className="min-h-11 rounded border-2 border-[#3a2c1a] px-3 text-xs font-bold uppercase tracking-wider"
                      >
                        {t("Weiterspielen")}
                      </button>
                    </span>
                  </div>
                )}
                <div className="mt-2 flex items-center justify-between gap-3 text-[11px] text-[#2a1f10]/80">
                  <span className="flex flex-wrap gap-x-4 gap-y-1">
                    <button
                      type="button"
                      onClick={handleStandUp}
                      title={t("Der Stand bleibt gespeichert")}
                      className="inline-flex items-center gap-1 py-1 hover:text-[#2a1f10]"
                    >
                      <LogOut className="h-3 w-3" /> {t("Vom Tisch aufstehen")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setAskEnd(true)}
                      disabled={busy}
                      className="inline-flex items-center gap-1 py-1 hover:text-[#2a1f10] disabled:opacity-50"
                    >
                      <Flag className="h-3 w-3" /> {t("Abenteuer beenden")}
                    </button>
                  </span>
                  {!isCoarse && (
                    <label className="hidden sm:inline-flex items-center gap-1.5 cursor-pointer select-none normal-case tracking-normal text-[11px] text-[#2a1f10]/70 hover:text-[#2a1f10]">
                      <input
                        type="checkbox"
                        checked={enterSubmits}
                        onChange={(e) => setEnterSubmits(e.target.checked)}
                        className="h-3 w-3 accent-[#3a2c1a]"
                      />
                      {t("Enter = Abschicken")}
                    </label>
                  )}
                  <span>{composerText.length}/500</span>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {combat && (
        <AdventureBattle
          heroes={combat.heroes}
          foes={combat.foes}
          intent={combat.intent}
          hero={combat.hero}
          sceneTag={imageTag}
          lang={advLang}
          askIdea={askIdea}
          onDone={(r) => void handleCombatDone(r)}
        />
      )}

      {imgSrc && imageZoomed && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/95 p-4 sm:p-8"
          onClick={() => setImageZoomed(false)}
        >
          <CloseButton
            onClick={() => setImageZoomed(false)}
            className="absolute top-3 left-3 z-10"
          />
          <img
            src={imgSrc}
            alt={t("Szene (vergrößert)")}
            className="max-h-full max-w-full object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}

// ──────────────────────────────────────────────────────────────
// Sub-Komponenten
// ──────────────────────────────────────────────────────────────

function MasterTurn({ lines }: { lines: SpokenLine[] }) {
  const t = useT();
  return (
    <div className="space-y-1.5">
      {lines.map((l, i) => (
        <div key={i} className="font-serif text-[15px] leading-relaxed">
          {(i === 0 || lines[i - 1].speaker !== l.speaker) && (
          <span
            className={
              "inline-block mr-2 text-[10px] font-bold uppercase tracking-widest align-middle px-1.5 py-0.5 rounded " +
              (l.speaker === "TJARK"
                ? "bg-[#3a2c1a] text-[#f1e6c8]"
                : l.speaker === "BREM"
                  ? "bg-[#6b3a2a] text-[#f1e6c8]"
                  : "bg-[#3a4a6a] text-[#f1e6c8]")
            }
          >
            {l.speaker === "TJARK"
              ? t("Tjark (Meister)")
              : l.speaker === "BREM"
                ? t("Brem (Streuner)")
                : t("Yelva (Elfe)")}
          </span>
          )}
          <span>{l.text}</span>
        </div>
      ))}
    </div>
  );
}

const levelOf = (c: import("@/game/types").DsaCharacterSummary | null | undefined): FightLevel => (c as DsaHero | null | undefined)?.fightLevel ?? "normal";

const FIGHT_LEVELS: { id: FightLevel; title: string; hint: string }[] = [
  { id: "leicht", title: "Leicht", hint: "Für entspannte Runden" },
  { id: "normal", title: "Normal", hint: "Ausgewogen" },
  { id: "schwer", title: "Schwer", hint: "Ihr müsst klug kämpfen" },
];

function SettingPicker({
  error,
  busy,
  startLevel,
  onPick,
  onStandUp,
}: {
  error: string | null | undefined;
  busy: boolean;
  startLevel: FightLevel;
  onPick: (id: DsaSettingId, level: FightLevel, wishBrief?: string) => void;
  onStandUp: () => void;
}) {
  const t = useT();
  const { user } = useAuth();
  const donation = useDonationStatus();
  const isDonor = !!user && donation.unlocked;
  const [level, setLevel] = useState<FightLevel>(startLevel);
  const [wishOpen, setWishOpen] = useState(false);
  const [wishText, setWishText] = useState("");
  const wishLen = wishText.trim().length;
  const wishValid = wishLen >= 10 && wishLen <= 600;
  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6">
      <div className="max-w-2xl mx-auto text-[#2a1f10]">
        <p className="font-serif text-[15px] leading-relaxed mb-1">
          <span className="inline-block mr-2 text-[10px] font-bold uppercase tracking-widest bg-[#3a2c1a] text-[#f1e6c8] px-1.5 py-0.5 rounded">
            Tjark
          </span>
          {t("Also gut. Brem (Streuner) schiebt die Würfel hin und her, Yelva (Elfe) poliert ihre Brille. Worauf hast du heute Lust?")}
        </p>
        <p id="dsa-fight-level" className="text-xs uppercase tracking-[0.3em] opacity-60 mt-6 mb-3">
          {t("Wie schwer sollen die Kämpfe sein?")}
        </p>
        <div role="radiogroup" aria-labelledby="dsa-fight-level" className="grid grid-cols-3 gap-2 sm:gap-3">
          {FIGHT_LEVELS.map((l) => (
            <button
              key={l.id}
              type="button"
              role="radio"
              aria-checked={level === l.id}
              disabled={busy}
              onClick={() => setLevel(l.id)}
              className={
                "min-h-11 rounded border-2 border-[#3a2c1a] px-2 py-2 text-center transition-all disabled:opacity-50 " +
                (level === l.id ? "bg-[#3a2c1a] text-[#f1e6c8]" : "bg-[#fbf2d8] hover:bg-[#f1d99a]")
              }
            >
              <span className="block font-serif text-base font-bold">{t(l.title)}</span>
              <span className="block text-xs leading-snug opacity-80">{t(l.hint)}</span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs opacity-70">{t("Gilt für das ganze Abenteuer.")}</p>
        <p className="text-xs uppercase tracking-[0.3em] opacity-60 mt-6 mb-3">
          {t("Welches Abenteuer?")}
        </p>
        {error && (
          <div className="mb-3 rounded border-2 border-red-900/40 bg-red-100/60 px-3 py-2 text-sm text-red-900">
            {t(error)}
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {DSA_SETTINGS.map((s) => {
            const locked = !!s.donorOnly && !isDonor;
            const Icon = s.donorOnly ? Sparkles : Dices;
            const handleClick = () => {
              if (locked) return;
              if (s.requiresWish) {
                setWishOpen(true);
                return;
              }
              onPick(s.id, level);
            };
            return (
              <button
                key={s.id}
                type="button"
                disabled={busy || locked}
                onClick={handleClick}
                title={
                  locked
                    ? user
                     ? t("Nur für Unterstützer:innen — bitte unterstütze das Projekt, um diese Abenteuerart freizuschalten.")
                      : t("Bitte melde dich an und unterstütze das Projekt, um diese Abenteuerart freizuschalten.")
                    : undefined
                }
                className={
                  "relative text-left rounded border-2 px-4 py-3 transition-all disabled:opacity-50 " +
                  (locked
                    ? "border-[#3a2c1a]/40 bg-[#fbf2d8]/60 cursor-not-allowed"
                    : s.donorOnly
                      ? "border-[#6b4a1a] bg-[#fbf2d8] hover:bg-[#f1d99a]"
                      : "border-[#3a2c1a] bg-[#fbf2d8] hover:bg-[#f1d99a]")
                }
              >
                <div className="flex items-center gap-2 mb-1">
                  <Icon className="h-4 w-4" strokeWidth={2.5} />
                  <h3 className="font-serif text-base font-bold">{t(s.title)}</h3>
                  {s.donorOnly && (
                    <span className="ml-auto inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest text-[#6b4a1a]">
                       {locked && <Lock className="h-3 w-3" />} {t("Unterstützer*in")}
                    </span>
                  )}
                </div>
                <p className="text-xs leading-snug opacity-80">{t(s.blurb)}</p>
              </button>
            );
          })}
        </div>
        {!isDonor && (
          <p className="mt-3 text-[11px] leading-snug text-[#2a1f10]/70">
            <Lock className="inline h-3 w-3 mr-1" />
            {user
              ? t("Sandbox- und Wunsch-Abenteuer sind Unterstützer:innen vorbehalten — unterstütze das Projekt einmalig, um sie freizuschalten.")
              : t("Sandbox- und Wunsch-Abenteuer sind Unterstützer:innen vorbehalten — melde dich an und unterstütze das Projekt, um sie freizuschalten.")}
          </p>
        )}
        {wishOpen && (
          <div className="mt-5 rounded border-2 border-[#6b4a1a] bg-[#fbf2d8] p-4">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="h-4 w-4" strokeWidth={2.5} />
              <h4 className="font-serif text-base font-bold">{t("Wunsch-Abenteuer")}</h4>
            </div>
            <p className="text-xs leading-snug opacity-80 mb-2">
              {t("Beschreibe in 1–3 Sätzen, was du erleben willst — Ort, Stimmung, Gegenspieler, Genre-Wink. Tjark prüft, ob es lore-treu umsetzbar ist, und passt notfalls behutsam an Aventurien an (andere Zeitalter ok, andere Welten/Genres nicht).")}
            </p>
            <textarea
              value={wishText}
              onChange={(e) => setWishText(e.target.value.slice(0, 600))}
              placeholder={t("z. B. Eine Reise zu einer verschollenen Echsenruine im südlichen Regengebirge, drückende Hitze, ein zwielichtiger Tulamide als Führer.")}
              rows={4}
              disabled={busy}
              className="w-full resize-none rounded border-2 border-[#3a2c1a] bg-[#f1e6c8] px-3 py-2 font-sans text-sm leading-relaxed text-[#2a1f10] placeholder:text-[#2a1f10]/40 focus:outline-none focus:ring-2 focus:ring-[#3a2c1a]/40 disabled:opacity-50"
            />
            <div className="mt-2 flex items-center justify-between text-[10px] uppercase tracking-wider text-[#2a1f10]/60">
              <button
                type="button"
                onClick={() => {
                  setWishOpen(false);
                  setWishText("");
                }}
                disabled={busy}
                className="hover:text-[#2a1f10]"
              >
                {t("Abbrechen")}
              </button>
              <span>{wishLen}/600</span>
            </div>
            <div className="mt-3 text-right">
              <button
                type="button"
                onClick={() => onPick("wish", level, wishText.trim())}
                disabled={busy || !wishValid}
                className="inline-flex items-center gap-1.5 rounded border-2 border-[#6b4a1a] bg-[#6b4a1a] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#f1e6c8] hover:bg-[#523713] disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" strokeWidth={2.5} />
                {t("Wunsch an Tjark schicken")}
              </button>
            </div>
          </div>
        )}
        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={onStandUp}
            disabled={busy}
            className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-[#2a1f10]/60 hover:text-[#2a1f10] disabled:opacity-50"
          >
            <LogOut className="h-3 w-3" /> {t("Doch nicht spielen")}
          </button>
        </div>
      </div>
    </div>
  );
}

function EndBanner({
  status,
  turns,
  character,
  settingId,
  ap,
  onNew,
  onStandUp,
  onResume,
  resuming,
}: {
  status: AdventureStatus;
  turns: Array<
    | { id: number; kind: "master"; lines: SpokenLine[]; sceneTag: string | null }
    | { id: number; kind: "player"; text: string }
  >;
  character: import("@/game/types").DsaCharacterSummary;
  settingId: DsaSettingId | null;
  ap: { value: number; reason: string } | null;
  onNew: () => void;
  onStandUp: () => void;
  onResume?: () => void;
  resuming?: boolean;
}) {
  const t = useT();
  const label =
    status === "victory"
      ? t("Sieg! Das Abenteuer ist zu Ende.")
      : status === "defeat"
        ? t("Niederlage. Dieses Abenteuer ist verloren.")
        : t("Abenteuer abgebrochen.");
  const newLabel = t("Neues Abenteuer wählen");

  const [downloading, setDownloading] = useState<"docx" | "pdf" | null>(null);
  const exportPayload = () => ({
    character,
    settingTitle: t((settingId && getSetting(settingId)?.title) || "Tafelrunde"),
    t,
    endingLabel: label,
    turns: turns.map((t): ExportTurn =>
      t.kind === "master"
        ? { kind: "master", lines: t.lines, sceneTag: t.sceneTag }
        : { kind: "player", text: t.text },
    ),
  });
  async function handleDownload(kind: "docx" | "pdf") {
    if (downloading) return;
    setDownloading(kind);
    try {
      if (kind === "docx") await exportAdventureAsDocx(exportPayload());
      else await exportAdventureAsPdf(exportPayload());
    } catch (e) {
      console.error("dsa export failed", e);
      alert(t("Download fehlgeschlagen."));
    } finally {
      setDownloading(null);
    }
  }

  return (
    <div className="dsa-adventure-header shrink-0 border-t border-[#3a2c1a]/30 px-4 py-4 text-[#2a1f10]">
      <p className="font-serif text-base mb-3">{label}</p>
      {ap && ap.value > 0 && (
        <div className="mb-3 rounded border-2 border-[#3a2c1a] bg-[#fbf2d8] px-3 py-2 text-sm">
          <div className="font-bold uppercase tracking-wider text-[11px] text-[#2a1f10]/70">
            {t("Abenteuerpunkte")}
          </div>
          <div className="font-serif text-lg leading-tight">
            {t("+{n} AP", { vars: { n: ap.value } })}{" "}
            <span className="text-xs opacity-70">{t("für {name}", { vars: { name: character.name } })}</span>
          </div>
          {ap.reason && (
            <div className="font-serif text-[13px] italic mt-1 opacity-80">
              „{ap.reason}"
            </div>
          )}
        </div>
      )}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="text-[10px] uppercase tracking-wider opacity-70 mr-1">
          {t("Abenteuer mitnehmen:")}
        </span>
        <button
          type="button"
          onClick={() => void handleDownload("docx")}
          disabled={!!downloading}
          title={t("Word/OpenOffice/LibreOffice (.docx)")}
          className="inline-flex items-center gap-1.5 rounded border-2 border-[#3a2c1a] bg-[#fbf2d8] px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#2a1f10] hover:bg-[#f1d99a] disabled:opacity-50"
        >
          {downloading === "docx" ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <FileDown className="h-3 w-3" strokeWidth={2.5} />
          )}
          {t("Word / OpenOffice")}
        </button>
        <button
          type="button"
          onClick={() => void handleDownload("pdf")}
          disabled={!!downloading}
          title="PDF"
          className="inline-flex items-center gap-1.5 rounded border-2 border-[#3a2c1a] bg-[#fbf2d8] px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#2a1f10] hover:bg-[#f1d99a] disabled:opacity-50"
        >
          {downloading === "pdf" ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <FileDown className="h-3 w-3" strokeWidth={2.5} />
          )}
          PDF
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {onResume && (
          <button
            type="button"
            onClick={onResume}
            disabled={resuming}
            className="inline-flex items-center gap-1.5 rounded border-2 border-[#3a2c1a] bg-[#2d5a3d] px-3 py-2 text-xs font-bold uppercase tracking-wider text-[#f1e6c8] hover:bg-[#1f4029] disabled:opacity-60"
          >
            {resuming ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Play className="h-3.5 w-3.5" strokeWidth={2.5} />
            )}
            {t("Weiterspielen")}
          </button>
        )}
        <button
          type="button"
          onClick={onNew}
          className="inline-flex items-center gap-1.5 rounded border-2 border-[#3a2c1a] bg-[#3a2c1a] px-3 py-2 text-xs font-bold uppercase tracking-wider text-[#f1e6c8] hover:bg-[#2a1f10]"
        >
          <Dices className="h-3.5 w-3.5" strokeWidth={2.5} />
          {newLabel}
        </button>
        <button
          type="button"
          onClick={onStandUp}
          className="inline-flex items-center gap-1.5 rounded border-2 border-[#3a2c1a] bg-[#fbf2d8] px-3 py-2 text-xs font-bold uppercase tracking-wider text-[#2a1f10] hover:bg-[#f1d99a]"
        >
          <LogOut className="h-3.5 w-3.5" strokeWidth={2.5} />
          {t("Vom Tisch aufstehen")}
        </button>
      </div>
    </div>
  );
}
