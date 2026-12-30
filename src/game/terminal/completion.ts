import type { FsNode } from "@/game/filesystemWorag";
import type { StoryFlag } from "@/game/types";
import { commonPrefix, resolvePath, visibleChildren } from "./terminalHelpers";

export interface CompleteResult {
  newInput: string;
  matches: string[];
}

const TELNET_COMMANDS = ["ls", "cat", "pwd", "whoami", "help", "exit", "logout", "quit"];

/** Ergänzt das letzte Wort; ein einziger Treffer bekommt ein Leerzeichen. */
function completeWord(tokens: string[], candidates: string[]): CompleteResult {
  const input = tokens.join(" ");
  const last = tokens[tokens.length - 1].toLowerCase();
  const matches = candidates.filter((c) => c.toLowerCase().startsWith(last));
  if (!matches.length) return { newInput: input, matches: [] };
  const word = matches.length === 1 ? matches[0] + " " : commonPrefix(matches);
  return { newInput: [...tokens.slice(0, -1), word].join(" "), matches };
}

/**
 * Tab-Vervollständigung am Rechner. `commands` und `root` kommen aus dem
 * Profil des Rechners — vorgeschlagen wird nur, was es dort wirklich gibt.
 */
export function complete(
  input: string,
  ctx: {
    commands: string[];
    root: FsNode;
    cwd: string[];
    homePath: string[];
    hostNames: string[];
    hasFlag: (f: StoryFlag) => boolean;
  },
): CompleteResult {
  const tokens = input.split(/\s+/);
  if (tokens.length === 1) return completeWord(tokens, ctx.commands);

  const cmd = tokens[0].toLowerCase();
  // telnet kennt nur ein Argument: Hostname oder IP-Adresse.
  if (cmd === "telnet" && tokens.length === 2) return completeWord(tokens, ctx.hostNames);

  const lastToken = tokens[tokens.length - 1];
  const cut = lastToken.lastIndexOf("/") + 1;
  const dirPrefix = lastToken.slice(0, cut);
  const fragment = lastToken.slice(cut);
  const dir = resolvePath(ctx.root, dirPrefix, ctx.cwd, ctx.homePath)?.node;
  if (!dir || dir.type !== "dir") return { newInput: input, matches: [] };

  // Versteckte Einträge immer anbieten, damit z. B. .hidden_log auffindbar ist.
  const candidates = visibleChildren(dir, true, ctx.hasFlag).filter(
    (c) =>
      !(cmd === "cd" && c.type !== "dir") &&
      !(cmd === "cat" && c.type !== "file") &&
      c.name.startsWith(fragment),
  );
  if (!candidates.length) return { newInput: input, matches: [] };

  const only = candidates.length === 1 ? candidates[0] : null;
  const name = only
    ? only.name + (only.type === "dir" ? "/" : " ")
    : commonPrefix(candidates.map((c) => c.name));
  return {
    newInput: [...tokens.slice(0, -1), dirPrefix + name].join(" "),
    matches: candidates.map((c) => (c.type === "dir" ? c.name + "/" : c.name)),
  };
}

/** Tab-Vervollständigung in einer einfachen Telnet-Sitzung. */
export function completeTelnet(
  input: string,
  hostFiles: Record<string, string[]>,
): CompleteResult {
  const tokens = input.split(/\s+/);
  if (tokens.length === 1) return completeWord(tokens, TELNET_COMMANDS);
  if (!["cat", "more", "type"].includes(tokens[0].toLowerCase()))
    return { newInput: input, matches: [] };
  return completeWord(tokens, Object.keys(hostFiles).sort());
}
