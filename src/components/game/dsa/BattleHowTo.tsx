/** Kurze Anleitung vor dem ersten Kampf, im Abenteuer und auf der Testseite. */
export function BattleHowTo() {
  return (
    <>
      <ol className="bk-how">
        <li>Alle ziehen nacheinander. Bist du an der Reihe, steht unten <b>„Du bist dran“</b>.</li>
        <li><b>Gegner antippen</b>, um ihn als Ziel zu wählen.</li>
        <li><b>Angriff</b> oder eine andere Handlung antippen. Zum Angriff gehst du von allein hin. Willst du woandershin, tippe auf ein gelbes Feld.</li>
        <li>Danach ziehen deine Gefährten und die Gegner von allein, bis du wieder dran bist.</li>
      </ol>
      <p>Du willst nicht selbst kämpfen? Dann tippe auf „Kampf auswürfeln“.</p>
    </>
  );
}
