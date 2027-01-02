// 몸동작 게임 공용 모듈: 카메라 + 자세 인식(MediaPipe) + 메뉴/소리. 영상은 기기 안에서만 처리하고 전송하지 않는다.
import { stage, fx } from "./motionart.js";
import { SONGS, pickSong, perform } from "./songs.js";
import { reel } from "./reel.js";

// 흔들림 보정(One Euro 필터): 가만히 있으면 강하게 눌러 주고, 빠르게 움직이면 바로 따라간다
export function smooth(old, p, dt, unit, base) {
  const k = hz => 1 / (1 + 1 / (2 * Math.PI * hz * dt));
  return p.map((q, i) => {
    const o = old?.[i]; if (!o) return { ...q, dx: 0, dy: 0, rx: q.x, ry: q.y };
    const sure = q.v < .5 ? .7 : 1, kd = k(5);
    const dx = o.dx + kd * ((q.x - o.x) / unit / dt - o.dx), dy = o.dy + kd * ((q.y - o.y) / unit / dt - o.dy);
    const a = k((base + 60 * Math.max(0, Math.hypot(dx, dy) - .15)) * sure);
    return { x: o.x + a * (q.x - o.x), y: o.y + a * (q.y - o.y), v: o.v + .5 * (q.v - o.v), dx, dy, rx: q.x, ry: q.y };   // rx, ry: 보정하기 전 자리
  });
}

let ac;
export function beep(freqs, len = .1, type = "triangle", vol = .2) {
  if (!ac) return;
  [].concat(freqs).forEach((f, i) => {
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * len;
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len);
  });
}

// 효과음: 소음과 음을 섞어 그 자리에서 만든다. pan은 소리가 나는 쪽(-1 왼쪽 ~ 1 오른쪽), len은 길이(초)
let hiss, mixer;
export function sfx(name, { pan = 0, len = .5, up = 0 } = {}) {
  if (!ac) return;
  if (mixer?.context !== ac) {
    mixer = ac.createDynamicsCompressor(); mixer.threshold.value = -10; mixer.ratio.value = 6; mixer.attack.value = .002; mixer.connect(ac.destination);
    hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t0 = ac.currentTime + .005, out = ac.createStereoPanner(); out.pan.value = Math.max(-1, Math.min(1, pan)); out.connect(mixer);
  const line = (param, at, points, long) => points.forEach((v, i) => i ? param.exponentialRampToValueAtTime(v, at + long * i / (points.length - 1)) : param.setValueAtTime(v, at));
  // from: "noise" 또는 파형 이름, hz: 음 높이 변화, cut: 필터 [종류, 날카로움, ...주파수 변화], swell: 끝으로 갈수록 커짐
  const add = (from, at, long, vol, { hz = [1], cut = [], swell, buzz } = {}) => {
    const t = t0 + at, src = from === "noise" ? ac.createBufferSource() : ac.createOscillator(), g = ac.createGain(); let n = src;
    if (from === "noise") { src.buffer = hiss; src.loop = true; } else { src.type = from; line(src.frequency, t, hz, long); }
    if (cut.length) { const f = ac.createBiquadFilter(); [f.type, f.Q.value] = cut; line(f.frequency, t, cut.slice(2), long); n = n.connect(f); }
    if (buzz) { const a = ac.createGain(), o = ac.createOscillator(), d = ac.createGain(); a.gain.value = .6; d.gain.value = .4; o.type = "square"; o.frequency.value = buzz; o.connect(d).connect(a.gain); o.start(t); o.stop(t + long); n = n.connect(a); }
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (swell ? long * .95 : .006)); if (!swell) g.gain.setValueAtTime(vol, t + long * .25); g.gain.exponentialRampToValueAtTime(.0001, t + long);
    n.connect(g).connect(out); src.start(t, from === "noise" ? Math.random() * .5 : undefined); src.stop(t + long + .02);
  };
  const boom = () => { add("noise", 0, .55, .7, { cut: ["lowpass", 1, 2600, 110] }); add("sine", 0, .5, .7, { hz: [150, 36] }); };
  ({
    charge() { add("sawtooth", 0, len, .2, { hz: [70, 420], cut: ["lowpass", 7, 240, 3200], swell: true, buzz: 26 }); add("sine", 0, len, .1, { hz: [320, 1900], swell: true }); },
    zap() { add("sawtooth", 0, .2, .4, { hz: [3200, 160] }); add("noise", 0, .07, .6, { cut: ["highpass", 1, 2500] }); for (const f of [98, 103, 196]) add("sawtooth", 0, len, .22, { hz: [f * 1.3, f], cut: ["lowpass", 3, 4200, 900], buzz: 55 }); add("noise", 0, len, .3, { cut: ["bandpass", 1.2, 4200, 1300], buzz: 38 }); add("sine", 0, .4, .6, { hz: [170, 42] }); },
    dodge() { add("noise", 0, .34, 1.5, { cut: ["bandpass", 1, 500, 3200, 900] }); },
    burn() { boom(); add("noise", .08, .5, .3, { cut: ["bandpass", 2, 5200, 1500], buzz: 31 }); },
    roll() { add("noise", 0, len, 2.2, { cut: ["lowpass", 2, 130, 320], swell: true, buzz: 9 }); },
    boom,
    pop() { add("sine", 0, .16, .6, { hz: [210, 820] }); add("noise", 0, .06, .6, { cut: ["bandpass", 2, 1400, 2600] }); },
    fuse() { add("noise", 0, .4, .2, { cut: ["highpass", 1, 5200], buzz: 24 }); add("sine", 0, .22, .4, { hz: [240, 95] }); },
    // 아삭 세 번 베어 문 뒤 "냠" (입 모양이 바뀌는 것처럼 필터를 움직인다)
    bite() {
      [[0, 2600], [.05, 1700], [.105, 3300]].forEach(([at, f], i) => { add("noise", at, .045, 2 - i * .3, { cut: ["bandpass", 1.1, f, f * .6] }); add("triangle", at, .04, .5, { hz: [420 - i * 60, 120] }); });
      const k = 2 ** (Math.min(up, 10) / 12), hz = [210 * k, 330 * k, 200 * k];
      add("sawtooth", .12, .28, 1.2, { hz, cut: ["bandpass", 4, 320, 900, 300] }); add("sawtooth", .12, .28, .9, { hz, cut: ["bandpass", 6, 2300, 1500, 900] });
    },
    star() { [1047, 1319, 1568, 2093, 2637].forEach((f, i) => add("sine", i * .055, .3, .22, { hz: [f] })); },
    // 비치볼: 통통한 "퐁". 이어 칠수록 음이 올라간다
    bounce() { const k = 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21][up % 10] / 12); add("sine", 0, len, .75, { hz: [150 * k, 330 * k, 262 * k] }); add("triangle", 0, len * .6, .22, { hz: [524 * k, 392 * k] }); add("noise", 0, .05, .7, { cut: ["bandpass", 1.5, 900, 420] }); },
    drop() { add("sine", 0, .3, .8, { hz: [190, 55] }); add("noise", 0, .12, .6, { cut: ["lowpass", 1, 900, 200] }); add("triangle", .14, .5, .35, { hz: [392, 370, 196] }); },
    splat() { add("noise", 0, .24, .9, { cut: ["lowpass", 4, 1500, 180] }); add("sine", 0, .18, .5, { hz: [210, 70] }); }
  })[name]();
}

// 편하게 섰을 때의 얼굴 높이(m.rest). 숙이거나 앉아도 따라 내려가지 않고, 앞뒤로 움직인 만큼만 어깨너비(w)로 환산해 옮긴다
export function stand(m, y, w, H, dt) {
  if (!m.w0) Object.assign(m, { age: 0, y0: y, w0: w, top: y, k: 1, low: 0 });
  m.age += dt;
  if (m.age < 1.2) { const a = Math.min(1, dt / m.age); m.y0 += (y - m.y0) * a; m.w0 += (w - m.w0) * a; m.top = m.y0; }   // 시작할 때 선 키
  m.k += (Math.max(.6, Math.min(1.6, w / m.w0)) - m.k) * Math.min(1, dt * .4);
  const off = (y - H / 2) / m.k + H / 2 - m.y0, unit = m.w0;
  m.low = off > unit * .25 ? m.low + dt : 0;
  if (off < 0) m.y0 += off * Math.min(1, dt * .5);   // 더 높이 서 있으면 바로 올린다
  else if (m.low > 5) m.y0 = Math.min(m.y0 + off * Math.min(1, dt * .5), m.top + unit * .4);   // 5초 넘게 한 번도 안 일어서면 조금만 내린다
  else if (!m.low) m.y0 = Math.min(m.y0 + off * Math.min(1, dt * .15), m.top + unit * .4);
  m.top = Math.min(m.top, m.y0);
  m.rest = H / 2 + (m.y0 - H / 2) * m.k;
}

// 외곽선 있는 글자
export function label(g, s, x, y, size, color = "#fff", align = "center") {
  g.font = `bold ${size}px sans-serif`; g.textAlign = align; g.textBaseline = "middle";
  g.lineJoin = "round"; g.lineWidth = size * .18; g.strokeStyle = "#000c";
  g.strokeText(s, x, y); g.fillStyle = color; g.fillText(s, x, y);
}

/* game: { title, help, max(최대 인원, 기본 2), feet(발끝까지 보여야 시작), floor(엎드리거나 눕는 운동), plain(명장면 없이 바로 결과), start(players, now, W, H, ac), draw(g, W, H, slots, now, dt, lag) -> 끝나면 결과 객체 }
   slots[i] = i번 참가자의 관절 33개 [{x,y,v}] (거울 좌표, 픽셀) 또는 null */
export function run(game) {
  // 인원은 메인 화면에서 고른다. 게임 주소로 바로 들어오면 메인으로 보낸다
  if (!window.frameElement) return location.replace("../");
  stage.mount(game);
  const root = parent.document, players = Math.min(game.max || 2, Math.max(1, parseInt(new URLSearchParams(location.search).get("n")) || 1));
  const $ = s => document.querySelector(s), c = $("canvas"), { motion } = parent, v = motion.video, g = c.getContext("2d");
  const menu = $("#menu"), msg = $("#msg"), quit = $("#quit");
  let pending = false, busy = false, playing = false, people = [], seats = [], lastV = -1, lastDet = 0, seenAt = 0, fps = 0, prev = 0, ready = 0, waiting = 0, tick = 0;

  const reach = game.floor ? 4.5 : 3.2;   // 누우면 몸이 옆으로 길다
  async function detect(now, W, H) {
    pending = true;
    try {
      const found = await motion.detect(playing === true && players === 1 && seats[0]?.last > now - 500 && [W - seats[0].mx - seats[0].u * reach, W - seats[0].mx + seats[0].u * reach]);
      if (v.videoWidth !== W) return;
      people = track(found.map(p => p.map(q => ({ x: (1 - q.x) * W, y: q.y * H, v: q.visibility ?? 1 }))), W, H, (now - lastDet) / 1000);
      fps = fps * .9 + 100 / Math.max(now - lastDet, 1); lastDet = now;
      seenAt = now; seat(W, now);
    } catch (e) { console.error("자세 인식 실패", e); }
    finally { pending = false; }
  }
  function track(found, W, H, dt) {
    const center = p => ({ x: (p[11].x + p[12].x) / 2, y: (p[11].y + p[12].y) / 2 }), U = Math.min(W, H), rest = [...people];
    return found.map(p => {
      const a = center(p), d = rest.map(o => { const b = center(o); return Math.hypot(a.x - b.x, a.y - b.y); }), i = d.indexOf(Math.min(...d));
      const old = i >= 0 && d[i] < U * .35 && dt < .5 ? rest.splice(i, 1)[0] : null;
      return smooth(old, p, Math.max(dt, .005), U, players === 1 ? 1.4 : 1);
    });
  }
  const full = () => root.fullscreenElement || root.documentElement.requestFullscreen?.().catch(() => {});
  c.onclick = full;
  // 화면을 벗어나면 메인 화면(handpick.js)이 카메라를 끈다
  document.addEventListener("visibilitychange", () => { if (document.hidden && playing) stop("화면을 벗어나서 멈췄어요. 다시 해볼까요?"); });
  async function setup() {
    msg.textContent = "카메라 켜는 중…";
    await motion.open();
    full();
    msg.textContent = "동작 인식 불러오는 중… (처음엔 조금 걸려요)";
    await motion.load(game.floor ? 2 : players);   // 바닥 운동은 뒤에 앉은 사람과 헷갈리지 않게 한 명 더 찾아서 고른다
  }
  let backing;
  function stop(text) {
    backing?.stop(); backing = null; fx.clear();
    game.stop?.(); motion.own(players === 1 && seats[0]);
    stage.show(false); playing = false; quit.style.display = "none";
    if (typeof text === "string") { reel.stop(); menu.style.display = "flex"; msg.textContent = text; return; }
    if (game.plain) { msg.textContent = ""; menu.style.display = "flex"; stage.finish(text, players, game.scene); return; }
    // 명장면을 먼저 보고 결과로 간다. 넘기기를 누르면 바로 메인 화면으로 나간다
    msg.textContent = "";
    const bgm = () => soundtrack(ac, "trot", ac.currentTime + .1, 60 / SONGS.trot.bpm, 240);
    reel.show(ac, text, bgm, () => parent.quitGame()).then(ended => {
      if (!ended) return;
      menu.style.display = "flex"; stage.finish(text, players, game.scene || game.track); reel.offer($("#keep"));
    });
  }
  quit.onclick = () => parent.quitGame();
  async function begin() {
    if (busy) return; busy = true; menu.dataset.loading = ""; delete menu.dataset.result; msg.textContent = "준비 중…";
    try {
      ac = parent.gameAudio; ac.resume();
      people = []; seats = []; seenAt = 0; lastV = -1;
      await setup();
      navigator.wakeLock?.request("screen").catch(() => {});
      stage.show(true); menu.style.display = "none"; quit.style.display = "block";
      ready = waiting = 0; playing = "ready";
    } catch (e) {
      msg.textContent = e.name === "NotAllowedError" ? "카메라 권한이 필요해요. 주소창 왼쪽 아이콘에서 카메라를 허용해 주세요." : "시작 실패: " + e.message;
    } finally { delete menu.dataset.loading; busy = false; }
  }
  menu.querySelectorAll(".start").forEach(b => b.onclick = begin);

  // 참가자 자리: 준비 화면에서는 가운데의 큰 사람(여럿이면 칸마다 한 명씩)을 고르고, 게임 중에는 그 사람만 따라간다.
  // 구경꾼이 움직여도 옮겨 가지 않는다. 1.2초 넘게 안 보일 때만 다시 고른다
  function seat(W, now) {
    const all = people.map(p => {
      const mx = (p[11].x + p[12].x) / 2, my = (p[11].y + p[12].y) / 2, hy = (p[23].y + p[24].y) / 2 - my, hip = p[23].v > .5 ? game.floor ? Math.hypot((p[23].x + p[24].x) / 2 - mx, hy) : hy : 0;
      return { p, mx, my, u: Math.max(Math.hypot(p[11].x - p[12].x, p[11].y - p[12].y), hip * .65) };
    });
    const old = seats, used = new Set(); seats = [];
    for (let i = 0; i < players; i++) {
      const mid = (i + .5) * W / players, rank = a => a.u * (1 - .8 * Math.abs(a.mx - mid) / W);
      const o = old[i], free = all.filter(a => !used.has(a)), away = a => Math.hypot(a.mx - o.mx, a.my - o.my);
      const best = free.filter(a => Math.max(0, Math.min(players - 1, Math.floor(a.mx / W * players))) === i).sort((a, b) => rank(b) - rank(a))[0];
      let a;
      if (o && now - o.last < 1200) a = free.filter(a => away(a) < o.u * (1.2 + (now - o.last) / 700) && a.u > o.u * .55 && a.u < o.u * 1.8).sort((a, b) => away(a) - away(b))[0];
      else a = best;
      if (game.floor && a && best && rank(best) > rank(a) * 1.6) a = best;   // 구경꾼에게 옮겨 갔으면 크게 보이는 사람에게 돌아온다
      if (playing !== true && best && (!a || rank(best) > rank(a) * 1.25)) a = best;   // 시작 전에는 더 알맞은 사람으로 바꾼다
      if (a) { used.add(a); seats[i] = { ...a, last: now }; } else seats[i] = o ? { ...o, p: null } : null;
    }
  }
  const slots = () => Array.from({ length: players }, (_, i) => seats[i]?.p || null);
  // 카메라 장면은 인식을 기다리지 않고 바로 그린다. 기다렸다 맞춰 그리면 점은 손에 붙지만 TV에서 조작이 늦게 느껴진다
  function show(now, W, H) {
    if (v.currentTime !== lastV && !pending) { lastV = v.currentTime; detect(now, W, H); }
    g.save(); g.translate(W, 0); g.scale(-1, 1); g.drawImage(v, 0, 0, W, H); g.restore();
  }
  function frame(now) {
    requestAnimationFrame(frame);
    if (!playing || busy || v.readyState < 2) return;
    const W = v.videoWidth, H = v.videoHeight, dt = Math.min((now - prev) / 1000, .05); prev = now;
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; people = []; seats = []; seenAt = 0; lastV = -1; fx.badgeKey = ""; }
    const t0 = performance.now();
    show(now, W, H);
    let curSlots = null;
    if (playing === "ready") {
      if (root.fullscreenEnabled && !root.fullscreenElement) label(g, "화면을 누르면 전체 화면", W / 2, H * .88, Math.min(W, H) * .05, "#8cf");
      const s = slots(), U = Math.min(W, H); waiting ||= now;
      // 발이 필요한 게임은 발목까지 보일 때 시작한다. 방이 좁아 15초가 지나도 안 되면 그냥 시작한다
      const feet = p => !game.feet || now - waiting > 15000 || [27, 28].every(k => p[k].v > .4 && p[k].y < H), ok = s.every(p => p && p[11].v > .5 && p[12].v > .5 && feet(p));
      g.fillStyle = "#fff8"; for (let i = 1; i < players; i++) g.fillRect(W * i / players - 2, 0, 4, H);
      if (!ok) {
        ready = 0;
        s.forEach((p, i) => label(g, !p ? "여기에 서주세요" : feet(p) ? "준비 완료" : "발끝까지 보이게 뒤로", (i + .5) * W / players, H * .5, Math.min(U * .08, W / players * .09), !p ? "#fff" : feet(p) ? "#8f8" : "#ffe83d"));
      } else {
        if (!ready) { ready = now; tick = 4; }
        const left = 3 - Math.floor((now - ready) / 1000);
        if (left < tick) { tick = left; beep(left > 0 ? 440 : 880, .15); }
        if (left > 0) {
          label(g, H > W ? "가로로 돌리면 더 넓어요" : "뒤로 물러나 준비하세요", W / 2, H * .77, Math.min(U * .07, W * .06));
          stage.count(g, W / 2, H / 2, U * .39, left);
        } else {
          playing = true; fx.reset(W, H, players); if (!game.plain) { reel.begin(game.scene || game.track); fx.onHit = e => reel.hit(e, seats); } game.start(players, now, W, H, ac);
          if (game.track) { const song = pickSong(); backing = soundtrack(ac, song.id, ac.currentTime + .05, 60 / song.bpm, Math.round(game.duration * song.bpm / 60)); }
        }
      }
    }
    if (playing === true) {
      curSlots = slots();
      fx.beginWorld(g, W, H, dt);
      const end = game.draw(g, W, H, curSlots, now, dt, performance.now() - (seenAt || now));
      if (end) { g.restore(); fx.clear(); beep([523, 659, 784, 1047], .14); stop(end); return; }
      fx.endWorld(g, W, H, now, dt);
      if (!game.plain) reel.film(c, now, seats, v);
      if (credit && ac.currentTime < credit.until) label(g, "♪ " + credit.title, W * .015, H * .955, Math.min(W, H) * .042, "#fff", "left");   // 시작할 때 노래 제목
    }
    if (playing) {
      fx.endFrame(performance.now() - t0, dt);
      stage.tracking(Math.round(fps), people.length, curSlots, dt);
    }
  }
  requestAnimationFrame(frame);
  begin();
}
export const reduced = matchMedia("(prefers-reduced-motion: reduce)");
export const versus = s => s.length === 1 ? { title: "최종 점수", points: s[0] + "점" }
  : { title: s[0] === s[1] ? "무승부!" : s[0] > s[1] ? "왼쪽 승리!" : "오른쪽 승리!", points: s.join(" : ") };

let credit;
export function soundtrack(audio, track, origin, beat, total) {
  const song = SONGS[track]; credit = { title: song.title, until: origin + 4 };
  const fruit = track === "fruit", wall = track === "wall";
  const bus = audio.createGain(), noise = audio.createBuffer(1, Math.ceil(audio.sampleRate * .15), audio.sampleRate);
  const limiter = audio.createDynamicsCompressor();
  limiter.threshold.value = -12; limiter.ratio.value = 8; limiter.attack.value = .003;
  bus.gain.value = wall ? .44 : .38; bus.connect(limiter).connect(audio.destination);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  function play(t, type, hz, len, vol, end, attack = .004) {
    const g = audio.createGain(), src = type ? audio.createOscillator() : audio.createBufferSource();
    if (type) {
      src.type = type; src.frequency.setValueAtTime(hz, t);
      if (end) src.frequency.exponentialRampToValueAtTime(end, t + (end > hz ? len : .09));
      src.connect(g);
    } else {
      src.buffer = noise;
      const filter = audio.createBiquadFilter(); filter.type = "highpass"; filter.frequency.value = hz;
      src.connect(filter).connect(g);
    }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    g.connect(bus); src.start(t); src.stop(t + len);
  }
  // 벽 통과 EDM(128박): 0 그루브 / 40 고조 / 48 드롭 / 80 쉬어 가기 / 88 고조 / 96 드롭. 킥마다 저음과 화음을 눌러(duck) 둠칫거리게 한다
  const duck = audio.createGain(); duck.connect(bus);
  function tone(t, type, hz, len, vol, { to = bus, det = 0, low = 0, end = 0, pan = 0 } = {}) {
    const o = audio.createOscillator(), e = audio.createGain(); let n = o;
    o.type = type; o.detune.value = det; o.frequency.setValueAtTime(hz, t); if (end) o.frequency.exponentialRampToValueAtTime(end, t + Math.min(len, .1));
    if (low) { const f = audio.createBiquadFilter(); f.Q.value = 4; f.frequency.setValueAtTime(low, t); f.frequency.exponentialRampToValueAtTime(Math.max(120, low * .35), t + len); n = n.connect(f); }
    if (pan) { const p = audio.createStereoPanner(); p.pan.value = pan; n = n.connect(p); }
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(vol, t + .004); e.gain.exponentialRampToValueAtTime(.0001, t + len);
    n.connect(e).connect(to); o.start(t); o.stop(t + len + .02);
  }
  const CHORD = [[55, 0, 3, 7], [43.654, 0, 4, 7], [65.406, 0, 4, 7], [48.999, 0, 4, 7]], HOOK = [12, 12, 15, 12, 19, 17, 15, 12, 12, 12, 15, 19, 22, 19, 17, 15], RHYTHM = [1, 0, 1, 1, 1, 1, 0, 1];
  function edm(j, t) {
    const q = beat / 4, up = n => 2 ** (n / 12), [r, ...chord] = CHORD[(j >> 2) % 4];
    if (j >= total) { tone(t, "sine", 90, 1, .9, { end: 40 }); chord.forEach(n => tone(t, "sawtooth", r * 4 * up(n), .9, .1, { low: 5000 })); return; }
    const build = j >= 40 && j < 48 || j >= 88 && j < 96, rest = j >= 80 && j < 88, hot = j >= 48 && j < 80 || j >= 96, into = build ? j % 8 : 0;
    if (!rest && !(build && into > 3)) {
      tone(t, "sine", 190, .36, 1.1, { end: 44 }); play(t, null, 3000, .02, .25);
      duck.gain.setValueAtTime(.18, t); duck.gain.linearRampToValueAtTime(1, t + beat * .62);
    }
    if (j % 2 && !build) { play(t, null, 1300, .17, .42); play(t + .012, null, 2200, .12, .28); tone(t, "triangle", 210, .12, .3, { end: 140 }); }
    if (j >= 8) for (let k = 0; k < 4; k++) play(t + k * q, null, 8500, k === 2 ? .13 : .04, k === 2 ? .26 : .1 + .04 * (k % 2));
    if (!build && !rest) {
      for (const k of hot ? [1, 2, 3] : [2, 3]) {
        const f = r * (k === 3 ? 2 : 1);
        tone(t + k * q, "sine", f, .17, .85, { to: duck }); tone(t + k * q, "sawtooth", f * 2, .15, hot ? .34 : .2, { to: duck, low: hot ? 900 : 480 });
      }
      tone(t, "sine", r, .4, .35, { to: duck });
    }
    if (hot) {
      const push = j % 4 === 3 ? q * 2 : 0;
      for (const n of chord) for (const det of [-13, 0, 13]) tone(t + push, "sawtooth", r * 4 * up(n), beat * .92, .07, { to: duck, det, low: 5200, pan: det / 18 });
      for (let k = 0; k < 4; k++) if (RHYTHM[(j * 4 + k) % 8]) {
        const f = 220 * up(HOOK[(j * 4 + k) % 16]);
        tone(t + k * q, "square", f, .13, .1, { to: duck, low: 4200 }); tone(t + k * q, "sawtooth", f * (j >= 96 ? 2 : 1), .16, .08, { to: duck, det: 8, low: 5200 });
      }
    } else if (j >= 16 || j >= 8 && j % 2) for (let k = 0; k < 4; k++) tone(t + k * q, "triangle", r * 8 * up(chord[(j + k) % 3]), .14, rest ? .2 : .12, { to: duck, low: 1500 + Math.min(j, 48) * 80 });
    if (rest && j % 4 === 0) chord.forEach(n => tone(t, "sawtooth", r * 4 * up(n), beat * 3.8, .07, { low: 1800 }));
    if (build) {
      const n = into < 4 ? 2 : into < 6 ? 4 : 8;
      for (let k = 0; k < n; k++) if (into < 7 || k < 4) play(t + k * beat / n, null, 900 + into * 180, .09, .16 + into * .03);
      if (!into) { play(t, "sawtooth", 165, beat * 7.6, .1, 1320, beat * 7.4); }
    }
    if (j === 48 || j === 96) { noiseHit(t); tone(t, "sine", 90, 1.2, .8, { end: 32 }); }
  }
  const noiseHit = t => { for (let k = 0; k < 8; k++) play(t + k * .1, null, 2500, .16, .4 * (1 - k / 8)); };
  let step = 0;
  function schedule() {
    while (step <= total && origin + step * beat < audio.currentTime + .55) {
      const j = step++, t = origin + j * beat;
      if (t < audio.currentTime) continue;
      if (song.style) { perform({ play, tone, duck }, song, j, t, beat, total); continue; }
      if (wall) { edm(j, t); continue; }
      play(t, "sine", 164, .32, .78, 46);
      play(t, null, 2100, .035, .24);
      const base = (fruit ? [65.406, 82.41, 73.416, 98] : [55, 49, 65.406, 61.735])[(j >> 2) % 4];
      const rush = (total - j) * beat <= 10;
      const melody = fruit ? [8, 10, 12, 10, 16, 12, 9, 10] : [12, 8, 9, 16, 12, 18, 16, 9];
      const note = base * melody[j % 8];
      if (j % 2) play(t, null, 1200, .13, .29);
      play(t + beat / 2, null, 6000, .09, .22);
      play(t + beat * (fruit ? .48 : .18), "triangle", base * (fruit && j % 2 ? 2 : 1), fruit ? .19 : .34, .54);
      play(t + beat * (fruit ? .05 : .5), fruit ? "sine" : "triangle", note, .26, .26);
      if (rush) {
        play(t + beat * .75, null, 3600, .07, .22);
        play(t + beat * (fruit ? .55 : 0), "triangle", note * 1.5, .2, .21);
        if (!fruit) play(t + beat * .5, "sine", 129, .18, .38, 56);
      }
    }
  }
  schedule();
  const timer = setInterval(schedule, 80);
  return {
    react(ok) {
      const t = audio.currentTime;
      play(t, "sine", ok ? 660 : 490, .22, .28, ok ? 990 : 110);
    },
    tap(to) { limiter.connect(to); },   // 녹화에도 노래를 담는다
    stop() { clearInterval(timer); limiter.disconnect(); bus.disconnect(); }
  };
}
