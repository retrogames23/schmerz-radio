import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";

/** Konto-Mails: E-Mail bestätigen, neues Passwort und so weiter. */
export type AuthMailKind =
  "signup" | "invite" | "magiclink" | "recovery" | "email_change" | "reauthentication";

interface AuthMailText {
  subject: string;
  title: string;
  body: string;
  /** Fehlt bei der Mail mit Code. */
  button?: string;
  /** Für alle, die die Mail nicht angefordert haben. */
  ignore: string;
}

export const AUTH_MAIL: Record<AuthMailKind, AuthMailText> = {
  signup: {
    subject: "Schmerz-Radio: Bestätige deine E-Mail-Adresse",
    title: "Willkommen bei Schmerz-Radio",
    body: "Schön, dass du mitspielst! Bestätige noch deine E-Mail-Adresse. Danach ist dein Konto bereit, und deine Spielstände liegen sicher in der Cloud.",
    button: "E-Mail bestätigen",
    ignore:
      "Du hast kein Konto bei Schmerz-Radio angelegt? Dann kannst du diese E-Mail ignorieren.",
  },
  invite: {
    subject: "Einladung zu Schmerz-Radio",
    title: "Du bist zu Schmerz-Radio eingeladen",
    body: "Du wurdest eingeladen, Schmerz-Radio zu spielen. Nimm die Einladung an und lege dein Konto an.",
    button: "Einladung annehmen",
    ignore: "Du hast diese Einladung nicht erwartet? Dann kannst du diese E-Mail ignorieren.",
  },
  magiclink: {
    subject: "Schmerz-Radio: Dein Link zum Anmelden",
    title: "Anmelden bei Schmerz-Radio",
    body: "Mit diesem Link meldest du dich bei Schmerz-Radio an. Er gilt nur kurze Zeit.",
    button: "Anmelden",
    ignore: "Du hast den Link nicht angefordert? Dann kannst du diese E-Mail ignorieren.",
  },
  recovery: {
    subject: "Schmerz-Radio: Passwort zurücksetzen",
    title: "Neues Passwort für Schmerz-Radio",
    body: "Du möchtest dein Passwort für Schmerz-Radio zurücksetzen. Über den Knopf legst du ein neues fest.",
    button: "Neues Passwort festlegen",
    ignore:
      "Du hast das nicht angefordert? Dann kannst du diese E-Mail ignorieren. Dein Passwort bleibt unverändert.",
  },
  email_change: {
    subject: "Schmerz-Radio: Bestätige deine neue E-Mail-Adresse",
    title: "Neue E-Mail-Adresse für Schmerz-Radio",
    body: "Du möchtest die E-Mail-Adresse deines Kontos bei Schmerz-Radio ändern. Bitte bestätige die Änderung.",
    button: "Änderung bestätigen",
    ignore: "Du hast das nicht angefordert? Dann klicke bitte nicht auf den Knopf.",
  },
  reauthentication: {
    subject: "Schmerz-Radio: Dein Bestätigungscode",
    title: "Dein Bestätigungscode",
    body: "Gib diesen Code bei Schmerz-Radio ein. Er gilt nur kurze Zeit.",
    ignore: "Du hast keinen Code angefordert? Dann kannst du diese E-Mail ignorieren.",
  },
};

export interface AuthMailProps {
  kind: AuthMailKind;
  /** Ziel des Knopfs. */
  url?: string;
  /** Adresse, um die es geht. */
  email?: string;
  /** Nur bei der Mail mit Code. */
  code?: string;
}

const SITE_URL = "https://schmerz-radio.com";

export const AuthMail = ({ kind, url, email, code }: AuthMailProps) => {
  const mail = AUTH_MAIL[kind];
  return (
    <Html lang="de" dir="ltr">
      <Head />
      <Preview>{mail.body}</Preview>
      <Body style={main}>
        <Container style={outer}>
          <Section style={card}>
            <Img
              src={`${SITE_URL}/icons/icon-192.png`}
              width="72"
              height="72"
              alt=""
              style={icon}
            />
            <Text style={brand}>SCHMERZ·RADIO</Text>
            <Text style={tagline}>auf 104,6</Text>
            <Heading style={h1}>{mail.title}</Heading>
            <Text style={text}>{mail.body}</Text>
            {email && <Text style={address}>{email}</Text>}
            {mail.button && url && (
              <Section style={buttonRow}>
                <Button href={url} style={button}>
                  {mail.button}
                </Button>
              </Section>
            )}
            {code && <Text style={codeStyle}>{code}</Text>}
          </Section>
          <Text style={footer}>{mail.ignore}</Text>
          <Text style={footer}>
            <Link href={SITE_URL} style={link}>
              schmerz-radio.com
            </Link>{" "}
            · Ein klassisches Point-and-Click-Adventure
          </Text>
        </Container>
      </Body>
    </Html>
  );
};

const mono = "'Courier New', Courier, monospace";
const sans = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
const main = { backgroundColor: "#ffffff", fontFamily: sans, margin: 0, padding: "24px 0" };
const outer = { maxWidth: "540px", margin: "0 auto", padding: "0 12px" };
const card = {
  backgroundColor: "#10150f",
  border: "1px solid #8a5a1c",
  borderRadius: "4px",
  padding: "32px 28px",
  textAlign: "center" as const,
};
const icon = { margin: "0 auto 12px", borderRadius: "12px" };
const brand = {
  color: "#e8e2d0",
  fontFamily: mono,
  fontSize: "22px",
  fontWeight: "bold" as const,
  letterSpacing: "5px",
  lineHeight: "1.2",
  margin: "0",
};
const tagline = { color: "#ffb347", fontFamily: mono, fontSize: "14px", margin: "4px 0 24px" };
const h1 = { color: "#ffb347", fontSize: "21px", fontWeight: "bold" as const, margin: "0 0 14px" };
const text = { color: "#e8e2d0", fontSize: "16px", lineHeight: "1.6", margin: "0 0 14px" };
const address = { color: "#ffffff", fontSize: "15px", margin: "0 0 14px" };
const buttonRow = { margin: "24px 0 6px", textAlign: "center" as const };
const button = {
  backgroundColor: "#ffb347",
  color: "#16120a",
  borderRadius: "3px",
  padding: "13px 24px",
  fontSize: "16px",
  fontWeight: "bold" as const,
  textDecoration: "none",
};
const codeStyle = {
  color: "#ffb347",
  fontFamily: mono,
  fontSize: "32px",
  fontWeight: "bold" as const,
  letterSpacing: "6px",
  margin: "18px 0 6px",
};
const footer = {
  color: "#6b6b6b",
  fontSize: "12px",
  lineHeight: "1.5",
  textAlign: "center" as const,
  margin: "14px 0 0",
};
const link = { color: "#8a5a1c", textDecoration: "underline" };
