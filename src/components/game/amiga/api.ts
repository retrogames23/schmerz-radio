import type { ComponentType } from "react";
import type { Change, Disks, Entry } from "./fs";
import type { Prefs } from "./prefs";
import type { Scale } from "./ui";

export interface MenuItem {
  label: string;
  run?: () => void;
  off?: boolean;
  checked?: boolean;
}
export interface Menu {
  title: string;
  items: MenuItem[];
}
export interface Request {
  lines: string[];
  yes?: string;
  no: string;
  input?: string;
}

/** Was die Workbench ihren Programmen anbietet. */
export interface Amiga {
  disks: Disks;
  setDisks: (d: Disks) => void;
  /** Übernimmt eine Änderung oder zeigt den Fehler als Systemrückfrage. */
  apply: (c: Change) => boolean;
  prefs: Prefs;
  setPrefs: (p: Prefs) => void;
  now: () => Date;
  free: { chip: number; fast: number };
  scale: Scale;
  open: (program: string, entry?: Entry, arg?: string) => void;
  /** Meldung im Balken des Schirms. */
  say: (text: string) => void;
  /** Rückfrage; null heißt abgelehnt, sonst der eingegebene Text. */
  ask: (r: Request) => Promise<string | null>;
  drive: (ms?: number) => void;
}
export interface ProgramProps {
  amiga: Amiga;
  entry?: Entry;
  arg?: string;
  active: boolean;
  close: () => void;
  setMenus: (m: Menu[]) => void;
  setTitle: (t: string) => void;
}
export interface Program {
  title: string;
  w: number;
  h: number;
  view: ComponentType<ProgramProps>;
  resizable?: boolean;
}
