// 여러 게임이 함께 쓰는 노래. 모두 직접 만든 곡이라 저작권 걱정이 없다. 음원 파일 없이 motionkit.js의 soundtrack이 소리를 합성한다.
// 가락은 8분음표 단위(두 칸 = 1박)이고 한 마디(4박)씩 띄어 썼다. 숫자는 음 이름, -는 앞 음을 이어 가기, .은 쉼
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = s => 12 * (+s.at(-1) + 1) + NOTE[s[0]] + (s[1] === "#");
const tune = s => s.trim().split(/\s+/).map(c => c === "." ? 0 : c === "-" ? -1 : midi(c));
const chord = s => s.split(" ").map(c => { const root = midi(c.match(/^[A-G]#?/)[0] + "2"); return [root, ...(c.endsWith("m") ? [0, 3, 7] : c.endsWith("7") ? [0, 4, 10] : [0, 4, 7])]; });
export const SONGS = {
  wall: { title: "둠칫 EDM", bpm: 132 },
  balloon: { title: "풍선 파티", bpm: 136 },
  fruit: { title: "과일 통통", bpm: 120 },
  disco: { title: "반짝 디스코", bpm: 116, style: "disco", chords: chord("Am Dm G C"),
    a: tune("E5 . A5 . G5 E5 . C5  D5 . F5 . E5 D5 . A4  B4 . D5 . G5 . F5 D5  E5 - . . G5 E5 C5 ."),
    b: tune("A5 A5 . C6 . B5 A5 .  F5 . A5 . D6 C6 A5 .  G5 G5 . B5 . A5 G5 .  E5 . G5 . C6 - - .") },
  chip: { title: "뿅뿅 오락실", bpm: 138, style: "chip", chords: chord("C G Am F"),
    a: tune("C5 E5 G5 E5 C6 . G5 .  D5 G5 B5 G5 D6 . B5 .  C5 E5 A5 E5 C6 . A5 .  A4 C5 F5 C5 A5 G5 F5 D5"),
    b: tune("G5 . E5 G5 C6 . B5 C6  D6 . B5 G5 . A5 B5 .  C6 . A5 C6 E6 . D6 C6  A5 . C6 . F6 E6 D6 .") },
  trot: { title: "쿵짝 트로트", bpm: 126, style: "trot", chords: chord("Am Dm E7 Am"),
    a: tune("A4 . C5 D5 E5 - . E5  D5 . F5 E5 D5 - A4 .  B4 . E5 . G#5 . E5 D5  C5 B4 A4 - - . E4 G4"),
    b: tune("E5 . E5 G5 A5 - . A5  A5 G5 F5 D5 F5 - D5 .  E5 . G#5 B5 . A5 G#5 E5  A5 - E5 C5 A4 - . .") },
  beach: { title: "여름 바닷가", bpm: 108, style: "beach", chords: chord("F G Em Am"),
    a: tune(". A5 . C6 A5 . G5 .  . B5 . D6 B5 . G5 .  . G5 . B5 G5 . E5 .  E5 . A5 . C6 . B5 A5"),
    b: tune("C6 . A5 C6 . D6 C6 .  D6 . B5 D6 . E6 D6 .  B5 . G5 B5 . C6 B5 G5  A5 . C6 . E6 - D6 C6") }
};
// 부를 때마다 다음 곡. 어느 게임에서 틀었든 이어서 돌아가고, 방금 들은 곡은 바로 다시 나오지 않는다
export function pickSong() {
  const ids = Object.keys(SONGS); let last = null;
  try { last = localStorage.getItem("arSong"); } catch (e) {}
  const at = ids.indexOf(last), id = at < 0 ? ids[Math.floor(Math.random() * ids.length)] : ids[(at + 1) % ids.length];
  try { localStorage.setItem("arSong", id); } catch (e) {}
  return { id, ...SONGS[id] };
}
// 곡 전체 짜임(여덟 박씩): 시작, 가락, 고조, 신나는 곳, 쉬어 가기, 고조, 신나는 곳. 긴 게임에서는 되풀이한다
const FORM = ["intro", "a", "a", "a", "a", "build", "b", "b", "b", "b", "rest", "build", "b", "b", "b", "b"];
export const part = j => FORM[j < 128 ? j >> 3 : 1 + ((j >> 3) - 16) % 15];
const hz = n => 440 * 2 ** ((n - 69) / 12);

// j번째 박 하나를 t초에 연주한다. kit = soundtrack의 { play: 잡음·단음, tone: 신시사이저, duck: 킥에 눌리는 묶음 }
export function perform({ play, tone, duck }, song, j, t, beat, total) {
  const { style, chords } = song, q = beat / 4, now = part(j), hot = now === "b", rest = now === "rest", build = now === "build", [root, ...tones] = chords[(j >> 2) % 4], bar = j % 4;
  const kick = (at, vol = 1) => { tone(at, "sine", 170, .3, vol, { end: 46 }); play(at, null, 3000, .015, .16); if (vol > .8) { duck.gain.setValueAtTime(.4, at); duck.gain.linearRampToValueAtTime(1, at + beat * .5); } };
  const snare = (at, vol = 1) => { play(at, null, 1400, .15, .4 * vol); tone(at, "triangle", 205, .1, .3 * vol, { end: 140 }); };
  const hat = (at, vol, len = .035) => play(at, null, 8200, len, vol);
  if (j >= total) { kick(t); tone(t, "triangle", hz(root + 12), 1.1, .5); tones.forEach(n => tone(t, "sawtooth", hz(root + 24 + n), 1, .11, { low: 4200 })); return; }

  // 북
  if (!rest && !build) {
    if (style === "beach") { kick(t); if (now !== "intro") { snare(t + (j % 2 ? 2 : 3) * q, .8); hat(t, .1); hat(t + 2 * q, .14); if (hot) hat(t + q, .07); } }
    else if (style === "trot") { kick(t); if (now !== "intro") { snare(t + 2 * q, hot ? .75 : .55); hat(t, .1); hat(t + 2 * q, .16); if (hot && bar === 3) { snare(t + q, .4); snare(t + 3 * q, .5); } } }
    else { kick(t); if (j % 2 && now !== "intro") snare(t); hat(t + 2 * q, .24, style === "disco" ? .12 : .05); if (now !== "intro") for (const k of [1, 3]) hat(t + k * q, hot ? .11 : .06); }
  }
  if (build) { const k = j % 8, m = k < 4 ? 2 : k < 6 ? 4 : 8; for (let i = 0; i < m; i++) if (k < 7 || i < 4) snare(t + i * beat / m, .3 + k * .07); if (k < 6) kick(t, .75); if (!k) tone(t, "sawtooth", 165, beat * 7.5, .09, { end: 0, low: 900 }); }
  if (now !== part(j - 1) && hot) for (let k = 0; k < 6; k++) play(t + k * .1, null, 3000, .16, .32 * (1 - k / 6));   // 신나는 곳의 첫 박

  // 저음
  if (now !== "intro" && !build) {
    const b = (at, n, len = .2, vol = .55) => { tone(at, "triangle", hz(root + n), len, vol, { to: duck }); tone(at, "sawtooth", hz(root + n), len, vol * .34, { to: duck, low: 620 }); };
    if (rest) { if (!bar) b(t, 0, beat * 3, .4); }
    else if (style === "disco") { b(t, 0, .16); b(t + 2 * q, 12, .15); if (hot || bar === 3) b(t + 3 * q, 12, .1, .4); }
    else if (style === "chip") for (const k of [0, 2]) b(t + k * q, k ? 12 : 0, .14);
    else if (style === "trot") b(t, bar % 2 ? 7 - 12 * (root > 44) : 0, .3, .62);
    else { if (bar === 0) b(t, 0, .4); if (bar === 1) b(t + 2 * q, 0, .22); if (bar === 2) b(t, 7, .3); if (bar === 3) b(t + 2 * q, 12, .2); }
  }

  // 화음
  const stab = (at, len, vol, type = "sawtooth", low = 3000) => tones.forEach((n, i) => tone(at, type, hz(root + 24 + n), len, vol, { to: duck, low, pan: (i - 1) * .4 }));
  if (rest || now === "intro") { if (!bar) stab(t, beat * 3.8, .075, "sawtooth", 1500); }
  else if (style === "disco") { stab(t + 2 * q, .11, .1); if (hot) stab(t + 3 * q, .08, .07); }
  else if (style === "chip") for (let k = 0; k < 4; k++) tone(t + k * q, "square", hz(root + 36 + tones[(j * 4 + k) % 3]), .07, .055, { to: duck, pan: k % 2 ? .4 : -.4 });
  else if (style === "trot") stab(t + 2 * q, .1, .11, "square", 2200);
  else { stab(t + (j % 2 ? 2 : 3) * q, .2, .085, "triangle", 5000); stab(t, .14, .05, "triangle", 5000); }

  // 가락: 이어지는 음은 길게. 신나는 곳은 한 옥타브 위를 겹친다
  if (now === "intro" && j % 8 < 4) return;
  const line = hot ? song.b : song.a, at = j % 16 * 2;
  for (const k of [0, 1]) {
    const n = line[at + k]; if (n < 1) continue;
    let len = 1; while (line[(at + k + len) % 32] === -1) len++;
    const s = t + k * beat / 2, d = len * beat / 2 * .92, soft = rest || now === "intro" ? .7 : 1;
    if (style === "chip") { tone(s, "square", hz(n), Math.min(d, .2), .15 * soft); if (hot) tone(s + q / 2, "square", hz(n), .09, .05, { pan: .5 }); }
    else if (style === "trot") { tone(s, "sawtooth", hz(n - 1), .05, .1 * soft, { low: 3400 }); for (const det of [-9, 9]) tone(s + .03, "sawtooth", hz(n), d + .06, .13 * soft, { det, low: 3600 }); tone(s, "square", hz(n - 12), d, .05 * soft, { low: 1800 }); }
    else if (style === "beach") { tone(s, "triangle", hz(n), Math.max(d, .3), .3 * soft); tone(s, "sine", hz(n + 12), .12, .12 * soft); }
    else { for (const det of [-7, 7]) tone(s, "sawtooth", hz(n), d, .11 * soft, { det, low: 4400 }); tone(s, "triangle", hz(n), d, .12 * soft); }
    if (hot && style !== "chip") tone(s, "triangle", hz(n + 12), Math.min(d, .16), .06, { pan: -.3 });
  }
}
