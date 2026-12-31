import { test } from "node:test";
import assert from "node:assert/strict";
import { createBackStack } from "./backStack";

test("Zurück schließt immer das oberste Fenster", () => {
  const stack = createBackStack();
  const closed: string[] = [];
  const open = (name: string) => {
    const remove = stack.add({
      close: () => {
        closed.push(name);
        remove();
      },
    });
    return remove;
  };
  open("Kneipe");
  const book = open("Buch");
  open("Menü");
  assert.equal(stack.closeTop(), true);
  book(); // über den eigenen Knopf geschlossen
  assert.equal(stack.closeTop(), true);
  assert.equal(stack.closeTop(), false);
  assert.deepEqual(closed, ["Menü", "Kneipe"]);
});
