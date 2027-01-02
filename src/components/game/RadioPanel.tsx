import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useGame } from "@/game/GameContext";
import { useSettings } from "@/audio/SettingsContext";
import { playDoorbell, playTuningClick, startResonanceDrone } from "@/audio/sfx";
import { CloseButton } from "./CloseButton";
import { NO_SIGNAL_BAND, bandFor } from "@/game/radio/bands";
import type { SceneId } from "@/game/types";
import { Waveform } from "./radio/Waveform";
import { ResonanceMeter } from "./radio/ResonanceMeter";
import { useT } from "@/i18n";

/** Hier reicht der Sender aus E67 nicht hin. */
const E71_SCENES = new Set<SceneId>([
  "e71Lobby",
  "elevatorE71",
  "corridor11",
  "corridor15",
  "corridor21",
  "libraryE71",
  "cinemaE71",
  "commonRoomE71",
  "konbiniE71",
  "apt1102",
  "apt1103",
  "apt1104",
  "room1532",
  "room1534",
  "room1536",
]);

const SNAP_FREQS = [100.5, 102.3, 103.8, 104.6, 105.7] as const;

export function RadioPanel() {
  const t = useT();
  const {
    radioOpen,
    closeRadio,
    api,
    setRadioActive,
    bumpResonance,
    resetResonance,
    resonance,
    flags,
    scene,
  } = useGame();
  const { sfxVolume } = useSettings();

  // In E71 kommt der Sender nicht an, und nach dem Abschalten sendet niemand mehr.
  const onAir =
    !E71_SCENES.has(scene) && !flags.has("act3SwitchedOff") && !flags.has("act3Arrested");

  const [freq, setFreq] = useState(102.3);
  const [volume, setVolume] = useState(0.5);
  const lastTickRef = useRef<number | null>(null);
  const droneStopRef = useRef<(() => void) | null>(null);
  const lastFreqRef = useRef(freq);
  const [tick, setTick] = useState(0);

  // Silence-Test (Mira-Trust)
  useEffect(() => {
    if (!radioOpen) return;
    if (flags.has("radioMutedAtLeast60s")) return;
    if (volume > 0.001) return;
    const t = setTimeout(() => {
      api.setFlag("radioMutedAtLeast60s");
    }, 60_000);
    return () => clearTimeout(t);
  }, [radioOpen, volume, flags, api]);

  // Animate waveform
  useEffect(() => {
    if (!radioOpen) return;
    const id = setInterval(() => setTick((t) => (t + 1) % 10000), 90);
    return () => clearInterval(id);
  }, [radioOpen]);

  // Tuning clicks
  useEffect(() => {
    if (Math.abs(freq - lastFreqRef.current) > 0.01) {
      playTuningClick(0.2 * sfxVolume);
      lastFreqRef.current = freq;
    }
  }, [freq, sfxVolume]);

  // Resonance drone
  useEffect(() => {
    if (resonance > 65 && !droneStopRef.current) {
      droneStopRef.current = startResonanceDrone(0.45 * sfxVolume);
    } else if (resonance <= 50 && droneStopRef.current) {
      droneStopRef.current();
      droneStopRef.current = null;
    }
  }, [resonance, sfxVolume]);

  useEffect(() => {
    if (!radioOpen && droneStopRef.current) {
      droneStopRef.current();
      droneStopRef.current = null;
    }
    return () => {
      if (droneStopRef.current) {
        droneStopRef.current();
        droneStopRef.current = null;
      }
    };
  }, [radioOpen]);

  // Resonance build-up
  useEffect(() => {
    if (!radioOpen) return;
    // Der Vorgangsknoten 5610 hat damit nichts zu tun: Ein Löschlauf dort
    // ändert am Empfang nichts.
    const interval = setInterval(() => {
      const onSignal = freq === 104.6 && onAir;
      setRadioActive(onSignal);
      if (onSignal && volume >= 0.99) {
        bumpResonance(8);
      } else {
        bumpResonance(-4);
      }
      lastTickRef.current = Date.now();
    }, 600);
    return () => clearInterval(interval);
  }, [radioOpen, freq, volume, bumpResonance, setRadioActive, flags, onAir]);

  // Schmerz-Radio-Marker
  useEffect(() => {
    if (!radioOpen) return;
    if (freq !== 104.6) return;
    if (flags.has("radioTunedTo1046")) return;
    api.setFlag("radioTunedTo1046");
  }, [radioOpen, freq, flags, api]);

  // Doorbell trigger
  useEffect(() => {
    // Erst klingeln, wenn die Resonanz tatsächlich überlastet (≥100 %).
    if (freq === 104.6 && volume >= 0.99 && resonance >= 100 && !flags.has("doorbellRang")) {
      const t = setTimeout(() => {
        api.setFlag("doorbellRang");
        setRadioActive(true);
        resetResonance();
        closeRadio();
        const isHome = scene === "apartment";
        api.showText(
          [
            "Heute ist da wieder dieses tiefe Gefühl auf dieser Frequenz, das ihn nicht loslässt. Layard dreht die Gefühlslautstärke auf Maximum. Ein abgrundtiefer Schmerz, da er klar empfangbar ist, von ganz besonderer Reinheit. Sehr ausdifferenziert.\n",
            "Ob da jemand über sein verlorenes Kind trauert? Es musste eine ganz besondere Trauer sein. Es wird schwärzer, vielleicht doch zu viel? Nein, da ist noch etwas anderes, hinter dem Schmerz. Warum fühlt sich diese Trauer so schön an? Er hatte den Verdacht schon länger: Wenn ein Gefühl besonders intensiv ist, dann trägt es immer auch Fetzen anderer Gefühle mit sich. ",
            "Normalerweise kommt nicht viel mit bei Schmerz und Trauer, das Gefühl überlagert alles. Dieses Gefühl aber – er taufte es spontan Engel-Trauer auf 104,6 – transportierte etwas mit. Ehrfurcht. Trost. Weisheit über das Leben. Wer auch immer dieses Gefühl sendet, er sollte diese Person treffen, schießt es Layard durch den Kopf. ",
          ],
          () => {
            playDoorbell(0.7 * sfxVolume);
            if (isHome) {
              api.showText(
                [
                  "*KLINGEL-KLINGEL*",
                  "Es klingelt an der Tür. Layard beendet die Übertragung, indem er beide Hände ruckartig von der Metallstange entfernt. Wer könnte das sein? Normalerweise klingelt niemand bei Layard, zumindest nicht unangekündigt. Die Post wird in der Postbox ausgeliefert, mit der alle E-Gebäude vor vier Jahren ausgestattet wurden. ",
                ],
                () => {
                  api.setFlag("metPhilippe");
                  api.startDialog("philippeAtDoor");
                },
              );
            } else {
              api.showText([
                "Irgendwo, weit weg: ein einzelnes *KLINGEL*.",
                "Vielleicht in 2611. Vielleicht sollte Layard nach Hause.",
              ]);
            }
          },
        );
      }, 900);
      return () => clearTimeout(t);
    }
  }, [
    freq,
    volume,
    resonance,
    flags,
    api,
    setRadioActive,
    resetResonance,
    closeRadio,
    sfxVolume,
    scene,
  ]);

  // E71: Kein Verbot — der Sender steht in E67, hier drüben ist das
  // Signal schlicht zu schwach. Einmaliger Gedanke, keine Folgen.
  const inE71 = E71_SCENES.has(scene);
  const [e71Noted, setE71Noted] = useState(false);
  useEffect(() => {
    if (!radioOpen || !inE71 || freq !== 104.6 || e71Noted) return;
    const t = setTimeout(() => {
      setE71Noted(true);
      api.showText([
        "Auf 104,6 kommt hier drüben nur Rauschen, darunter ein fernes, dünnes Brummen.",
        "Das Signal ist hier kaum noch zu greifen. Zu viel Beton dazwischen — oder der Sender steht drüben in E67.",
      ]);
    }, 600);
    return () => clearTimeout(t);
  }, [radioOpen, inE71, freq, api, e71Noted]);

  const handleClose = useCallback(() => {
    setRadioActive(false);
    closeRadio();
  }, [setRadioActive, closeRadio]);

  const handleFreqChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setFreq(parseFloat(e.target.value));
  }, []);
  const handleVolumeChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setVolume(parseFloat(e.target.value));
  }, []);

  const currentBand = useMemo(
    () => (!onAir && freq === 104.6 ? NO_SIGNAL_BAND : bandFor(freq)),
    [onAir, freq],
  );
  const onAngel = freq === 104.6 && onAir;
  const overloading = resonance >= 85 && onAngel;

  if (!radioOpen) return null;

  return (
    <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/80 px-4">
      <div
        className={`fade-in relative max-h-full w-full max-w-2xl phone:max-w-4xl overflow-y-auto rounded-sm border border-amber-glow/50 bg-background p-6 shadow-[0_0_60px_rgba(0,0,0,0.8)] ${
          overloading ? "resonance-overload" : ""
        }`}
      >
        {overloading && <div className="resonance-red-flicker" aria-hidden />}
        <CloseButton
          onClick={handleClose}
          label="Radio schließen"
          className="sticky top-0 z-10 float-right"
        />
        <div className="mb-4 flex items-center justify-between pr-10">
          <h2 className="font-display text-xl uppercase tracking-[0.3em] text-amber-glow amber-glow">
            {t("Schmerz-Radio")}
          </h2>
        </div>

        {/* Frequency display */}
        <div className="clear-both mb-4 rounded-sm border border-border bg-black/60 p-4 text-center">
          <div className="font-mono-crt text-5xl text-amber-glow amber-glow">{freq.toFixed(1)}</div>
          <div className="mt-1 text-xs uppercase tracking-[0.3em] text-muted-foreground">MHz</div>
          {currentBand && (
            <div className="mt-3 text-sm text-foreground/90">
              <span className="font-mono-crt text-amber-glow">▸</span> {t(currentBand.label)}
              <span className="ml-2 text-xs italic text-muted-foreground">({t(currentBand.art)})</span>
            </div>
          )}
        </div>

        <label className="mb-1 block text-xs uppercase tracking-widest text-muted-foreground">
          {t("Frequenz")}
        </label>
        <input
          type="range"
          min={100}
          max={108}
          step={0.1}
          value={freq}
          onChange={handleFreqChange}
          className="tap-row mb-4 w-full accent-amber-glow phone:mb-1"
        />

        <div className="mb-4 flex flex-wrap gap-2">
          {SNAP_FREQS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFreq(f)}
              className={`tap rounded-sm border px-2 py-1 font-mono-crt text-xs transition ${
                Math.abs(freq - f) < 0.05
                  ? "border-amber-glow text-amber-glow"
                  : "border-border text-muted-foreground hover:border-amber-glow/60 hover:text-foreground"
              }`}
            >
              {f.toFixed(1)}
            </button>
          ))}
        </div>

        <label className="mb-1 block text-xs uppercase tracking-widest text-muted-foreground">
          {t("Lautstärke")}
        </label>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={volume}
          onChange={handleVolumeChange}
          className="tap-row mb-4 w-full accent-amber-glow phone:mb-1"
        />

        <Waveform tick={tick} freq={freq} volume={volume} band={currentBand} onAngel={onAngel} />

        <ResonanceMeter resonance={resonance} />
      </div>
    </div>
  );
}
