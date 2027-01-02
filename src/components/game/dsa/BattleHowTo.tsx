import { useT } from "@/i18n";
import { Satz } from "@/i18n/Satz";

/** Kurze Anleitung vor dem ersten Kampf, im Abenteuer und auf der Testseite. */
export function BattleHowTo() {
  const t = useT();
  return (
    <>
      <ol className="bk-how">
        <li><Satz teile={{ hinweis: <b>{t("„Du bist dran“")}</b> }}>{t("Alle ziehen nacheinander. Bist du an der Reihe, steht unten {hinweis}.")}</Satz></li>
        <li><Satz teile={{ tipp: <b>{t("Gegner antippen")}</b> }}>{t("{tipp}, um ihn als Ziel zu wählen.")}</Satz></li>
        <li><Satz teile={{ angriff: <b>{t("Angriff")}</b> }}>{t("{angriff} oder eine andere Handlung antippen. Zum Angriff gehst du von allein hin. Willst du woandershin, tippe auf ein gelbes Feld.")}</Satz></li>
        <li>{t("Danach ziehen deine Gefährten und die Gegner von allein, bis du wieder dran bist.")}</li>
        <li><Satz teile={{ idee: <b>{t("„Eigene Idee“")}</b> }}>{t("Mit {idee} beschreibst du, was du willst: Sand in die Augen werfen, ein Fass rollen, drohen. Tjark sagt dir vorher, wie gut die Chance ist.")}</Satz></li>
      </ol>
      <p><Satz teile={{ wunde: <b>{t("Wunde")}</b> }}>{t("Ein schwerer Treffer reißt eine {wunde}. Jede Wunde kostet dich 1 Angriff und 1 Abwehr, auch in späteren Kämpfen, bis sie versorgt ist.")}</Satz></p>
      <p>{t("Du willst nicht selbst kämpfen? Dann tippe auf „Kampf auswürfeln“.")}</p>
    </>
  );
}
