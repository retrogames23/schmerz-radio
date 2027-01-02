import type { DialogTree } from "../types";
import { philippeDialogs } from "./philippe";
import { insaDialogs } from "./insa";
import { miraDialogs } from "./mira";
import { bodoDialogs } from "./bodo";
import { bodo2615Dialogs } from "./bodo2615";
import { okwuDialogs } from "./okwu";
import { mikaelDialogs } from "./mikael";
import { helkaDialogs } from "./helka";
import { ennisDialogs } from "./ennis";
import { cafeteriaDialogs } from "./cafeteria";
import { bureaucracyDuelDialogs } from "./bureaucracyDuel";
import { vossbeckAct2Dialogs } from "./vossbeckAct2";
import { miscDialogs } from "./misc";
import { e71NerdsDialogs } from "./e71Nerds";
import { ralfDialogs } from "./ralf";
import { herbertDialogs } from "./herbert";
import { setsukoDialogs } from "./setsuko";
import { walterDialogs } from "./walter";
import { hanneDialogs } from "./hanne";
import { warnbriefDialogs } from "./warnbrief";
import { raetselAkt2Dialogs } from "./raetselAkt2";
import { stilleDialogs } from "./stille";
import { samstagDialogs } from "./samstag";
import { sucheDialogs } from "./suche";
import { studioDialogs } from "./studio";
import { gartenDialogs } from "./garten";
import { meldungDialogs } from "./meldung";
import { sonntagDialogs } from "./sonntag";
import { gerichtDialogs } from "./gericht";
import { elsnerDialogs } from "./elsner";
import { zentralverwaltungDialogs } from "./zentralverwaltung";
import { aushangDialogs } from "./aushaenge";
import { krollDialogs } from "./kroll";
import { mindenDialogs } from "./minden";
import { withAct2Greetings } from "./act2Greetings";
import { plazaDialogs } from "./plaza";
import { marvDialogs } from "./marv";

export const dialogs: Record<string, DialogTree> = withAct2Greetings({
  ...philippeDialogs,
  ...insaDialogs,
  ...miraDialogs,
  ...bodoDialogs,
  ...bodo2615Dialogs,
  ...okwuDialogs,
  ...mikaelDialogs,
  ...helkaDialogs,
  ...ennisDialogs,
  ...cafeteriaDialogs,
  ...bureaucracyDuelDialogs,
  ...vossbeckAct2Dialogs,
  ...miscDialogs,
  ...e71NerdsDialogs,
  ...ralfDialogs,
  ...herbertDialogs,
  ...setsukoDialogs,
  ...walterDialogs,
  ...hanneDialogs,
  ...elsnerDialogs,
  ...warnbriefDialogs,
  ...raetselAkt2Dialogs,
  ...stilleDialogs,
  ...samstagDialogs,
  ...sucheDialogs,
  ...studioDialogs,
  ...gartenDialogs,
  ...meldungDialogs,
  ...sonntagDialogs,
  ...gerichtDialogs,
  ...zentralverwaltungDialogs,
  ...aushangDialogs,
  ...krollDialogs,
  ...mindenDialogs,
  ...plazaDialogs,
  ...marvDialogs,
});
