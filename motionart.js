// 몸동작 게임의 메뉴와 카메라 위 표시 + 세 게임 공용 타격감·그림자·손 효과(fx). 배경, 주인공, 앞쪽 소품은 독립된 레이어다.
const css = `
html,body{height:100%}
body{margin:0;background:#06235c var(--field) center/cover no-repeat;overflow:hidden;color:white;font:900 16px "Noto Sans KR","Apple SD Gothic Neo",sans-serif}
body>canvas{position:fixed;width:100%;height:100%;object-fit:contain}
button,a{font:inherit;color:inherit;border:0;background:none;cursor:pointer;text-decoration:none;padding:0;touch-action:manipulation;-webkit-tap-highlight-color:transparent;transition:transform .18s}
:is(a,button):focus-visible{outline:4px solid white;outline-offset:3px;border-radius:16%}
@media(hover:hover){:is(a,button):hover{transform:translateY(-3%) scale(1.05)}}
:is(button,a):active{transform:translateY(4%) scale(.94)}
img{display:block;width:100%;pointer-events:none}
#menu{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;overflow:hidden;text-align:center;font-size:min(1dvh,.51vw);user-select:none;background:#2097eb;isolation:isolate}
#menu:before{content:"";position:absolute;inset:-2%;background:var(--field) center/100% 100%;animation:sky 16s ease-in-out infinite alternate;z-index:-2}
.king{width:106em;position:absolute;right:49%;top:calc(50% - 48em);animation:float 3.4s ease-in-out infinite alternate;z-index:-1}
.fore{width:29em;position:absolute;bottom:-13em;left:-13em;filter:blur(2px);animation:drift 5s ease-in-out infinite alternate;z-index:-1}
.fore.right{left:auto;right:-13em;bottom:49%;width:23em;animation-delay:-3s}
@keyframes sky{to{transform:translateX(1%) scale(1.02)}}
@keyframes float{from{transform:rotate(-1.5deg)}to{transform:translateY(-3%) rotate(1.5deg)}}
@keyframes drift{from{transform:rotate(14deg)}to{transform:translate(6%,-14%) rotate(-9deg)}}
.home,#quit{aspect-ratio:1;position:fixed;left:max(2.6vmin,env(safe-area-inset-left));top:max(2.6vmin,env(safe-area-inset-top));width:clamp(44px,13vmin,85px);z-index:1}
#menu nav{position:absolute;bottom:3.2em;right:61%;display:flex;gap:1.5em;filter:drop-shadow(0 .8em .55em #10256f63)}
#menu nav a{width:30em;height:14em;display:grid;place-items:center;position:relative}
#menu nav img{position:absolute;inset:0}
#menu nav span{position:relative;margin:3% 0 0 40%;font-size:4em;letter-spacing:-.045em;text-shadow:0 .1em #081559}
.picker{position:absolute;left:73.5%;width:96em;transform:translateX(-50%);display:grid;justify-items:center;align-content:center;gap:2em}
h1{font:inherit;margin:0;width:95em;transform:rotate(-4deg);filter:drop-shadow(0 .95em .6em #132b8a65)}
h1 canvas{display:block;width:100%}
.tag,.tips,.tips span{display:flex;align-items:center;justify-content:center;white-space:nowrap}
.tag,.tips,.player span,.panel,.badge,.streak,.signal{paint-order:stroke fill;-webkit-text-stroke:.21em #0f2587;text-shadow:0 .11em #0b196d;letter-spacing:-.04em}
.tag{font-size:5.3em;gap:.2em;line-height:1.35;margin-top:.15em}
.tag img{width:1.43em;transform:rotate(-15deg)}
.tag b{color:#fff451;font-weight:inherit}
#menu section{display:flex;gap:3.9em;justify-content:center;filter:drop-shadow(0 1.2em .65em #18285e66)}
.player{position:relative;width:42em;aspect-ratio:1.01}
.player span{position:absolute;inset:66% 0 5%;display:grid;place-items:center;font-size:6.75em;line-height:1.1;white-space:nowrap}
.player[data-n="2"] span{-webkit-text-stroke-color:#a53408;text-shadow:0 .1em #9b3102}
.tips{gap:.9em;font-size:4.62em;line-height:1.35;margin-top:.33em}
.tips img{height:1.84em;width:1.65em;object-fit:contain;margin-right:.18em}
.tips span:last-child{color:#fff26c}
.panel{height:23em;width:89em;display:grid;place-items:center;position:relative}
.panel:before{content:"";position:absolute;inset:0;z-index:-1;background:url(../img/ar/score.webp) center/100% 100% no-repeat}
#msg{padding:0 1.15em 0 4.7em;font-size:4.3em;line-height:1.45;word-break:keep-all}
#msg strong{display:block;font-size:1.6em;color:#ffeb57}
.panel:has(#msg:empty),#menu[data-loading] :is(section,.tips),#menu:has(#msg:not(:empty)) .tag{display:none}
#menu:not([data-loading]) .panel{height:24em}
#menu:not([data-loading]) #msg{font-size:4.15em}
#menu:has(#msg:not(:empty)) .tips{display:none}
@media(max-aspect-ratio: 6/5){
 #menu{font-size:min(1vw,.56dvh)}
 #menu:before{background-size:auto 100%;background-position:30% center}
 .picker{left:50%;top:calc(50% - 18em);gap:2.1em}
 .king{width:100em;right:calc(50% - 50em);top:calc(50% - 87em)}
 #menu nav{bottom:auto;top:calc(50% + 73em);right:auto;gap:4em}
 #menu nav a{width:33em;height:15.4em}
 .fore{bottom:51%;left:-13em}
 .fore.right{bottom:62%}
 #menu[data-loading] .picker{top:calc(50% - 10em)}
}
#quit{display:none;top:auto;left:auto;bottom:max(2vmin,env(safe-area-inset-bottom));right:max(2vmin,env(safe-area-inset-right));width:clamp(44px,11vmin,72px)}
#hud{position:fixed;inset:0;pointer-events:none;overflow:hidden;font-size:min(1dvh,.76vw)}
#hud[hidden],#hud:not(.started) .badge,#hud:not(.started) #next{display:none}
.badge,.signal,.streak{position:absolute;display:grid;place-items:center;box-sizing:border-box;background:center/100% 100% no-repeat;line-height:1;white-space:nowrap;font-variant-numeric:tabular-nums}
.badge{top:2vmin;width:5.7em;height:1.61em;font-size:6.35em;padding:0 0 .06em .94em;left:1.8vmin;background-image:url(../img/ar/score.webp);transform-origin:58% 50%;transition:transform .16s cubic-bezier(.22,1.65,.36,1),filter .18s}
.badge.b{left:auto;right:1.8vmin;background-image:url(../img/ar/rival.webp)}
.badge.pop{transform:scale(1.18);filter:brightness(1.22) drop-shadow(0 0 .26em #ffe55ce0)}
.badge.hot{filter:drop-shadow(0 0 .22em #ffbf3bd8)}
.badge.ouch{transform:scale(.91);filter:drop-shadow(0 0 .24em #ff4d4de0)}
.badge.time{left:50%;transform:translateX(-50%);background-image:url(../img/ar/clock.webp);-webkit-text-stroke-color:#9a3713;text-shadow:0 .095em #882608}
.badge.pose{font-size:4.6em;width:8.2em;height:2.25em;padding-left:1.55em}
.badge.urgent{color:#fff27b;-webkit-text-stroke-color:#ad1220}
.streak{top:105%;width:95%;height:1.85em;font-size:.7em;color:#fff454;background-image:url(../img/ar/score.webp);padding:0 0 .04em 1.4em}
.streak:empty,.signal:empty,.badge[hidden]{display:none}
.signal{left:50%;transform:translateX(-50%);bottom:max(1.4vmin,env(safe-area-inset-bottom));font-size:clamp(12px,3.15vmin,19px);padding:.42em 1.25em .46em;border-radius:999px;background:linear-gradient(180deg,#1c56d4f0,#0c236ff0);border:.13em solid #ffe46bd8;box-shadow:0 .3em .7em #040b2680;color:#fff9d2}
.signal.debug{height:2.15em;width:11.6em;padding:0 0 .05em 1.55em;border:0;border-radius:0;box-shadow:none;color:#fff;background:url(../img/ar/score.webp) center/100% 100% no-repeat}
#next{position:absolute;right:1.8vmin;top:14vmin;width:clamp(64px,21vmin,156px);text-align:center}
#next canvas{display:block;width:100%}
#next b{font-size:clamp(12px,3.6vmin,24px);display:block;margin-top:.23em}
.edge{position:absolute;bottom:-6vmin;left:-6vmin;width:15vmin;transform:rotate(20deg)}
.edge+img{width:11vmin;bottom:5vmin;left:-5vmin;transform:rotate(-17deg)}
.edge:last-child{left:auto;right:-6vmin;bottom:16vmin;width:10vmin}
#menu[data-result] :is(.king,.picker,nav),#menu:not([data-result]) .finish{display:none}
.finish{width:124em;display:grid;grid-template-columns:minmax(0,1fr);justify-items:center;gap:2.2em;filter:drop-shadow(0 1em .6em #10256f55)}
.trophy{width:100%;position:relative;aspect-ratio:2/1;background:url(../img/ar/reward.webp) center/contain no-repeat}
.rank{position:absolute;top:35%;left:0;right:0;display:flex;justify-content:center;gap:1em;align-items:end}
.rank img{width:10em;transform:rotate(-12deg)}
.rank img:nth-child(2){width:12em;transform:translateY(-10%)}
.rank img:last-child{transform:rotate(12deg)}
.rank .empty{filter:grayscale(1) brightness(.72)}
.tally{position:absolute;inset:54% 4% 6%;display:flex;align-items:center;justify-content:center;gap:4em}
.tally b,.tally strong,.actions span,.change,#next b,#progress{font-weight:900;paint-order:stroke fill;-webkit-text-stroke:.2em #101969;text-shadow:0 .095em #0a1367;white-space:nowrap;line-height:1.1}
#next b:before{content:"다음";display:block;font-size:.86em;color:#ffe854;margin-bottom:.14em}
.tally b{font-size:8em}
.tally strong{font-size:13em;color:#ffe642}
.tally.long{transform:scale(.84)}
.actions{display:flex;width:94%;gap:3em;justify-content:center}
.actions>*{width:48%;aspect-ratio:3.13;display:grid;place-items:center;background:url(../img/ar/other.webp) center/100% 100% no-repeat}
.actions button{background-image:url(../img/ar/retry.webp)}
.actions span{font-size:6.65em}
.actions button span{-webkit-text-stroke-color:#9e370b;text-shadow:0 .1em #9e370b}
.change{font-size:4.6em;min-height:2em;text-decoration:underline;text-underline-offset:.2em}
#progress{position:absolute;left:50%;transform:translateX(-50%);bottom:max(9vmin,40px);font-size:clamp(14px,4.2vmin,28px);background:url(../img/ar/score.webp) center/100% 100% no-repeat;box-sizing:border-box;padding:.44em .9em .54em 2.1em}
#hud:not(.started) #progress{display:none}
@media(max-aspect-ratio:6/5){
 .finish{width:99em;font-size:1em;gap:4em}
 .trophy{aspect-ratio:auto;height:61em;background-size:100% 100%}
 .tally b{font-size:6.2em}.tally strong{font-size:9em}
 .actions{flex-direction:column;align-items:center;gap:2em}
 .actions>*{width:72%}.actions span{font-size:7.4em}
 .change{font-size:5.4em}
}
@media(prefers-reduced-motion:reduce){*,*:before{animation:none!important;transition:none!important}}
`;

// 표시할 크기에 가까운 비트맵을 한 번만 만든다. 로드 전에는 해당 그림만 건너뛴다.
const dir = "../img/ar/";
function bitmap(name) {
  const image = new Image();
  image.src = dir + name + ".webp";
  image.decode().catch(() => {});
  return image;
}
export function sheet(name, rows = 4) {
  const image = bitmap("r3d/" + name);
  return (g, frame, x, y, width, height = width) => {
    if (!image.complete || !image.naturalWidth) return;
    const w = image.naturalWidth / 4, h = image.naturalHeight / rows;
    g.drawImage(image, frame % 4 * w, Math.floor(frame / 4) * h, w, h,
      x - width / 2, y - height / 2, width, height);
  };
}
export function picture(name) {
  const image = bitmap(name);
  let cache;
  const draw = (g, x, y, w, h = w) => {
    if (!image.naturalWidth || !image.complete) return;
    if (!w) w = h * image.naturalWidth / image.naturalHeight;
    if (!cache || w > cache.width * 1.5 || Math.abs(w / h - cache.width / cache.height) > .12) {
      cache = document.createElement("canvas");
      cache.width = Math.ceil(Math.min(w * 1.25, image.naturalWidth)); cache.height = Math.ceil(cache.width * h / w);
      cache.getContext("2d").drawImage(image, 0, 0, cache.width, cache.height);
    }
    g.drawImage(cache, x - w / 2, y - h / 2, w, h);
  };
  draw.ready = () => image.complete && image.naturalWidth > 0;
  return draw;
}
const quiet = matchMedia("(prefers-reduced-motion: reduce)");
const isDebug = new URLSearchParams(location.search).has("debug");

export function lettering(name) {
  const draw = picture("r3d/t_" + name);
  return (g, x, y, h, age, duration) => {
    if (age < 0 || age >= duration) return;
    const factor = quiet.matches ? 1 : 1 + .5 * Math.max(0, 1 - age / .12) ** 2;
    g.save(); g.globalAlpha *= Math.min(1, (duration - age) / .2);
    draw(g, x, y, 0, h * factor); g.restore();
  };
}
const count = picture("count");
function logo(canvas, words) {
  const g = canvas.getContext("2d");
  g.font = '700 168px "Noto Sans KR","Apple SD Gothic Neo",sans-serif';
  g.lineJoin = "round"; g.textBaseline = "middle"; g.textAlign = "center";
  const letters = words.join(""), step = Math.min(183, 1090 / letters.length);
  if (letters.length < 6) { g.translate(600, 0); g.scale(letters.length === 4 ? 1.31 : 1.14, 1); g.translate(-600, 0); }
  const layer = (dy, width, paint) => {
    [...letters].forEach((ch, i) => {
      g.save();
      const offset = i - (letters.length - 1) / 2, gold = i >= words[0].length;
      g.translate(600 + offset * step + (gold ? 20 : -20), 125 + dy + offset * offset * 1.8);
      g.rotate(offset * .022);
      g.strokeStyle = g.fillStyle = Array.isArray(paint) ? paint[+gold] : paint;
      if (width) { g.lineWidth = width; g.strokeText(ch, 0, 0, step); }
      g.fillText(ch, 0, 0, step); g.restore();
    });
  };
  const shine = palette => {
    const grad = g.createLinearGradient(0,-76,0,77);
    palette.forEach((s,i) => grad.addColorStop(i/(palette.length-1),s)); return grad;
  };
  layer(21,53,"#10146d"); layer(9,54,"#1146bb"); layer(0,49,"#121e86");
  layer(8,7,["#94a0ed","#e16b08"]); layer(-2,6,["white","#fffaa0"]);
  layer(1,5,[shine(["#fff","#fff","#fafaff","#c0e8ff"]),shine(["#fff583","#ffeb26","#ffcf08","#ffa307"])]);
}

// --- 세 게임 공용 시각·타격감 엔진 (원본 영상 색감은 그대로 두고 그림자·충격파·점수 비행·손 구슬만 합성) ---
const PAL = {
  red: [255, 76, 98], orange: [255, 156, 48], lime: [104, 240, 86], blue: [68, 182, 255],
  violet: [190, 108, 255], pink: [255, 96, 196], gold: [255, 224, 72], cyan: [76, 238, 255],
  bomb: [255, 86, 56], white: [255, 255, 255]
};
const hexOf = k => { const c = PAL[k] || PAL.gold; return `rgb(${c[0]},${c[1]},${c[2]})`; };

function radialSprite(size, stops) {
  const cv = document.createElement("canvas"); cv.width = cv.height = size;
  const ctx = cv.getContext("2d"), r = size / 2, grd = ctx.createRadialGradient(r, r, 0, r, r, r);
  for (const [p, col] of stops) grd.addColorStop(p, col);
  ctx.fillStyle = grd; ctx.fillRect(0, 0, size, size);
  return cv;
}
const shadowSpr = radialSprite(64, [[0, "rgba(10,18,46,.38)"], [.5, "rgba(10,18,46,.16)"], [1, "rgba(10,18,46,0)"]]);
const glows = {};
function glowSpr(key) {
  if (glows[key]) return glows[key];
  const [r, g, b] = PAL[key] || PAL.gold;
  return glows[key] = radialSprite(96, [
    [0, "rgba(255,255,255,.92)"],
    [.22, `rgba(${r},${g},${b},.74)`],
    [.55, `rgba(${r},${g},${b},.24)`],
    [1, `rgba(${r},${g},${b},0)`]
  ]);
}
let freezeCv;

const img = (file, cls = "") => `<img class="${cls}" src="${dir}${file}.webp" alt="">`;
const update = (el, text) => { if (el.textContent !== text) el.textContent = text; };
let board, points, badges, streaks, time, signal, badgeTimers = [0, 0], lostFor = [0, 0];

export const fx = {
  quality: 1, ms: 1, players: 1,
  punch: 0, px: .5, py: .5, shakeT: 0, shakeAmp: 0,
  freezeUntil: 0, freezeWait: 0, lastStop: -999, lastFlash: -999,
  combo: [0, 0],
  rings: [], sparks: [], flyers: [], motes: [],
  badgeXY: [null, null], badgeKey: "",

  reset(W, H, players = 1) {
    this.players = players; this.punch = 0; this.shakeT = 0;
    this.freezeUntil = 0; this.freezeWait = 0;
    this.combo = Array(players).fill(0);
    this.rings = []; this.sparks = []; this.flyers = []; this.motes = [];
    this.badgeKey = ""; lostFor = [0, 0];
  },
  clear() { this.freezeUntil = 0; this.freezeWait = 0; this.rings = []; this.sparks = []; this.flyers = []; this.motes = []; },

  // object-fit:contain 캔버스(W x H) 안에서 HUD 점수판 위치로 정확히 날아가도록 변환
  syncBadges(W, H) {
    if (!board || !board.classList.contains("started")) return;
    const iw = innerWidth || W, ih = innerHeight || H;
    const key = `${W}x${H}:${iw}x${ih}:${this.players}`;
    if (this.badgeKey === key) return;
    const r0 = badges[0].getBoundingClientRect();
    if (!r0.width) return;
    this.badgeKey = key;
    const fit = Math.min(iw / W, ih / H), ox = (iw - W * fit) / 2, oy = (ih - H * fit) / 2;
    const pad = Math.min(W, H) * .045;
    for (let i = 0; i < this.players; i++) {
      const r = badges[i].getBoundingClientRect();
      this.badgeXY[i] = {
        x: Math.max(pad, Math.min(W - pad, (r.left + r.width * .58 - ox) / fit)),
        y: Math.max(pad, Math.min(H - pad, (r.top + r.height * .52 - oy) / fit))
      };
    }
  },

  setCombo(combo) {
    this.combo = combo;
    for (let i = 0; i < this.players; i++) if (badges?.[i]) badges[i].classList.toggle("hot", (combo[i] || 0) >= 5);
  },

  shadow(g, x, y, rx, ry = rx, alpha = .3) {
    if (alpha <= .01) return;
    g.save(); g.globalAlpha *= alpha;
    g.drawImage(shadowSpr, x - rx, y - ry, rx * 2, ry * 2);
    g.restore();
  },

  glow(g, key, x, y, r, alpha = .45) {
    if (alpha <= .01 || this.quality < .42) return;
    g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha *= alpha;
    g.drawImage(glowSpr(key), x - r, y - r, r * 2, r * 2);
    g.restore();
  },

  // 타격 이벤트: 46~62ms 그림 멈칫(음악·판정은 무정지), 살짝 확대되는 펀치, 빛 번짐(초당 3회 이하), 충격파 고리, 불꽃 파편
  hit({ x, y, W, H, r, color = "gold", big = false, bomb = false, now }) {
    const q = quiet.matches;
    if (!q) {
      if (bomb) { this.shakeT = .11; this.shakeAmp = r * .46; }
      else {
        this.punch = Math.min(.03, Math.max(this.punch, big ? .024 : .014));
        this.px = .5 + ((x / W) - .5) * .35;
        this.py = .5 + ((y / H) - .5) * .35;
      }
      if (this.quality >= .7 && now - this.lastStop > 175) {
        this.freezeWait = big || bomb ? 62 : 46;
        this.lastStop = now;
      }
    }
    const canFlash = !q && (now - this.lastFlash >= 350);
    if (canFlash && (big || bomb || this.punch > .012)) this.lastFlash = now;
    this.rings.push({
      x, y, r0: r * .42, r1: r * (bomb ? 3.4 : big ? 3.8 : 2.7),
      w: r * (big || bomb ? .28 : .21), color: bomb ? "bomb" : color,
      t: now, dur: big || bomb ? 300 : 230, bloom: q ? 0 : canFlash ? (big ? .92 : .68) : .32
    });
    if (!q && this.quality >= .55) {
      const cnt = Math.round((big || bomb ? 11 : 7) * (this.quality < .8 ? .55 : 1));
      for (let k = 0; k < cnt; k++) {
        const ang = (k / cnt) * Math.PI * 2 + (Math.random() - .5) * .45;
        const spd = r * (4.5 + Math.random() * (big ? 7.5 : 5));
        this.sparks.push({
          x: x + Math.cos(ang) * r * .25, y: y + Math.sin(ang) * r * .25,
          vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - r * 1.1,
          len: r * (.35 + Math.random() * .35), r: r * (.09 + Math.random() * .07),
          color: bomb ? (k % 2 ? "bomb" : "orange") : (big && k % 2 ? "gold" : color),
          t: now, dur: 220 + Math.random() * 140
        });
      }
    }
  },

  // 점수가 터진 자리에서 솟아올라 해당 참가자 점수판으로 호를 그리며 날아가 꽂힌다
  score({ x, y, W, H, R, d, text, player = 0, color = "gold", now }) {
    this.syncBadges(W, H);
    const to = this.badgeXY[player] || { x: player ? W * .92 : W * .08, y: H * .07 };
    const neg = d < 0;
    if (neg) stage.pulse(player, false, true);
    const side = x < to.x ? -1 : 1;
    this.flyers.push({
      x0: x, y0: y - R * .25,
      cx: (x + to.x) * .5 + side * Math.min(W * .12, R * 2.2),
      cy: Math.min(y, to.y) - R * 1.05,
      tx: to.x, ty: to.y,
      R, d, text, color: neg ? "bomb" : color, hex: neg ? "#ff6b6b" : d >= 5 ? "#ffe95c" : "#fff799",
      player, neg, big: d >= 5, t: now, hold: 125, dur: neg ? 520 : 500, hit: false
    });
  },

  // 손: 거실 2~3걸음 밖에서도 또렷이 보이는 1.8배 에너지 구슬 + 매끈한 반투명 빛 꼬리
  hand(g, q, R, isP2 = false, combo = 0, now = 0) {
    const z = q.at(-1); if (!z) return;
    const key = isP2 ? "cyan" : "gold";
    const coreCol = isP2 ? "#4ceeff" : "#ffe23b", rimDark = isP2 ? "#083d8ce0" : "#7a2c00e0";
    let spd = 0;
    if (q.length >= 2) {
      const a = q[Math.max(0, q.length - 4)], dt = Math.max((z.t - a.t) / 1000, .008);
      spd = Math.hypot(z.x - a.x, z.y - a.y) / dt / Math.max(R, 1);
    }
    const charge = quiet.matches ? .2 : Math.min(1, spd / 17 + (combo >= 5 ? .22 : 0));
    const headR = R * (.34 + .16 * charge); // 정지 시에도 멀리서 잘 보이는 0.34R(이전 0.19R의 1.8배), 휘두를 때 0.50R

    if (q.length >= 2) {
      const raw = [q[0]];
      for (let i = 1; i < q.length; i++) {
        if (Math.hypot(q[i].x - raw.at(-1).x, q[i].y - raw.at(-1).y) > R * .04) raw.push(q[i]);
      }
      if (raw.at(-1) !== z && Math.hypot(z.x - raw.at(-1).x, z.y - raw.at(-1).y) > 1) raw.push(z);
      else raw[raw.length - 1] = z;
      let total = 0;
      for (let i = 1; i < raw.length; i++) total += Math.hypot(raw[i].x - raw[i - 1].x, raw[i].y - raw[i - 1].y);
      if (raw.length >= 2 && total > headR * .35) {
        let pts = raw;
        for (let pass = 0; pass < 2 && pts.length >= 3; pass++) {
          const sm = [pts[0]];
          for (let i = 0; i < pts.length - 1; i++) {
            const a = pts[i], b = pts[i + 1];
            sm.push({ x: a.x * .75 + b.x * .25, y: a.y * .75 + b.y * .25 });
            sm.push({ x: a.x * .25 + b.x * .75, y: a.y * .25 + b.y * .75 });
          }
          sm.push(pts.at(-1)); pts = sm;
        }
        const sc = [0];
        for (let i = 1; i < pts.length; i++) sc.push(sc[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
        const slen = sc.at(-1) || 1, N = this.quality >= .6 ? 16 : 10, uni = [];
        let k = 0;
        for (let i = 0; i < N; i++) {
          const targetD = slen * i / (N - 1);
          while (k < sc.length - 2 && sc[k + 1] < targetD) k++;
          const seg = sc[k + 1] - sc[k] || 1, t = Math.max(0, Math.min(1, (targetD - sc[k]) / seg));
          uni.push({ x: pts[k].x + (pts[k + 1].x - pts[k].x) * t, y: pts[k].y + (pts[k + 1].y - pts[k].y) * t });
        }
        const L = [], Rr = [], maxW = headR * (.54 + .24 * charge);
        for (let i = 0; i < N; i++) {
          const u = i / (N - 1), a = uni[Math.max(0, i - 2)], b = uni[Math.min(N - 1, i + 2)];
          const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
          const nx = -dy / d, ny = dx / d, w = maxW * (u ** 1.6);
          L.push({ x: uni[i].x + nx * w, y: uni[i].y + ny * w, cx: uni[i].x + nx * w * .38, cy: uni[i].y + ny * w * .38 });
          Rr.push({ x: uni[i].x - nx * w, y: uni[i].y - ny * w, cx: uni[i].x - nx * w * .38, cy: uni[i].y - ny * w * .38 });
        }
        const [cr, cg, cb] = PAL[key], tail = uni[0];
        g.save(); g.globalCompositeOperation = "lighter";
        const grd = g.createLinearGradient(tail.x, tail.y, z.x, z.y);
        grd.addColorStop(0, `rgba(${cr},${cg},${cb},0)`);
        grd.addColorStop(.5, `rgba(${cr},${cg},${cb},${(.22 + .22 * charge).toFixed(2)})`);
        grd.addColorStop(1, `rgba(${cr},${cg},${cb},${(.52 + .28 * charge).toFixed(2)})`);
        g.fillStyle = grd;
        g.beginPath(); g.moveTo(L[0].x, L[0].y);
        for (let i = 1; i < N; i++) g.lineTo(L[i].x, L[i].y);
        for (let i = N - 1; i >= 0; i--) g.lineTo(Rr[i].x, Rr[i].y);
        g.closePath(); g.fill();

        const cGrd = g.createLinearGradient(tail.x, tail.y, z.x, z.y);
        cGrd.addColorStop(0, "rgba(255,255,255,0)");
        cGrd.addColorStop(1, `rgba(255,255,255,${(.38 + .26 * charge).toFixed(2)})`);
        g.fillStyle = cGrd;
        g.beginPath(); g.moveTo(L[0].cx, L[0].cy);
        for (let i = 1; i < N; i++) g.lineTo(L[i].cx, L[i].cy);
        for (let i = N - 1; i >= 0; i--) g.lineTo(Rr[i].cx, Rr[i].cy);
        g.closePath(); g.fill();
        g.restore();
      }
    }

    // 또렷한 외곽 대비 테두리 + 네온 링 + 반투명 손바닥 창
    this.glow(g, key, z.x, z.y, headR * (2.1 + .85 * charge), .44 + .38 * charge);
    g.save();
    g.fillStyle = isP2 ? `rgba(76,238,255,${(.22 + .18 * charge).toFixed(2)})` : `rgba(255,226,64,${(.24 + .18 * charge).toFixed(2)})`;
    g.beginPath(); g.arc(z.x, z.y, headR, 0, Math.PI * 2); g.fill();
    // 1) 바깥 진한 대비 윤곽선 (밝은 벽·옷 위에서도 멀리서 선명하게 보이도록)
    g.lineWidth = R * (.115 + .025 * charge);
    g.strokeStyle = rimDark; g.stroke();
    // 2) 주 색상 네온 테두리
    g.lineWidth = R * (.076 + .022 * charge);
    g.strokeStyle = coreCol; g.stroke();
    // 3) 안쪽 흰색 하이라이트 링
    g.lineWidth = R * .034;
    g.strokeStyle = "#fff";
    g.beginPath(); g.arc(z.x, z.y, headR * .77, 0, Math.PI * 2); g.stroke();
    // 4) 중심 코어 빛점
    g.fillStyle = "#fff";
    g.beginPath(); g.arc(z.x, z.y, headR * (.24 + .1 * charge), 0, Math.PI * 2); g.fill();
    if (!quiet.matches && (charge > .26 || combo >= 5) && this.quality >= .6) {
      for (let m = 0; m < 2; m++) {
        const a = now * .009 + m * Math.PI;
        g.beginPath(); g.arc(z.x + Math.cos(a) * headR * 1.16, z.y + Math.sin(a) * headR * 1.16, R * (.042 + .022 * charge), 0, Math.PI * 2); g.fill();
      }
    }
    g.restore();
  },

  beginWorld(g, W, H, dt) {
    g.save();
    if (quiet.matches) { this.punch = 0; this.shakeT = 0; return; }
    if (this.punch > .0004) {
      const s = 1 + this.punch, cx = W * this.px, cy = H * this.py;
      g.translate(cx, cy); g.scale(s, s); g.translate(-cx, -cy);
      this.punch *= Math.exp(-dt * 21);
      if (this.punch < .0005) this.punch = 0;
    }
    if (this.shakeT > 0) {
      const k = this.shakeT / .11;
      g.translate((Math.random() - .5) * this.shakeAmp * k, (Math.random() - .5) * this.shakeAmp * k);
      this.shakeT = Math.max(0, this.shakeT - dt);
    }
  },

  endWorld(g, W, H, now, dt) {
    // 연속 성공 시 회색 막 없이 가장자리에 밝은 황금·분홍 별빛 입자만 살짝 피어오른다
    const maxC = Math.max(0, ...this.combo);
    if (!quiet.matches && this.quality >= .65 && maxC >= 5) {
      const heat = Math.min(1, (maxC - 4) / 6);
      if (this.motes.length < 18 && Math.random() < heat * .45) {
        const side = Math.random() < .5 ? Math.random() * .1 : .9 + Math.random() * .1;
        this.motes.push({
          x: side * W, y: H + 10, vx: (.5 - side) * W * .07,
          vy: -H * (.22 + Math.random() * .2), r: Math.min(W, H) * (.013 + Math.random() * .014),
          life: 0, max: .85 + Math.random() * .4, key: Math.random() < .65 ? "gold" : "pink"
        });
      }
    }
    if (this.motes.length) {
      g.save(); g.globalCompositeOperation = "lighter";
      for (let i = this.motes.length - 1; i >= 0; i--) {
        const m = this.motes[i]; m.life += dt;
        if (m.life >= m.max) { this.motes.splice(i, 1); continue; }
        m.x += m.vx * dt; m.y += m.vy * dt;
        g.globalAlpha = Math.sin(m.life / m.max * Math.PI) * .78;
        g.drawImage(glowSpr(m.key), m.x - m.r * 2, m.y - m.r * 2, m.r * 4, m.r * 4);
      }
      g.restore();
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const o = this.rings[i], u = (now - o.t) / o.dur;
      if (u >= 1) { this.rings.splice(i, 1); continue; }
      if (u < 0) continue;
      const e = 1 - (1 - u) ** 3, r = o.r0 + (o.r1 - o.r0) * e;
      if (o.bloom > 0 && u < .68) this.glow(g, o.color, o.x, o.y, r * 1.25, o.bloom * (1 - u / .68) ** 1.5);
      g.save(); g.globalCompositeOperation = "lighter";
      g.globalAlpha = (1 - u) ** 2;
      g.strokeStyle = hexOf(o.color); g.lineWidth = Math.max(1.2, o.w * (1 - u * .86));
      g.beginPath(); g.arc(o.x, o.y, r, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = "#fff"; g.globalAlpha *= .78; g.lineWidth = Math.max(1, o.w * .4 * (1 - u));
      g.beginPath(); g.arc(o.x, o.y, r * .93, 0, Math.PI * 2); g.stroke();
      g.restore();
    }
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const p = this.sparks[i], u = (now - p.t) / p.dur;
      if (u >= 1) { this.sparks.splice(i, 1); continue; }
      if (u < 0) continue;
      p.x += p.vx * dt; p.y += p.vy * dt;
      const damp = Math.exp(-dt * 8); p.vx *= damp; p.vy = p.vy * damp + H * .35 * dt;
      const sp = Math.hypot(p.vx, p.vy) || 1, dx = p.vx / sp * p.len * (1 - u * .5), dy = p.vy / sp * p.len * (1 - u * .5);
      g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = 1 - u;
      g.strokeStyle = hexOf(p.color); g.lineCap = "round"; g.lineWidth = Math.max(1.5, p.r * (1 - u * .5));
      g.beginPath(); g.moveTo(p.x - dx, p.y - dy); g.lineTo(p.x, p.y); g.stroke();
      g.strokeStyle = "#fff"; g.lineWidth *= .48; g.stroke();
      g.restore();
    }
    g.restore();

    for (let i = this.flyers.length - 1; i >= 0; i--) {
      const f = this.flyers[i], el = now - f.t;
      if (el < 0) continue;
      if (el >= f.dur) {
        if (!f.neg && !f.hit) {
          f.hit = true;
          stage.pulse(f.player, f.big, false);
          this.rings.push({ x: f.tx, y: f.ty, r0: f.R * .15, r1: f.R * (f.big ? 1.45 : 1), w: f.R * .13, color: f.color, t: now, dur: 200, bloom: quiet.matches ? 0 : .4 });
        }
        this.flyers.splice(i, 1); continue;
      }
      let x = f.x0, y = f.y0, sc = 1, alpha = 1;
      if (f.neg) {
        const u = el / f.dur;
        x = f.x0 + (quiet.matches ? 0 : Math.sin(u * 28) * f.R * .18 * (1 - u));
        y = f.y0 + u * u * f.R * 1.1;
        alpha = 1 - Math.max(0, (u - .55) / .45);
        sc = 1 + .25 * Math.max(0, 1 - el / 110);
      } else if (el < f.hold || quiet.matches) {
        const u = Math.min(1, el / f.hold);
        sc = quiet.matches ? 1 : 1.38 - .38 * u;
        y = f.y0 - u * f.R * .28;
        if (quiet.matches) alpha = 1 - Math.max(0, (el - 260) / 240);
      } else {
        const u = (el - f.hold) / (f.dur - f.hold), e = u * u * (3 - 2 * u), inv = 1 - e;
        x = inv * inv * f.x0 + 2 * inv * e * f.cx + e * e * f.tx;
        y = inv * inv * (f.y0 - f.R * .28) + 2 * inv * e * f.cy + e * e * f.ty;
        sc = 1.06 - .32 * e;
        const e0 = Math.max(0, e - .12), i0 = 1 - e0;
        const px0 = i0 * i0 * f.x0 + 2 * i0 * e0 * f.cx + e0 * e0 * f.tx;
        const py0 = i0 * i0 * (f.y0 - f.R * .28) + 2 * i0 * e0 * f.cy + e0 * e0 * f.ty;
        g.save(); g.globalCompositeOperation = "lighter";
        g.strokeStyle = hexOf(f.color); g.lineCap = "round"; g.lineWidth = f.R * .22 * (1 - e * .4);
        g.globalAlpha = .55; g.beginPath(); g.moveTo(px0, py0); g.lineTo(x, y); g.stroke();
        g.restore();
        this.glow(g, f.color, x, y, f.R * (.8 - .2 * e), .6);
      }
      const sz = f.R * (f.big ? 1.04 : .86) * sc;
      g.save(); g.globalAlpha = alpha;
      g.font = `900 ${sz}px "Noto Sans KR",sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
      g.lineJoin = "round"; g.lineWidth = sz * .22; g.strokeStyle = "#09134ad9";
      g.strokeText(f.text, x, y); g.fillStyle = f.hex; g.fillText(f.text, x, y);
      g.restore();
    }

    if (!quiet.matches && this.freezeWait > 0) {
      freezeCv ||= document.createElement("canvas");
      if (freezeCv.width !== W || freezeCv.height !== H) { freezeCv.width = W; freezeCv.height = H; }
      freezeCv.getContext("2d").drawImage(g.canvas, 0, 0);
      this.freezeUntil = now + this.freezeWait;
      this.freezeWait = 0;
    } else if (!quiet.matches && now < this.freezeUntil && freezeCv?.width === W) {
      const z = 1 + .01 * ((this.freezeUntil - now) / 62);
      g.save(); g.translate(W * this.px, H * this.py); g.scale(z, z); g.translate(-W * this.px, -H * this.py);
      g.drawImage(freezeCv, 0, 0);
      g.restore();
    }
  },

  endFrame(ms, dt) {
    this.ms = this.ms * .9 + ms * .1;
    if (this.ms > 3.2 || dt > .03) this.quality = Math.max(.38, this.quality - .03);
    else if (this.ms < 2.0 && dt < .022) this.quality = Math.min(1, this.quality + .01);
  }
};

export const stage = {
  mount(game) {
    const scene = game.scene || game.track;
    document.body.style.setProperty("--field", `url(${dir}${scene}-field.webp)`);
    const edge = scene === "balloon" ? ["pink","blue","violet"] : scene === "fruit" ? ["apple","grapes","berry"] : [];
    const links = [["balloon","풍선"],["wallfit","벽 통과"],["fruit","과일"]];
    document.head.insertAdjacentHTML("beforeend", `<style>${css}</style>`);
    document.body.innerHTML = `<canvas></canvas><video playsinline muted hidden></video>
      <div id="hud" hidden>
        <div class="badge"><span></span><div class="streak"></div></div>
        <div class="badge b"><span></span><div class="streak"></div></div>
        <div class="badge time"></div><div class="signal"></div>
        ${edge.map(name => img(name, "edge")).join("")}
      </div>
      <button id="quit" aria-label="그만하기">${img("quit")}</button>
      <div id="menu">
        ${img(scene + "-king","king")}${img(edge[2] || "brick","fore")}${img(edge[0] || "brick","fore right")}
        <a href="../" class="home" aria-label="AR 게임즈">${img("home")}</a>
        <div class="picker">
          <h1 aria-label="${game.title}"><canvas width="1200" height="292" aria-hidden="true"></canvas></h1>
          <div class="tag">${img(scene === "fruit" ? "basket" : "hand")}${game.help}</div>
          <div class="panel"><div id="msg" role="status"></div></div>
          <section aria-label="인원 선택">
            <button class="player" data-n="1">${img("solo")}<span>1인 도전</span></button>
            <button class="player" data-n="2">${img("duo")}<span>2인 대결</span></button>
          </section>
          <div class="tips">${game.tips.map(([icon,tip]) => `<span>${img(icon)}${tip}</span>`).join("")}</div>
        </div>
        <article class="finish" aria-label="게임 결과">
          <div class="trophy">
            <div class="rank" role="img">${img("star").repeat(3)}</div>
            <div class="tally" role="status"><b></b><strong></strong></div>
          </div>
          <div class="actions">
            <button id="retry"><span>다시 하기</span></button>
            <a href="../"><span>다른 게임</span></a>
          </div>
          <button class="change">인원 변경</button>
        </article>
        <nav aria-label="다른 게임">${links.filter(([name]) => name !== scene).map(([name,label]) =>
          `<a href="../${name}/">${img("tab-"+name)}<span>${label}</span></a>`).join("")}</nav>
      </div>`;
    document.querySelector(".change").onclick = e => document.querySelector(`.player[data-n="${e.target.dataset.n}"]`).click();
    if (window.frameElement) {
      document.querySelector("#menu nav").remove();
      document.querySelectorAll('a[href="../"]').forEach(a => a.onclick = e => { e.preventDefault(); parent.quitGame(); });
    }
    logo(document.querySelector("h1 canvas"), game.title.split(" "));
    board = document.querySelector("#hud");
    if (scene === "wallfit") {
      board.querySelector(".time").classList.add("pose");
      board.insertAdjacentHTML("beforeend", '<div id="next" hidden><canvas width="192" height="192"></canvas><b></b></div><div id="progress"></div>');
    }
    badges = board.querySelectorAll(".badge:not(.time)");
    points = board.querySelectorAll(".badge span"); streaks = board.querySelectorAll(".streak");
    time = board.querySelector(".time"); signal = board.querySelector(".signal");
    signal.classList.toggle("debug", isDebug);
  },
  pulse(i, big = false, ouch = false) {
    const el = badges?.[i]; if (!el || quiet.matches) return;
    const cls = ouch ? "ouch" : "pop";
    el.classList.remove("pop", "ouch");
    void el.offsetWidth;
    el.classList.add(cls);
    clearTimeout(badgeTimers[i]);
    badgeTimers[i] = setTimeout(() => el.classList.remove(cls), big ? 210 : 150);
  },
  finish(text, players, scene) {
    const menu = document.querySelector("#menu"), retry = menu.querySelector("#retry");
    menu.dataset.result = "";
    menu.querySelector(".tally b").textContent = text.title;
    menu.querySelector(".tally strong").textContent = text.points;
    menu.querySelector(".tally").classList.toggle("long", text.points.length > 7);
    const best = Math.max(...text.points.match(/[0-9]+/g).map(Number));
    const target = { wallfit: 40, balloon: 30, fruit: 20 }[scene];
    const stars = best >= target ? 3 : best >= target / 2 ? 2 : 1;
    const rank = menu.querySelector(".rank");
    rank.setAttribute("aria-label", "별 3개 중 " + stars + "개");
    [...rank.children].forEach((el,i) => el.classList.toggle("empty", i >= stars));
    retry.dataset.n = players;
    const change = menu.querySelector(".change");
    change.dataset.n = 3 - players; change.textContent = players === 1 ? "2인 대결하기" : "1인 도전하기";
    retry.focus({ preventScroll: true, focusVisible: false });
  },
  count(g, x, y, size, digit) {
    count(g, x, y, size);
    g.save(); g.translate(x, y);
    g.font = "900 " + size * .61 + "px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.lineJoin = "round"; g.lineWidth = size * .047; g.strokeStyle = "#11186c";
    g.strokeText(digit, 0, size * .043);
    g.fillStyle = "#e57417"; g.fillText(digit, 0, size * .043);
    g.fillStyle = "#ffea59"; g.fillText(digit, 0, 0); g.restore();
  },
  show(on) {
    board.hidden = !on; board.classList.remove("started");
    if (!on && signal) signal.textContent = "";
  },
  tracking(fps, people, curSlots = null, dt = .016) {
    if (isDebug) {
      update(signal, `인식 ${people}명 · ${fps}fps`);
      return;
    }
    if (!curSlots) { update(signal, ""); return; }
    for (let i = 0; i < curSlots.length; i++) {
      const p = curSlots[i], seen = p && (p[11].v > .35 || p[12].v > .35 || p[0].v > .4);
      lostFor[i] = seen ? 0 : (lostFor[i] || 0) + dt;
    }
    const L0 = lostFor[0] > .45, L1 = curSlots.length > 1 && lostFor[1] > .45;
    const text = curSlots.length === 1
      ? (L0 ? "화면에 몸이 보이게 한 걸음 안으로 와주세요!" : "")
      : (L0 && L1 ? "두 분 다 카메라 화면 안으로 들어와 주세요!"
        : L0 ? "왼쪽 분이 안 보여요! 화면 안쪽으로 와주세요"
        : L1 ? "오른쪽 분이 안 보여요! 화면 안쪽으로 와주세요" : "");
    update(signal, text);
  }
};
export function scoreboard(score, clock, urgent, combo = []) {
  if (!board.classList.contains("started")) {
    board.classList.add("started"); points[1].parentNode.hidden = score.length < 2;
  }
  fx.setCombo(combo);
  score.forEach((s,i) => {
    update(points[i], s + "점");
    const v = combo[i]; update(streaks[i], v >= 5 ? `${v}연속 ×2` : "");
  });
  update(time, clock); time.classList.toggle("urgent", urgent);
}
