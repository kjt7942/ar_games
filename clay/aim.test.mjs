// 실행: node clay/aim.test.mjs
import assert from "node:assert"; import { tracker } from "./aim.js";
let seed = 7; const noise = () => ((seed = seed * 16807 % 2147483647) / 2147483647 - .5) * .06;
const run = (path, from, to) => { const h = tracker(); let worst = 0; for (let i = 0; i < 100; i++) { const t = i / 20; h.see({ x: path(t) + noise(), y: 0 }, t); if (t >= from && t <= to) worst = Math.max(worst, Math.abs(h.at(t).x - path(t + .1))); } return worst; };
assert(run(() => .5, 1, 5) < .02, "가만히 있으면 잡음(±.03)보다 덜 흔들린다");
assert(run(t => t * .6, 1.5, 5) < .05, "고르게 움직이면 뒤처지지 않는다");
assert(run(t => t < 2 ? 0 : 1, 2.5, 5) < .1, "급히 옮겨도 0.5초 안에 자리를 잡는다");
assert.equal(tracker().at(1), null);
console.log("통과");
