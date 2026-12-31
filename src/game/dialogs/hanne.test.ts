import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { hanneDialogs } from "./hanne";
import type { GameApi } from "../types";

describe("Hannes Vertrauen", () => {
  it("kommt nach sechs Gesprächen und drei Gerüchten auf den Erfinder", () => {
    const flags = new Set<string>(["metHanne"]);
    const api = {
      hasFlag: (f: string) => flags.has(f),
      setFlag: (f: string) => flags.add(f),
    } as unknown as GameApi;
    const pick = (next: string) => {
      const choice = hanneDialogs.hanneHub!.lines.hb!.choicesFn!(api).find((c) => c.next === next);
      choice?.action?.(api);
      return !!choice;
    };
    for (const topic of ["us_1", "we_1"]) assert.ok(pick(topic));
    assert.ok(!pick("ru1_1"));
    assert.ok(pick("mac_1") && pick("ru1_1"));
    assert.ok(!pick("ru2_1"));
    assert.ok(pick("be_1") && pick("ru2_1"));
    assert.ok(pick("mu_1") && pick("ru3_1"));
    assert.ok(!pick("inv_1"));
    assert.ok(pick("fu_1") && pick("inv_1"));
    assert.ok(flags.has("hanneSleeveHint"));
  });
});
