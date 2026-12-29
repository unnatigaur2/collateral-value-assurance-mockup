// FR-1-5, CK-24: a value written in words is read to its end. Run: npm test
import { strictEqual as equal } from "node:assert";
import { test } from "node:test";
import { NUMBER_WORD, numberFromWords } from "../data/words.ts";

for (const [ten, value] of [["sixty", 60_000], ["seventy", 70_000], ["eighty", 80_000], ["ninety", 90_000]] as const) {
  test(`FR-1-5 "${ten}" is not cut to its first word`, () => {
    // The same shape as the reader's pattern, with nothing required after the words.
    const text = `two million four hundred ${ten} thousand`;
    const found = new RegExp(`\\b${NUMBER_WORD}(?:[\\s-]+${NUMBER_WORD})+`, "i").exec(`${text}).`)?.[0] ?? "";
    equal(found, text);
    equal(numberFromWords(found), 2_400_000 + value);
  });
}
