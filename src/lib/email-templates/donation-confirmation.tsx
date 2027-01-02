import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Text,
} from "@react-email/components";
import type { TemplateEntry } from "./registry";

const SITE_NAME = "SCHMERZ·RADIO";

interface DonationConfirmationProps {
  amountFormatted?: string;
  lang?: string;
}

const TEXT = {
  de: {
    subject: `Danke für deine Unterstützung von ${SITE_NAME}`,
    title: "Danke für deine Unterstützung",
    arrived: (amount?: string) =>
      amount ? `Dein Beitrag über ${amount} ist bei uns angekommen.` : "Dein Beitrag ist bei uns angekommen.",
    unlocked:
      "Dein Account ist ab sofort für unbegrenzte Cloud-Chats mit den NPCs freigeschaltet — einfach wie gewohnt einloggen und weiterspielen.",
    use: "Damit hilfst du, die Server-, KI- und Sprach-Kosten von SCHMERZ·RADIO zu decken. Layard sagt: müde, aber dankbar.",
    from: `— Stephan & das ${SITE_NAME}-Team`,
  },
  en: {
    subject: `Thank you for supporting ${SITE_NAME}`,
    title: "Thank you for your support",
    arrived: (amount?: string) =>
      amount ? `Your contribution of ${amount} has reached us.` : "Your contribution has reached us.",
    unlocked:
      "Your account now has unlimited cloud chats with the characters. Just sign in as usual and play on.",
    use: "You are helping to cover what SCHMERZ·RADIO spends on servers, AI and voices. Layard says: tired, but grateful.",
    from: `— Stephan & the ${SITE_NAME} team`,
  },
};
const textFor = (lang: unknown) => TEXT[lang === "en" ? "en" : "de"];

const DonationConfirmationEmail = ({ amountFormatted, lang }: DonationConfirmationProps) => {
  const t = textFor(lang);
  return (
    <Html lang={lang === "en" ? "en" : "de"} dir="ltr">
      <Head />
      <Preview>{t.subject}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={h1}>{t.title}</Heading>
          <Text style={text}>
            {t.arrived(amountFormatted)} {t.unlocked}
          </Text>
          <Text style={text}>{t.use}</Text>
          <Text style={footer}>{t.from}</Text>
        </Container>
      </Body>
    </Html>
  );
};

export const template = {
  component: DonationConfirmationEmail,
  subject: (data: Record<string, any>) => textFor(data.lang).subject,
  displayName: "Unterstützungsbestätigung",
  previewData: { amountFormatted: "5,00 €" },
} satisfies TemplateEntry;

const main = {
  backgroundColor: "#ffffff",
  fontFamily:
    "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif",
};
const container = { padding: "32px 24px", maxWidth: "560px" };
const h1 = {
  fontSize: "22px",
  fontWeight: "bold",
  color: "#111111",
  margin: "0 0 20px",
};
const text = {
  fontSize: "15px",
  color: "#333333",
  lineHeight: "1.6",
  margin: "0 0 18px",
};
const footer = {
  fontSize: "13px",
  color: "#888888",
  margin: "28px 0 0",
};