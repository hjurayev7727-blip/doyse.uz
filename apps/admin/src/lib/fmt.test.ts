import assert from "node:assert/strict";
import { test } from "node:test";
import { chart, delta, fmt, kun, oldin } from "./fmt.ts";

test("raqam va sana", () => {
  assert.equal(fmt(1274000), "1 274 000");
  assert.equal(kun("2026-11-14T20:00:00Z"), "15-noyabr");   // Toshkentda ertasi kun
  assert.equal(oldin(Date.now() - 14 * 60000), "14 daqiqa oldin");
});
test("o'zgarish foizi", () => {
  assert.deepEqual(delta(118, 100), { t: "▲ 18% kechagiga nisbatan", up: true });
  assert.equal(delta(5, 0), null);
  assert.equal(delta(96, 100)?.up, false);
});
test("grafik: yuqori chegara qiymatdan katta, nuqtalar soni", () => {
  const c = chart([640, 1610, 1274]);
  assert.ok(c.max >= 1610 && c.ticks.length === 4);
  assert.equal(c.pts.split(" ").length, 3);
  assert.ok(chart([0, 0]).max > 0);
});
