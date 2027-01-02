// 실행: node workout/count.test.mjs
import assert from "node:assert"; import { counter, recorder, streak, spoken } from "./count.js"; import { MOVES } from "./moves.js";
let seed = 7; const noise = () => ((seed = seed * 16807 % 2147483647) / 2147483647 - .5) * 8;
// 자세 숫자를 관절 33개로 되돌린다. 몸통 200px, 잡음 ±4px
function body(f, size = 200, flip = 1, x0 = 640) {
  const p = Array.from({ length: 33 }, () => ({ x: 0, y: 0, v: 1 })), pair = (a, b, x, y, wide) => { [[a, 1], [b, -1]].forEach(([i, s]) => p[i] = { x: x0 + flip * x * size + s * wide * size / 2 + noise(), y: 400 + y * size + noise(), v: 1 }); };
  const s = [f[0], f[1]], k = [-f[4], -f[5]];
  pair(23, 24, 0, 0, .2); pair(11, 12, ...s, .3); pair(15, 16, s[0] + f[2], s[1] + f[3], f[6]); pair(25, 26, ...k, f[7]); pair(27, 28, k[0] + f[8], k[1] + f[9], f[10]); return p;
}
const between = (m, k) => m.a.map((v, i) => v + (m.b[i] - v) * k);
const swing = (t, far, every = 3) => far * (1 - Math.cos(t / every * Math.PI * 2)) / 2;
function play(m, far, { size = 200, flip = 1, on = m, reps = 20 } = {}) {
  const c = counter(on.a, on.b), got = {};
  for (let i = 0; i < (2 + reps * 3) * 15; i++) { const t = i / 15, e = c.see(body(between(m, t < 2 ? 0 : swing(t - 2, far)), size, flip), t); if (e) got[e] = (got[e] || 0) + 1; }
  return { n: c.count, ...got };
}
for (const m of MOVES) {
  assert.equal(play(m, 1).n, 20, m.name + ": 20번 하면 20번");
  assert.equal(play(m, 1, { size: 130, flip: -1 }).n, 20, m.name + ": 멀리서, 반대쪽을 보고 해도 20번");
  assert.equal(play(m, 0).n, 0, m.name + ": 가만히 있으면 0번");
  const half = play(m, .55); assert.equal(half.n, 0, m.name + ": 반만 하면 안 센다"); assert(half.short >= 18, m.name + ": 반만 하면 알려 준다");
  const r = recorder(), said = []; for (let i = 0; i < 15 * 15 && !r.b; i++) { const t = i / 15, e = r.see(body(between(m, t < 3 ? 0 : swing(t - 3, 1, 4))), t); if (e) said.push(e); }
  assert.deepEqual(said, ["start", "once", "done"], m.name + ": 두 번 따라 하면 등록된다"); assert.equal(play(m, 1, { on: r }).n, 20, m.name + ": 등록한 자세로도 20번");
  assert(m.how && m.good && m.care, m.name + ": 안내가 있다");
}
const sq = MOVES.find(m => m.id === "squat"), co = MOVES.find(m => m.id === "cobra");
assert.equal(play(co, 1, { on: sq }).n, 0, "다른 운동은 세지 않는다"); assert.equal(counter(sq.a, sq.b).see(null, 0), null, "몸이 안 보여도 멈추지 않는다");
const ok = { done: true }, day = new Date(2027, 0, 3);
assert.equal(streak({ "2027-01-03": ok, "2027-01-02": ok, "2026-12-31": ok }, day), 2); assert.equal(streak({ "2027-01-02": ok, "2027-01-01": ok, "2026-12-31": ok }, day), 3, "해가 바뀌어도, 오늘 전이어도 이어진다"); assert.equal(streak({}, day), 0);
assert.deepEqual([1, 10, 20, 21, 99].map(spoken), ["하나", "열", "스물", "스물하나", "아흔아홉"]);
console.log("통과");
