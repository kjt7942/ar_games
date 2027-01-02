// 운동 횟수 세기: 시작 자세와 끝 자세를 견주어 진행률(0~1)을 내고, 끝에 닿을 때마다 하나씩 센다. 화면과 소리는 모른다
// 자세 = 몸통 길이를 1로 본 숫자 11개. 거리가 달라져도 값이 같다
//  0,1 엉덩이→어깨  2,3 어깨→손  4,5 무릎→엉덩이  6 두 손 사이  7 두 무릎 사이 | 8,9 무릎→발 10 두 발 사이 (그림에만 쓴다: 발은 화면 밖일 때가 많다)
export const ENOUGH = .7;   // 끝 자세까지 이만큼 가면 한 번으로 센다
const WEIGHT = [1, 1, 1, 1, 1, 1, .5, .5];
const mix = list => list[0].map((_, i) => list.reduce((s, f) => s + f[i], 0) / list.length);
const gap = (a, b) => Math.sqrt(WEIGHT.reduce((s, w, i) => s + (w * (a[i] - b[i])) ** 2, 0));
const flipped = f => f.map((v, i) => i % 2 || i === 6 || i === 10 ? v : -v);   // 반대쪽을 보고 해도 된다

// 관절 33개 → 픽셀 단위 자세와 몸통 길이. 어깨나 엉덩이가 안 보이면 null
export function read(p) {
  if (!p || [11, 12, 23, 24].some(i => !(p[i].v > .4))) return null;
  const mid = (a, b) => [(p[a].x + p[b].x) / 2, (p[a].y + p[b].y) / 2], far = (a, b) => Math.hypot(p[a].x - p[b].x, p[a].y - p[b].y);
  const s = mid(11, 12), h = mid(23, 24), w = mid(15, 16), k = mid(25, 26), a = mid(27, 28), size = Math.hypot(s[0] - h[0], s[1] - h[1]);
  return size > 5 ? { size, f: [s[0] - h[0], s[1] - h[1], w[0] - s[0], w[1] - s[1], h[0] - k[0], h[1] - k[1], far(15, 16), far(25, 26), a[0] - k[0], a[1] - k[1], far(27, 28)] } : null;
}
const sized = (r, size) => r.f.map(v => v / size);

// 시작 자세를 HOLD초 지키면 세기 시작한다. see(관절, 초)가 "go"(시작) "hit"(한 번) "short"(덜 갔다가 돌아옴) 중 하나 또는 null을 준다
export function counter(a, b, HOLD = 1) {
  const way = b.map((v, i) => i < 8 ? v - a[i] : 0), long = way.reduce((s, v, i) => s + (i < 8 ? (WEIGHT[i] * v) ** 2 : 0), 0), gate = Math.max(.6, Math.sqrt(long) * .5), torso = Math.hypot(a[0], a[1]);
  const place = f => { const p = way.reduce((s, v, i) => i < 8 ? s + WEIGHT[i] ** 2 * v * (f[i] - a[i]) : s, 0) / long; return { p, off: gap(f, a.map((v, i) => v + way[i] * p || v)) }; };
  let size = 0, turns = [], since = null, up = false, top = 0, seen = 0, good = 0;
  const me = { armed: false, hold: 0, at: 0, count: 0, see(p, t) {
    const r = read(p);
    if (!r) { if (t - seen > .5) { since = null; me.hold = 0; } return null; }
    seen = t;
    if (!me.armed) {
      const now = sized(r, r.size / torso), views = [false, true].map(m => ({ m, ...place(m ? flipped(now) : now) })).filter(o => Math.abs(o.p) <= .25 && o.off <= gate).sort((x, y) => x.off - y.off);
      if (!views.length) { if (t - good > .3) { since = null; me.hold = 0; } return null; }   // 잠깐 흔들린 것은 봐준다
      good = t;
      if (since === null) { since = t; turns = [false, true]; size = r.size / torso; }
      turns = turns.filter(m => views.some(o => o.m === m)); if (!turns.length) { since = null; return null; }   // 정면 동작은 좌우가 다 맞아서 둘 다 남는다
      size += (r.size / torso - size) * .2; me.hold = Math.min(1, (t - since) / HOLD);
      if (t - since < HOLD) return null;
      me.armed = true; return "go";
    }
    const f = sized(r, size), { p: at, off } = turns.map(m => place(m ? flipped(f) : f)).sort((x, y) => x.off - y.off)[0];
    if (off > gate) return null;   // 전혀 다른 자세는 세지 않는다
    me.at = Math.max(0, Math.min(1, at));
    if (at < .15) size += (r.size / torso - size) * .03;   // 조금씩 앞뒤로 움직인 것은 따라간다
    if (!up) {
      top = Math.max(top, at);
      if (at > ENOUGH) { up = true; me.count++; return "hit"; }
      if (at < .25) { const short = top > .45; top = 0; if (short) return "short"; }
    } else if (at < .25) { up = false; top = 0; }
    return null;
  } };
  return me;
}

// 내 동작 등록: 시작 자세로 STILL초 멈추면 기억하고, 끝까지 갔다가 돌아오기를 두 번 하면 끝 자세를 찾아낸다
// see가 "start"(시작 자세 기억) "once"(한 번 돌아옴) "differ"(두 번이 달라 다시) "done" 중 하나 또는 null을 준다. 결과는 me.a, me.b
export function recorder(STILL = 1.5) {
  let calm = [], size = 0, trip = [], ends = [], far = 0;
  const me = { a: null, b: null, hold: 0, at: 0, reps: 0, see(p, t) {
    const r = read(p); if (!r || me.b) return null;
    if (!me.a) {
      const f = sized(r, r.size);
      if (calm.length && (gap(f, calm[0].f) > .2 || Math.abs(r.size / calm[0].size - 1) > .12 || t - calm.at(-1).t > .5)) calm = [];
      calm.push({ f, t, size: r.size }); me.hold = Math.min(1, (t - calm[0].t) / STILL);
      if (me.hold < 1) return null;
      size = calm.reduce((s, c) => s + c.size, 0) / calm.length; me.a = mix(calm.map(c => c.f)); return "start";
    }
    const f = sized(r, size), d = gap(f, me.a); far = Math.max(far, d); me.at = far ? d / Math.max(far, .5) : 0;
    if (d > .2) trip.push({ f, d });
    if (far < .45 || d > far * .3) { if (d < .2 && far < .45) { trip = []; far = 0; } return null; }   // 작은 흔들림은 동작이 아니다
    ends.push(mix(trip.filter(o => o.d > far * .93).map(o => o.f))); const size2 = far; trip = []; far = 0;
    if (ends.length < 2) { me.reps = 1; return "once"; }
    if (gap(ends[0], ends[1]) > Math.max(.35, size2 * .35)) { ends.shift(); return "differ"; }
    me.b = mix(ends); me.reps = 2; return "done";
  } };
  return me;
}

// 날짜별 기록. log = { "2027-01-03": { n: 횟수, done: 세트를 끝냈는지 } }
export const dayOf = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const before = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - n);
export function streak(log, today) {   // 오늘 아직 안 했으면 어제까지 이어진 날을 센다
  let n = 0, i = log[dayOf(today)]?.done ? 0 : 1; while (log[dayOf(before(today, i))]?.done) { n++; i++; } return n;
}
const ONE = ["", "하나", "둘", "셋", "넷", "다섯", "여섯", "일곱", "여덟", "아홉"], TEN = ["", "열", "스물", "서른", "마흔", "쉰", "예순", "일흔", "여든", "아흔"];
export const spoken = n => n < 100 ? TEN[Math.floor(n / 10)] + ONE[n % 10] : String(n);
