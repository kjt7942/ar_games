// 메인 화면이 카메라와 자세 인식을 갖고 있고, 게임은 parent.motion으로 빌려 쓴다. 게임을 옮겨도 다시 불러오지 않는다.
// 손 조작을 켜면 메인 화면과 결과 화면의 버튼을 손으로 고른다: 버튼 위에 HOLD 동안 머무르면 누른 것으로 본다.
(() => {
  const HOLD = 2000, GRACE = 1000, KEEP = 600, RAISE = 400, SLIP = 350;   // 단추에 data-hold가 있으면 그 시간을 쓴다(화살표 1초). GRACE: 화면이 바뀐 직후에는 고르지 않는다 (게임 끝에 휘두르던 손이 버튼을 누르지 않게)
  const $ = s => document.querySelector(s), video = $("#cam"), box = $("#mirror"), cursor = $("#cursor"), say = $("#mirror p"), ring = $("#mirror i"), toggle = $("#handBtn"), flip = $("#camBtn");
  let worker, loading, loaded = false, loadedFor = 0, seeing = 0, opening, turn = 0, tries = 0, face = "user";
  try { if (localStorage.getItem("arCamera") === "environment") face = "environment"; } catch (e) {}

  function release() {
    turn++; opening = null;
    video.srcObject?.getTracks().forEach(t => t.stop()); video.srcObject = null;
  }
  const open = () => opening ??= (async () => {
    const mine = turn;
    if (!navigator.mediaDevices) { opening = null; throw Error("이 브라우저에서는 카메라를 쓸 수 없어요. Chrome으로 열어주세요."); }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: face, width: { ideal: 1280 }, height: { ideal: 720 } } });
      if (mine !== turn) { stream.getTracks().forEach(t => t.stop()); throw Error("카메라가 꺼졌어요. 다시 눌러주세요."); }
      video.srcObject = stream;
      stream.getVideoTracks()[0].onended = () => { if (video.srcObject === stream) release(); };
      const slow = new Promise((_, no) => setTimeout(() => no(Error("카메라가 응답하지 않아요. 카메라를 쓰는 다른 탭이나 앱을 닫고 다시 눌러주세요.")), 8000));
      await Promise.race([video.play(), slow]);
    } catch (e) { if (mine === turn) release(); throw e; }
  })();
  const ask = (m, img) => new Promise((ok, no) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = ({ data }) => { port1.close(); data.err ? no(Error(data.err)) : ok(data.r); };
    worker.postMessage({ ...m, img }, img ? [port2, img] : [port2]);
  });
  const see = n => { seeing = n; return ask({ people: n }); };
  // 인원에 따라 알맞은 모델이 달라서, 인원이 바뀔 때만 새로 불러온다
  function load(players) {
    if (loading && loadedFor === players) return loading.then(() => see(players));
    worker?.terminate(); loadedFor = seeing = players; loaded = pending = false;
    const w = worker = new Worker("posework.js");
    const broken = new Promise((_, no) => w.onerror = () => no(Error("동작 인식을 불러오지 못했어요.")));
    return loading = (async () => {
      try { console.info("자세 인식:", await Promise.race([ask({ load: players }, await createImageBitmap(video)), broken])); loaded = true; }
      catch (e) { if (worker === w) loading = null; throw e; }
    })();
  }
  // span = [왼쪽, 오른쪽] (카메라 원본 픽셀): 그 바깥을 지워서 옆 사람이 인식에 끼어들지 못하게 한다
  let mask;
  async function detect(span) {
    if (!span) return ask({}, await createImageBitmap(video));
    const W = video.videoWidth, H = video.videoHeight, x = Math.max(0, span[0]), w = Math.min(W, span[1]) - x;
    mask ??= new OffscreenCanvas(W, H);
    if (mask.width !== W || mask.height !== H) { mask.width = W; mask.height = H; }
    const g = mask.getContext("2d"); g.fillStyle = "#777"; g.fillRect(0, 0, W, H); g.drawImage(video, x, 0, w, H, x, 0, w, H);
    return ask({}, mask.transferToImageBitmap());
  }
  window.motion = { video, open, load, detect, get hands() { return on; } };

  // ── 손으로 고르기 ──
  let on = false, pending = false, lastV = -1, aim = null, owner = null, raiser = null, side = 0, x = 0, y = 0, prev = 0, hot = null, fill = 0, left = 0, seenAt = 0, screen = null, calm = 0;

  // 몸을 기준으로 손 위치를 화면 전체에 펼친다. 멀리 서 있거나 옆에 서 있어도 팔만 뻗으면 구석까지 닿는다
  function body(p) {
    const W = video.videoWidth, H = video.videoHeight, at = i => ({ x: (1 - p[i].x) * W, y: p[i].y * H, v: p[i].visibility ?? 1 });
    const a = at(11), b = at(12), hip = at(23), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    const u = Math.max(Math.hypot(a.x - b.x, a.y - b.y), hip.v > .5 ? (hip.y - my) * .65 : 0);   // 몸을 옆으로 틀어도 줄지 않는 어깨너비
    const hands = [[15, 19], [16, 20]].flatMap(([w, f]) => {
      const h = at(w), t = at(f), hx = (h.x + t.x) / 2, hy = (h.y + t.y) / 2;
      return h.v < (owner ? .3 : .5) || hy > my + u * 1.35 ? [] : [{ side: w, hy: (hy - my) / u, px: hx, py: hy }];   // 내린 손은 무시
    });
    return { mx, my, u, hands, head: at(0) };
  }
  // 먼저 손을 어깨 위로 든 사람이 조작권을 갖고, 손을 내리면(잠깐 놓친 것은 봐준다) 다음 사람에게 넘어간다.
  // 옆에서 그냥 움직이는 사람에게 튀지 않게, 새로 얻으려면 RAISE 동안 들고 있어야 하고 멀리 있는 작은 사람은 뺀다
  const same = (o, p) => Math.hypot(p.mx - o.mx, p.my - o.my) < o.u * 1.2 && p.u > o.u * .55 && p.u < o.u * 1.8;
  const closest = (o, list) => list.filter(p => same(o, p)).sort((a, b) => Math.hypot(a.mx - o.mx, a.my - o.my) - Math.hypot(b.mx - o.mx, b.my - o.my))[0];
  function point(people, now) {
    const all = people.map(body), big = Math.max(...all.map(p => p.u));
    let me = owner && closest(owner, all);
    if (me) Object.assign(owner, me);
    if (me?.hands.length) owner.last = Math.max(owner.last, now);
    else if (!owner || now - owner.last > KEEP) {
      owner = null; side = 0;
      const up = all.filter(p => p.u > big * .6 && p.hands.some(o => o.hy < 0)).sort((a, b) => b.u - a.u);
      me = raiser && closest(raiser, up) || up[0];
      raiser = me ? { ...me, since: raiser && same(raiser, me) ? raiser.since : now, seen: now } : raiser && now - raiser.seen < 300 ? raiser : null;
      if (!me || now - raiser.since < RAISE) return null;
      owner = { ...me, last: now }; raiser = null;
    }
    if (!me?.hands.length) return null;
    const best = me.hands.sort((a, b) => a.hy - b.hy)[0], h = me.hands.find(o => o.side === side && o.hy < best.hy + .5) || best;   // 쓰던 손을 유지
    side = h.side;
    // 몸 위치는 천천히 따라가서 커서가 덜 떨린다. 가운데는 든 손 쪽으로 옮겨, 팔을 몸 앞으로 가로지르지 않아도 반대쪽 끝에 닿는다
    const o = owner, k = o.fu ? 1 - Math.exp(-(now - o.ft) / 300) : 1; o.ft = now;
    for (const [f, v] of [["fx", me.mx], ["fy", me.my], ["fu", me.u]]) o[f] = (o[f] ?? v) + (v - (o[f] ?? v)) * k;
    return { x: Math.max(0, Math.min(1, .5 + ((h.px - o.fx) / o.fu - (side === 16 ? .4 : -.4)) / 2)), y: Math.max(0, Math.min(1, .5 + (h.py - o.fy) / (o.fu * 2.2))) };
  }
  // 1인 게임이 끝나면 방금 놀던 사람이 바로 이어서 고른다
  motion.own = p => { owner = p ? { ...p, last: performance.now() + 2500 } : null; raiser = null; };
  // 작은 화면에서 조작 중인 사람의 얼굴에 동그라미를 친다
  function mark() {
    ring.hidden = !aim || !owner; if (ring.hidden) return;
    const W = video.videoWidth, H = video.videoHeight, bw = video.clientWidth, bh = video.clientHeight, k = Math.max(bw / W, bh / H), d = owner.u * k * 1.1;
    ring.style.cssText = `width:${d}px;height:${d}px;left:${(owner.head.x - W / 2) * k + bw / 2 - d / 2}px;top:${(owner.head.y - H / 2) * k + bh / 2 - d / 2}px`;
  }
  const buttons = () => {
    const f = $("iframe"), menu = f?.contentDocument?.querySelector("#menu"), go = f?.contentDocument?.querySelectorAll("#go:enabled,#skip,#save.film:enabled");
    if (go?.length) return [...go];   // 리듬그리기 시작 단추(시작한 뒤에는 게임이 손을 직접 읽는다), 명장면 저장과 넘기기
    if (f && (!menu || "loading" in menu.dataset)) return [];
    return [...(f ? menu.querySelectorAll(".actions>*") : document.querySelectorAll(".who [aria-pressed=false],main .now:enabled,.arr,#exit"))].filter(b => b.getClientRects().length);
  };
  // 버튼 둘레까지 넓혀서 가장 가까운 것을 고른다. 고르던 버튼은 조금 우대해 경계에서 깜빡이지 않게 한다
  function under(list) {
    let best = null, near = Infinity;
    for (const b of list) {
      const r = b.getBoundingClientRect(), s = Math.min(r.width, r.height), pad = b.id === "exit" ? 0 : Math.max(innerHeight * .01, Math.min(s * (b.dataset.hold ? 1.2 : .6), innerHeight * .28 - s));   // 이미 큰 카드는 넓히지 않아 사이에 쉴 틈을 둔다. 구석의 종료는 팔을 크게 뻗다 눌리지 않게 넓히지 않는다
      if (x < r.left - pad || x > r.right + pad || y < r.top - pad || y > r.bottom + pad) continue;
      const d = Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2) * (b === hot ? .8 : 1);
      if (d < near) { near = d; best = b; }
    }
    return best;
  }
  function pick(b, now) {
    if (b === hot) return;
    fill = 0; left = now;
    if (hot) hot.style.scale = hot.style.filter = "";
    hot = b;
    if (b) { b.style.scale = "1.05"; b.style.filter = "brightness(1.15)"; }
  }
  async function look() {
    pending = true;
    try {
      const a = point(await detect(), performance.now()), now = performance.now();
      if (a) { if (!aim) { x = a.x * innerWidth; y = a.y * innerHeight; calm = Math.max(calm, now + 600); } aim = a; seenAt = now; }   // 막 든 손이 지나가던 버튼을 누르지 않게 잠깐 쉰다
      else if (now - seenAt > KEEP) aim = null;   // 잠깐 놓친 것은 그 자리에서 기다린다
      mark();
    } catch (e) { aim = null; console.error("자세 인식 실패", e); }
    finally { pending = false; }
  }
  function frame(now) {
    if (!on) return;
    requestAnimationFrame(frame);
    const list = buttons(), dt = Math.min(now - prev, 100); prev = now;
    const ready = list.length > 0 && loaded && video.readyState > 1;
    const at = list.length ? $("iframe") || document : null;   // 지금 고르는 화면
    if (at !== screen) { screen = at; calm = now + GRACE; aim = null; pick(null, now); }
    box.hidden = !list.length; cursor.hidden = !ready || !aim;
    if (!ready) return pick(null, now);
    if (seeing !== 2) see(2).catch(e => console.error(e));   // 고르는 화면에서는 항상 두 명까지 본다
    if (video.currentTime !== lastV && !pending) { lastV = video.currentTime; look(); }
    say.textContent = aim ? "버튼 위에 손을 올려 두세요" : "한 손을 어깨 위로 들어 주세요";
    if (!aim) return pick(null, now);
    const k = 1 - Math.exp(-dt / 70);
    x += (aim.x * innerWidth - x) * k; y += (aim.y * innerHeight - y) * k;
    // 버튼에서 잠깐 미끄러지거나 인식이 깜빡이면 채우던 것을 멈출 뿐 처음으로 돌리지 않는다
    const b = now < calm ? null : under(list);
    if (hot && !list.includes(hot) || b !== hot && (!hot || now - left > SLIP)) pick(b, now);
    if (hot && b === hot) { left = now; if (now - seenAt < 250) fill += dt; }
    const wait = +hot?.dataset.hold || HOLD, held = hot ? fill / wait : 0;
    cursor.style.translate = `${x}px ${y}px`; cursor.style.setProperty("--p", Math.min(1, held));
    if (held >= 1) { const b = hot; pick(null, now); if (!b.dataset.hold) calm = now + GRACE; b.click(); }   // 화살표는 올려 둔 채로 계속 넘어간다
  }
  async function start() {
    const mine = ++tries;
    if (!on) requestAnimationFrame(frame);
    on = true; toggle.setAttribute("aria-pressed", true); document.body.classList.add("hands");
    box.hidden = false; say.textContent = "카메라 켜는 중…";
    try {
      await open();
      if (!on) return;
      // 카메라 권한 창이 전체 화면을 풀기 때문에 카메라가 켜진 뒤에 요청한다
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
      navigator.wakeLock?.request("screen").catch(() => {});
      say.textContent = "동작 인식 불러오는 중…";
      await (loading || load(1));
    } catch (e) {
      if (!on || mine !== tries) return;   // 카메라를 바꿔 새로 켜는 중이면 앞의 실패는 무시한다
      stop(); box.hidden = false;
      say.textContent = e.name === "NotAllowedError" ? "카메라 권한을 허용해 주세요" : e.message;
    }
  }
  function stop() {
    on = false; pick(null, 0); aim = owner = null; toggle.setAttribute("aria-pressed", false); document.body.classList.remove("hands");
    box.hidden = cursor.hidden = true;
    if (!$("iframe")) release();
  }
  toggle.onclick = () => {
    if (on) return stop();
    window.gameAudio ??= new AudioContext(); gameAudio.resume();
    start();
  };
  // 앞뒤 카메라 바꾸기. 고른 쪽을 기억하고, 켜져 있으면 바로 다시 켠다. 놀다가 손으로 잘못 바꾸지 않게 터치로만 누른다
  const label = () => { flip.dataset.face = face === "environment" ? "뒤" : "앞"; flip.setAttribute("aria-label", `카메라 전환 (지금 ${flip.dataset.face} 카메라)`); };
  flip.onclick = () => {
    face = face === "user" ? "environment" : "user"; label();
    try { localStorage.setItem("arCamera", face); } catch (e) {}
    release(); aim = owner = raiser = null;
    if (on) start();
  };
  label();
  addEventListener("popstate", () => { if (!on) release(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) release(); else if (on) start(); });
})();
