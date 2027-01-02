/** Liest alle festen Texte aus dem Quelltext (ohne Tests und KI-Aufträge). */
import { readdirSync, readFileSync } from "node:fs";
import ts from "typescript";

const GERMAN =
  /[äöüßÄÖÜ„“]|\b(der|die|das|ein|eine|und|ist|nicht|du|dein|Sie|ich|mit|auf|zu|im|von|für|den|dem|kein|noch|hier|nur|wird|bitte)\b/;
/** KI-Aufträge, Entwicklerwerkzeuge und Serverteile zeigt das Spiel nicht an. */
const SKIP =
  /\.test\.|\.gen\.|integrations|components\/ui|\/dev\/|\/i18n\/|[pP]rompt|npcPersonas|herbertFakten|\.server\.|\.functions\./;

export interface SourceTexts {
  /** Jede feste Zeichenkette: Ein Schlüssel im Katalog muss hier vorkommen. */
  all: Set<string>;
  /** Id und Eigenschaftsnamen, also alles, was ein Zusammenhang sein kann. */
  names: Set<string>;
  /** Argumente von `t("…")`. */
  direct: Set<string>;
  /** Deutscher Text je Bereich. */
  german: Map<string, Set<string>>;
  /** Deutsche Sätze mit eingesetzten Werten. Erst mit Platzhaltern übersetzbar. */
  composed: { at: string; text: string }[];
  /** Deutscher Text, der fest im Aufbau einer Komponente steht. */
  hardWired: { at: string; text: string }[];
}

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(`${dir}/${e.name}`) : [`${dir}/${e.name}`],
  );

const area = (file: string) => {
  const parts = file.split("/");
  return parts.slice(0, file.startsWith("src/game/") && parts.length > 3 ? 3 : 2).join("/");
};

/** `"a" + "b"` gilt als ein Satz. */
function literal(n: ts.Node): string | null {
  if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) return n.text;
  if (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.PlusToken) {
    const left = literal(n.left);
    const right = literal(n.right);
    return left !== null && right !== null ? left + right : null;
  }
  return null;
}

export function readSource(root = "src"): SourceTexts {
  const out: SourceTexts = {
    all: new Set(),
    names: new Set(["", "sprecher"]),
    direct: new Set(),
    german: new Map(),
    composed: [],
    hardWired: [],
  };
  for (const file of files(root).filter((f) => /\.tsx?$/.test(f) && !SKIP.test(f))) {
    const src = ts.createSourceFile(
      file,
      readFileSync(file, "utf8"),
      ts.ScriptTarget.Latest,
      true,
      file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
    );
    const at = (n: ts.Node) =>
      `${file}:${src.getLineAndCharacterOfPosition(n.getStart(src)).line + 1}`;
    const inT = (n: ts.Node): boolean => {
      for (let c = n, p = n.parent; p; c = p, p = p.parent)
        if (ts.isCallExpression(p))
          return ts.isIdentifier(p.expression) && p.expression.text === "t" && p.arguments[0] === c;
      return false;
    };
    const visit = (n: ts.Node) => {
      if (ts.isPropertyAssignment(n) && !ts.isComputedPropertyName(n.name))
        out.names.add(n.name.text);
      const text = literal(n);
      if (text !== null) {
        out.all.add(text);
        out.names.add(text);
        if (!text) return;
        if (inT(n)) out.direct.add(text);
        else if (/\s/.test(text.trim()) && GERMAN.test(text)) {
          const key = area(file);
          if (!out.german.has(key)) out.german.set(key, new Set());
          out.german.get(key)?.add(text);
          if (file.endsWith(".tsx") && ts.isJsxAttribute(n.parent))
            out.hardWired.push({ at: at(n), text });
        }
        return;
      }
      if (ts.isTemplateExpression(n)) {
        const shape =
          n.head.text +
          n.templateSpans.map((s) => `{${s.expression.getText(src)}}${s.literal.text}`).join("");
        if (GERMAN.test(n.head.text + n.templateSpans.map((s) => ` ${s.literal.text}`).join("")))
          out.composed.push({ at: at(n), text: shape });
      }
      if (ts.isJsxText(n) && /\p{L}{3}/u.test(n.text) && GERMAN.test(n.text))
        out.hardWired.push({ at: at(n), text: n.text.trim().replace(/\s+/g, " ") });
      ts.forEachChild(n, visit);
    };
    visit(src);
  }
  return out;
}
