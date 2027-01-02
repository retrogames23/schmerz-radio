import { useState, type ReactNode } from "react";
import { FastWebChatRoom } from "../fastweb/ChatRoom";
import { useT, type T } from "@/i18n";

/** FastWeb: das Netz der Nerds in E71, läuft auf eigenem Schirm. */
type SiteKey =
  | "start.fastweb.us"
  | "amiga-zone.us"
  | "amiga-zone.us/cheats"
  | "amiga-zone.us/mods"
  | "amiga-zone.us/forum"
  | "freie-presse.us"
  | "freie-presse.us/quarantaene"
  | "freie-presse.us/frequenz"
  | "gaestebuch.fastweb.us"
  | "chat.fastweb.us"
  | "weltzeit.us"
  | "weltzeit.us/wechselkurse"
  | "radio.untergrund.us"
  | "radio.untergrund.us/sendeplan";

function FastLink({
  to,
  onGo,
  children,
}: {
  to: SiteKey;
  onGo: (s: SiteKey) => void;
  children: ReactNode;
}) {
  return (
    <a
      href="#"
      onClick={(e) => {
        e.preventDefault();
        onGo(to);
      }}
      style={{ color: "#0000ee", textDecoration: "underline", cursor: "pointer" }}
    >
      {children}
    </a>
  );
}

function siteBody(key: SiteKey, go: (s: SiteKey) => void, t: T): { title: string; body: ReactNode } {
  switch (key) {
    case "start.fastweb.us":
      return {
        title: "FastWeb · Start",
        body: (
          <div style={{ fontFamily: "Times, serif", color: "#000022" }}>
            <h1 style={{ background: "#000099", color: "#ffff00", padding: 4, margin: 0 }}>
              {t("FastWeb — Das Tor zur Welt")}
            </h1>
            <p>{t("Willkommen, Surfer! Die Top-Seiten dieser Woche:")}</p>
            <ul>
              <li>
                <FastLink to="amiga-zone.us" onGo={go}>
                  amiga-zone.us
                </FastLink>{" "}
                {t("— alles für den 500er, 1200er, 4000er")}
              </li>
              <li>
                <FastLink to="freie-presse.us" onGo={go}>
                  freie-presse.us
                </FastLink>{" "}
                {t("— Mitteleuropa-Beobachter")}
              </li>
              <li>
                <FastLink to="gaestebuch.fastweb.us" onGo={go}>
                  gaestebuch.fastweb.us
                </FastLink>{" "}
                {t("— sag Hallo!")}
              </li>
              <li>
                <FastLink to="chat.fastweb.us" onGo={go}>
                  chat.fastweb.us
                </FastLink>{" "}
                {t("— #amiga-zone, live mit anderen Surfern quatschen")}
              </li>
              <li>
                <FastLink to="weltzeit.us" onGo={go}>
                  weltzeit.us
                </FastLink>{" "}
                {t("— Uhrzeit, Wetter, Kurse")}
              </li>
              <li>
                <FastLink to="radio.untergrund.us" onGo={go}>
                  radio.untergrund.us
                </FastLink>{" "}
                {t("— Frequenzen außerhalb des Sektornetzes")}
              </li>
            </ul>
            <p style={{ fontSize: 16, color: "#666" }}>
              {t("Über 12.418 indizierte Seiten · Hosted in Sunnyvale, CA · Best viewed at 640×480")}
            </p>
          </div>
        ),
      };
    case "amiga-zone.us":
      return {
        title: "Amiga Zone",
        body: (
          <div
            style={{
              background: "#000",
              color: "#0f0",
              fontFamily: "Werkbank, monospace",
              padding: 8,
            }}
          >
            <pre style={{ margin: 0 }}>{`   ___    __  __ ___ ___   _
  / _ |  /  |/  /  _/ _ \\ /_\\
 / __ | / /|_/ // // // /_\\ \\
/_/ |_|/_/  /_/___/____/\\_/\\_\\
        AMIGA ZONE — since 1989`}</pre>
            <p>{t("» 880 KB pro Diskette. PCs können einpacken.")}</p>
            <p>{t("» Bereiche:")}</p>
            <ul>
              <li>
                <FastLink to="amiga-zone.us/cheats" onGo={go}>
                  Cheats
                </FastLink>
              </li>
              <li>
                <FastLink to="amiga-zone.us/mods" onGo={go}>
                  {t("MOD-Sammlung")}
                </FastLink>
              </li>
              <li>
                <FastLink to="amiga-zone.us/forum" onGo={go}>
                  Forum
                </FastLink>
              </li>
              <li>
                <FastLink to="start.fastweb.us" onGo={go}>
                  {t("« zurück zur Startseite")}
                </FastLink>
              </li>
            </ul>
          </div>
        ),
      };
    case "amiga-zone.us/cheats":
      return {
        title: "Amiga Zone — Cheats",
        body: (
          <div
            style={{
              background: "#000",
              color: "#0f0",
              fontFamily: "Werkbank, monospace",
              padding: 8,
            }}
          >
            <h3>== Cheats ==</h3>
            <pre style={{ margin: 0 }}>{t(`Lemmings ............ Tippe LEMMINGS im Titelscreen
Turrican II ......... Pause + HELP = Smartbomb
Shadow of the Beast . Auf Titelbild: 1, 9, 8, 9
Monkey Island ....... Im Pub: Insult-Sword auswählen
North & South ....... CTRL+ALT = Frieden, sofort
Speedball 2 ......... Spielername "ICEMAN" = Maxstats`)}</pre>
            <p>
              <FastLink to="amiga-zone.us" onGo={go}>
                {t("« zurück")}
              </FastLink>
            </p>
          </div>
        ),
      };
    case "amiga-zone.us/mods":
      return {
        title: "Amiga Zone — MODs",
        body: (
          <div
            style={{
              background: "#000",
              color: "#0f0",
              fontFamily: "Werkbank, monospace",
              padding: 8,
            }}
          >
            <h3>== ProTracker MODs ==</h3>
            <pre style={{ margin: 0 }}>{`space_debris.mod      54 KB   ★★★★★
enigma.mod            81 KB   ★★★★★
klisje_paa_klisje.mod 38 KB   ★★★★
condom_corruption.mod 96 KB   ★★★
axel_f.mod            44 KB   ★★★★
chip_in_disco.mod     22 KB   ★★★`}</pre>
            <p>{t("(Download über Diskette FastWeb:Downloads/)")}</p>
            <p>
              <FastLink to="amiga-zone.us" onGo={go}>
                {t("« zurück")}
              </FastLink>
            </p>
          </div>
        ),
      };
    case "amiga-zone.us/forum":
      return {
        title: "Amiga Zone — Forum",
        body: (
          <div
            style={{
              background: "#000",
              color: "#0f0",
              fontFamily: "Werkbank, monospace",
              padding: 8,
            }}
          >
            <h3>{t("== Forum (letzte Beiträge) ==")}</h3>
            <pre style={{ margin: 0 }}>{t(`[Hardware]   "Akku-Wechsel A1200 ohne Tod?"   12 Antw.
[Coding]     "Copperlist tearing bei 50Hz"     7 Antw.
[Off-Topic]  "Sektornetz down in Sektor 28?"  34 Antw.
[Trade]      "Tausche A4000T gegen Turbokarte" 2 Antw.
[Mythen]     "104,6 MHz — wer hat schon mal?" 89 Antw.`)}</pre>
            <p>
              <FastLink to="amiga-zone.us" onGo={go}>
                {t("« zurück")}
              </FastLink>
            </p>
          </div>
        ),
      };
    case "freie-presse.us":
      return {
        title: "Freie Presse — Mitteleuropa-Beobachter",
        body: (
          <div style={{ fontFamily: "Times, serif", background: "#fdfaf0", padding: 8 }}>
            <h2 style={{ marginTop: 0 }}>{t("Freie Presse")}</h2>
            <p>{t("Top-Meldungen heute:")}</p>
            <ul>
              <li>
                <FastLink to="freie-presse.us/quarantaene" onGo={go}>
                  {t("Mandatsgebiet Mitteleuropa: Quarantäne-Zahlen weiter unklar")}
                </FastLink>
              </li>
              <li>
                <FastLink to="freie-presse.us/frequenz" onGo={go}>
                  {t("Frequenz 104,6 — Mythos oder Methode?")}
                </FastLink>
              </li>
            </ul>
            <p style={{ fontSize: 16, lineHeight: "18px", color: "#666" }}>
              {t("Redaktion: Sunnyvale · Druck: Toronto · ISSN 0935-77-12")}
            </p>
            <p>
              <FastLink to="start.fastweb.us" onGo={go}>
                {t("« Startseite")}
              </FastLink>
            </p>
          </div>
        ),
      };
    case "freie-presse.us/quarantaene":
      return {
        title: "Freie Presse — Quarantäne",
        body: (
          <div style={{ fontFamily: "Times, serif", background: "#fdfaf0", padding: 8 }}>
            <h2 style={{ marginTop: 0 }}>{t("Quarantäne-Zahlen weiter unklar")}</h2>
            <p>
              {t("Beobachter im Ausland schätzen, dass seit Beginn des Mandats über 40.000 Wohneinheiten wegen Lüftungs- und Sanierungsmängeln zeitweise gesperrt waren. Die Verwaltung des Mandatsgebiets führt darüber keine öffentliche Statistik.")}
            </p>
            <p>
              {t("Bewohner berichten weniger von Härte als von Gleichgültigkeit: Anträge, die monatelang unbearbeitet bleiben, Aushänge zur „Resonanz-Hygiene\", die jeder anders auslegt, und Zuständigkeiten, die sich im Kreis drehen.")}
            </p>
            <p>
              <FastLink to="freie-presse.us" onGo={go}>
                {t("« zurück")}
              </FastLink>
            </p>
          </div>
        ),
      };
    case "freie-presse.us/frequenz":
      return {
        title: "Freie Presse — 104,6",
        body: (
          <div style={{ fontFamily: "Times, serif", background: "#fdfaf0", padding: 8 }}>
            <h2 style={{ marginTop: 0 }}>{t("Frequenz 104,6 — Mythos oder Methode?")}</h2>
            <p>
              {t("Einzelne Bastler berichten von einem Träger auf 104,6, den keine Behörde führt. Keine Musik, keine Sprache — nur ein gleichmäßiges Signal, das mit selbstgebauten Empfängern eine bedrückende Stimmung, manchmal Kopfschmerz auslösen soll. Reichweite: angeblich ein einzelnes Plattenbau-Karree. Die Verwaltung kennt das Phänomen nach unseren Informationen nicht.")}
            </p>
            <p>
              {t("Wir bleiben dran. Hinweise bitte verschlüsselt an presse@freie-presse.us — PGP-Key auf Anfrage.")}
            </p>
            <p>
              <FastLink to="radio.untergrund.us" onGo={go}>
                {t("→ siehe radio.untergrund.us")}
              </FastLink>
            </p>
            <p>
              <FastLink to="freie-presse.us" onGo={go}>
                {t("« zurück")}
              </FastLink>
            </p>
          </div>
        ),
      };
    case "gaestebuch.fastweb.us":
      return {
        title: "Gästebuch",
        body: (
          <div
            style={{
              background: "#ffccff",
              color: "#330033",
              padding: 8,
              fontFamily: "Comic Sans MS, sans-serif",
            }}
          >
            <div style={{ overflow: "hidden", whiteSpace: "nowrap" }}>
              <span className="am-marquee">{t("★彡 Willkommen im Gästebuch! Trag dich ein! 彡★")}</span>
            </div>
            <p>{t("--- ZakMcKracken_92 (CA): „Geile Page, weiter so!!!\"")}</p>
            <p>{t("--- amiga4ever (Basel): „grüße aus basel :)\"")}</p>
            <p>{t("--- detlev_e71 (Sektor): „funktioniert das hier eigentlich noch jemand\"")}</p>
            <p>{t("--- ??? (?): „wenn ihr das hier lest, hört das radio nicht weg.\"")}</p>
            <p>{t("--- piratin42 (Rotterdam): „wer hat noch das X-COPY pro original??\"")}</p>
            <p style={{ fontSize: 10 }}>{t("[ 117 Einträge · Seite 1 von 12 ]")}</p>
            <p>
              <FastLink to="start.fastweb.us" onGo={go}>
                {t("« Startseite")}
              </FastLink>
            </p>
          </div>
        ),
      };
    case "chat.fastweb.us":
      return {
        title: "chat.fastweb.us · #amiga-zone",
        body: <FastWebChatRoom />,
      };
    case "weltzeit.us":
      return {
        title: "Weltzeit",
        body: (
          <div style={{ fontFamily: "Werkbank, monospace", padding: 8 }}>
            <h3 style={{ marginTop: 0 }}>{t("Weltzeit · Wetter")}</h3>
            <pre style={{ margin: 0 }}>{t(`San Francisco   06:14   Klar       12°C
New York        09:14   Bewölkt     7°C
London          14:14   Regen       9°C
Rotterdam       15:14   Smog       11°C
Mandatsgebiet   --:--   [ keine Verbindung ]
Tokio           23:14   Regen      14°C`)}</pre>
            <p>
              <FastLink to="weltzeit.us/wechselkurse" onGo={go}>
                {t("→ Wechselkurse")}
              </FastLink>
            </p>
            <p>
              <FastLink to="start.fastweb.us" onGo={go}>
                {t("« Startseite")}
              </FastLink>
            </p>
          </div>
        ),
      };
    case "weltzeit.us/wechselkurse":
      return {
        title: "Weltzeit — Wechselkurse",
        body: (
          <div style={{ fontFamily: "Werkbank, monospace", padding: 8 }}>
            <h3 style={{ marginTop: 0 }}>{t("Wechselkurse (informell)")}</h3>
            <pre style={{ margin: 0 }}>{t(`1 USD          = 25 RM (offiziell, Mandat)
1 USD          = 88 RM (Schwarzmarkt)
1 GBP          = 41 RM
1 CHF          = 18 RM
1 SEK          = 3.2 RM
1 RUB          = 0.42 RM (Block B, offiziell)
1 JPY          = 0.013 USD

Hinweis: Kurse für das Mandatsgebiet sind
nicht Teil des Sektornetzes und nicht
offiziell. Verwendung auf eigenes Risiko.`)}</pre>
            <p>
              <FastLink to="weltzeit.us" onGo={go}>
                {t("« zurück")}
              </FastLink>
            </p>
          </div>
        ),
      };
    case "radio.untergrund.us":
      return {
        title: "Radio Untergrund",
        body: (
          <div
            style={{
              background: "#111",
              color: "#ddd",
              fontFamily: "Werkbank, monospace",
              padding: 8,
            }}
          >
            <h2 style={{ color: "#ff5555", marginTop: 0 }}>radio.untergrund.us</h2>
            <p>{t("Liste freier Sender außerhalb des Sektornetzes (Stand 10/97):")}</p>
            <pre style={{ margin: 0, color: "#9f9" }}>{t(` 87.6   Pirat Süd     (mobil, A4)
 92.3   Westwelle     (NL-Grenze)
 99.1   Nachtzug      (Oslo, nach 23h)
104.6   ??            (Mandatsgebiet, Schmalband)
106.2   Hafen-FM      (Rotterdam)
108.0   Notruf-Welle  (offiziell, gestört)`)}</pre>
            <p>
              <FastLink to="radio.untergrund.us/sendeplan" onGo={go}>
                {t("→ Sendeplan 104,6 (rekonstruiert)")}
              </FastLink>
            </p>
            <p>
              <FastLink to="start.fastweb.us" onGo={go}>
                {t("« Startseite")}
              </FastLink>
            </p>
          </div>
        ),
      };
    case "radio.untergrund.us/sendeplan":
      return {
        title: "104,6 — Sendeplan",
        body: (
          <div
            style={{
              background: "#111",
              color: "#ddd",
              fontFamily: "Werkbank, monospace",
              padding: 8,
            }}
          >
            <h3 style={{ color: "#ff5555", marginTop: 0 }}>104,6 MHz — Beobachtungsprotokoll</h3>
            <pre style={{ margin: 0 }}>{t(`Mo  ganztags  Träger, unmoduliert
Di  ganztags  Träger, unmoduliert
Mi  ganztags  Träger, Pegel leicht höher
Do  ganztags  Träger, Pegel konstant
Fr  ganztags  Träger, unmoduliert
Sa  ganztags  Träger, unmoduliert
So  ganztags  Träger, unmoduliert

Musik: keine. Ansagen: keine. Sendeschluss: keiner.`)}</pre>
            <p style={{ color: "#fc8" }}>
              {t("Hinweis: Kein Programm, kein Betreiber bekannt. Wer einen Empfänger dafür baut, tut das auf eigenes Risiko — mehrere Hörer berichten von schlechten Nächten.")}
            </p>
            <p>
              <FastLink to="radio.untergrund.us" onGo={go}>
                {t("« zurück")}
              </FastLink>
            </p>
          </div>
        ),
      };
  }
}

export function FastWebBrowser() {
  const t = useT();
  const [history, setHistory] = useState<SiteKey[]>(["start.fastweb.us"]);
  const [idx, setIdx] = useState(0);
  const site = history[idx];
  const go = (s: SiteKey) => {
    const next = history.slice(0, idx + 1).concat(s);
    setHistory(next);
    setIdx(next.length - 1);
  };
  const back = () => idx > 0 && setIdx(idx - 1);
  const fwd = () => idx < history.length - 1 && setIdx(idx + 1);
  const home = () => go("start.fastweb.us");
  const { title, body } = siteBody(site, go, t);

  return (
    <div
      style={{ display: "flex", flexDirection: "column", height: "100%", background: "#dddddd" }}
    >
      {/* Toolbar */}
      <div
        style={{
          background: "#bbbbbb",
          borderBottom: "2px solid #000",
          padding: 4,
          display: "flex",
          gap: 4,
          alignItems: "center",
        }}
      >
        <ToolbarButton onClick={back} disabled={idx === 0}>
          ◀
        </ToolbarButton>
        <ToolbarButton onClick={fwd} disabled={idx >= history.length - 1}>
          ▶
        </ToolbarButton>
        <ToolbarButton onClick={home}>⌂</ToolbarButton>
        <div
          style={{
            flex: 1,
            background: "#fff",
            border: "1px inset #888",
            padding: "1px 6px",
            fontSize: 16,
            lineHeight: "18px",
            color: "#000",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          http://{site}/
        </div>
      </div>
      <div style={{ display: "flex", flex: 1, minHeight: 0 }}>
        {/* Bookmarks */}
        <div
          style={{
            width: 196,
            background: "#bbb",
            borderRight: "2px solid #000",
            padding: 4,
            fontSize: 16,
            lineHeight: "18px",
            color: "#000",
            overflow: "auto",
          }}
        >
          <div style={{ fontWeight: "bold", marginBottom: 4 }}>Bookmarks</div>
          {(
            [
              "start.fastweb.us",
              "amiga-zone.us",
              "freie-presse.us",
              "gaestebuch.fastweb.us",
              "chat.fastweb.us",
              "weltzeit.us",
              "radio.untergrund.us",
            ] as SiteKey[]
          ).map((url) => (
            <button
              key={url}
              type="button"
              onClick={() => go(url)}
              style={{
                display: "block",
                width: "100%",
                textAlign: "left",
                background: site === url ? "#000099" : "transparent",
                color: site === url ? "#fff" : "#000",
                border: "none",
                padding: "2px 4px",
                marginBottom: 1,
                cursor: "pointer",
                fontFamily: "Werkbank, monospace",
                fontSize: 16,
                lineHeight: "18px",
                touchAction: "manipulation",
              }}
            >
              {url}
            </button>
          ))}
        </div>
        <div style={{ flex: 1, overflow: "auto", background: "#fff" }}>
          <div
            style={{
              background: "#eee",
              borderBottom: "1px solid #888",
              padding: "2px 8px",
              fontSize: 16,
              lineHeight: "18px",
              color: "#000",
            }}
          >
            {t(title)}
          </div>
          <div style={{ padding: 8 }}>{body}</div>
        </div>
      </div>
    </div>
  );
}

function ToolbarButton({
  onClick,
  disabled,
  children,
}: {
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      style={{
        background: disabled ? "#999" : "#ccc",
        border: "1px outset #fff",
        color: "#000",
        padding: "2px 8px",
        cursor: disabled ? "default" : "pointer",
        fontFamily: "Werkbank, monospace",
        fontSize: 16,
        touchAction: "manipulation",
      }}
    >
      {children}
    </button>
  );
}
