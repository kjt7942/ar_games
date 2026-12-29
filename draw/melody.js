// 그림을 가락으로 바꾸는 계산. 가로 = 시간(16박), 세로 = 음 높이. 화면과 소리에 기대지 않아 따로 검사할 수 있다
export const STEPS = 32;   // 8분음표 32칸
// 화면 격자의 줄이 곧 음이다(아래에서 위로, 낮은 라 ~ 높은 도).
// 쉬운 음 = 도레미솔라: 어떻게 그려도 반주와 어울린다. 모든 음 = 파와 시까지: 아는 노래를 그대로 그릴 수 있다
const EASY = [57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84], FULL = [57, 59, 60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81, 83, 84];
export let LINES = EASY;
export const setScale = full => { LINES = full ? FULL : EASY; };
export const lineOf = y => Math.min(LINES.length - 1, Math.max(0, Math.floor((1 - y) * LINES.length)));   // 가장 가까운 줄
export const yOf = i => 1 - (i + .5) / LINES.length;
export const snap = y => LINES[lineOf(y)];
// 한 획이 step번째 칸에서 지나는 높이들(위에서 아래로 최대 3개). 점은 { x, y, w } (0~1)
export function heights(points, step) {
  const a = step / STEPS, b = (step + 1) / STEPS, mid = (a + b) / 2, ys = []; let vol = 0;
  for (let i = 1; i < points.length; i++) {
    const p = points[i - 1], q = points[i], lo = Math.min(p.x, q.x), hi = Math.max(p.x, q.x);
    if (lo <= mid && hi > mid) { const k = (mid - p.x) / (q.x - p.x); ys.push(p.y + (q.y - p.y) * k); vol = Math.max(vol, q.w); }
  }
  if (!ys.length) {   // 칸 안에만 있는 짧은 획이나 세로획: 위, 가운데, 아래
    const inside = points.filter(p => p.x >= a && p.x < b); if (!inside.length) return null;
    const all = inside.map(p => p.y), top = Math.min(...all), low = Math.max(...all);
    ys.push(top); if (low - top > .12) ys.push((top + low) / 2, low);
    vol = Math.max(...inside.map(p => p.w));
  }
  ys.sort((p, q) => p - q);
  return { ys: ys.length > 3 ? [ys[0], ys[ys.length >> 1], ys.at(-1)] : ys, vol };
}
// step번째 칸에서 새로 울릴 음들 [{ midi, y, vol, len(칸) }]. 같은 음이 이어지면 길게 끌고, 치는 악기(strike)는 박마다, 부는 악기는 마디마다 다시 낸다
export function notesAt(points, step, strike) {
  const at = s => { const h = s >= 0 && s < STEPS && heights(points, s); return h ? h.ys.map(y => ({ y, vol: h.vol, midi: snap(y) })) : []; };
  const has = (s, midi) => at(s).some(n => n.midi === midi), seen = new Set();
  return at(step).filter(n => !seen.has(n.midi) && seen.add(n.midi) && (step % (strike ? 2 : 8) === 0 || !has(step - 1, n.midi)))
    .map(n => { let len = 1; while ((step + len) % (strike ? 2 : 8) && has(step + len, n.midi)) len++; return { ...n, len }; });
}
