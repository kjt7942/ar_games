// 명장면: 게임 중 화면을 작은 사진으로 계속 찍어 두었다가, 끝나면 웃긴 순간만 골라 다시 보여준다.
// 사진과 영상은 이 기기의 메모리에만 있다. 저장하기를 누를 때만 파일로 남고, 전송하지 않는다.
import { whole } from "./mp4.js";
const FPS = 12, LONG = 854, BEFORE = 1450, KEEP = 3, SHOW = 5, APART = 3000;
const calmDown = matchMedia("(prefers-reduced-motion: reduce)");

// ── 자막: 실제로 일어난 일에 맞는 것만 붙인다 ──
const WORDS = {
  bomb: ["방금 그 표정, 소장각", "아… 이게 아닌데", "세상 억울한 순간"],
  gold: ["이 맛에 게임하지", "방금 거 봤어?!"],
  hit: ["집중하는 중입니다", "눈빛이 달라졌다"],
  wild: ["누가 나 좀 말려줘", "흥이 폭발했습니다", "이 구역의 춤꾼", "배터리 200%"],
  lean: ["피사의 사탑", "중력을 거스르는 자", "기울어도 안 넘어짐"],
  kick: ["학 다리 권법", "발레단 입단 희망", "한 발로 버티기 장인"],
  crouch: ["개구리로 변신 중", "바닥에 뭐 떨어졌어요?", "투명 의자에 앉은 사람"],
  split: ["여기까지 벌어집니다", "쩍벌의 정석", "바지는 무사한가요?"],
  star: ["대자로 쫙!", "안아 줘요", "비행기 이륙합니다"],
  up: ["만세!", "월급날의 기분", "항복! 항복!"],
  close: ["우리 사이 이 정도", "거리 두기 실패"],
  calm: ["세상 진지", "동상인 줄 알았어요", "생각이 많은 사람"],
};
const HITS = {   // 게임마다 맞았을 때의 뜻이 다르다
  balloon: { bomb: ["폭탄인 줄 몰랐지…", "펑! 하고 멘탈도 펑"], gold: ["황금 별은 내 거야!"] },
  fruit: { bomb: ["폭탄 맛은 처음이라", "이건 과일이 아니었다"], gold: ["별을 먹었습니다"], hit: ["냠냠 먹방 중", "입 크기 자랑"] },
  mugung: { bomb: ["딱 걸렸다!", "안 움직였다고요!"], gold: ["1등의 포효"] },
  laser: { bomb: ["지지직! 감전 완료", "레이저 맛집이네"] },
  wallfit: { gold: ["벽이랑 한 몸", "퍼즐 조각인 줄"], hit: ["벽 통과 자격증 보유"] },
  step: { hit: ["무대를 찢었다"] },
  ball: { bomb: ["분명히 잡았는데…", "공이 나를 피했다"], gold: ["스매시 꽂았다!", "이건 못 받지"], hit: ["국가대표 납시오", "풍선만 보고 산다"] },
};
const LOOK = { bomb: "drama", wild: "loop", kick: "loop", up: "loop" };   // 나머지는 "찰칵" 하고 멈춘다
const FACE = { bomb: 1, gold: 1, hit: 1, calm: 1, close: 1 };             // 얼굴을 크게
const LEGS = { kick: 1, crouch: 1, split: 1, lean: 1 };                     // 온몸을, 나머지는 윗몸을

let game = "", worker, video = null, ok = false, frames = [], cuts = [], last = 0, lastStill = 0, busy = false, W = 0, H = 0, alive = null, serial = 0, scale = 1;
const waiting = new Map();

// 줄이기와 압축은 다른 스레드에서, 캔버스는 다시 쓰며 한다. 앞 사진이 아직이면 이번 것은 건너뛰어 게임을 늦추지 않는다
const CODE = `const made={};onmessage=async({data:{id,img,w,h,q,mirror}})=>{let blob=null;try{const c=made[w+"x"+h]??=new OffscreenCanvas(w,h),g=c.getContext("2d");g.setTransform(mirror?-1:1,0,0,1,mirror?w:0,0);g.drawImage(img,0,0,w,h);img.close();blob=await c.convertToBlob({type:"image/jpeg",quality:q})}catch(e){}postMessage({id,blob})}`;
function open() {
  if (worker) return;
  worker = new Worker(URL.createObjectURL(new Blob([CODE], { type: "text/javascript" })));
  worker.onmessage = ({ data: { id, blob } }) => { waiting.get(id)?.(blob); waiting.delete(id); };
  worker.onerror = () => { ok = false; };
}
async function shoot(source, w, h, q, mirror) {
  const id = ++serial, done = new Promise(r => waiting.set(id, r));
  try { const img = await createImageBitmap(source); worker.postMessage({ id, img, w, h, q, mirror }, [img]); } catch (e) { waiting.delete(id); return null; }
  return done;
}

// ── 웃긴 정도 재기: 몸 크기(어깨너비 u)를 기준으로 자세와 움직임을 본다 ──
const on = (p, ...k) => k.every(i => p[i].v > .5), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export function judge(p, u, unit) {
  const speed = [0, 15, 16, 25, 26, 27, 28].filter(i => on(p, i)).map(i => Math.hypot(p[i].dx, p[i].dy) * unit / u);
  const energy = speed.length ? 1 - Math.exp(-speed.reduce((a, b) => a + b) / speed.length / 9) : 0;
  const list = { wild: energy * .85, calm: .4 - energy * 2 }, legs = on(p, 23, 24, 27, 28), wide = (a, b) => Math.abs(p[a].x - p[b].x) / u;
  if (on(p, 11, 12, 23, 24)) {
    const sx = (p[11].x + p[12].x) / 2, sy = (p[11].y + p[12].y) / 2, hx = (p[23].x + p[24].x) / 2, hy = (p[23].y + p[24].y) / 2;
    list.lean = (Math.atan2(Math.abs(sx - hx), Math.max(1, hy - sy)) * 57.3 - 16) / 24;
    if (legs) list.crouch = (1.45 - (Math.max(p[27].y, p[28].y) - hy) / u) / .7;
  }
  if (legs) { list.kick = (Math.abs(p[27].y - p[28].y) / u - .5) / 1.1; list.split = (wide(27, 28) - 1.7) / 1.4; }
  if (on(p, 15, 16)) { list.star = (wide(15, 16) - 2.9) / 1.3; list.up = (p[0].y - Math.max(p[15].y, p[16].y)) / u * .7; }
  return Object.entries(list).map(([kind, s]) => ({ kind, score: kind === "wild" || kind === "calm" ? s : s <= .2 ? 0 : clamp(s) * .6 + .1 + energy * .3 })).filter(j => j.score > .12).sort((a, b) => b.score - a.score);
}
function aim(kind, seat) {   // 멈췄을 때 다가갈 자리
  let x = W / 2, y = H / 2, h = H;
  if (seat?.p) {
    const { p, u } = seat;
    if (FACE[kind]) { x = p[0].x; y = p[0].y + u * .35; h = u * 2.7; }
    else if (!LEGS[kind]) { const a = Math.min(p[15].x, p[16].x, p[11].x, p[12].x), b = Math.max(p[15].x, p[16].x, p[11].x, p[12].x); x = (a + b + p[0].x) / 3; y = p[0].y + u * .9; h = Math.max(u * 4.6, (b - a) * H / W * 1.2); }
    else {
      const seen = p.filter(q => q.v > .5), xs = seen.map(q => q.x), ys = seen.map(q => q.y), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys) - u * .7, d = Math.max(...ys);
      x = (a + b) / 2; y = (c + d) / 2; h = Math.max(d - c, (b - a) * H / W) * 1.15;
    }
  }
  h = clamp(h, H * .36, H); const w = h * W / H;
  return { x: clamp(x, w / 2, W - w / 2), y: clamp(y, h / 2, H - h / 2), h };
}
// 종류마다 제일 웃긴 KEEP개만 남긴다. 같은 종류가 가까이 붙어 있으면 더 웃긴 쪽만
function note(kind, score, now, i, delay) {
  const kin = cuts.filter(c => c.kind === kind), near = kin.filter(c => Math.abs(c.t - now) < APART);
  if (near.some(c => c.score * 1.12 >= score)) return;
  const rest = kin.filter(c => !near.includes(c)).sort((a, b) => b.score - a.score);
  if (rest.length >= KEEP) { if (rest.at(-1).score >= score) return; rest.pop(); }
  cuts = [...cuts.filter(c => c.kind !== kind), ...rest, { kind, score, t: now, due: now + delay, i, still: null, focus: null }];
}

export const reel = {
  begin(name) {
    this.stop(); video = null; game = name; frames = []; cuts = []; last = lastStill = 0; busy = false; W = H = 0;
    try { open(); ok = typeof OffscreenCanvas === "function"; } catch (e) { ok = false; }   // 안 되는 기기에서는 명장면 없이 바로 결과로 간다
  },
  hit({ x, y, big, bomb, now }, seats) {
    if (!ok) return;
    let i = 0, near = Infinity;
    seats.forEach((s, k) => { const d = s?.p ? Math.hypot(s.mx - x, s.my - y) : Infinity; if (d < near) { near = d; i = k; } });
    const kind = bomb ? "bomb" : big ? "gold" : "hit", s = seats[i], e = s?.p ? judge(s.p, s.u, Math.min(W, H) || 720)[0]?.score || 0 : 0;
    note(kind, { bomb: .8, gold: .5, hit: .3 }[kind] + e * .25, now, i, bomb ? 260 : 130);   // 반응이 얼굴에 드러날 때까지 잠깐 기다렸다 찍는다
  },
  film(c, now, seats, video) {
    if (!ok) return;
    if (c.width !== W || c.height !== H) {   // 폰을 돌리면 크기가 달라져 앞의 사진과 섞을 수 없다
      W = c.width; H = c.height; frames = []; cuts = [];
      scale = Math.min(1, LONG / Math.max(W, H));
    }
    const due = now - lastStill > 200 && cuts.find(k => !k.still && now >= k.due);
    if (due) { lastStill = now; due.t = now; due.focus = aim(due.kind, seats[due.i]);
      // 멈춤 사진은 글자와 효과에 얼굴이 가리지 않게 카메라 장면만 찍는다. 폭발이 보여야 하는 폭탄과 얼굴에 그림을 붙이는 과일 분수는 그대로
      const raw = due.kind !== "bomb" && game !== "fruit"; due.still = shoot(raw ? video : c, W, H, .88, raw); return;
    }
    if (busy || now - last < 1000 / FPS - 4) return;
    last = now; busy = true;
    const f = { t: now, blob: null }; frames.push(f);
    shoot(c, Math.round(W * scale), Math.round(H * scale), .72).then(blob => { f.blob = blob; busy = false; });
    seats.forEach((s, i) => {
      if (!s?.p) return;
      const o = seats.find((q, k) => k > i && q?.p && Math.hypot(q.p[0].x - s.p[0].x, q.p[0].y - s.p[0].y) < s.u * 1.3);
      if (o) note("close", .6, now, i, 0);
      for (const j of judge(s.p, s.u, Math.min(W, H)).slice(0, 2)) note(j.kind, j.score, now, i, 0);
    });
    frames = frames.filter(f => now - f.t < 2600 || cuts.some(k => f.t > k.t - BEFORE && f.t <= k.due));
  },
  // 끝까지 보면 true, 넘기기를 누르면 onSkip을 부르고 false
  async show(ac, result, music, onSkip) {
    const list = await Promise.race([pick(), wait(1500)]);   // 사진 처리가 막혀도 결과 화면은 떠야 한다
    if (!list || document.hidden) { this.stop(); return true; }
    return new Promise(done => {
      alive = theater(ac, result, music, list, finished => { reel.stop(); if (!finished) onSkip(); done(finished); });
      alive.play();
    });
  },
  stop() { alive?.close(); alive = null; ok = false; frames = []; cuts = []; },
  offer(button) {   // 결과 화면의 저장 단추
    button.hidden = !video; button.querySelector("span").textContent = "영상 저장"; button.onclick = () => { keep(video); button.querySelector("span").textContent = "저장했어요"; };
  }
};
document.addEventListener("visibilitychange", () => { if (document.hidden) alive?.end(true); });

async function pick() {
  if (!ok) return null;
  const pool = [...cuts], used = {}, said = new Set(), out = [], mine = frames;
  while (pool.length && out.length < SHOW) {   // 같은 종류는 뒤로 미뤄서 골고루 나오게
    const worth = c => c.score * .5 ** (used[c.kind] || 0);
    const c = pool.sort((a, b) => worth(b) - worth(a)).shift(); if (out.some(o => Math.abs(o.t - c.t) < APART)) continue;
    const blob = await c.still; if (!blob) continue;
    const seq = mine.filter(f => f.blob && f.t > c.t - BEFORE && f.t < c.t); if (seq.length < 5) continue;
    const words = [...HITS[game]?.[c.kind] || [], ...WORDS[c.kind]], text = words.sort((a, b) => said.has(a) - said.has(b) || Math.random() - .5 - (HITS[game]?.[c.kind]?.includes(a) ? .3 : 0))[0];
    said.add(text); used[c.kind] = (used[c.kind] || 0) + 1; out.push({ ...c, blob, seq, text });
  }
  return out.length < 2 ? null : out.sort((a, b) => a.score - b.score);   // 제일 웃긴 것을 마지막에
}

// ── 영상으로 남기기: 상영 화면을 그대로 캔버스에 옮겨 그리며 소리와 함께 녹화한다 ──
function keep(blob) {   // 넘기면 이 창이 사라지므로 메인 화면이 내려받는다
  const top = parent.document, url = parent.URL.createObjectURL(blob), a = top.createElement("a"), d = new Date(), two = n => String(n).padStart(2, "0");
  a.href = url; a.download = `명장면_${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}_${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}.${blob.type.includes("mp4") ? "mp4" : "webm"}`;
  top.body.append(a); a.click(); a.remove(); parent.setTimeout(() => parent.URL.revokeObjectURL(url), 60000);
}
function tapeOf(ac, box) {
  const type = window.MediaRecorder && ["video/mp4;codecs=avc1.42E01F,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm"].find(t => MediaRecorder.isTypeSupported(t)), c = document.createElement("canvas");
  if (!type || !c.captureStream) return null;
  const k = Math.min(1280 / Math.max(innerWidth, innerHeight), 720 / Math.min(innerWidth, innerHeight)), VW = c.width = Math.round(innerWidth * k / 2) * 2, VH = c.height = Math.round(innerHeight * k / 2) * 2, g = c.getContext("2d"), sound = ac.createMediaStreamDestination(), bits = [];
  const shade = g.createRadialGradient(VW / 2, VH / 2, 0, VW / 2, VH / 2, Math.hypot(VW, VH) / 2); shade.addColorStop(0, "#fff3"); shade.addColorStop(.45, "#0000"); shade.addColorStop(1, "#0a0f4a99");
  const px = v => parseFloat(v) || 0, one = v => v === "none" ? 1 : px(v), turn = v => px(v) * Math.PI / 180;
  function words(el, x, y, align = "center", cs = getComputedStyle(el)) {   // 외곽선 글자. 안의 <b>는 자기 색으로
    const f = px(cs.fontSize), parts = [...el.childNodes].filter(n => n.textContent).map(n => [n.textContent, n.nodeType === 1 ? getComputedStyle(n).color : cs.color]);
    g.font = `900 ${f}px ${cs.fontFamily}`; g.letterSpacing = -.03 * f + "px"; g.textAlign = "left"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = px(cs.webkitTextStrokeWidth);
    const wide = parts.map(p => g.measureText(p[0]).width), all = wide.reduce((a, b) => a + b, 0); let at = x - (align === "center" ? all / 2 : align === "right" ? all : 0);
    for (const step of [0, 1]) { let u = at; parts.forEach(([s, ink], i) => { if (!step) { g.strokeStyle = cs.webkitTextStrokeColor; if (g.lineWidth) { g.strokeText(s, u, y + f * .09); g.strokeText(s, u, y); } } else { g.fillStyle = ink; g.fillText(s, u, y); } u += wide[i]; }); }
    g.letterSpacing = "0px";
  }
  function photo(el) {
    const cs = getComputedStyle(el), w = el.offsetWidth, h = el.offsetHeight, pad = px(cs.paddingLeft), pic = el.querySelector("canvas"), pw = w - pad * 2, ph = pw * pic.height / pic.width, y = -h / 2 + px(cs.paddingTop); if (cs.display === "none" || !w || +cs.opacity < .01) return;
    g.save(); g.translate(px(cs.left), px(cs.top)); g.rotate(turn(cs.rotate)); g.scale(one(cs.scale), one(cs.scale)); g.globalAlpha = +cs.opacity;
    g.fillStyle = "#060a3a50"; g.beginPath(); g.roundRect(-w / 2 + 2, -h / 2 + 10, w, h, 8); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 6); g.fill();
    g.drawImage(pic, -pw / 2, y, pw, ph);
    const lit = el.querySelector(".flash"), mark = el.querySelector(".tape"), cap = el.querySelector(".cap"), name = el.querySelector("p");
    if (lit) { const a = +getComputedStyle(lit).opacity; if (a > .01) { g.save(); g.globalAlpha *= a; g.fillStyle = "#fff"; g.fillRect(-pw / 2, y, pw, ph); g.restore(); } }
    if (mark && !mark.hidden) { const f = px(getComputedStyle(mark).fontSize), x = -w / 2 + f * 1.1, m = -h / 2 + f * 1.6; g.fillStyle = "#fff"; g.beginPath(); g.arc(x + f * .31, m, f * .41, 0, 7); g.fill(); g.fillStyle = "#ff3b4e"; g.beginPath(); g.arc(x + f * .31, m, f * .31, 0, 7); g.fill(); words(mark, x + f * .97, m, "left"); }
    if (cap) { const s = getComputedStyle(cap), f = px(s.fontSize); if (+s.opacity > .01) { g.save(); g.globalAlpha *= +s.opacity; g.translate(0, h / 2 - px(cs.borderBottomWidth) + f * .145); g.rotate(turn(s.rotate)); g.scale(one(s.scale), one(s.scale)); words(cap, 0, 0, "center", s); g.restore(); } }
    if (name) { const s = getComputedStyle(name), f = px(s.fontSize); if (px(s.height) > f * .8) { g.fillStyle = s.color; g.font = `900 ${f}px ${s.fontFamily}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(name.textContent, 0, y + ph + px(s.height) / 2); } }
    g.restore();
  }
  let live = true, tape;
  function frame() {
    if (!live) return; requestAnimationFrame(frame);
    const cs = getComputedStyle(box), spin = turn(getComputedStyle(box.querySelector(".rays")).rotate), r = Math.hypot(VW, VH);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = cs.getPropertyValue("--b"); g.fillRect(0, 0, VW, VH); g.fillStyle = cs.getPropertyValue("--a"); g.beginPath();
    for (let i = 0; i < 20; i++) { const a = spin + i * Math.PI / 10; g.moveTo(VW / 2, VH / 2); g.lineTo(VW / 2 + Math.cos(a) * r, VH / 2 + Math.sin(a) * r); g.lineTo(VW / 2 + Math.cos(a + Math.PI / 20) * r, VH / 2 + Math.sin(a + Math.PI / 20) * r); }
    g.fill(); g.fillStyle = shade; g.fillRect(0, 0, VW, VH); g.scale(k, k);
    for (const [el, align] of [[box.querySelector("h2"), "center"], [box.querySelector(".points"), "right"]]) { const q = el.getBoundingClientRect(); words(el, align === "right" ? q.right : innerWidth / 2, (q.top + q.bottom) / 2, align); }
    box.querySelectorAll(".photo").forEach(photo);
  }
  frame();
  tape = new MediaRecorder(new MediaStream([...c.captureStream(30).getVideoTracks(), ...sound.stream.getAudioTracks()]), { mimeType: type, videoBitsPerSecond: 5e6 });
  tape.ondataavailable = e => bits.push(e.data); tape.start(1000);
  return {
    sound,
    // 다 담길 때까지 잠깐 기다린다. 막히면 영상 없이 넘어간다
    finish: () => { live = false; if (tape.state === "inactive") return Promise.resolve(null); const end = new Promise(r => tape.onstop = () => r(bits.length ? new Blob(bits, { type }) : null)); tape.stop(); return Promise.race([end, wait(2000)]).then(b => b ? whole(b) : null); }
  };
}

// ── 상영 ──
const css = `
#reel{position:fixed;inset:0;z-index:5;overflow:hidden;font-size:1vmin;color:#fff;background:#1b2fa8;isolation:isolate;user-select:none;animation:reelIn .35s}
@keyframes reelIn{from{opacity:0}}
#reel .rays{position:absolute;inset:-60vmax;z-index:-2;background:repeating-conic-gradient(var(--a) 0 9deg,var(--b) 9deg 18deg);animation:reelSpin 50s linear infinite;transition:filter .3s}
#reel:after{content:"";position:absolute;inset:0;z-index:-1;background:radial-gradient(#fff3,#0000 45%,#0a0f4a99)}
@keyframes reelSpin{to{rotate:360deg}}
#reel{--a:#3a63f2;--b:#2c50d8}#reel.drama{--a:#b3223c;--b:#8d1530}#reel.loop{--a:#ff9d1f;--b:#f58410}#reel.album{--a:#8a45e8;--b:#7836d2}
#reel h2,#reel .cap,#reel .points,#skip,#reel .tape{font-weight:900;paint-order:stroke fill;-webkit-text-stroke:.2em #101969;text-shadow:0 .09em #0a1367;letter-spacing:-.03em;white-space:nowrap;line-height:1.15;margin:0}
#reel h2{position:absolute;left:50%;top:2.6em;translate:-50%;font-size:6.6em;top:.35em}#reel h2 b{color:#ffe642}
#reel .points{position:absolute;right:max(.6em,env(safe-area-inset-right));top:.6em;font-size:4em}#reel .points b{color:#ffe642}
.photo{position:absolute;left:50%;top:50%;box-sizing:border-box;margin:0;background:#fff;box-shadow:0 1.4em 3em #060a3aa8;border-radius:1em}
.photo canvas{display:block;width:100%;border-radius:.5em;background:#111}
#stagePhoto{padding:1.5em 1.5em 0;border-bottom:7.5em solid #fff;translate:-50% -50%;transition:scale .32s cubic-bezier(.2,1.5,.4,1),rotate .32s,opacity .2s}
#stagePhoto.off{scale:.3;opacity:0;rotate:-14deg}
#stagePhoto.bump{animation:reelBump .3s}
@keyframes reelBump{30%{scale:1.045}}
#reel .tape{position:absolute;left:1.1em;top:1em;font-size:3.6em;-webkit-text-stroke-width:.16em}#reel .tape:before{content:"";display:inline-block;width:.62em;height:.62em;margin-right:.35em;border-radius:50%;background:#ff3b4e;box-shadow:0 0 0 .1em #fff;animation:reelRec 1s steps(2,jump-none) infinite}
@keyframes reelRec{to{opacity:.15}}
#reel .cap{position:absolute;left:50%;bottom:-.72em;translate:-50%;rotate:-2.5deg;font-size:var(--s,9.6em);color:#ffe642;opacity:0}
#reel .cap.on{opacity:1;animation:reelStamp .34s cubic-bezier(.2,1.6,.4,1)}
#reel.drama .cap{color:#fff;-webkit-text-stroke-color:#7a0d20;text-shadow:0 .09em #4d0512}#reel.loop .cap{color:#fff}
@keyframes reelStamp{from{scale:2.4;opacity:0;rotate:9deg}}
#reel .flash{position:absolute;inset:1.5em 1.5em 0;border-radius:.5em;background:#fff;opacity:0;pointer-events:none}#reel .flash.on{animation:reelFlash .38s ease-out}
@keyframes reelFlash{from{opacity:.95}}
.print{padding:.8em .8em 0;translate:-50% -50%;transition:left .55s cubic-bezier(.3,1.3,.5,1),top .55s cubic-bezier(.3,1.3,.5,1),width .55s,rotate .55s;transition-delay:var(--d,0s)}
.print p{margin:0;height:0;overflow:hidden;text-align:center;color:#26306e;font-weight:900;letter-spacing:-.04em;white-space:nowrap;display:grid;place-items:center;font-size:var(--p,3em);transition:height .4s}
.print:after{content:"";display:block;height:.8em}
#reel.album .print p{height:1.9em}
#skip{position:absolute;right:max(3em,env(safe-area-inset-right));bottom:max(3em,env(safe-area-inset-bottom));z-index:3;width:31em;aspect-ratio:3.13;background:url(../img/ar/other.webp) center/100% 100% no-repeat;color:#fff}
#skip span{font-size:5em}
#save{position:absolute;left:max(3em,env(safe-area-inset-left));bottom:max(3em,env(safe-area-inset-bottom));z-index:3;width:31em;aspect-ratio:3.13;background:url(../img/ar/retry.webp) center/100% 100% no-repeat;color:#fff;font-weight:900;paint-order:stroke fill;-webkit-text-stroke:.2em #9e370b;letter-spacing:-.03em;white-space:nowrap;line-height:1.15}
#save span{font-size:5em}#save:disabled{filter:saturate(.5);opacity:1}#save:disabled span{font-size:3.7em}
:is(#skip,#save):focus-visible{outline:.5em solid #fff}
`;
const wait = ms => new Promise(r => setTimeout(r, ms)), ease = u => 1 - (1 - clamp(u)) ** 3, back = u => { u = clamp(u) - 1; return 1 + 2.4 * u ** 3 + 1.4 * u ** 2; };

function theater(ac, result, music, list, done) {
  let over = false, sound = null, rec = null, wanted = false; const quiet = calmDown.matches, prints = [];
  if (!document.querySelector("#reelCss")) document.head.insertAdjacentHTML("beforeend", `<style id="reelCss">${css}</style>`);
  document.body.insertAdjacentHTML("beforeend", `<section id="reel" aria-label="명장면 다시 보기"><div class="rays"></div>
    <h2>오늘의 <b>명장면</b></h2><div class="points"></div>
    <figure class="photo off" id="stagePhoto"><canvas></canvas><div class="flash"></div><div class="tape">다시 보기</div><figcaption class="cap"></figcaption></figure>
    <button id="save" class="film" hidden><span>저장하기</span></button><button id="skip"><span>넘기기</span></button></section>`);
  const box = document.querySelector("#reel"), $ = s => box.querySelector(s), photo = $("#stagePhoto"), c = photo.querySelector("canvas"), g = c.getContext("2d"), cap = $(".cap"), tape = $(".tape"), flash = $(".flash");
  $(".points").append(result.title + " "); $(".points").append(Object.assign(document.createElement("b"), { textContent: result.points }));
  c.width = W; c.height = H;
  const tall = () => innerHeight > innerWidth, vmin = () => Math.min(innerWidth, innerHeight) / 100;
  // 사진 한 장이 화면을 넘지 않는 가장 큰 너비
  const fit = (w, h) => Math.min(w, h * W / H);
  function layout() {
    photo.style.width = fit(innerWidth * (tall() ? .92 : .68), innerHeight * (tall() ? .62 : .68)) + "px"; photo.style.top = tall() ? "46%" : "52%";
    prints.forEach(place);
  }
  let album = false;
  function place(el, i) {   // 상영 중에는 양옆에 쌓아 두고, 마지막에는 가운데에 펼친다
    const n = prints.length, side = i % 2 ? 1 : -1, cols = tall() ? 2 : n > 3 ? 3 : n, rows = Math.ceil(n / cols), row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols), col = i % cols;
    const w = album ? fit(innerWidth * .9 / cols, innerHeight * (tall() ? .62 : .64) / rows - vmin() * 7) * .97 : fit(innerWidth * (tall() ? .2 : .14), innerHeight * .2);
    el.style.width = w + "px"; el.style.setProperty("--p", Math.min(w * .072, vmin() * 5) + "px");
    if (album) { el.style.left = 50 + (col - (inRow - 1) / 2) * 90 / cols + "%"; el.style.top = (tall() ? 46 : 49) + (row - (rows - 1) / 2) * (tall() ? 64 : 72) / rows + "%"; el.style.rotate = [-3, 2.5, -1.5, 2, -2.5][i % 5] + "deg"; el.style.setProperty("--d", i * .07 + "s"); }
    else { el.style.left = 50 + side * (tall() ? 24 : 41.6) + "%"; el.style.top = (tall() ? 84 : 26 + (i >> 1) * 20) + "%"; el.style.rotate = side * (5 + i * 2) + "deg"; }
  }
  addEventListener("resize", layout); layout();

  // 소리: 셔터 "찰칵", 쿵, 뿅
  const voice = (type, f0, f1, len, vol, at = 0) => {
    const t = ac.currentTime + at, e = ac.createGain(); let s;
    if (type) { s = ac.createOscillator(); s.type = type; s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(f1, t + len); s.connect(e); }
    else {
      const b = ac.createBuffer(1, Math.ceil(ac.sampleRate * len), ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const q = ac.createBiquadFilter(); q.type = "highpass"; q.frequency.value = f0; s = ac.createBufferSource(); s.buffer = b; s.connect(q).connect(e);
    }
    e.gain.setValueAtTime(vol, t); e.gain.exponentialRampToValueAtTime(.001, t + len); e.connect(ac.destination); if (rec) e.connect(rec.sound); s.start(t); s.stop(t + len);
  };
  const click = () => { voice(null, 2500, 0, .035, .5); voice(null, 1600, 0, .06, .4, .075); }, thud = () => { voice("sine", 150, 38, .42, .8); voice(null, 300, 0, .12, .25); }, pop = () => voice("triangle", 420, 1150, .13, .3), whoosh = () => voice(null, 900, 0, .22, .14);
  const fire = (el, name) => { el.classList.remove(name); void el.offsetWidth; el.classList.add(name); };

  // 원본 좌표의 view(가운데 x, y와 높이 h)를 사진 가득 그린다
  function draw(img, v, gray = 0) {
    const k = img.width / W, h = v.h, w = h * W / H; g.filter = gray ? `grayscale(${gray}) contrast(${1 + gray * .25})` : "none";
    g.drawImage(img, (v.x - w / 2) * k, (v.y - h / 2) * k, w * k, h * k, 0, 0, W, H); g.filter = "none";
  }
  const all = { x: W / 2, y: H / 2, h: H }, mix = (a, b, u) => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, h: Math.min(H, a.h + (b.h - a.h) * u) });
  function lines(now, color) {   // 만화 집중선
    const seed = quiet ? 0 : Math.floor(now / 70), r = Math.hypot(W, H) / 2; g.fillStyle = color;
    for (let i = 0; i < 46; i++) {
      const a = (i + .7 * Math.abs(Math.sin(i * 12.9 + seed * 7.1) % 1)) / 46 * Math.PI * 2, d = .012 + .02 * Math.abs(Math.sin(i * 78.2 + seed * 3.3)), n = r * (.72 + .16 * Math.abs(Math.sin(i * 37.7 + seed)));
      g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * n, H / 2 + Math.sin(a) * n * .92); g.lineTo(W / 2 + Math.cos(a - d) * r * 1.1, H / 2 + Math.sin(a - d) * r * 1.1); g.lineTo(W / 2 + Math.cos(a + d) * r * 1.1, H / 2 + Math.sin(a + d) * r * 1.1); g.fill();
    }
  }
  // ms 동안 매 화면마다 step(지난 시간)을 부른다. 넘기면 바로 끝난다
  const run = (ms, step) => new Promise(r => { const t0 = performance.now(); (function tick() { const t = performance.now() - t0; if (over || t >= ms) { if (!over) step(ms); return r(); } step(t); requestAnimationFrame(tick); })(); });
  const develop = async cut => ({ still: await createImageBitmap(cut.blob), seq: await Promise.all(cut.seq.map(async f => ({ t: f.t, img: await createImageBitmap(f.blob) }))) });

  async function scene(cut, film) {
    const { still, seq } = film, look = LOOK[cut.kind] || "snap", first = seq[0].t, at = t => seq.findLast(f => f.t - first <= t)?.img || seq[0].img, v = cut.focus;
    box.className = "";
    cap.classList.remove("on"); cap.textContent = cut.text; cap.style.setProperty("--s", Math.min(photo.offsetWidth * 1.02 / cut.text.length, vmin() * (tall() ? 12 : 11)) + "px");
    draw(at(0), all); tape.hidden = false; photo.style.rotate = (prints.length % 2 ? 1.6 : -1.6) + "deg"; photo.classList.remove("off"); whoosh();
    await run(cut.t - first, t => draw(at(t), all));
    if (over) return;
    tape.hidden = true; click(); if (!quiet) fire(flash, "on"); fire(photo, "bump"); box.className = look;
    const speak = () => { if (cap.classList.contains("on")) return; cap.classList.add("on"); look === "drama" ? thud() : pop(); };
    if (look === "drama") {   // 쿵, 쿵, 쿵 세 번에 나눠 다가가며 색이 빠진다
      let n = -1;
      await run(2900, t => {
        const k = Math.min(2, Math.floor(t / 430)); if (k !== n) { n = k; thud(); fire(photo, "bump"); }
        draw(still, mix(all, v, (k + 1) / 3 + clamp((t - 1300) / 2000) * .06), [.35, .7, 1][k]);
        if (k === 2) { const r = g.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, W * .62); r.addColorStop(0, "#0000"); r.addColorStop(1, "#000c"); g.fillStyle = r; g.fillRect(0, 0, W, H); }
        if (t > 1250) speak();
      });
    } else if (look === "loop") {   // 웃긴 동작을 앞뒤로 되감는다
      const tail = seq.slice(-8), n = tail.length - 1, beat = 60;
      await run(n * beat * 5, t => {
        const k = Math.floor(t / beat) % (2 * n), j = k <= n ? n - k : k - n, turn = Math.floor(t / beat / n);
        draw(tail[j].img, mix(all, v, .75 * ease(t / 700) + (quiet ? 0 : .07 * (turn % 2)))); if (t > 350) speak();
      });
      if (over) return; click(); if (!quiet) fire(flash, "on");
      await run(1300, t => { draw(still, mix(all, v, .75 + .25 * back(t / 320))); if (!quiet) lines(performance.now(), "#fffc"); });
    } else await run(2300, t => { draw(still, mix(all, v, back(t / 340) + (t > 340 ? (t - 340) / 2360 * .04 : 0))); lines(performance.now(), "#fffc"); if (t > 420) speak(); });
    if (over) return;
    // 인화해서 옆에 쌓기
    const el = document.createElement("figure"), pic = document.createElement("canvas"), name = document.createElement("p"); el.className = "photo print";
    pic.width = Math.round(W * .5); pic.height = Math.round(H * .5); draw(still, v); pic.getContext("2d").drawImage(c, 0, 0, pic.width, pic.height); name.textContent = cut.text; el.append(pic, name);
    el.style.cssText = `left:50%;top:${photo.style.top};width:${photo.offsetWidth * .8}px`; box.insertBefore(el, $("#skip")); void el.offsetWidth; prints.push(el);
    photo.classList.add("off"); whoosh(); layout();
    still.close(); seq.forEach(f => f.img.close());
    await wait(380);
  }
  const self = {
    async play() {
      try {
        sound = music();
        try { rec = tapeOf(ac, box); if (rec) { sound.tap(rec.sound); $("#save").hidden = false; } } catch (e) { rec = null; console.error("명장면 녹화 실패", e); }   // 녹화가 안 되는 기기에서도 상영은 한다
        let next = develop(list[0]); await wait(quiet ? 200 : 700);
        for (let i = 0; i < list.length && !over; i++) { const film = await next; next = list[i + 1] && develop(list[i + 1]); if (!over) await scene(list[i], film); }
        if (over) return;
        photo.hidden = true; photo.style.display = "none"; album = true; box.className = "album"; layout(); pop();
        await wait(4600);
      } catch (e) { console.error("명장면 상영 실패", e); }
      self.end(true);
    },
    // 다 보면 결과 화면에서도 저장할 수 있게 남겨 두고, 넘기면 저장하기를 눌렀을 때만 거기까지 저장한다
    async end(finished) {
      if (over) return; over = true;
      if (rec && (finished || wanted) && !document.hidden) { const film = rec; rec = null; $("#skip").disabled = true; const b = await film.finish(); if (!box.isConnected) return; video = wanted ? null : b; if (wanted && b) keep(b); }
      self.close(); done(finished);
    },
    close() { over = true; rec?.finish(); rec = null; sound?.stop(); sound = null; removeEventListener("resize", layout); box.remove(); }
  };
  $("#skip").onclick = () => self.end(false);
  $("#save").onclick = () => { wanted = true; $("#save").disabled = true; $("#save span").textContent = "끝나면 저장돼요"; };
  return self;
}
