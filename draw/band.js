// 리듬그리기의 소리: songs.js의 반주(가락은 뺌) + 색깔별 악기 네 가지. 모두 Web Audio로 합성한다
import { SONGS, perform } from "../songs.js";
import { STEPS, notesAt } from "./melody.js";
// 장르. 앞 네 가지는 songs.js의 반주를, 뒤 네 가지는 아래 무늬표를 쓴다. 화음은 모두 다장조·가단조라 그림을 그대로 두고 바꿔도 어울린다
// 무늬표: 한 마디 = 16칸, x = 친다. k 큰북, s 작은북, h 심벌, b 저음, c 화음. chords = [밑음, ...쌓는 음]
const MIN = [0, 3, 7], MAJ = [0, 4, 7];
export const TUNES = [
  { ...SONGS.disco, name: "디스코", icon: "✨" }, { ...SONGS.chip, name: "오락실", icon: "🎮" }, { ...SONGS.trot, name: "트로트", icon: "🎤" }, { ...SONGS.beach, name: "바닷가", icon: "🌴" },
  { name: "로파이", icon: "☕", bpm: 78, chords: [[38, ...MIN], [43, ...MAJ], [36, ...MAJ], [45, ...MIN]], swing: .22, k: "x..x......x.....", s: "....x.......x...", h: "x.x.x.x.x.x.x.x.", b: "x.....x...x.....", c: "x.........x.....", wave: "triangle", low: 1500, hold: 5, drum: 1 },
  { name: "EDM", icon: "⚡", bpm: 128, chords: [[45, ...MIN], [41, ...MAJ], [36, ...MAJ], [43, ...MAJ]], swing: 0, k: "x...x...x...x...", s: "....x.......x...", h: "..x...x...x...x.", b: "..xx..xx..xx..xx", c: "x..x..x...x..x..", wave: "sawtooth", low: 4200, hold: 1.4, drum: 1 },
  { name: "힙합", icon: "🧢", bpm: 90, chords: [[45, ...MIN], [45, ...MIN], [41, ...MAJ], [43, ...MAJ]], swing: .12, k: "x.....xx..x.....", s: "....x.......x...", h: "x.xxx.x.x.xxx.x.", b: "x.....x...x...x.", c: "x.......x.......", wave: "sawtooth", low: 1300, hold: 3, drum: 1 },
  { name: "발라드", icon: "🌙", bpm: 72, chords: [[36, ...MAJ], [43, ...MAJ], [45, ...MIN], [41, ...MAJ]], swing: 0, k: "x.........x.....", s: "........x.......", h: "", b: "x.......x.......", c: "arp", wave: "triangle", low: 2600, hold: 3, drum: .45 }
];
export const SLOW = 60, FAST = 180;
const hz = n => 440 * 2 ** ((n - 69) / 12), MUTE = Array(32).fill(0);

export function band(ac, strokes, onNote) {
  const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const limiter = ac.createDynamicsCompressor(); limiter.threshold.value = -12; limiter.ratio.value = 8; limiter.attack.value = .003; limiter.connect(ac.destination);
  const backing = gain(.24, limiter), duck = gain(1, backing), lead = gain(.55, limiter);
  // 가락에만 잔향과 메아리를 준다
  const room = ac.createConvolver(), n = Math.floor(ac.sampleRate * 1.8), wet = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = wet.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; }
  room.buffer = wet; const roomIn = gain(.22, room); room.connect(limiter); lead.connect(roomIn);
  const echo = ac.createDelay(1), back = gain(.3, echo); echo.connect(back); echo.connect(gain(.3, limiter)); lead.connect(echo);
  const hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), hd = hiss.getChannelData(0); for (let i = 0; i < hd.length; i++) hd[i] = Math.random() * 2 - 1;

  // ponytail: motionkit.js soundtrack의 play·tone과 겹친다. 정식으로 넣게 되면 하나로 합치기
  function tone(t, type, f, len, vol, { to = backing, det = 0, low = 0, end = 0, pan = 0, attack = .004, wave } = {}) {
    const o = ac.createOscillator(), e = ac.createGain(); let out = o;
    if (wave) o.setPeriodicWave(wave); else o.type = type;
    o.detune.value = det; o.frequency.setValueAtTime(f, t); if (end) o.frequency.exponentialRampToValueAtTime(end, t + Math.min(len, .1));
    if (low) { const l = ac.createBiquadFilter(); l.frequency.setValueAtTime(low, t); l.frequency.exponentialRampToValueAtTime(Math.max(120, low * .35), t + len); out = out.connect(l); }
    if (pan) { const p = ac.createStereoPanner(); p.pan.value = pan; out = out.connect(p); }
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(vol, t + attack); e.gain.exponentialRampToValueAtTime(.0001, t + len);
    out.connect(e).connect(to); o.start(t); o.stop(t + len + .02); return o;
  }
  function play(t, type, f, len, vol) {
    if (type) return tone(t, type, f, len, vol);
    const s = ac.createBufferSource(), h = ac.createBiquadFilter(), e = ac.createGain(); s.buffer = hiss; h.type = "highpass"; h.frequency.value = f;
    e.gain.setValueAtTime(vol, t); e.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(h).connect(e).connect(backing); s.start(t, Math.random() * .7); s.stop(t + len);
  }
  // 피아노: 배음을 섞은 파형이 짧게 밝았다가 어두워진다
  const hammer = ac.createPeriodicWave(new Float32Array(9), new Float32Array([0, 1, .55, .32, .2, .13, .08, .05, .03]));
  // 기타: 짧은 잡음을 줄 길이만큼 돌리며 깎는 Karplus-Strong. 음마다 한 번만 만든다
  const strings = new Map();
  function string(m) {
    if (strings.has(m)) return strings.get(m);
    const sr = ac.sampleRate, L = Math.round(sr / hz(m) - .5), b = ac.createBuffer(1, Math.floor(sr * 1.6), sr), d = b.getChannelData(0); let was = 0;
    for (let i = 0; i < d.length; i++) d[i] = i < L ? was = was * .45 + (Math.random() * 2 - 1) * .55 : .996 * .5 * (d[i - L] + (d[i - L - 1] || 0));
    strings.set(m, b); return b;
  }
  const VOICE = {
    piano(t, m, len, v) { tone(t, 0, hz(m), 1.1 + len * .5, v * .48, { to: lead, wave: hammer, low: 5200 }); tone(t, "sine", hz(m) * 4, .05, v * .06, { to: lead }); },
    guitar(t, m, len, v) { const s = ac.createBufferSource(), e = gain(v * 1.05, lead); s.buffer = string(m); s.connect(e); e.gain.setValueAtTime(v * 1.05, t + Math.max(.5, len)); e.gain.exponentialRampToValueAtTime(.0001, t + Math.max(.5, len) + .4); s.start(t); s.stop(t + Math.max(.5, len) + .42); },
    flute(t, m, len, v) {
      const d = Math.max(.24, len), e = gain(0, lead), wob = ac.createOscillator(), deep = gain(0);
      e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v * .17, t + .06); e.gain.setValueAtTime(v * .17, t + d * .85); e.gain.linearRampToValueAtTime(0, t + d + .1);
      wob.frequency.value = 5.3; deep.gain.setValueAtTime(0, t + .15); deep.gain.linearRampToValueAtTime(11, t + .5); wob.connect(deep); wob.start(t); wob.stop(t + d + .12);
      for (const [type, k, g] of [["sine", 1, 1], ["triangle", 1, .3], ["sine", 2, .16]]) { const o = ac.createOscillator(); o.type = type; o.frequency.value = hz(m) * k; deep.connect(o.detune); o.connect(gain(g, e)); o.start(t); o.stop(t + d + .12); }
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = hiss; f.type = "bandpass"; f.frequency.value = hz(m) * 2; f.Q.value = 2; s.connect(f).connect(gain(.12, e)); s.start(t); s.stop(t + Math.min(d, .9));
    },
    chip(t, m, len, v) { for (let k = 0, s = Math.max(.09, len) / 2; k < 2; k++) tone(t + k * s, "square", hz(m + (k ? 12 : 0)), s * .95, v * (k ? .13 : .24), { to: lead }); }
  };
  // 무늬표 반주: 8분음표 한 칸(= 무늬 두 칸)을 연주한다. 많이 그리면(full) 심벌과 높은 화음을 더한다
  function groove(g, s, t, full) {
    const q = eighth / 2, [root, ...tones] = g.chords[s >> 3];
    for (const k of [0, 1]) {
      const i = s % 8 * 2 + k, at = t + k * q * (1 + g.swing), on = row => row[i] === "x", v = g.drum;
      if (on(g.k)) { tone(at, "sine", 165, .3, .95 * v, { end: 46 }); if (g.wave === "sawtooth") { duck.gain.setValueAtTime(.4, at); duck.gain.linearRampToValueAtTime(1, at + eighth); } }
      if (on(g.s)) { play(at, null, 1400, .15, .42 * v); tone(at, "triangle", 205, .1, .3 * v, { end: 140 }); }
      if (on(g.h) || full && g.h && k) play(at, null, 8200, .04, (i % 4 === 2 ? .22 : .12) * v);
      if (on(g.b)) { tone(at, "triangle", hz(root), eighth * 1.6, .6, { to: duck }); tone(at, "sawtooth", hz(root), eighth * 1.4, .16, { to: duck, low: 600 }); }
      if (g.c === "arp") tone(at, g.wave, hz(root + 24 + tones[[0, 1, 2, 1][i % 4]] + (full && i % 8 > 3 ? 12 : 0)), eighth * g.hold, k ? .1 : .16, { to: duck, low: g.low });
      else if (on(g.c)) tones.forEach((n, j) => { tone(at, g.wave, hz(root + 24 + n), eighth * g.hold, .15, { to: duck, low: g.low, pan: (j - 1) * .4, attack: .012 }); if (full) tone(at, g.wave, hz(root + 36 + n), eighth * g.hold, .045, { to: duck, low: g.low, det: 8 }); });
    }
  }
  let song, eighth, origin, step, timer, tap;
  const hot = () => strokes().length > 3;   // 많이 그릴수록 반주도 신나진다
  function schedule() {
    while (origin + step * eighth < ac.currentTime + .14) {
      const j = step++, t = origin + j * eighth, s = j % STEPS;
      if (t < ac.currentTime - .02) continue;   // 화면이 잠깐 멈췄다 오면 놓친 박은 건너뛴다
      if (!song.style) groove(song, s, t, hot());
      else if (j % 2 === 0) perform({ play, tone, duck }, song, (hot() ? 64 : 16) + s / 2, t, eighth * 2, 1e9);
      for (const line of strokes()) {
        const strike = line.voice !== "flute";
        notesAt(line.points, s, strike).forEach((n, k) => {
          const at = t + k * .035;
          VOICE[line.voice](at, n.midi, n.len * eighth, .35 + n.vol * .55); onNote({ t: at, x: (s + .5) / STEPS, y: n.y, voice: line.voice, line });
        });
      }
    }
  }
  return {
    get title() { return song.name; },
    get bpm() { return 30 / eighth; },
    get loop() { return eighth * STEPS; },
    get position() { return Math.max(0, (ac.currentTime - origin) / eighth / STEPS); },   // 정수 부분 = 몇 바퀴째
    // 장르나 빠르기를 바꾼다. 연주 중이면 빛줄기 자리는 그대로 두고 그 자리부터 새 박자로 잇는다
    start(next, bpm = next.bpm) {
      const pos = timer ? (ac.currentTime - origin) / eighth : 0, begin = timer ? ac.currentTime : ac.currentTime + .15;
      clearInterval(timer); song = { ...next, a: MUTE, b: MUTE }; eighth = 30 / bpm; origin = begin - pos * eighth; step = timer ? step : 0;   // step = 아직 예약하지 않은 다음 칸이라 같은 음이 두 번 나지 않는다
      echo.delayTime.value = eighth * 1.5;
      schedule(); timer = setInterval(schedule, 30);
    },
    voice(name, midi, vol) { VOICE[name](ac.currentTime + .005, midi, eighth, vol); },
    stream() { if (!tap) limiter.connect(tap = ac.createMediaStreamDestination()); return tap.stream; },
    stop() { clearInterval(timer); limiter.disconnect(); }
  };
}
