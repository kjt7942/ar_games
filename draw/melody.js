// 그림을 가락으로 바꾸는 계산. 가로 = 시간(16박), 세로 = 음 높이. 화면과 소리에 기대지 않아 따로 검사할 수 있다
export const STEPS = 32, LOW = 57, HIGH = 83;   // 8분음표 32칸, A3 ~ B5
const PENTA = [0, 2, 4, 7, 9];                  // 노래 네 곡이 모두 다장조·가단조라 이 다섯 음은 늘 어울린다
const mod = n => (n % 12 + 12) % 12;

// 지금 화음에서 쓸 음. 센박에는 화음 음만, 여린박에는 다섯 음 중 화음과 반음으로 부딪히지 않는 것까지
function allowed([root, ...tones], strong) {
  const chord = tones.map(t => mod(root + t));
  return strong ? chord : [...chord, ...PENTA.filter(p => !chord.some(c => mod(c - p) === 1 || mod(p - c) === 1))];
}
export function snap(y, chord, strong) {
  const want = HIGH - Math.min(1, Math.max(0, y)) * (HIGH - LOW), ok = allowed(chord, strong);
  let best = LOW, near = 99;
  for (let n = LOW - 2; n <= HIGH + 2; n++) if (ok.includes(mod(n)) && Math.abs(n - want) < near) { near = Math.abs(n - want); best = n; }
  return best;
}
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
// step번째 칸에서 새로 울릴 음들 [{ midi, y, vol, len(칸) }]. 같은 음이 이어지면 길게 끌고, 치는 악기(strike)는 박마다 다시 친다
export function notesAt(points, step, chords, strike) {
  const at = s => { const h = s >= 0 && s < STEPS && heights(points, s); return h ? h.ys.map(y => ({ y, vol: h.vol, midi: snap(y, chords[s >> 3], s % 4 === 0) })) : []; };
  const has = (s, midi) => at(s).some(n => n.midi === midi), seen = new Set();
  return at(step).filter(n => !seen.has(n.midi) && seen.add(n.midi) && ((strike && step % 2 === 0) || !has(step - 1, n.midi)))
    .map(n => { let len = 1; while (len < (strike ? 2 : 8) && has(step + len, n.midi)) len++; return { ...n, len }; });
}
