import type { Catalog } from "@/i18n";
import { ATTR_LABEL } from "../dice";
import { FLAWS } from "../flaws";
import { COINS } from "../money";
import { ARMORS } from "../rules/armor";
import { SPELLS } from "../rules/spells";
import { TALENTS } from "../rules/talents";
import { WEAPONS } from "../rules/weapons";
import { nameOf, type DsaLang, type Kind } from ".";

/** Die Namen als Katalog, damit `t("Klettern")` sie auf dem Heldenbogen findet. */
export function namesCatalog(lang: DsaLang): Catalog {
  const out: Record<string, string> = {};
  const add = (kind: Kind, id: string, german: string) => {
    const name = nameOf(lang, kind, id, german);
    if (name !== german) out[german] = name;
  };
  for (const [id, name] of Object.entries(ATTR_LABEL)) {
    add("attrNames", id, name);
    add("attrs", id, id);
  }
  for (const x of TALENTS) add("talents", x.id, x.name);
  for (const x of SPELLS) add("spells", x.id, x.name);
  for (const x of FLAWS) add("flaws", x.id, x.name);
  for (const x of COINS) add("coins", x.id, x.name);
  for (const x of Object.values(ARMORS)) add("armor", x.id, x.name);
  for (const x of Object.values(WEAPONS)) add("weapons", x.id, x.name);
  return { "": out };
}
