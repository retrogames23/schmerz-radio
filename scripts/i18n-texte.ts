/** Liest alle festen Texte aus dem Quelltext (ohne Tests und KI-Aufträge). */
import { readdirSync, readFileSync } from "node:fs";
import ts from "typescript";
import { translate } from "../src/i18n";

const GERMAN =
  /[äöüßÄÖÜ„“]|\b(der|die|das|ein|eine|und|ist|nicht|du|dein|Sie|ich|mit|auf|zu|im|von|für|den|dem|kein|noch|hier|nur|wird|bitte)\b/;
/** KI-Aufträge und Entwicklerwerkzeuge zeigt das Spiel nicht an. */
const SKIP =
  /\.test\.|\.gen\.|integrations|components\/ui|\/dev\/|\/i18n\/|[pP]rompt|npcPersonas/;
/** Serverteile: Ihre Meldungen übersetzt erst die Anzeige, mitgezählt werden sie nicht. */
const SERVER = /\.server\.|\.functions\./;

export interface SourceTexts {
  /** Jede feste Zeichenkette: Ein Schlüssel im Katalog muss hier vorkommen. */
  all: Set<string>;
  /** Id und Eigenschaftsnamen, also alles, was ein Zusammenhang sein kann. */
  names: Set<string>;
  /** Worte, die ein Textprogramm verstehen kann (Zusammenhänge "eingabe" und "befehl"). */
  words: Set<string>;
  /** Argumente von `t("…")`. */
  direct: Set<string>;
  /** Deutscher Text je Bereich. */
  german: Map<string, Set<string>>;
  /** Deutsche Sätze mit eingesetzten Werten, mit Nummern als Platzhaltern. */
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

/** Programme mit eigenem Wortschatz. */
const TYPED = /adventureGame|adventureWorld|lottiProgram|terminal\/machines|NodeTerminal/;
/** Hier wird später umgebaut (docs/I18N_PLAN.md): DSA, eigene Seiten, KI-Gespräche. */
const LATER =
  /heroPortrait|src\/routes\/(?!__root|dsa)|vertonung|email-templates/i;
/** Auf diesen Bildschirmen ist Englisch echt: Workbench 1.3, Lizenzen, Eigennamen. */
const ENGLISH_SCREEN = /amiga|Amiga/;
const NAMES =
  /^(SCHMERZ·?|Stephan Dörner|Bornholmer Str\. 89|10439 Berlin|SCHMERZ·RADIO|RADIO|Schmerz-Radio|GitHub|BLOCKFALL|Tjark|PDF|Esc|Built with Lovable|☕ Buy me a coffee|@keyframes .*|FastWeb|PayPal|Stripe|E-?Mail|[\w.]+@[\w.]+|MHz|NODE-MAINT 5610|\w+>|.*&lt;.*|node-5610#|Kai Krösche \(|Creative Commons BY-SA 4\.0|LICENSE-ASSETS|ESC|L\. Worag|I\. Brendt|\/quit|#?[\w-]+(\.[\w-]+)+(\/\w*)?)$/;
const TEXT_ATTRIBUTES = new Set(["aria-label", "title", "placeholder", "alt"]);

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

/**
 * Satz mit eingesetzten Werten als Muster: `Status: ${x}` und "Status: " + x
 * werden beide zu "Status: {1}". Ohne genug festen Wortlaut gibt es keins.
 */
function shapeOf(n: ts.Node): string | null {
  let count = 0;
  const part = (e: ts.Node): string => {
    while (ts.isParenthesizedExpression(e)) e = e.expression;
    const text = literal(e);
    if (text !== null) return text;
    if (ts.isTemplateExpression(e))
      return e.head.text + e.templateSpans.map((s) => part(s.expression) + s.literal.text).join("");
    if (ts.isBinaryExpression(e) && e.operatorToken.kind === ts.SyntaxKind.PlusToken)
      return part(e.left) + part(e.right);
    return `{${++count}}`;
  };
  if (!ts.isTemplateExpression(n) && !ts.isBinaryExpression(n)) return null;
  const shape = part(n);
  const fixed = shape.replace(/\{\d+\}/g, "");
  return count && /\p{L}{3}/u.test(fixed) ? shape : null;
}

export function readSource(root = "src"): SourceTexts {
  const out: SourceTexts = {
    all: new Set(),
    names: new Set(["", "sprecher"]),
    words: new Set(),
    direct: new Set(),
    german: new Map(),
    composed: [],
    hardWired: [],
  };
  const add = (file: string, text: string) => {
    if (SERVER.test(file)) return;
    const key = area(file);
    if (!out.german.has(key)) out.german.set(key, new Set());
    out.german.get(key)?.add(text);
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
      for (let c = n, p = n.parent; p; c = p, p = p.parent) {
        // In `t(x === "a" ? "ja" : "nein")` ist "a" kein Text.
        if (ts.isConditionalExpression(p) && p.condition === c) return false;
        if (ts.isCallExpression(p))
          return ts.isIdentifier(p.expression) && p.expression.text === "t" && p.arguments[0] === c;
      }
      return false;
    };
    const hardWired = (n: ts.Node, raw: string) => {
      const text = raw.trim().replace(/\s+/g, " ");
      if (!/\p{L}{3}/u.test(text) || LATER.test(file) || NAMES.test(text) || devOnly(n)) return;
      if (ENGLISH_SCREEN.test(file) && !GERMAN.test(text)) return;
      out.hardWired.push({ at: at(n), text });
    };
    /** Nur für Entwickler sichtbar: `dev && …` und die Bearbeitung `editing ? … : …`. */
    const devOnly = (n: ts.Node): boolean => {
      for (let c = n, p = n.parent; p; c = p, p = p.parent) {
        if (ts.isBinaryExpression(p) && p.right === c && /^dev/.test(p.left.getText(src)))
          return true;
        if (
          ts.isConditionalExpression(p) &&
          p.whenTrue === c &&
          p.condition.getText(src) === "editing"
        )
          return true;
      }
      return false;
    };
    /** Steht der Text ohne Umweg im Bild, auch als `{offen ? "Mehr" : "Weniger"}`? */
    const shown = (n: ts.Node): boolean => {
      const p = n.parent;
      if (ts.isJsxAttribute(p)) return TEXT_ATTRIBUTES.has(p.name.getText(src));
      if (ts.isConditionalExpression(p)) return p.condition !== n && shown(p);
      if (ts.isBinaryExpression(p))
        return (
          p.operatorToken.kind !== ts.SyntaxKind.EqualsEqualsEqualsToken &&
          p.operatorToken.kind !== ts.SyntaxKind.ExclamationEqualsEqualsToken &&
          shown(p)
        );
      if (ts.isParenthesizedExpression(p) || ts.isTemplateSpan(p) || ts.isTemplateExpression(p))
        return shown(p);
      if (!ts.isJsxExpression(p)) return false;
      return ts.isJsxAttribute(p.parent)
        ? TEXT_ATTRIBUTES.has(p.parent.name.getText(src))
        : ts.isJsxElement(p.parent) || ts.isJsxFragment(p.parent);
    };
    const visit = (n: ts.Node) => {
      if (ts.isPropertyAssignment(n) && !ts.isComputedPropertyName(n.name))
        out.names.add(n.name.text);
      const text = literal(n);
      if (text !== null) {
        out.all.add(text);
        out.names.add(text);
        if (TYPED.test(file)) for (const w of text.split(/\s+/)) out.words.add(w);
        if (!text) return;
        if (inT(n)) out.direct.add(text);
        else if (/\s/.test(text.trim()) && GERMAN.test(text)) {
          add(file, text);
        }
        if (!inT(n) && shown(n)) hardWired(n, text);
        return;
      }
      const shape = shapeOf(n);
      if (shape !== null) {
        out.all.add(shape);
        if (GERMAN.test(shape)) {
          out.composed.push({ at: at(n), text: shape });
          add(file, shape);
        }
      }
      if (ts.isJsxText(n)) hardWired(n, n.text);
      ts.forEachChild(n, visit);
    };
    visit(src);
  }
  return out;
}

/**
 * Prüft Texte, wie sie im Spiel erscheinen: Steht der Satz so im Quelltext oder
 * passt er zu einem zusammengesetzten? Sonst kann ihn kein Katalog übersetzen.
 */
export function translatable(source: SourceTexts): (text: string) => boolean {
  const marks = Object.fromEntries([...source.all].map((s) => [s, `✓${s}`]));
  return (text) => !/\p{L}{2}/u.test(text) || translate("en", { "": marks }, text) !== text;
}
