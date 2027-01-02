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

const AUTH_MAIL_EN: Record<AuthMailKind, AuthMailText> = {
  signup: {
    subject: "Schmerz-Radio: confirm your email address",
    title: "Welcome to Schmerz-Radio",
    body: "Good to have you with us! Just confirm your email address. Then your account is ready, and your saved games are safe in the cloud.",
    button: "Confirm email",
    ignore: "You did not create an account with Schmerz-Radio? Then you can ignore this email.",
  },
  invite: {
    subject: "An invitation to Schmerz-Radio",
    title: "You are invited to Schmerz-Radio",
    body: "You have been invited to play Schmerz-Radio. Accept the invitation and create your account.",
    button: "Accept invitation",
    ignore: "You were not expecting this invitation? Then you can ignore this email.",
  },
  magiclink: {
    subject: "Schmerz-Radio: your sign-in link",
    title: "Sign in to Schmerz-Radio",
    body: "This link signs you in to Schmerz-Radio. It only works for a short time.",
    button: "Sign in",
    ignore: "You did not ask for this link? Then you can ignore this email.",
  },
  recovery: {
    subject: "Schmerz-Radio: reset your password",
    title: "New password for Schmerz-Radio",
    body: "You asked to reset your password for Schmerz-Radio. Use the button to choose a new one.",
    button: "Choose a new password",
    ignore:
      "You did not ask for this? Then you can ignore this email. Your password stays the same.",
  },
  email_change: {
    subject: "Schmerz-Radio: confirm your new email address",
    title: "New email address for Schmerz-Radio",
    body: "You asked to change the email address of your Schmerz-Radio account. Please confirm the change.",
    button: "Confirm change",
    ignore: "You did not ask for this? Then please do not click the button.",
  },
  reauthentication: {
    subject: "Schmerz-Radio: your confirmation code",
    title: "Your confirmation code",
    body: "Enter this code in Schmerz-Radio. It only works for a short time.",
    ignore: "You did not ask for a code? Then you can ignore this email.",
  },
};

export type MailLang = "de" | "en";
export const AUTH_MAILS: Record<MailLang, Record<AuthMailKind, AuthMailText>> = {
  de: AUTH_MAIL,
  en: AUTH_MAIL_EN,
};
const FRAME: Record<MailLang, { tagline: string; about: string }> = {
  de: { tagline: "auf 104,6", about: "Ein klassisches Point-and-Click-Adventure" },
  en: { tagline: "on 104.6", about: "A classic point-and-click adventure" },
};

/** Sprache aus dem Rücksprung im Link, siehe mailReturn in AuthContext. Sonst Deutsch. */
export const mailLang = (...links: (string | null | undefined)[]): MailLang =>
  links.some((l) => l && /(?:[?&]|%3F|%26)lang(?:=|%3D|%253D)en\b/i.test(l.replace(/%25/g, "%")))
    ? "en"
    : "de";

export interface AuthMailProps {
  kind: AuthMailKind;
  lang?: MailLang;
  /** Ziel des Knopfs. */
  url?: string;
  /** Adresse, um die es geht. */
  email?: string;
  /** Nur bei der Mail mit Code. */
  code?: string;
}

const SITE_URL = "https://schmerz-radio.com";

export const AuthMail = ({ kind, lang = "de", url, email, code }: AuthMailProps) => {
  const mail = AUTH_MAILS[lang][kind];
  const frame = FRAME[lang];
  return (
    <Html lang={lang} dir="ltr">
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
            <Text style={tagline}>{frame.tagline}</Text>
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
            · {frame.about}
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
