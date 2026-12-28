// 몸동작 게임 공용 모듈: 카메라 + 자세 인식(MediaPipe) + 메뉴/소리. 영상은 기기 안에서만 처리하고 전송하지 않는다.
import { stage, fx } from "./motionart.js";

// 흔들림 보정(One Euro 필터): 가만히 있으면 강하게 눌러 주고, 빠르게 움직이면 바로 따라간다
export function smooth(old, p, dt, unit, base) {
  const k = hz => 1 / (1 + 1 / (2 * Math.PI * hz * dt));
  return p.map((q, i) => {
    const o = old?.[i]; if (!o) return { ...q, dx: 0, dy: 0 };
    const sure = q.v < .5 ? .7 : 1, kd = k(5);
    const dx = o.dx + kd * ((q.x - o.x) / unit / dt - o.dx), dy = o.dy + kd * ((q.y - o.y) / unit / dt - o.dy);
    const a = k((base + 60 * Math.max(0, Math.hypot(dx, dy) - .15)) * sure);
    return { x: o.x + a * (q.x - o.x), y: o.y + a * (q.y - o.y), v: o.v + .5 * (q.v - o.v), dx, dy };
  });
}

// 인식 기록(시간순 [{t, people}])에서 시각 t의 관절 위치를 앞뒤 기록 사이로 계산한다. 사람마다 from = 직전 기록의 같은 사람
export function poseAt(log, t) {
  const i = log.findIndex(s => s.t >= t);
  if (i < 0) return log.at(-1)?.people || [];
  const b = log[i], a = log[i - 1], u = a ? Math.max(0, (t - a.t) / (b.t - a.t)) : 1;
  return b.people.map(p => a && p.from ? p.map((q, k) => { const o = p.from[k]; return { ...q, x: o.x + (q.x - o.x) * u, y: o.y + (q.y - o.y) * u }; }) : p);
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

// 외곽선 있는 글자
export function label(g, s, x, y, size, color = "#fff", align = "center") {
  g.font = `bold ${size}px sans-serif`; g.textAlign = align; g.textBaseline = "middle";
  g.lineJoin = "round"; g.lineWidth = size * .18; g.strokeStyle = "#000c";
  g.strokeText(s, x, y); g.fillStyle = color; g.fillText(s, x, y);
}

/* game: { title, help, start(players, now, W, H, ac), draw(g, W, H, slots, now, dt, lag) -> 끝나면 결과 객체 }
   slots[i] = i번 참가자의 관절 33개 [{x,y,v}] (거울 좌표, 픽셀) 또는 null */
export function run(game) {
  stage.mount(game);
  const host = window.frameElement ? parent : null, root = (host || window).document;   // 메인 화면 안에서 열렸으면 host = 메인 화면
  const $ = s => document.querySelector(s), c = $("canvas"), v = $("video"), g = c.getContext("2d");
  const menu = $("#menu"), msg = $("#msg"), quit = $("#quit");
  let worker, loaded = false, pending = false, busy = false, playing = false, players = 1, people = [], lastV = -1, lastDet = 0, live = [], frames = [], log = [], pool = [], lag = 100, fps = 0, prev = 0, ready = 0, tick = 0;

  const ask = (m, img) => new Promise((ok, no) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = ({ data }) => { port1.close(); data.err ? no(Error(data.err)) : ok(data.r); };
    worker.postMessage({ ...m, img }, img ? [port2, img] : [port2]);
  });
  async function detect(now, W, H) {
    pending = true;
    try {
      const found = await ask({}, await createImageBitmap(v));
      if (v.videoWidth !== W) return;
      people = track(found.map(p => p.map(q => ({ x: (1 - q.x) * W, y: q.y * H, v: q.visibility ?? 1 }))), W, H, (now - lastDet) / 1000);
      fps = fps * .9 + 100 / Math.max(now - lastDet, 1); lastDet = now;
      if (log.length) { const need = Math.min(performance.now() - log.at(-1).t, 350); lag += (need - lag) * (need > lag ? .5 : .05); }
      log.push({ t: now, people });
    } catch (e) { console.error("자세 인식 실패", e); }
    finally { pending = false; }
  }
  function track(found, W, H, dt) {
    const center = p => ({ x: (p[11].x + p[12].x) / 2, y: (p[11].y + p[12].y) / 2 }), U = Math.min(W, H), rest = [...people];
    return found.map(p => {
      const a = center(p), d = rest.map(o => { const b = center(o); return Math.hypot(a.x - b.x, a.y - b.y); }), i = d.indexOf(Math.min(...d));
      const old = i >= 0 && d[i] < U * .35 && dt < .5 ? rest.splice(i, 1)[0] : null;
      const q = smooth(old, p, Math.max(dt, .005), U, players === 1 ? 1.4 : 1);
      q.from = old;
      return q;
    });
  }
  const full = () => root.fullscreenElement || root.documentElement.requestFullscreen?.().catch(() => {});
  c.onclick = full;
  const release = () => { v.srcObject?.getTracks().forEach(t => t.stop()); v.srcObject = null; };
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden || !v.srcObject) return;
    release(); if (playing) stop("화면을 벗어나서 멈췄어요. 다시 해볼까요?");
  });
  async function setup() {
    if (!v.srcObject) {
      msg.textContent = "카메라 켜는 중…";
      if (!navigator.mediaDevices) throw Error("이 브라우저에서는 카메라를 쓸 수 없어요. Chrome으로 열어주세요.");
      v.srcObject = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } } });
      const slow = new Promise((_, no) => setTimeout(() => no(Error("카메라가 응답하지 않아요. 카메라를 쓰는 다른 탭이나 앱을 닫고 다시 눌러주세요.")), 8000));
      try { await Promise.race([v.play(), slow]); } catch (e) { release(); throw e; }
    }
    full();
    if (!loaded) {
      msg.textContent = "동작 인식 불러오는 중… (처음엔 조금 걸려요)";
      worker?.terminate(); worker = new Worker(new URL("posework.js", import.meta.url));
      const broken = new Promise((_, no) => worker.onerror = () => no(Error("동작 인식을 불러오지 못했어요.")));
      console.info("자세 인식:", await Promise.race([ask({ load: players }, await createImageBitmap(v)), broken]));
      loaded = true;
    }
    await ask({ players });
  }
  let backing;
  function stop(text) {
    backing?.stop(); backing = null; fx.clear();
    game.stop?.();
    stage.show(false); playing = false; menu.style.display = "flex"; quit.style.display = "none";
    msg.textContent = typeof text === "string" ? text : "";
    if (typeof text !== "string") stage.finish(text, players, game.scene || game.track);
  }
  quit.onclick = () => host ? host.quitGame() : stop("그만했어요. 다시 해볼까요?");
  menu.querySelectorAll(".player,#retry").forEach(b => b.onclick = async () => {
    if (busy) return; busy = true; menu.dataset.loading = ""; delete menu.dataset.result; msg.textContent = "준비 중…";
    try {
      ac ??= host?.gameAudio || new AudioContext(); ac.resume();
      players = +b.dataset.n; people = []; reset();
      await setup();
      navigator.wakeLock?.request("screen").catch(() => {});
      stage.show(true); menu.style.display = "none"; quit.style.display = "block";
      ready = 0; playing = "ready";
    } catch (e) {
      msg.textContent = e.name === "NotAllowedError" ? "카메라 권한이 필요해요. 주소창 왼쪽 아이콘에서 카메라를 허용해 주세요." : "시작 실패: " + e.message;
    } finally { delete menu.dataset.loading; busy = false; }
  });

  function slots(W) {
    const size = p => Math.hypot(p[11].x - p[12].x, p[11].y - p[12].y);
    const big = [...live].sort((a, b) => size(b) - size(a));
    if (players === 1) return [big[0] || null];
    const left = p => (p[11].x + p[12].x) / 2 < W / 2;
    return [big.find(left) || null, big.find(p => !left(p)) || null];
  }
  function reset() { pool.push(...frames.map(f => f.c)); frames = []; log = []; lastV = -1; }
  function show(now, W, H) {
    if (v.currentTime !== lastV) {
      lastV = v.currentTime;
      const s = pool.pop() || document.createElement("canvas");
      if (s.width !== W || s.height !== H) { s.width = W; s.height = H; }
      s.getContext("2d").drawImage(v, 0, 0, W, H); frames.push({ t: now, c: s });
      if (!pending) detect(now, W, H);
    }
    const last = log.at(-1)?.t ?? 0, T = now - last < 500 ? Math.min(now - lag, last) : now - lag;
    while (frames.length > 1 && (frames[1].t <= T || frames.length > 20)) pool.push(frames.shift().c);
    if (!frames.length) return;
    while (log.length > 1 && log[1].t < frames[0].t) { log.shift(); log[0].people.forEach(p => p.from = null); }
    live = poseAt(log, frames[0].t);
    // 샘플과 동일하게 색 보정·비네트 없이 원본 카메라 영상을 그대로 밝고 선명하게 그린다
    g.save(); g.translate(W, 0); g.scale(-1, 1); g.drawImage(frames[0].c, 0, 0, W, H); g.restore();
  }
  function frame(now) {
    requestAnimationFrame(frame);
    if (!loaded || busy || v.readyState < 2) return;
    const W = v.videoWidth, H = v.videoHeight, dt = Math.min((now - prev) / 1000, .05); prev = now;
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; people = []; reset(); fx.badgeKey = ""; }
    const t0 = performance.now();
    show(now, W, H);
    let curSlots = null;
    if (playing === "ready") {
      if (root.fullscreenEnabled && !root.fullscreenElement) label(g, "화면을 누르면 전체 화면", W / 2, H * .88, Math.min(W, H) * .05, "#8cf");
      const s = slots(W), U = Math.min(W, H), ok = s.every(p => p && p[11].v > .5 && p[12].v > .5);
      if (players === 2) { g.fillStyle = "#fff8"; g.fillRect(W / 2 - 2, 0, 4, H); }
      if (!ok) {
        ready = 0;
        s.forEach((p, i) => label(g, p ? "준비 완료" : "여기에 서주세요", (i + .5) * W / players, H * .5, Math.min(U * .08, W / players * .09), p ? "#8f8" : "#fff"));
      } else {
        if (!ready) { ready = now; tick = 4; }
        const left = 3 - Math.floor((now - ready) / 1000);
        if (left < tick) { tick = left; beep(left > 0 ? 440 : 880, .15); }
        if (left > 0) {
          label(g, H > W ? "가로로 돌리면 더 넓어요" : "뒤로 물러나 준비하세요", W / 2, H * .77, Math.min(U * .07, W * .06));
          stage.count(g, W / 2, H / 2, U * .39, left);
        } else {
          playing = true; fx.reset(W, H, players); game.start(players, now, W, H, ac);
          if (game.track) backing = soundtrack(ac, game.track, ac.currentTime + .05, 60 / game.bpm, game.duration * game.bpm / 60);
        }
      }
    }
    if (playing === true) {
      curSlots = slots(W);
      fx.beginWorld(g, W, H, dt);
      const end = game.draw(g, W, H, curSlots, now, dt, performance.now() - Math.min(frames[0]?.t ?? now, log.at(-1)?.t ?? now));
      if (end) { g.restore(); fx.clear(); beep([523, 659, 784, 1047], .14); stop(end); return; }
      fx.endWorld(g, W, H, now, dt);
    }
    if (playing) {
      fx.endFrame(performance.now() - t0, dt);
      stage.tracking(Math.round(fps), live.length, curSlots, dt);
    }
  }
  requestAnimationFrame(frame);
  const pick = new URLSearchParams(location.search).get("n");
  if (host && pick) menu.querySelector(`.player[data-n="${pick === "2" ? 2 : 1}"]`).click();
}
export const reduced = matchMedia("(prefers-reduced-motion: reduce)");
export const versus = s => s.length === 1 ? { title: "최종 점수", points: s[0] + "점" }
  : { title: s[0] === s[1] ? "무승부!" : s[0] > s[1] ? "왼쪽 승리!" : "오른쪽 승리!", points: s.join(" : ") };

export function soundtrack(audio, track, origin, beat, total) {
  const fruit = track === "fruit", wall = track === "wall";
  const bus = audio.createGain(), noise = audio.createBuffer(1, Math.ceil(audio.sampleRate * .15), audio.sampleRate);
  const limiter = audio.createDynamicsCompressor();
  limiter.threshold.value = -12; limiter.ratio.value = 8; limiter.attack.value = .003;
  bus.gain.value = wall ? .48 : .38; bus.connect(limiter).connect(audio.destination);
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
  let step = 0;
  function schedule() {
    while (step <= total && origin + step * beat < audio.currentTime + .55) {
      const j = step++, t = origin + j * beat, root = [55, 65.406, 49, 73.416][(j >> 2) % 4];
      if (t < audio.currentTime) continue;
      play(t, "sine", 164, .32, .78, 46);
      play(t, null, 2100, .035, .24);
      if (!wall) {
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
        continue;
      }
      if (j % 2) {
        play(t, null, 950, .14, .32);
        play(t + .016, null, 1700, .12, .24);
      }
      if (j >= 40 && j < 48) {
        const roll = j < 44 ? 2 : 4;
        for (let k = 0; k < roll; k++) play(t + beat * k / roll, null, 720, .1, .12 + (j - 40) * .03);
        if (j === 40) play(t, "sawtooth", 165, beat * 8, .095, 1320, beat * 7.9);
      }
      if (j === total) { play(t, "triangle", 440, .65, .36); break; }
      play(t + beat / 2, null, 6700, .085, .21);
      if (j !== 47) {
        const bass = root * (j % 4 === 3 ? 1.5 : 1);
        play(t, "triangle", bass, .45, .58, null, .24);
        play(t, "sawtooth", bass * 2, .44, j >= 48 ? .16 : .08, null, .22);
      }
      const lead = root * [8, 12, 16, 9, 12, 8, 18, 12][j % 8];
      if (j % 2 === 0 || j >= 16) play(t + beat / 2, "triangle", lead, .23, .23);
      if (j >= 48) {
        play(t, "sawtooth", lead, .35, .12);
        play(t, "triangle", lead * 1.006, .35, .22);
        play(t + beat * .75, "sine", root * 2, .11, .25);
      }
      if (j >= 80) play(t + beat * .25, null, 5400, .045, .15);
    }
  }
  schedule();
  const timer = setInterval(schedule, 80);
  return {
    react(ok) {
      const t = audio.currentTime;
      play(t, "sine", ok ? 660 : 490, .22, .28, ok ? 990 : 110);
    },
    stop() { clearInterval(timer); limiter.disconnect(); bus.disconnect(); }
  };
}
