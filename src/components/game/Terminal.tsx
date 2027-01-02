import { authHeaders } from "@/lib/authHeaders";
import { useEffect, useRef, useState } from "react";
import { useGame } from "@/game/GameContext";
import { useSettings } from "@/audio/SettingsContext";
import { playBeep, playKeypress, playUnlock } from "@/audio/sfx";
import { inTunnel, NET_HOSTS, type NetHost } from "@/game/netHosts";
import type { StoryFlag } from "@/game/types";
import { applyVossbeckWeakCheat, applyEndeAkt1Cheat, applyPhoneBrokenCheat } from "@/game/cheats";
import { chatLiveTrack, toggleChatLive } from "@/dev/chatLive";
import {
  adventureCommand,
  adventureStart,
  newAdventureState,
  adventureComplete,
  type AdvState,
} from "@/game/adventureGame";
import {
  lottiCommand,
  lottiStart,
  newLottiState,
  lottiComplete,
  type LottiState,
} from "@/game/lottiProgram";
import { CloseButton } from "./CloseButton";
import { TerminalScreen } from "./TerminalScreen";
import { BlockfallOverlay } from "./BlockfallOverlay";
import { FastWebChatRoom } from "./fastweb/ChatRoom";
import { complete, completeTelnet, type CompleteResult } from "@/game/terminal/completion";
import {
  canonicalCommand,
  completableCommands,
  gameDay,
  helpLines,
  machineByTelnetHost,
  MACHINES,
  missingCommand,
  type MachineId,
} from "@/game/terminal/machines";
import { inboxLines, MAILBOX_LAYARD, mailLines } from "@/game/terminal/mail";
import {
  applyOsVersion,
  buildTree,
  formatLs,
  pathString,
  resolvePath,
  visibleChildren,
  type Line,
} from "@/game/terminal/terminalHelpers";
import { getLang, useT, useTypedInput } from "@/i18n";

function findHost(query: string): NetHost | null {
  const q = query.toLowerCase().trim();
  return NET_HOSTS.find((h) => h.host.toLowerCase() === q || h.ip === q) ?? null;
}

const TONES = {
  phosphor: {
    frame: "border-phosphor/50",
    rule: "border-phosphor/30",
    text: "text-phosphor phosphor-glow",
    input: "text-phosphor caret-phosphor placeholder:text-phosphor-dim/60",
  },
  sepia: {
    frame: "border-sepia/50",
    rule: "border-sepia/30",
    text: "text-sepia sepia-glow",
    input: "text-sepia caret-sepia placeholder:text-sepia-dim/60",
  },
  destructive: {
    frame: "border-destructive/60",
    rule: "border-destructive/40",
    text: "text-destructive",
    input: "text-destructive caret-destructive placeholder:text-destructive/40",
  },
} as const;

/** Layards angefangener Dienstag. Bleibt, bis die Seite neu geladen wird. */
let savedAdventure: AdvState | null = null;

export function Terminal() {
  const t = useT();
  const typed = useTypedInput();
  const {
    terminalOpen,
    closeTerminal,
    inventory,
    flags,
    api,
    knowledge,
    terminalBodoMode,
    terminalMiraMode,
  } = useGame();
  const { sfxVolume } = useSettings();
  // Der Rechner, vor dem Layard sitzt. Alles, was sich je Rechner
  // unterscheidet, steht im Profil (machines.ts).
  const local = MACHINES[terminalMiraMode ? "mira" : terminalBodoMode ? "bodo" : "layard"];
  const [lines, setLines] = useState<Line[]>([]);
  const [input, setInput] = useState("");
  const [cwd, setCwd] = useState<string[]>([...local.homePath]);
  const [advState, setAdvState] = useState<AdvState | null>(null);
  const [lottiState, setLottiState] = useState<LottiState | null>(null);
  // ./blockfall.bin — ASCII-Blockfall, läuft als Vollbild-Sub-Modus im Terminal.
  const [blockfallOn, setBlockfallOn] = useState(false);
  // Simulierter IRC-Raum (Telnet auf chat.globalfuture.net).
  const [ircOn, setIrcOn] = useState(false);
  // auskunft.bin — amtliches Auskunftssystem. Läuft als Sub-Modus:
  // solange aktiv, geht jede Eingabe als Anfrage an die Verwaltung.
  const [auskunftOn, setAuskunftOn] = useState(false);
  const [auskunftBusy, setAuskunftBusy] = useState(false);
  // Index der "Anfrage wird bearbeitet …"-Zeile im Terminal-Output,
  // damit diese Zeile während der Wartezeit oben im sichtbaren Bereich bleibt.
  const [auskunftBusyIndex, setAuskunftBusyIndex] = useState<number | null>(null);
  // Wenn auskunft.bin wegen Dringlichkeit durchgestellt hat: Name der Stelle.
  const [auskunftStation, setAuskunftStation] = useState<string | null>(null);
  const auskunftHistoryRef = useRef<{ role: "user" | "assistant"; content: string }[]>([]);
  // Aktive Telnet-Sitzung (null = keine).
  const [telnetHost, setTelnetHost] = useState<string | null>(null);
  // Telnet wartet auf Passworteingabe für diesen Host.
  const [telnetAwaitPass, setTelnetAwaitPass] = useState<string | null>(null);
  // Führt Telnet auf einen Rechner mit eigenem Profil (bodo.e67), schalten
  // wir bis `exit` in den vollen Terminalmodus des Zielhosts um — gleiche
  // Befehle (`ls -a`, `cd`, `cat`, `tree`, …) wie am eigenen Rechner,
  // aber mit dem fremden Filesystem. `null` = keine vollwertige Remote-
  // Sitzung aktiv (Mini-Modus für alle anderen Hosts).
  const [remoteId, setRemoteId] = useState<MachineId | null>(null);
  // Cwd-Stack: pro Remote-Sitzung sichern wir den lokalen cwd, damit
  // `exit` ihn wiederherstellen kann.
  const savedCwdRef = useRef<string[] | null>(null);
  // Undokumentierter Cheat „cheat superuser" in Layards Terminal: solange
  // aktiv, überspringt `telnet` jede Passwortabfrage. Wird beim Schließen
  // des Terminals zurückgesetzt — kein dauerhafter Story-Flag.
  const [superuser, setSuperuser] = useState(false);
  // True während eine scriptgesteuerte Ausgabesequenz läuft (sysupdate, trouble net).
  const [scriptedRunning, setScriptedRunning] = useState(false);
  // Der Rechner, den Layard gerade bedient: In einer vollwertigen
  // Telnet-Sitzung ist das ein anderer als der, vor dem er sitzt.
  const machine = remoteId ? MACHINES[remoteId] : local;
  const remote = remoteId !== null;
  const tone = TONES[machine.tone];
  const hasFlag = (f: StoryFlag) => flags.has(f);
  const isUpdated = machine.updateFlag ? flags.has(machine.updateFlag) : false;
  const homeLabel = pathString(machine.homePath);
  const prompt = `${machine.user}@${
    remote ? (machine.telnet?.prompt ?? machine.host) : machine.host
  }:${pathString(cwd).replace(homeLabel, "~") || "/"}$`;
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastTabRef = useRef<{ input: string; matches: string[] } | null>(null);
  // Befehlsverlauf — je Rechner getrennt, dazu einer für Adventure und Lotti.
  const termHistoryRef = useRef<Record<MachineId, string[]>>({ layard: [], bodo: [], mira: [] });
  const advHistoryRef = useRef<string[]>([]);
  // Aktueller Verlaufs-Cursor (-1 = nicht im Verlauf, sonst Index von hinten).
  const historyCursorRef = useRef<number>(-1);
  // Eingabe, die der Nutzer gerade getippt hat, bevor er in den Verlauf gesprungen ist.
  const draftRef = useRef<string>("");

  useEffect(() => {
    if (terminalOpen) {
      // Beim Öffnen immer im lokalen Heimatverzeichnis starten — eine
      // evtl. noch hängende Remote-Sitzung wird hart zurückgesetzt.
      setRemoteId(null);
      savedCwdRef.current = null;
      setCwd([...local.homePath]);
      setTelnetHost(null);
      setTelnetAwaitPass(null);
      // Cheat-Status gilt nur innerhalb einer Sitzung.
      setSuperuser(false);
      // Auskunftsvorgang zurücksetzen.
      setAuskunftOn(false);
      setAuskunftBusy(false);
      auskunftHistoryRef.current = [];
      // Eine evtl. aktive Remote-Sitzung ist gerade beendet: Banner des
      // Rechners, vor dem man sitzt.
      setLines(local.banner(hasFlag));
      setTimeout(() => inputRef.current?.focus(), 50);
    }
    // Der Rechner wechselt nie bei offenem Terminal; Banner einmal je Öffnen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [terminalOpen]);

  useEffect(() => {
    if (!scrollRef.current) return;
    // Während auskunft auf eine LLM-Antwort wartet, soll die
    // "Anfrage wird bearbeitet …"-Zeile oben im sichtbaren Bereich
    // bleiben, statt bis ganz nach unten zu springen.
    if (auskunftBusy && auskunftBusyIndex !== null) {
      const busyEl = scrollRef.current.children[auskunftBusyIndex] as HTMLElement | undefined;
      if (busyEl) {
        scrollRef.current.scrollTop = Math.max(0, busyEl.offsetTop - 8);
        return;
      }
    }
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [lines, auskunftBusy, auskunftBusyIndex]);

  if (!terminalOpen) return null;

  // Spielt eine scriptgesteuerte Sequenz ab: hängt Zeilen mit gestaffelten
  // Verzögerungen an, deaktiviert die Eingabe und ruft am Ende `done` auf.
  const runScriptedSequence = (
    steps: { text: string; delayMs: number; kind?: Line["kind"]; beep?: boolean }[],
    done?: () => void,
  ) => {
    setScriptedRunning(true);
    let acc = 0;
    for (const step of steps) {
      acc += Math.max(0, step.delayMs);
      setTimeout(() => {
        if (step.beep) playBeep(0.25 * sfxVolume);
        setLines((prev) => [...prev, { text: step.text, kind: step.kind ?? "out" }]);
      }, acc);
    }
    setTimeout(() => {
      setLines((prev) => [...prev, { text: "", kind: "out" }]);
      setScriptedRunning(false);
      done?.();
      setTimeout(() => inputRef.current?.focus(), 30);
    }, acc + 60);
  };

  // Eingabe erledigt: in den Verlauf dieses Rechners, Eingabefeld leeren.
  const remember = (raw: string) => {
    const h = termHistoryRef.current[machine.id];
    if (h[h.length - 1] !== raw) h.push(raw);
    historyCursorRef.current = -1;
    draftRef.current = "";
    setInput("");
  };

  // Anmeldung gelungen: Chatraum, vollwertiger Rechner oder einfacher Host.
  const openSession = (host: NetHost, out: Line[]) => {
    out.push(...(host.motd ?? []).map((t): Line => ({ text: t, kind: "out" })));
    const target = machineByTelnetHost(host.host);
    if (host.chatRoom) {
      out.push({ text: ">> Mit /quit (oben rechts) verlässt du den Kanal.", kind: "system" });
      setIrcOn(true);
    } else if (target && target.id !== local.id) {
      savedCwdRef.current = cwd;
      setRemoteId(target.id);
      setCwd([...target.homePath]);
    } else {
      setTelnetHost(host.host);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (scriptedRunning) return;
    const raw = input.trim();
    if (!raw) return;

    // ── Undokumentierter Cheat »chatlivecheat« ────────────
    // Öffnet/schließt den LLM-Live-Monitor (bis zu 4 Sessions:
    // NPC-Dialoge, FastWeb, Auskunft, DSA). Funktioniert in jeder
    // Konsolen-Sitzung — lokal, an Bodos Maschine oder remote.
    if (raw.toLowerCase() === "chatlivecheat") {
      playBeep(0.5 * sfxVolume);
      toggleChatLive();
      setLines((prev) => [
        ...prev,
        { text: `layard@centralos:~$ ${raw}`, kind: "in" },
        { text: ">> [DEBUG] LLM-Live-Monitor umgeschaltet.", kind: "system" },
        { text: "", kind: "out" },
      ]);
      setInput("");
      return;
    }

    // ── Undokumentierter Cheat »cheat superuser« ──────────
    // Nur in Layards eigenem Terminal (nicht an Bodos Maschine, nicht in
    // einer aktiven Remote-Sitzung). Aktiviert einen Modus, in dem
    // `telnet <host>` jede Passwortabfrage überspringt.
    if (raw.toLowerCase() === "cheat superuser") {
      if (machine.id === "layard") {
        playBeep(0.5 * sfxVolume);
        setSuperuser(true);
        setLines((prev) => [
          ...prev,
          { text: `layard@centralos:~$ ${raw}`, kind: "in" },
          { text: ">> [DEBUG] superuser-mode aktiviert.", kind: "system" },
          { text: ">> telnet umgeht ab jetzt jede Authentifizierung.", kind: "out" },
          { text: "", kind: "out" },
        ]);
        setInput("");
        return;
      }
      // Sonst durchfallen lassen — wird unten als unbekannter Befehl behandelt.
    }

    // ── Undokumentierter Cheat »vossbeckweak« ─────────────
    // Springt direkt an die Stelle nach dem gewonnenen Bürokratie-
    // Endduell: alle Pflicht-Flags gesetzt, optionale offen, Layard
    // steht danach an der Quadrantenschleuse.
    if (raw.toLowerCase() === "vossbeckweak") {
      if (machine.id === "layard") {
        playBeep(0.5 * sfxVolume);
        setLines((prev) => [
          ...prev,
          { text: `layard@centralos:~$ ${raw}`, kind: "in" },
          { text: ">> [DEBUG] Vorgangsstand wird geladen …", kind: "system" },
          { text: ">> Vorsprache 17/V: bestanden. Tagescode hinterlegt.", kind: "out" },
          { text: "", kind: "out" },
        ]);
        setInput("");
        setTimeout(() => {
          applyVossbeckWeakCheat(api);
          closeTerminal();
        }, 400);
        return;
      }
    }

    // ── Undokumentierter Cheat »broken« ───────────────────
    // Springt direkt an die Stelle, an der Layards Apparat tot ist.
    if (raw.toLowerCase() === "broken") {
      if (machine.id === "layard") {
        playBeep(0.5 * sfxVolume);
        setLines((prev) => [
          ...prev,
          { text: `layard@centralos:~$ ${raw}`, kind: "in" },
          { text: ">> [DEBUG] Vorgangsstand wird geladen …", kind: "system" },
          { text: ">> Anschluss 2611: kein Amt. Störung nicht gemeldet.", kind: "out" },
          { text: "", kind: "out" },
        ]);
        setInput("");
        setTimeout(() => {
          applyPhoneBrokenCheat(api);
          closeTerminal();
        }, 400);
        return;
      }
    }

    // ── Undokumentierter Cheat »endeakt1« ─────────────────
    // Springt direkt hinter den Besuch bei Mikael Stegmann: er hat das
    // Protokoll nicht entgegengenommen. Pflicht-Flags gesetzt, optionale
    // offen. Layard steht auf Korridor 15 vor Zimmer 1534.
    if (raw.toLowerCase() === "endeakt1") {
      if (machine.id === "layard") {
        playBeep(0.5 * sfxVolume);
        setLines((prev) => [
          ...prev,
          { text: `layard@centralos:~$ ${raw}`, kind: "in" },
          { text: ">> [DEBUG] Vorgangsstand wird geladen …", kind: "system" },
          { text: ">> Gebäude E71 / 1534: Annahme verweigert.", kind: "out" },
          { text: "", kind: "out" },
        ]);
        setInput("");
        setTimeout(() => {
          applyEndeAkt1Cheat(api);
          closeTerminal();
        }, 400);
        return;
      }
    }

    // ── Sub-Modus: auskunft.bin läuft ──────────────────────
    if (auskunftOn) {
      if (auskunftBusy) return;
      const prompt = auskunftStation ? "amt>" : "auskunft>";
      const echo: Line = { text: `${prompt} ${input}`, kind: "in" };
      setInput("");
      const low = raw.toLowerCase();
      if (auskunftStation && (low === "zurück" || low === "zurueck" || low === "back")) {
        setAuskunftStation(null);
        auskunftHistoryRef.current = [];
        setLines((prev) => [
          ...prev,
          echo,
          { text: ">> Verbindung getrennt. Zurück bei auskunft.bin.", kind: "system" },
          { text: "", kind: "out" },
        ]);
        return;
      }
      if (low === "exit" || low === "quit" || low === "ende") {
        setAuskunftOn(false);
        setAuskunftBusyIndex(null);
        setAuskunftStation(null);
        auskunftHistoryRef.current = [];
        setLines((prev) => [
          ...prev,
          echo,
          { text: ">> Auskunftsvorgang beendet. Kein Aktenzeichen vergeben.", kind: "system" },
          { text: "", kind: "out" },
        ]);
        return;
      }
      playBeep(0.3 * sfxVolume);
      setAuskunftBusy(true);
      // "Anfrage wird bearbeitet …" wird an Index lines.length + 1 gehängt
      // (echo liegt davor auf lines.length).
      setAuskunftBusyIndex(lines.length + 1);
      setLines((prev) => [...prev, echo, { text: ">> Anfrage wird bearbeitet …", kind: "busy" }]);
      const history = auskunftHistoryRef.current.slice(-8);
      const live = chatLiveTrack(
        "auskunft",
        "auskunft",
        auskunftStation ? `auskunft.bin · ${auskunftStation}` : "auskunft.bin",
      );
      live.user(raw);
      void (async () => {
        try {
          const resp = await fetch("/api/public/auskunft", {
            method: "POST",
            headers: { "Content-Type": "application/json", ...(await authHeaders()) },
            body: JSON.stringify({
              question: raw,
              history,
              station: auskunftStation,
              lang: getLang(),
            }),
          });
          const data = (await resp.json()) as { answer?: string; error?: string };
          setAuskunftBusyIndex(null);
          if (!resp.ok || !data.answer) {
            setLines((prev) => [
              ...prev,
              {
                text: `>> AUSKUNFT NICHT MÖGLICH: ${data.error ?? "Dienst gestört."}`,
                kind: "system",
              },
              { text: "", kind: "out" },
            ]);
            return;
          }
          // Durchstell-Marker der LLM abfangen und in eine Amtswarnung wandeln.
          const transfer = data.answer.match(/^\s*\[(?:DURCHSTELLEN|TRANSFER):\s*(.+?)\s*\]\s*$/im);
          const answerText = transfer
            ? data.answer.replace(transfer[0], "").trimEnd()
            : data.answer;
          live.assistant(answerText);
          auskunftHistoryRef.current = [
            ...history,
            { role: "user" as const, content: raw },
            { role: "assistant" as const, content: answerText },
          ].slice(-8);
          const out: Line[] = answerText.split("\n").map((t) => ({ text: t, kind: "out" }) as Line);
          if (transfer && !auskunftStation) {
            const stelle = transfer[1].slice(0, 80);
            setAuskunftStation(stelle);
            auskunftHistoryRef.current = [];
            setLines((prev) => [
              ...prev,
              ...out,
              { text: "", kind: "out" },
              {
                text: `>> Achtung! auskunft.bin stellt jetzt durch zu ${stelle} — der Bürger hat ausdrücklich versichert, dass es dringend ist und das erforderliche Formblatt innerhalb einer angemessenen Frist nachreichen wird.`,
                kind: "system",
              },
              {
                text: ">> Verbindung wird aufgebaut … [ 'zurück' trennt die Leitung ]",
                kind: "system",
              },
              { text: "", kind: "out" },
            ]);
          } else {
            setLines((prev) => [...prev, ...out, { text: "", kind: "out" }]);
          }
        } catch {
          setAuskunftBusyIndex(null);
          live.note("Leitung gestört.");
          setLines((prev) => [
            ...prev,
            { text: ">> AUSKUNFT NICHT MÖGLICH: Leitung gestört.", kind: "system" },
            { text: "", kind: "out" },
          ]);
        } finally {
          setAuskunftBusy(false);
          setTimeout(() => inputRef.current?.focus(), 30);
        }
      })();
      return;
    }

    // ── Sub-Modus: adventure.bin läuft ─────────────────────
    // (siehe oben: Cheats werden vorher abgefangen)
    if (advState) {
      playBeep(0.3 * sfxVolume);
      const echo: Line = { text: `> ${input}`, kind: "in" };
      const result = adventureCommand(advState, typed.toGerman("eingabe", raw));
      const out: Line[] = result.out.map((t) => ({ text: t, kind: "out" }) as Line);
      setLines((prev) => [...prev, echo, ...out, { text: "", kind: "out" }]);
      // History des Adventures pflegen (keine direkten Duplikate hintereinander).
      const h = advHistoryRef.current;
      if (h[h.length - 1] !== raw) h.push(raw);
      historyCursorRef.current = -1;
      draftRef.current = "";
      if (result.quit) {
        savedAdventure = advState.finished ? null : advState;
        setAdvState(null);
      } else {
        // force re-render after mutation
        savedAdventure = { ...advState };
        setAdvState(savedAdventure);
      }
      setInput("");
      return;
    }

    // ── Sub-Modus: lotti läuft (Bodos Programm) ────────────
    if (lottiState) {
      playBeep(0.3 * sfxVolume);
      const echo: Line = { text: `lotti> ${input}`, kind: "in" };
      const result = lottiCommand(
        lottiState,
        // Der Wortlaut einer Notiz bleibt, wie er ist.
        /^(notiz|note)\b/i.test(raw) ? raw : typed.toGerman("befehl", raw),
      );
      const out: Line[] = result.out.map((t) => ({ text: t, kind: "out" }) as Line);
      setLines((prev) => [...prev, echo, ...out, { text: "", kind: "out" }]);
      const h = advHistoryRef.current;
      if (h[h.length - 1] !== raw) h.push(raw);
      historyCursorRef.current = -1;
      draftRef.current = "";
      if (result.quit) {
        setLottiState(null);
      } else {
        setLottiState({ ...lottiState });
      }
      setInput("");
      return;
    }

    // ── Sub-Modus: Telnet wartet auf Passwort ─────────────
    if (telnetAwaitPass) {
      const host = findHost(telnetAwaitPass);
      const echo: Line = { text: `Password: ${"*".repeat(input.length)}`, kind: "in" };
      const out: Line[] = [];
      const matches = (word: string) =>
        host?.passwordCaseInsensitive
          ? word.toLowerCase() === host.password?.toLowerCase()
          : word === host?.password;
      // Manche Passwörter verrät ein Gespräch. Dann gilt auch das übersetzte Wort.
      const passOk = !!host?.password && (matches(raw) || matches(typed.toGerman("passwort", raw)));
      if (passOk && host) {
        playUnlock(0.5 * sfxVolume);
        out.push({ text: ">> Authentifizierung erfolgreich.", kind: "system" });
        openSession(host, out);
        setTelnetAwaitPass(null);
      } else {
        playBeep(0.3 * sfxVolume);
        out.push({ text: ">> FEHLER: Passwort abgelehnt. Verbindung getrennt.", kind: "out" });
        if (host?.authHint) {
          out.push(...host.authHint.map((t) => ({ text: t, kind: "out" }) as Line));
          if (host.host === "leitstelle.e67") api.setFlag("knowsMiraNetAccess");
        }
        setTelnetAwaitPass(null);
      }
      setLines((prev) => [...prev, echo, ...out, { text: "", kind: "out" }]);
      setInput("");
      return;
    }

    // ── Sub-Modus: aktive Telnet-Sitzung ──────────────────
    if (telnetHost) {
      const host = findHost(telnetHost);
      const hostFiles: Record<string, string[]> = {
        ...(host?.files ?? {}),
        ...(host?.dynamicFiles?.((f) => flags.has(f)) ?? {}),
      };
      const tTokens = raw.split(/\s+/);
      const echo: Line = {
        text: `${host?.host ?? telnetHost}:~$ ${input}`,
        kind: "in",
      };
      const out: Line[] = [];
      const tHead = tTokens[0]?.toLowerCase() ?? "";
      const tArgs = tTokens.slice(1);
      if (tHead === "exit" || tHead === "logout" || tHead === "quit") {
        out.push({ text: ">> Verbindung geschlossen.", kind: "system" });
        setTelnetHost(null);
      } else if (tHead === "ls" || tHead === "dir") {
        const showAll = tArgs.includes("-a") || tArgs.includes("-la") || tArgs.includes("-al");
        const names = Object.keys(hostFiles)
          .filter((n) => showAll || !n.startsWith("."))
          .sort();
        if (!names.length) out.push({ text: "  (leer)", kind: "out" });
        else out.push(...names.map((n) => ({ text: `  ${n}`, kind: "out" }) as Line));
      } else if (tHead === "cat" || tHead === "more" || tHead === "type") {
        const fname = tArgs[0];
        const files = hostFiles;
        if (!fname) out.push({ text: "cat: Dateiname fehlt.", kind: "out" });
        else if (!files[fname]) out.push({ text: `cat: ${fname}: nicht gefunden.`, kind: "out" });
        else {
          out.push({ text: `── ${fname} ───────────────`, kind: "system" });
          out.push(...files[fname].map((t) => ({ text: t, kind: "out" }) as Line));
          out.push({ text: "── EOF ───────────────────", kind: "system" });
          if (telnetHost === "mira.zks" && fname === "manifest.txt")
            api.setFlag("readMiraManifest");
          if (telnetHost === "ennis.e67" && fname === ".versteckt_presse.txt")
            api.setFlag("gardenNote");
        }
      } else if (tHead === "whoami") {
        out.push({ text: host?.host.split(".")[0] ?? "guest", kind: "out" });
      } else if (tHead === "pwd") {
        const user = host?.host.split(".")[0] ?? "guest";
        out.push({ text: `/home/${user}`, kind: "out" });
      } else if (tHead === "help" || tHead === "hilfe" || tHead === "?") {
        out.push(
          { text: "Verfügbar in dieser Sitzung:", kind: "system" },
          { text: "  ls [-a]        — Verzeichnis anzeigen", kind: "out" },
          { text: "  cat <datei>    — Datei ausgeben", kind: "out" },
          { text: "  pwd            — aktuelles Verzeichnis", kind: "out" },
          { text: "  whoami         — eingeloggter Benutzer", kind: "out" },
          { text: "  exit           — Verbindung schließen", kind: "out" },
        );
      } else {
        out.push({ text: `${tHead}: Befehl in Sitzung nicht verfügbar.`, kind: "out" });
      }
      setLines((prev) => [...prev, echo, ...out, { text: "", kind: "out" }]);
      remember(raw);
      return;
    }

    const [first, ...args] = raw.split(/\s+/);
    const head = canonicalCommand(first);
    playBeep(0.4 * sfxVolume);
    const newLines: Line[] = [{ text: `${prompt} ${input}`, kind: "in" }];

    const missing = missingCommand(machine, head, hasFlag, remote);
    if (missing) {
      newLines.push({ text: missing, kind: "out" });
    } else if (head === "help") {
      newLines.push(...helpLines(machine, hasFlag, remote));
    } else if (head === "blockfall") {
      setBlockfallOn(true);
      newLines.push({ text: "blockfall.bin — 99 Stufen. Viel Erfolg.", kind: "system" });
    } else if (head === "adventure") {
      const fresh = (savedAdventure ??= newAdventureState());
      setAdvState(fresh);
      newLines.push(...adventureStart(fresh).map((t): Line => ({ text: t, kind: "out" })));
    } else if (head === "lotti") {
      const today = gameDay(hasFlag);
      const fresh = newLottiState(Number(today.date.slice(4, 6)), today.time.slice(0, 5));
      setLottiState(fresh);
      newLines.push(...lottiStart(fresh).map((t): Line => ({ text: t, kind: "out" })));
    } else if (head === "auskunft") {
      setAuskunftOn(true);
      auskunftHistoryRef.current = [];
      newLines.push(
        { text: "── AUSKUNFT.BIN v1.4 ─────────────────────────", kind: "system" },
        { text: "   Amtliches Auskunftssystem des Mandatsgebiets", kind: "system" },
        {
          text: `   Verwaltungsstand: ${gameDay(hasFlag).date.slice(4, 6)}.11.1997, 06:00 Uhr`,
          kind: "system",
        },
        { text: "", kind: "out" },
        { text: "Auskünfte sind unverbindlich. Rechtsansprüche", kind: "out" },
        { text: "entstehen ausschließlich aus dem Aktenvorgang.", kind: "out" },
        { text: "", kind: "out" },
        { text: "Stellen Sie Ihre Anfrage. 'exit' beendet den Vorgang.", kind: "system" },
        { text: "", kind: "out" },
      );
    } else if (head === "clear") {
      setLines([]);
      setInput("");
      return;
    } else if (head === "exit") {
      if (remote) {
        // Remote-Sitzung beenden: zurück an den eigenen Rechner.
        setLines((prev) => [
          ...prev,
          ...newLines,
          { text: `>> Verbindung zu ${machine.telnet?.host} geschlossen.`, kind: "system" },
          { text: "", kind: "out" },
        ]);
        setRemoteId(null);
        setCwd(savedCwdRef.current ?? [...local.homePath]);
        savedCwdRef.current = null;
        historyCursorRef.current = -1;
        setInput("");
        return;
      }
      closeTerminal();
      setInput("");
      return;
    } else if (head === "status") {
      newLines.push(...machine.status(hasFlag));
    } else if (head === "inbox" && machine.mailbox) {
      newLines.push(...inboxLines(machine.mailbox, hasFlag));
    } else if (head === "read" && machine.mailbox) {
      newLines.push(...mailLines(machine.mailbox, args[0] ?? "", hasFlag));
      if (
        machine.mailbox === MAILBOX_LAYARD &&
        (args[0] ?? "").padStart(3, "0") === "003" &&
        flags.has("calledForCode") &&
        !machine.mailbox.locked?.(hasFlag)
      ) {
        api.setFlag("readTagescodeMail");
      }
    } else if (head === "report") {
      if (args[0]?.toLowerCase() !== "exit") {
        newLines.push({
          text: "report: Argument fehlt. Versuchen Sie: report exit",
          kind: "out",
        });
      } else if (!flags.has("calledInsa2")) {
        newLines.push({
          text: "report: Keine Ausgangsmeldung erforderlich.",
          kind: "out",
        });
      } else if (
        flags.has("calledStegmann") &&
        flags.has("centralOsUpdated") &&
        flags.has("troubleReported") &&
        !flags.has("reportedExit")
      ) {
        playBeep(0.4 * sfxVolume);
        setTimeout(() => playUnlock(0.4 * sfxVolume), 360);
        newLines.push(
          { text: ">> AUSGANGSMELDUNG → LEITSTELLE28@ZENTRAL.NETZ", kind: "system" },
          { text: ">> Verbindung zu ROUTER567.ZENTRAL.NETZ … OK", kind: "out" },
          { text: ">> Übermittle Standardprotokoll …", kind: "out" },
          { text: ">> Bestätigungs-Token: AUSG-19971106-WORAG-OK", kind: "out" },
          { text: ">> Meldung zugestellt.", kind: "system" },
        );
        api.setFlag("reportedExit");
      } else if (flags.has("reportedExit")) {
        newLines.push(
          { text: ">> AUSGANGSMELDUNG → LEITSTELLE28@ZENTRAL.NETZ", kind: "system" },
          {
            text: ">> Bereits zugestellt. Bestätigungs-Token: AUSG-19971106-WORAG-OK",
            kind: "out",
          },
        );
      } else {
        playBeep(0.4 * sfxVolume);
        setTimeout(() => playBeep(0.3 * sfxVolume), 220);
        newLines.push(
          { text: ">> AUSGANGSMELDUNG → LEITSTELLE28@ZENTRAL.NETZ", kind: "system" },
          { text: ">> Verbindung zu ROUTER567.ZENTRAL.NETZ …", kind: "out" },
          { text: ">> ……………………………………………", kind: "out" },
          { text: ">> ERROR 4567: ZENTRAL.NETZ nicht erreichbar.", kind: "out" },
          { text: ">> Meldung NICHT zugestellt.", kind: "out" },
        );
      }
    } else if (head === "sysupdate") {
      if (machine.id === "bodo") {
        if (flags.has("centralOsUpdatedBodo")) {
          newLines.push({ text: "sysupdate: System ist bereits aktuell.", kind: "out" });
        } else {
          const fast = args.includes("--fast");
          const t = (ms: number) => (fast ? Math.max(40, Math.round(ms / 8)) : ms);
          setLines((prev) => [...prev, ...newLines]);
          runScriptedSequence(
            [
              {
                text: ">> sysupdate: Verbinde mit update.e67 …",
                delayMs: t(0),
                kind: "system",
                beep: true,
              },
              { text: ">> Suche Pakete für CentralOS v2.0 …", delayMs: t(380) },
              { text: ">> 6 Jahre an Patches gefunden. Konsolidiere …", delayMs: t(420) },
              { text: "   [██████████] 100%", delayMs: t(520), beep: true },
              { text: ">> Patch /usr/bin/centralos … OK", delayMs: t(360) },
              { text: ">> Migriere /etc/motd ……… OK", delayMs: t(280) },
              {
                text: ">> CentralOS v2.0 → v2.3.1   [OK]",
                delayMs: t(420),
                kind: "system",
                beep: true,
              },
              {
                text: ">> Hinweis: Diese Aktualisierung wurde an die Leitstelle gemeldet.",
                delayMs: t(320),
                kind: "system",
              },
            ],
            () => api.setFlag("centralOsUpdatedBodo"),
          );
          remember(raw);
          return;
        }
      } else if (!flags.has("calledStegmann")) {
        newLines.push({
          text: "sysupdate: Befehl nicht freigeschaltet. Voraussetzung: Anweisung der Zentral-IT.",
          kind: "out",
        });
      } else if (flags.has("centralOsUpdated")) {
        newLines.push({ text: "sysupdate: Bereits aktuell (CentralOS v2.3.1).", kind: "out" });
      } else {
        const fast = args.includes("--fast");
        const t = (ms: number) => (fast ? Math.max(40, Math.round(ms / 8)) : ms);
        setLines((prev) => [...prev, ...newLines]);
        runScriptedSequence(
          [
            {
              text: ">> sysupdate: Verbinde mit update.e67 …",
              delayMs: t(0),
              kind: "system",
              beep: true,
            },
            { text: ">> Authentifizierung … OK", delayMs: t(420) },
            { text: ">> Lade Manifest centralos-2.3.1.pkg …", delayMs: t(380) },
            { text: "   [████░░░░░░] 12%", delayMs: t(280) },
            { text: "   [██████░░░░] 47%", delayMs: t(360) },
            { text: "   [██████████] 100%", delayMs: t(400), beep: true },
            { text: ">> Verifiziere SHA … OK", delayMs: t(320) },
            { text: ">> Stoppe Dienste:", delayMs: t(260), kind: "system" },
            { text: "   carrier-daemon …………… OK", delayMs: t(220) },
            { text: "   inbox-relay …………………… OK", delayMs: t(200) },
            { text: "   gateway-watch ……………… OK", delayMs: t(220) },
            { text: ">> Patch /usr/bin/centralos … OK", delayMs: t(380) },
            { text: ">> Patch /usr/bin/report …… OK", delayMs: t(360) },
            { text: ">> Migriere /etc/motd ……… OK", delayMs: t(280) },
            { text: ">> Starte Dienste neu:", delayMs: t(260), kind: "system" },
            { text: "   carrier-daemon …………… OK", delayMs: t(220) },
            { text: "   inbox-relay …………………… OK", delayMs: t(200) },
            { text: "   gateway-watch ……………… OK", delayMs: t(220) },
            {
              text: ">> CentralOS v2.3 → v2.3.1   [OK]",
              delayMs: t(420),
              kind: "system",
              beep: true,
            },
            { text: ">> Bitte führen Sie nun »trouble net« aus.", delayMs: t(320), kind: "system" },
          ],
          () => api.setFlag("centralOsUpdated"),
        );
        // History pflegen, Eingabe leeren — Ausgabe läuft asynchron weiter.
        remember(raw);
        return;
      }
    } else if (head === "trouble") {
      const sub = (args[0] ?? "").toLowerCase();
      if (!flags.has("calledStegmann")) {
        newLines.push({
          text: "trouble: Befehl nicht freigeschaltet. Voraussetzung: Anweisung der Zentral-IT.",
          kind: "out",
        });
      } else if (sub !== "net") {
        newLines.push({
          text: "trouble: Argument fehlt oder unbekannt. Versuchen Sie: trouble net",
          kind: "out",
        });
      } else if (!flags.has("centralOsUpdated")) {
        newLines.push({
          text: "trouble: Update erforderlich. Bitte zuerst »sysupdate« ausführen.",
          kind: "out",
        });
      } else if (flags.has("troubleReported")) {
        newLines.push({
          text: "trouble: Ticket bereits offen (#E67-19971106-0042).",
          kind: "out",
        });
      } else {
        setLines((prev) => [...prev, ...newLines]);
        runScriptedSequence(
          [
            {
              text: ">> trouble: Automatische Problemermittlung gestartet …",
              delayMs: 0,
              kind: "system",
              beep: true,
            },
            { text: ">> Scanne lokales Segment E67 …………………… OK", delayMs: 520 },
            { text: ">> Scanne Gateway E67/E71 ……………………………… STÖRUNG", delayMs: 620 },
            { text: ">> Klassifizierung: ROUTING (Code 4567)", delayMs: 380 },
            { text: ">> Erzeuge Ticket #E67-19971106-0042 …… OK", delayMs: 460, beep: true },
            { text: ">> Übermittle an LEITSTELLE28@ZENTRAL.NETZ", delayMs: 380 },
            {
              text: ">> Ticket angenommen. Bearbeitungszeit: unbestimmt.",
              delayMs: 420,
              kind: "system",
            },
            { text: ">> Vielen Dank für Ihre Mitarbeit.", delayMs: 320 },
          ],
          () => api.setFlag("troubleReported"),
        );
        remember(raw);
        return;
      }
    } else if (head === "pwd") {
      newLines.push({ text: pathString(cwd), kind: "out" });
    } else if (head === "ls") {
      const showAll = args.some((x) => /^-\w*a/.test(x));
      const target = args.find((x) => !x.startsWith("-")) ?? "";
      const found = resolvePath(machine.root, target, cwd, machine.homePath);
      if (!found) {
        newLines.push({ text: `ls: ${target}: nicht gefunden.`, kind: "out" });
      } else if (found.node.type === "file") {
        const locked = found.node.requires && !flags.has(found.node.requires as StoryFlag);
        newLines.push(
          ...(locked
            ? [{ text: `ls: ${target}: nicht gefunden.`, kind: "out" } as Line]
            : formatLs([found.node])),
        );
      } else {
        newLines.push(
          { text: `Inhalt von ${pathString(found.parts)}:`, kind: "system" },
          ...formatLs(visibleChildren(found.node, showAll, hasFlag)),
        );
      }
    } else if (head === "cd") {
      const target = args[0] ?? "~";
      const found = resolvePath(machine.root, target, cwd, machine.homePath);
      if (found?.node.type === "dir") setCwd(found.parts);
      else newLines.push({ text: `cd: ${target}: Verzeichnis nicht gefunden.`, kind: "out" });
    } else if (head === "cat") {
      const target = args[0];
      if (!target) {
        newLines.push({ text: "cat: Dateiname fehlt.", kind: "out" });
      } else {
        const node = resolvePath(machine.root, target, cwd, machine.homePath)?.node;
        if (!node) {
          newLines.push({ text: `cat: ${target}: Datei nicht gefunden.`, kind: "out" });
        } else if (node.type === "dir") {
          newLines.push({ text: `cat: ${target}: ist ein Verzeichnis.`, kind: "out" });
        } else if (node.requires && !flags.has(node.requires as StoryFlag)) {
          newLines.push({ text: `cat: ${target}: Zugriff verweigert.`, kind: "out" });
        } else {
          newLines.push({ text: `── ${node.name} ───────────────────────`, kind: "system" });
          newLines.push(
            ...(node.intro
              ? [node.content[0], "", ...node.intro(hasFlag), ...node.content.slice(1)]
              : node.content
            ).map((t) => ({ text: applyOsVersion(t, isUpdated), kind: "out" }) as Line),
          );
          newLines.push({ text: "── EOF ──────────────────────────────", kind: "system" });
          // Mira-Manifest gelesen → Trust-Voraussetzung erfüllt.
          if (machine.id === "mira" && node.name === "manifest.txt") {
            api.setFlag("readMiraManifest");
          }
          if (machine.id === "mira" && node.name === ".papa_unfall.txt") {
            api.setFlag("readMiraPapa");
          }
        }
      }
    } else if (head === "tree") {
      const node = resolvePath(machine.root, "", cwd, machine.homePath)?.node ?? machine.root;
      newLines.push({ text: pathString(cwd), kind: "system" });
      newLines.push(...buildTree(node, hasFlag).map((t) => ({ text: t, kind: "out" }) as Line));
    } else if (head === "net") {
      newLines.push({ text: "BEKANNTE HOSTS — Sektornetz E67/E71:", kind: "system" });
      newLines.push(
        { text: "  IP                HOST                  BESCHREIBUNG", kind: "out" },
        { text: "  ──                ────                  ────────────", kind: "out" },
      );
      for (const h of NET_HOSTS.filter(
        (x) => (!x.when || x.when(hasFlag)) && (!x.unlisted || local.id === "mira"),
      )) {
        newLines.push({
          text: `  ${h.ip.padEnd(17)} ${h.host.padEnd(21)} ${h.desc}`,
          kind: "out",
        });
      }
      newLines.push({
        text: "TIPP: 'telnet <host>' — Verbindungsversuch.",
        kind: "system",
      });
    } else if (head === "telnet") {
      const target = args[0];
      if (!target) {
        newLines.push({ text: "telnet: Host fehlt. Beispiel: telnet philippe.e67", kind: "out" });
      } else {
        const host = findHost(target);
        // Miras Tunnel reicht durch das Hausnetz von E67, nicht weiter.
        const tunnel = local.id === "mira" && !!host && inTunnel(host);
        if (!host || (host.unlisted && local.id !== "mira")) {
          newLines.push({ text: `telnet: ${target}: Host nicht gefunden.`, kind: "out" });
        } else if (local.id === "mira" && !host.password && !tunnel) {
          newLines.push(
            { text: `Versuche ${host.host} (${host.ip})…`, kind: "out" },
            {
              text: ">> [root tunnel] Ende am gateway.e67. E71 ist ein anderes Netz.",
              kind: "system",
            },
          );
        } else if (tunnel && host.reply) {
          newLines.push(
            { text: `Versuche ${host.ip}…`, kind: "out" },
            ...host.reply.map((t): Line => ({ text: t, kind: "system" })),
          );
        } else if (host.tunnelOnly && !tunnel && !superuser) {
          newLines.push(
            { text: `Versuche ${host.host} (${host.ip})…`, kind: "out" },
            {
              text: ">> Verbindung verweigert: nur aus dem Wartungsnetz (10.67.56.x).",
              kind: "out",
            },
          );
        } else if (!host.password && !host.tunnelOnly) {
          newLines.push(
            { text: `Versuche ${host.host} (${host.ip})…`, kind: "out" },
            { text: `>> Verbindung verweigert: kein telnet-daemon auf Port 23.`, kind: "out" },
          );
        } else if (superuser || tunnel) {
          // Cheat aktiv: Auth-Schritt komplett überspringen, direkt in
          // die authentifizierte Sitzung wechseln. Im Mira-Modus kommt
          // dasselbe Verhalten vom »root tunnel« über Drucker 5601.
          playUnlock(0.5 * sfxVolume);
          newLines.push(
            { text: `Versuche ${host.host} (${host.ip})…`, kind: "out" },
            { text: ">> Verbunden.", kind: "system" },
            {
              text: tunnel
                ? ">> [root tunnel] Authentifizierung übersprungen."
                : ">> [superuser] Authentifizierung übersprungen.",
              kind: "system",
            },
          );
          openSession(host, newLines);
          if (host.host === "leitstelle.e67" && flags.has("calledForCode")) {
            api.setFlag("readTagescodeViaMira");
          }
        } else {
          newLines.push(
            { text: `Versuche ${host.host} (${host.ip})…`, kind: "out" },
            { text: ">> Verbunden. Authentifizierung erforderlich.", kind: "system" },
          );
          setTelnetAwaitPass(host.host);
        }
      }
    } else if (head === "ps") {
      newLines.push(
        { text: "  PID USER       %CPU %MEM  COMMAND", kind: "system" },
        { text: "    1 root        0.0  0.4  /usr/bin/centralos --boot", kind: "out" },
        { text: "   23 root        2.1  1.8  /usr/bin/carrier-daemon --keepalive", kind: "out" },
        { text: "   41 leitstelle  0.3  0.5  /opt/leitstelle-tools/hausruf --test", kind: "out" },
        { text: "   88 root        0.1  0.2  /usr/bin/centralos --rotate-logs", kind: "out" },
      );
      newLines.push(...machine.processes.map((t): Line => ({ text: t, kind: "out" })));
      newLines.push(
        { text: "  201 root        0.0  0.1  [echo-unterdrueckung]", kind: "out" },
        { text: "  ???   ?           ?    ?  [???]", kind: "out" },
      );
    } else if (head === "uname") {
      const info = machine.uname(hasFlag);
      const keys = ["s", "n", "r", "v", "m", "o"] as const;
      const asked = args.includes("-a") ? keys : keys.filter((k) => args.includes(`-${k}`));
      newLines.push({
        text: (asked.length ? asked : (["s"] as const)).map((k) => info[k]).join(" "),
        kind: "out",
      });
    } else if (head === "whoami") {
      newLines.push({ text: machine.user, kind: "out" });
    } else if (head === "id") {
      newLines.push({ text: machine.identity, kind: "out" });
    } else if (head === "date") {
      newLines.push({
        text: `${gameDay(hasFlag).date} 1997 ${gameDay(hasFlag).time} MEZ`,
        kind: "out",
      });
    } else if (head === "uptime") {
      newLines.push({
        text: ` ${gameDay(hasFlag).time} up ${gameDay(hasFlag).up} days, 17:14,  1 user,  load average: 1.04, 1.04, 1.04`,
        kind: "out",
      });
    } else if (head === "history") {
      const h = termHistoryRef.current[machine.id];
      if (!h.length) newLines.push({ text: "(leerer Verlauf)", kind: "out" });
      else {
        h.forEach((cmd, i) => {
          newLines.push({
            text: `  ${(i + 1).toString().padStart(3)}  ${cmd}`,
            kind: "out",
          });
        });
      }
    } else if (head === "echo") {
      newLines.push({ text: args.join(" "), kind: "out" });
    } else if (head === "sudo") {
      newLines.push({ text: machine.sudo, kind: "out" });
    } else if (head === "man") {
      newLines.push({
        text: `man: kein Handbuch für "${args[0] ?? ""}" — Tippe 'help'.`,
        kind: "out",
      });
    } else if (head === "maint") {
      // Hausmeister-Werkzeug. Beide Accounts dürfen `list`, nur Bodo darf
      // `cancel`. Eingebaut für das Aufzug-Rätsel (Wartung 4711).
      const sub = (args[0] ?? "").toLowerCase();
      const janitor = machine.id === "bodo";
      if (sub === "" || sub === "list" || sub === "ls") {
        newLines.push(
          { text: "── offene Wartungsanfragen — Block 26 ────", kind: "system" },
          { text: "  ID    OBJEKT          STATUS    AUSGELÖST", kind: "out" },
          { text: "  ──    ──────          ──────    ─────────", kind: "out" },
        );
        if (flags.has("elevatorMaintBlocked") && !flags.has("elevatorMaintCleared")) {
          newLines.push(
            {
              text: "  4711  Aufzug E67/2   GESPERRT  06.11.1997 15:12",
              kind: "out",
            },
            {
              text: "        Grund: »lokale Resonanz-Übersteuerung« (autom.)",
              kind: "out",
            },
            { text: "", kind: "out" },
          );
        } else if (flags.has("elevatorMaintCleared")) {
          newLines.push(
            {
              text: "  4711  Aufzug E67/2   STORNIERT 06.11.1997 (manuell)",
              kind: "out",
            },
            { text: "", kind: "out" },
          );
        }
        newLines.push(
          {
            text: "  ── Tech-Wartung Etage 5 (Routine) ──",
            kind: "system",
          },
          {
            text: "  5610  Tech-Knoten 5/6 OFFEN     letzte: 02.11.1997",
            kind: "out",
          },
          {
            text: janitor
              ? "        Zugang: Wartungskarte · Letzte Wartung: B. Marschke"
              : "        Zugang: ████████████ · Letzte Wartung: ████████████",
            kind: "out",
          },
          { text: "", kind: "out" },
        );
        // Hinweis: Die Wartungskarte für 5610 vergibt Bodo selbst, bevor er
        // zum B3-Holen aufbricht (siehe Dialog `bodoLeavesForB3`). Hier wird
        // im Listing nur bestätigt, dass Bodos Auftrag echt ist.
        if (flags.has("elevatorMaintBlocked") && !flags.has("elevatorMaintCleared")) {
          newLines.push({
            text: janitor
              ? "TIPP: 'maint cancel 4711' storniert die Anfrage."
              : "Stornierung erfordert Hausmeister-Konsole (gid=hausmeister).",
            kind: "system",
          });
        }
      } else if (sub === "cancel" || sub === "rm") {
        const id = (args[1] ?? "").trim();
        if (id !== "4711") {
          newLines.push({
            text: `maint: Anfrage »${id || "?"}« nicht gefunden.`,
            kind: "out",
          });
        } else if (!janitor) {
          newLines.push(
            {
              text: "maint: cancel: ZUGRIFF VERWEIGERT.",
              kind: "out",
            },
            {
              text: "       Account 'layard' nicht in Gruppe 'hausmeister'.",
              kind: "out",
            },
            {
              text: "       Hinweis: Block-Hausmeister: Marschke (2612).",
              kind: "system",
            },
          );
        } else if (flags.has("elevatorMaintCleared")) {
          newLines.push({
            text: "maint: Anfrage 4711 wurde bereits storniert.",
            kind: "out",
          });
        } else {
          setLines((prev) => [...prev, ...newLines]);
          runScriptedSequence(
            [
              {
                text: ">> maint: Storniere Anfrage 4711 …",
                delayMs: 0,
                kind: "system",
                beep: true,
              },
              {
                text: ">> Sende Stop-Signal an Aufzugssteuerung E67/2 …",
                delayMs: 380,
              },
              {
                text: ">> Bestätigung empfangen … OK",
                delayMs: 460,
                beep: true,
              },
              {
                text: ">> Aufzug freigegeben.",
                delayMs: 280,
                kind: "system",
              },
              {
                text: ">> Vermerk: Bodo Marschke, 06.11.1997 (manuell).",
                delayMs: 320,
              },
            ],
            () => api.setFlag("elevatorMaintCleared"),
          );
          remember(raw);
          return;
        }
      } else {
        newLines.push({
          text: `maint: Unbekannter Unterbefehl »${sub}«. Versuchen Sie: maint list  /  maint cancel <id>`,
          kind: "out",
        });
      }
    } else if (head === "forge") {
      // Veralteter Akt-I-Pfad: Layard hat Bodos Terminal früher selbst
      // benutzt, um die Quittung zusammenzusetzen. Heute macht Frau Kowalk
      // das hinter der Theke — der Befehl bleibt nur als nostalgischer
      // Hinweis stehen.
      newLines.push(
        { text: "forge: Frau Kowalk macht das selbst hinter der Theke.", kind: "out" },
        {
          text: "       (Bring ihr Bleistiftstummel, Quittungsblanko und den Siegelabdruck.)",
          kind: "out",
        },
      );
    } else {
      newLines.push({
        text: `Unbekannter Befehl: ${raw}. Tippe 'help'.`,
        kind: "out",
      });
    }

    setLines((prev) => [...prev, ...newLines, { text: "", kind: "out" }]);
    // Bodo-Modus: solange nicht aktualisiert, drängelt das System bei jedem
    // Befehl mit einer kleinen Warnzeile. Verschwindet nach sysupdate.
    if (!remote && machine.id === "bodo" && !isUpdated && head !== "sysupdate") {
      setTimeout(() => {
        setLines((prev) => [
          ...prev,
          {
            text: ">> Hinweis: Aktualisierung ausstehend. Tippe 'sysupdate'.",
            kind: "system",
          },
          { text: "", kind: "out" },
        ]);
      }, 80);
    }
    // History des Hauptterminals pflegen.
    remember(raw);
  };

  // unused var hint suppression
  void inventory;
  void knowledge;

  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-center bg-black/85 sm:items-center sm:px-4 phone:px-0">
      <div
        className={`fade-in relative flex h-full w-full flex-col overflow-hidden rounded-none border-0 bg-black shadow-[0_0_60px_rgba(0,0,0,0.85)] scanlines sm:h-auto sm:max-w-4xl phone:h-full phone:max-w-none sm:rounded-sm sm:border ${tone.frame}`}
      >
        <div
          className={`flex items-center justify-between border-b bg-black px-4 py-2 ${tone.rule}`}
        >
          <span className={`font-mono-crt text-base uppercase tracking-[0.3em] ${tone.text}`}>
            {machine.title(hasFlag)}
          </span>
          <CloseButton
            onClick={closeTerminal}
            tone={machine.tone === "phosphor" ? "phosphor" : "amber"}
            label="Terminal schließen"
          />
        </div>

        {ircOn ? (
          <div className="relative min-h-0 flex-1 overflow-hidden bg-black sm:h-[60vh] sm:flex-none phone:h-auto phone:flex-1">
            <FastWebChatRoom roomId="gfa" />
            <button
              type="button"
              onClick={() => {
                setIrcOn(false);
                setLines((prev) => [
                  ...prev,
                  { text: ">> Verbindung geschlossen.", kind: "system" },
                  { text: "", kind: "out" },
                ]);
                setTimeout(() => inputRef.current?.focus(), 30);
              }}
              className="tap absolute right-2 top-1 border border-phosphor/60 bg-black px-2 py-0.5 font-mono-crt text-[11px] text-phosphor hover:bg-phosphor/10"
            >
              /quit
            </button>
          </div>
        ) : blockfallOn ? (
          <BlockfallOverlay
            tone={machine.tone}
            onExit={() => {
              setBlockfallOn(false);
              setLines((prev) => [
                ...prev,
                { text: "blockfall.bin beendet.", kind: "system" },
                { text: "", kind: "out" },
              ]);
              setTimeout(() => inputRef.current?.focus(), 30);
            }}
          />
        ) : (
          <TerminalScreen lines={lines} tone={machine.tone} scrollRef={scrollRef} />
        )}

        {blockfallOn || ircOn ? null : (
          <form
            onSubmit={handleSubmit}
            className={`flex items-center gap-2 border-t bg-black px-4 py-2 ${tone.rule}`}
          >
            <span className={`font-mono-crt text-[15px] sm:text-sm ${tone.text}`}>
              {auskunftOn
                ? auskunftStation
                  ? "amt>"
                  : "auskunft>"
                : advState
                  ? "adventure>"
                  : lottiState
                    ? "lotti>"
                    : prompt}
            </span>
            <input
              ref={inputRef}
              value={input}
              disabled={scriptedRunning || auskunftBusy}
              onChange={(e) => {
                if (e.target.value.length > input.length) {
                  playKeypress(0.3 * sfxVolume);
                }
                setInput(e.target.value);
              }}
              onKeyDown={(e) => {
                // ── Verlaufs-Navigation mit ↑/↓ ───────────────────
                if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                  e.preventDefault();
                  const history =
                    advState || lottiState
                      ? advHistoryRef.current
                      : termHistoryRef.current[machine.id];
                  if (!history.length) return;
                  let cursor = historyCursorRef.current;
                  if (e.key === "ArrowUp") {
                    if (cursor === -1) {
                      // Aktuelle Eingabe als Entwurf merken.
                      draftRef.current = input;
                      cursor = history.length - 1;
                    } else if (cursor > 0) {
                      cursor -= 1;
                    }
                  } else {
                    // ArrowDown
                    if (cursor === -1) return;
                    if (cursor < history.length - 1) {
                      cursor += 1;
                    } else {
                      // Zurück zum gespeicherten Entwurf.
                      historyCursorRef.current = -1;
                      setInput(draftRef.current);
                      return;
                    }
                  }
                  historyCursorRef.current = cursor;
                  setInput(history[cursor]);
                  lastTabRef.current = null;
                  return;
                }

                if (e.key !== "Tab") {
                  lastTabRef.current = null;
                  return;
                }
                e.preventDefault();
                // Tab-Completion — im Adventure kontextuell, sonst klassisch.
                let result: CompleteResult;
                if (advState) {
                  result = typed.complete("eingabe", input, (s) => adventureComplete(advState, s));
                } else if (lottiState) {
                  result = typed.complete("befehl", input, lottiComplete);
                } else if (telnetHost) {
                  const host = findHost(telnetHost);
                  const hostFiles: Record<string, string[]> = {
                    ...(host?.files ?? {}),
                    ...(host?.dynamicFiles?.((f) => flags.has(f)) ?? {}),
                  };
                  result = completeTelnet(input, hostFiles);
                } else {
                  result = complete(input, {
                    commands: completableCommands(machine, hasFlag, remote),
                    root: machine.root,
                    cwd,
                    homePath: machine.homePath,
                    hostNames: NET_HOSTS.filter((h) => !h.unlisted || local.id === "mira").flatMap(
                      (h) => [h.host, h.ip],
                    ),
                    hasFlag,
                  });
                }
                if (!result.matches.length) {
                  playBeep(0.2 * sfxVolume);
                  return;
                }
                if (result.newInput !== input) {
                  // Successful expansion — single match or common-prefix grew.
                  setInput(result.newInput);
                  playKeypress(0.3 * sfxVolume);
                  lastTabRef.current = { input: result.newInput, matches: result.matches };
                  return;
                }
                // No expansion possible. On second consecutive Tab, list candidates.
                const prev = lastTabRef.current;
                if (prev && prev.input === input && result.matches.length > 1) {
                  let echoPrompt: string;
                  if (advState) {
                    echoPrompt = "adventure>";
                  } else if (lottiState) {
                    echoPrompt = "lotti>";
                  } else if (telnetHost) {
                    const host = findHost(telnetHost);
                    echoPrompt = `${host?.host ?? telnetHost}:~$`;
                  } else {
                    echoPrompt = prompt;
                  }
                  setLines((p) => [
                    ...p,
                    { text: `${echoPrompt} ${input}`, kind: "in" },
                    { text: result.matches.join("   "), kind: "out" },
                    { text: "", kind: "out" },
                  ]);
                  lastTabRef.current = null;
                } else {
                  lastTabRef.current = { input, matches: result.matches };
                  playBeep(0.2 * sfxVolume);
                }
              }}
              className={`tap-row flex-1 bg-transparent font-mono-crt text-base outline-none disabled:opacity-40 ${tone.input}`}
              placeholder={
                auskunftBusy
                  ? t("… Anfrage wird bearbeitet …")
                  : auskunftOn
                    ? t("Anfrage an die Verwaltung … ('exit' beendet)")
                    : scriptedRunning
                      ? t("… Ausgabe läuft …")
                      : t("Befehl eingeben …")
              }
              spellCheck={false}
              autoComplete="off"
            />
          </form>
        )}
      </div>
    </div>
  );
}
