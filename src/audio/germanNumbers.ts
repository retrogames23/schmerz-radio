/**
 * Schreibt Zahlen und Codes aus, damit sie deutsch gesprochen werden:
 * „E67“ → „E siebenundsechzig“, Tür „2613“ → „sechsundzwanzig dreizehn“,
 * „104,6“ → „einhundertvier Komma sechs“. Text ohne Ziffern bleibt gleich.
 */
const ONES = [
  "null",
  "eins",
  "zwei",
  "drei",
  "vier",
  "fünf",
  "sechs",
  "sieben",
  "acht",
  "neun",
  "zehn",
  "elf",
  "zwölf",
  "dreizehn",
  "vierzehn",
  "fünfzehn",
  "sechzehn",
  "siebzehn",
  "achtzehn",
  "neunzehn",
];
const TENS = [
  "",
  "",
  "zwanzig",
  "dreißig",
  "vierzig",
  "fünfzig",
  "sechzig",
  "siebzig",
  "achtzig",
  "neunzig",
];
const stem = (n: number) => (n === 1 ? "ein" : words(n));

/** 0 bis 999 999 als Wort. */
export function words(n: number): string {
  if (n < 20) return ONES[n];
  if (n < 100) return n % 10 ? `${stem(n % 10)}und${TENS[Math.floor(n / 10)]}` : TENS[n / 10];
  const [unit, name] = n < 1000 ? [100, "hundert"] : [1000, "tausend"];
  return `${stem(Math.floor(n / unit))}${name}${n % unit ? words(n % unit) : ""}`;
}
const digits = (s: string) => [...s].map((d) => ONES[+d]).join(" ");

const ORDINAL: Record<number, string> = { 1: "erst", 3: "dritt", 7: "siebt", 8: "acht" };
const ordinal = (n: number, end: string) => (ORDINAL[n] ?? words(n) + (n < 20 ? "t" : "st")) + end;
const year = (n: number) =>
  n < 2000 && n % 1000 >= 100
    ? `${words(Math.floor(n / 100))}hundert${n % 100 ? words(n % 100) : ""}`
    : words(n);

/** Einzelne Zifferngruppe ohne Zusammenhang. */
function plain(d: string): string {
  if (d.length > 1 && d.startsWith("0")) return digits(d);
  if (d.length > 4) return digits(d);
  const n = +d;
  // Türen, Apparate und Vorgänge liest man in zwei Blöcken, runde Zahlen am Stück.
  return d.length === 4 && n % 100
    ? `${words(Math.floor(n / 100))} ${n % 100 < 10 ? "null " : ""}${words(n % 100)}`
    : words(n);
}

const MONTHS = "Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember";
const DATIVE = /\b(?:am|dem|vom|zum|ab|bis|seit|den|der)\s$/i;

export function speakable(text: string): string {
  if (!/\d/.test(text)) return text;
  return (
    text
      // Datum: 06.11.1997, 15.11.
      .replace(
        /(?<![\d.])(\d{1,2})\.(0?[1-9]|1[0-2])\.(?:(\d{4})\b|(?!\d))/g,
        (_m, d, mo, y, at: number, all: string) => {
          const end = DATIVE.test(all.slice(0, at)) ? "en" : "er";
          return `${ordinal(+d, end)} ${ordinal(+mo, end)}${y ? ` ${year(+y)}` : ""}`;
        },
      )
      .replace(
        new RegExp(`\\b(\\d{1,2})\\. (?=${MONTHS})`, "g"),
        (_m, d, at: number, all: string) =>
          `${ordinal(+d, /\bder\s$/i.test(all.slice(0, at)) ? "e" : "en")} `,
      )
      // Fassungen: v2.3.1, Version 1.3; Tausender: 1.240
      .replace(/\bv(?=\d)/g, "Version ")
      .replace(/\b(\d{1,3})\.(\d{3})\b(?!\.\d)/g, (_m, a, b) => words(+a * 1000 + +b))
      .replace(/(\w)\.(?=[a-z]?\d)/g, "$1 Punkt ")
      .replace(/(\d)\.(?=\d)/g, "$1 Punkt ")
      .replace(/§\s*(?=\d)/g, "Paragraf ")
      .replace(/\bAbs\. (?=\d)/g, "Absatz ")
      .replace(/['’](?=\d\d\b)/g, "")
      .replace(/(\d)–0?(?=\d)/g, "$1 bis ")
      .replace(/(\d)\/(?=[\dA-Z])/g, "$1 Strich ")
      .replace(/(\d+),(\d+)/g, (_m, a, b) => `${words(+a)} Komma ${digits(b)}`)
      .replace(/\b1 (?=Grad|Prozent)/g, "ein ")
      .replace(/\b1W(?=\d)/g, "ein W")
      // Jahre. „in 1534“ ist dagegen immer ein Zimmer.
      .replace(/(?<![\w/-])1[4-9]\d\d(?![\w/-])/g, (d, at: number, all: string) =>
        /(?:\b(?:in|aus|Zimmer|Raum|Tür|Wohnung|Apparat|Vorgang)|Strich) $/.test(all.slice(0, at))
          ? d
          : year(+d),
      )
      // Codes: E67, B3a, A2000 und Zusätze wie 26er, 3a
      .replace(
        /([A-Za-zÄÖÜäöüß])(?=\d)/g,
        (_m, l: string, at: number, all: string) =>
          `${/[A-Za-zÄÖÜäöüß]/.test(all[at - 1] ?? "") ? l : l.toUpperCase()} `,
      )
      .replace(/(\d+)er\b/g, (_m, d) => `${words(+d)}er`)
      .replace(/(\d)(?=[A-Za-zÄÖÜäöü])/g, "$1 ")
      .replace(/\d+/g, plain)
  );
}
