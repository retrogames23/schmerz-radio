import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  fetchLeaderboard,
  readLocalHighscore,
  submitScore,
  writeLocalHighscore,
  type BlockfallScoreRow,
} from "@/game/blockfallScores";
import { useT } from "@/i18n";

/**
 * ASCII-BLOCKFALL für Layards Terminal ("./blockfall.bin").
 *
 * Eigenes Raster (12 x 22) und eigener Steinsatz: neben den klassischen
 * Vierlingen fallen auch Kreuz- und U-Formen. 99 Stufen, der Falltakt
 * steigt schrittweise bis zu einem harten Minimum.
 */

const COLS = 12;
const ROWS = 22;
const LINES_PER_LEVEL = 10;

type Cell = 0 | 1;
type Board = Cell[][];

const SHAPES: number[][][][] = [
  // Stange
  [
    [
      [0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    [
      [0, 0, 1, 0],
      [0, 0, 1, 0],
      [0, 0, 1, 0],
      [0, 0, 1, 0],
    ],
    [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
    ],
    [
      [0, 1, 0, 0],
      [0, 1, 0, 0],
      [0, 1, 0, 0],
      [0, 1, 0, 0],
    ],
  ],
  // Block
  [
    [
      [1, 1],
      [1, 1],
    ],
    [
      [1, 1],
      [1, 1],
    ],
    [
      [1, 1],
      [1, 1],
    ],
    [
      [1, 1],
      [1, 1],
    ],
  ],
  // Nase
  [
    [
      [0, 1, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
    [
      [0, 1, 0],
      [0, 1, 1],
      [0, 1, 0],
    ],
    [
      [0, 0, 0],
      [1, 1, 1],
      [0, 1, 0],
    ],
    [
      [0, 1, 0],
      [1, 1, 0],
      [0, 1, 0],
    ],
  ],
  // Stufe rechts
  [
    [
      [0, 1, 1],
      [1, 1, 0],
      [0, 0, 0],
    ],
    [
      [0, 1, 0],
      [0, 1, 1],
      [0, 0, 1],
    ],
    [
      [0, 0, 0],
      [0, 1, 1],
      [1, 1, 0],
    ],
    [
      [1, 0, 0],
      [1, 1, 0],
      [0, 1, 0],
    ],
  ],
  // Stufe links
  [
    [
      [1, 1, 0],
      [0, 1, 1],
      [0, 0, 0],
    ],
    [
      [0, 0, 1],
      [0, 1, 1],
      [0, 1, 0],
    ],
    [
      [0, 0, 0],
      [1, 1, 0],
      [0, 1, 1],
    ],
    [
      [0, 1, 0],
      [1, 1, 0],
      [1, 0, 0],
    ],
  ],
  // Haken links
  [
    [
      [1, 0, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
    [
      [0, 1, 1],
      [0, 1, 0],
      [0, 1, 0],
    ],
    [
      [0, 0, 0],
      [1, 1, 1],
      [0, 0, 1],
    ],
    [
      [0, 1, 0],
      [0, 1, 0],
      [1, 1, 0],
    ],
  ],
  // Haken rechts
  [
    [
      [0, 0, 1],
      [1, 1, 1],
      [0, 0, 0],
    ],
    [
      [0, 1, 0],
      [0, 1, 0],
      [0, 1, 1],
    ],
    [
      [0, 0, 0],
      [1, 1, 1],
      [1, 0, 0],
    ],
    [
      [1, 1, 0],
      [0, 1, 0],
      [0, 1, 0],
    ],
  ],
  // Kreuz (eigene Form)
  [
    [
      [0, 1, 0],
      [1, 1, 1],
      [0, 1, 0],
    ],
    [
      [0, 1, 0],
      [1, 1, 1],
      [0, 1, 0],
    ],
    [
      [0, 1, 0],
      [1, 1, 1],
      [0, 1, 0],
    ],
    [
      [0, 1, 0],
      [1, 1, 1],
      [0, 1, 0],
    ],
  ],
  // Bügel (eigene Form)
  [
    [
      [1, 0, 1],
      [1, 1, 1],
      [0, 0, 0],
    ],
    [
      [0, 1, 1],
      [0, 1, 0],
      [0, 1, 1],
    ],
    [
      [0, 0, 0],
      [1, 1, 1],
      [1, 0, 1],
    ],
    [
      [1, 1, 0],
      [0, 1, 0],
      [1, 1, 0],
    ],
  ],
];

interface Piece {
  type: number;
  rot: number;
  x: number;
  y: number;
}

/** Fallintervall in Millisekunden für Stufe 1..99. */
function dropInterval(level: number): number {
  const l = Math.max(1, Math.min(99, level));
  const ms = 800 * Math.pow(0.9, l - 1);
  return Math.max(28, Math.round(ms));
}

function emptyBoard(): Board {
  return Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => 0 as Cell));
}

function randomType(): number {
  return Math.floor(Math.random() * SHAPES.length);
}

function newPiece(type: number): Piece {
  const shape = SHAPES[type][0];
  return { type, rot: 0, x: Math.floor((COLS - shape.length) / 2), y: 0 };
}

function collides(board: Board, p: Piece): boolean {
  const shape = SHAPES[p.type][p.rot];
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      const y = p.y + r;
      const x = p.x + c;
      if (x < 0 || x >= COLS || y >= ROWS) return true;
      if (y >= 0 && board[y][x]) return true;
    }
  }
  return false;
}

function merge(board: Board, p: Piece): Board {
  const next = board.map((row) => [...row]) as Board;
  const shape = SHAPES[p.type][p.rot];
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      const y = p.y + r;
      const x = p.x + c;
      if (y >= 0 && y < ROWS && x >= 0 && x < COLS) next[y][x] = 1;
    }
  }
  return next;
}

function clearLines(board: Board): { board: Board; cleared: number } {
  const kept = board.filter((row) => row.some((c) => !c));
  const cleared = ROWS - kept.length;
  while (kept.length < ROWS) kept.unshift(Array.from({ length: COLS }, () => 0 as Cell));
  return { board: kept as Board, cleared };
}

const SCORE_TABLE = [0, 50, 120, 340, 1300];

interface Props {
  onExit: () => void;
  /** Farbton passend zum Terminal. */
  tone?: "phosphor" | "sepia" | "destructive";
}

export function BlockfallOverlay({ onExit, tone = "phosphor" }: Props) {
  const t = useT();
  const [board, setBoard] = useState<Board>(emptyBoard);
  const [piece, setPiece] = useState<Piece>(() => newPiece(randomType()));
  const [nextType, setNextType] = useState<number>(randomType);
  const [lines, setLines] = useState(0);
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [over, setOver] = useState(false);
  const [paused, setPaused] = useState(false);
  const [highscore, setHighscore] = useState(0);
  const [newBest, setNewBest] = useState(false);
  const [listed, setListed] = useState(true);
  const [ranking, setRanking] = useState<BlockfallScoreRow[]>([]);
  const [rankingState, setRankingState] = useState<"idle" | "loading" | "ready">("idle");
  const submittedRef = useRef(false);

  useEffect(() => {
    setHighscore(readLocalHighscore());
  }, []);

  const loadRanking = useCallback(async () => {
    setRankingState("loading");
    const rows = await fetchLeaderboard(10);
    setRanking(rows);
    setRankingState("ready");
  }, []);

  // Beim Spielende: Bestwert sichern, Ergebnis eintragen, Liste laden.
  useEffect(() => {
    if (!over || submittedRef.current) return;
    submittedRef.current = true;
    setNewBest(writeLocalHighscore(score));
    setHighscore((h) => Math.max(h, score));
    void (async () => {
      setListed(score <= 0 || (await submitScore({ score, lines, level })));
      await loadRanking();
    })();
  }, [over, score, lines, level, loadRanking]);

  const boardRef = useRef(board);
  const pieceRef = useRef(piece);
  const overRef = useRef(over);
  const pausedRef = useRef(paused);
  boardRef.current = board;
  pieceRef.current = piece;
  overRef.current = over;
  pausedRef.current = paused;

  const spawn = useCallback(
    (b: Board) => {
      const p = newPiece(nextType);
      setNextType(randomType());
      if (collides(b, p)) {
        setOver(true);
        setPiece(p);
        return;
      }
      setPiece(p);
    },
    [nextType],
  );

  const lockPiece = useCallback(() => {
    const merged = merge(boardRef.current, pieceRef.current);
    const { board: cleaned, cleared } = clearLines(merged);
    setBoard(cleaned);
    if (cleared) {
      setLines((n) => {
        const total = n + cleared;
        setLevel(Math.min(99, Math.floor(total / LINES_PER_LEVEL) + 1));
        return total;
      });
      setScore((s) => s + SCORE_TABLE[cleared] * level);
    }
    spawn(cleaned);
  }, [level, spawn]);

  const step = useCallback(() => {
    if (overRef.current || pausedRef.current) return;
    const moved = { ...pieceRef.current, y: pieceRef.current.y + 1 };
    if (collides(boardRef.current, moved)) {
      lockPiece();
    } else {
      setPiece(moved);
    }
  }, [lockPiece]);

  const move = useCallback((dx: number) => {
    if (overRef.current || pausedRef.current) return;
    const moved = { ...pieceRef.current, x: pieceRef.current.x + dx };
    if (!collides(boardRef.current, moved)) setPiece(moved);
  }, []);

  const rotate = useCallback(() => {
    if (overRef.current || pausedRef.current) return;
    const p = pieceRef.current;
    for (const kick of [0, -1, 1, -2, 2]) {
      const cand = { ...p, rot: (p.rot + 1) % 4, x: p.x + kick };
      if (!collides(boardRef.current, cand)) {
        setPiece(cand);
        return;
      }
    }
  }, []);

  const hardDrop = useCallback(() => {
    if (overRef.current || pausedRef.current) return;
    let p = pieceRef.current;
    while (!collides(boardRef.current, { ...p, y: p.y + 1 })) p = { ...p, y: p.y + 1 };
    pieceRef.current = p;
    setPiece(p);
    lockPiece();
  }, [lockPiece]);

  const restart = useCallback(() => {
    setBoard(emptyBoard());
    setPiece(newPiece(randomType()));
    setNextType(randomType());
    setLines(0);
    setScore(0);
    setLevel(1);
    setOver(false);
    setPaused(false);
    setNewBest(false);
    submittedRef.current = false;
  }, []);

  // Gravitation.
  useEffect(() => {
    if (over || paused) return;
    const id = setInterval(step, dropInterval(level));
    return () => clearInterval(id);
  }, [level, over, paused, step]);

  // Tastatursteuerung.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key;
      if (
        [
          "ArrowLeft",
          "ArrowRight",
          "ArrowDown",
          "ArrowUp",
          " ",
          "p",
          "P",
          "q",
          "Q",
          "r",
          "R",
          "Escape",
        ].includes(k)
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
      if (k === "q" || k === "Q" || k === "Escape") return onExit();
      if (k === "r" || k === "R") return restart();
      if (over) return;
      if (k === "p" || k === "P") return setPaused((v) => !v);
      if (k === "ArrowLeft") return move(-1);
      if (k === "ArrowRight") return move(1);
      if (k === "ArrowUp") return rotate();
      if (k === "ArrowDown") {
        if (!pausedRef.current) setScore((s) => s + 1);
        return step();
      }
      if (k === " ") return hardDrop();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [move, rotate, step, hardDrop, onExit, restart, over]);

  // Render-Grid: Board + aktueller Stein.
  const rendered = useMemo(() => {
    const grid = board.map((row) => [...row]) as Board;
    if (!over) {
      const shape = SHAPES[piece.type][piece.rot];
      for (let r = 0; r < shape.length; r++) {
        for (let c = 0; c < shape[r].length; c++) {
          if (!shape[r][c]) continue;
          const y = piece.y + r;
          const x = piece.x + c;
          if (y >= 0 && y < ROWS && x >= 0 && x < COLS) grid[y][x] = 1;
        }
      }
    }
    return grid.map((row) => `<!${row.map((c) => (c ? "##" : " ·")).join("")}!>`);
  }, [board, piece, over]);

  const nextRows = useMemo(() => {
    const shape = SHAPES[nextType][0];
    return shape.map((row) => row.map((c) => (c ? "##" : "  ")).join(""));
  }, [nextType]);

  const textClass =
    tone === "destructive" ? "text-destructive" : tone === "sepia" ? "text-sepia" : "text-phosphor";

  const btn = "rounded border border-current/40 px-3 py-2 font-mono-crt text-sm active:opacity-60";

  return (
    <div className={`min-h-0 flex-1 overflow-y-auto bg-black px-4 py-3 font-mono-crt ${textClass}`}>
      <div className="flex flex-wrap gap-6">
        <pre className="text-[11px] leading-tight sm:text-[13px]">
          {[...rendered, `<!${"=".repeat(COLS * 2)}!>`].join("\n")}
        </pre>
        <div className="text-[13px] leading-relaxed sm:text-sm">
          <div>BLOCKFALL</div>
          <div className="mt-2">{t("SCORE")} {String(score).padStart(6, "0")}</div>
          <div>{t("BEST")} {String(Math.max(highscore, score)).padStart(6, "0")}</div>
          <div>{t("REIHEN")} {String(lines).padStart(4, "0")}</div>
          <div>{t("STUFE")} {String(level).padStart(2, "0")} / 99</div>
          <div className="opacity-70">{t("TAKT")} {dropInterval(level)} ms</div>
          <div className="mt-3">{t("NÄCHSTER:")}</div>
          <pre className="text-[13px] leading-tight">{nextRows.join("\n")}</pre>
          <div className="mt-4 opacity-70">
            {t("← → bewegen · ↑ drehen")}
            <br />{t("↓ schneller · Leertaste fallen")}
            <br />{t("P Pause · R neu · Q Ende")}
          </div>
        </div>
      </div>

      {paused && !over && <div className="mt-3">{t("— PAUSE — [P]")}</div>}
      {over && (
        <div className="mt-3">
          <div>
            {t("— SPIEL ENDE — Stufe {stufe}, Reihen: {reihen}, Punkte: {punkte}.", {
              vars: { stufe: level, reihen: lines, punkte: score },
            })}
          </div>
          {newBest && <div>{t("NEUER PERSÖNLICHER BESTWERT.")}</div>}
          {!listed && <div>{t("Das Ergebnis konnte nicht in die Bestenliste eingetragen werden.")}</div>}
          <div className="mt-3">
            <div>{t("— BESTENLISTE (SEKTORWEIT) —")}</div>
            {rankingState !== "ready" && <div className="opacity-70">{t("wird abgerufen …")}</div>}
            {rankingState === "ready" && ranking.length === 0 && (
              <div className="opacity-70">{t("(noch keine Einträge)")}</div>
            )}
            {rankingState === "ready" && ranking.length > 0 && (
              <pre className="text-[13px] leading-tight">
                {ranking
                  .map(
                    (r, i) =>
                      `${String(i + 1).padStart(2, " ")}. ${r.display_name
                        .slice(0, 22)
                        .padEnd(22, " ")} ${String(r.score).padStart(6, "0")}  S${String(
                        r.level,
                      ).padStart(2, "0")}`,
                  )
                  .join("\n")}
              </pre>
            )}
          </div>
          <div className="opacity-70">{t("[R] neues Spiel · [Q] zurück zum Terminal")}</div>
        </div>
      )}

      {/* Touch-Steuerung (Mobil) */}
      <div className="mt-4 flex flex-wrap gap-2 sm:hidden">
        <button type="button" className={btn} onClick={() => move(-1)}>
          ←
        </button>
        <button type="button" className={btn} onClick={rotate}>
          {t("DREHEN")}
        </button>
        <button type="button" className={btn} onClick={() => move(1)}>
          →
        </button>
        <button type="button" className={btn} onClick={step}>
          ↓
        </button>
        <button type="button" className={btn} onClick={hardDrop}>
          {t("FALLEN")}
        </button>
        <button type="button" className={btn} onClick={() => setPaused((v) => !v)}>
          {t("PAUSE")}
        </button>
        <button type="button" className={btn} onClick={restart}>
          {t("NEU")}
        </button>
        <button type="button" className={btn} onClick={onExit}>
          {t("ENDE")}
        </button>
      </div>
    </div>
  );
}
