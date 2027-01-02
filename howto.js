// 게임별 하는 법. 메인 화면의 "하는 법"을 누르면 막대 인형이 동작을 보여 준다
// 게임마다 goal(이기는 법), steps([동작 이름, 큰 글자, 작은 글자] 3개), steps2(여럿이 하면 달라지는 게임), duo(여럿이 할 때 한 줄)
(() => {
  const HOW = {
    balloon: { goal: "45초 동안 풍선을 많이 터뜨려요", steps: [["swing", "손을 휘둘러 팡!", "풍선에 손이 닿으면 터져요"], ["gold", "금색 풍선은 +5점", "다섯 번 이어서 터뜨리면 점수 2배"], ["bombstay", "폭탄은 피해요", "건드리면 -3점"]] },
    wallfit: { goal: "다가오는 벽의 구멍에 몸을 맞춰요", steps: [["wall", "벽의 모양을 봐요", "어떤 자세인지 미리 보여요"], ["star", "똑같은 자세를 해요", "팔다리를 크게 뻗어요"], ["hold", "마지막 박자에 딱 멈춰요", "다리까지 맞추면 점수가 더 커요"]] },
    fruit: { goal: "40초 동안 과일을 많이 먹어요", steps: [["eat", "얼굴로 냠냠!", "떨어지는 과일 쪽으로 얼굴을 옮겨요"], ["eatstar", "별은 +5점", "다섯 번 이어서 먹으면 점수 2배"], ["eatbomb", "폭탄은 피해요", "먹으면 -3점"]] },
    mugung: { goal: "꼬꼬 몰래 움직여 100%를 채워요", steps: [["run", "꼬꼬가 뒤돌면 움직여요", "다리까지 움직이면 2배로 빨라요"], ["hold", "돌아보면 얼음!", "그대로 멈춰서 기다려요"], ["caught", "들키면 뒤로 가요", "움직이면 -15%"]] },
    laser: { goal: "빨간 레이저를 끝까지 피해요", steps: [["duck", "위로 오면 숙여요", "빨간 선이 먼저 보여요"], ["side", "옆으로 오면 비켜요", "안전한 쪽으로 옆걸음"], ["jump", "아래로 오면 뛰어요", "폴짝!"]] },
    step: { goal: "박자에 맞춰 불 들어온 곳을 짚어요", steps: [["stepfoot", "발판은 발로 밟아요", "불이 들어온 쪽으로 한 발!"], ["reach", "손 표시는 손으로 쭉!", "팔을 뻗어 짚어요"], ["beat", "박자에 딱 맞춰요", "완벽하면 +2점, 다섯 번 이으면 2배"]] },
    ball: { goal: "비치볼을 상대 쪽 바닥에 떨어뜨려요", steps: [["volley", "공을 손으로 쳐요", "휘두르면 네트를 넘어가요"], ["toss", "살살 치면 떠올라요", "내 쪽에서 한 번 띄우기"], ["smash", "높이서 세게 스매시!", "공이 위에 있을 때 힘껏"]] },
    draw: { goal: "허공에 그린 그림이 노래가 돼요", steps: [["🤏", "두 손가락을 모아 그려요", "엄지와 검지를 붙이고 움직여요"], ["✋", "손을 펴면 멈춰요", "다른 자리로 옮길 때"], ["✊", "주먹은 지우개", "선 위를 문질러요"]] },
    workout: { goal: "정한 횟수만큼 운동하면 음성으로 세어 줘요", steps: [["hold", "시작 자세로 1초 멈춰요", "운동마다 하는 법을 먼저 알려 줘요"], ["star", "끝 자세까지 크게!", "끝에 닿으면 “하나!” 하고 세요"], ["➕", "내 동작도 넣어요", "두 번 따라 하면 등록 끝"]] },
    energy: { goal: "가운데 빛 구슬을 상대 쪽 끝까지 밀어내요", steps: [["gather", "두 손을 모아 기를 모아요", "가슴 앞에서 1초쯤"], ["blast", "두 손을 확 벌려 발사!", "오래 모을수록 세게 나가요"], ["shake", "손을 계속 흔들어요", "흔드는 동안 조금씩 더 밀려요"]] },
    bomb: { goal: "터지기 전에 폭탄을 상대에게 넘겨요", steps: [["volleybomb", "폭탄을 손으로 쳐요", "네트 너머로 넘겨요"], ["zero", "숫자가 0이 되면 펑!", "폭탄이 있는 쪽이 하트를 잃어요"], ["drop", "떨어뜨려도 펑!", "하트 5개를 먼저 잃으면 져요"]] },
    flag: { goal: "꼬꼬의 말대로 깃발을 올리고 내려요", steps: [["blue", "왼손은 파란 깃발", "“청기 올려!”면 왼손을 번쩍"], ["white", "오른손은 하얀 깃발", "“백기 올려!”면 오른손을 번쩍"], ["hold", "“올리지 마!”는 그대로", "꼬꼬의 동작은 속임수, 말만 들어요"]] },
    seesaw: { goal: "구슬을 굴려 금색 구멍에 넣어요", steps: [["tilt", "두 손으로 판을 들어요", "한 손을 내리면 그쪽으로 굴러가요"], ["lift", "판을 구멍 높이에 맞춰요", "두 손을 같이 올리고 내려요"], ["tiltbomb", "폭탄은 피해요", "천천히 기울이면 안 떨어져요"]], duo: "왼쪽 사람은 왼쪽 끝, 오른쪽 사람은 오른쪽 끝을 한 손으로 들어요" },
    mirror: { goal: "빛을 튕겨 보석을 맞혀요", steps: [["mirror", "두 손을 벌려 거울을 들어요", "두 손 사이가 거울이 돼요"], ["mirrortilt", "손을 기울여 빛을 돌려요", "한 손은 위로, 한 손은 아래로"], ["mirrorhit", "보석에 잠깐 비춰요", "이어서 맞히면 점수가 커져요"]] },
    slash: { goal: "날아오는 물건을 화살표 방향으로 베어요", steps: [["cut", "화살표를 먼저 봐요", "물건에 방향이 그려져 있어요"], ["cutdown", "그 방향으로 휙!", "손을 크고 빠르게 휘둘러요"], ["cross", "빨간 공격은 팔을 X자로", "가슴 앞에서 두 팔을 엇갈려요"]] },
    boxing: { goal: "꼬꼬의 펀치를 피하고 때려요", steps: [["duckpunch", "“숙여요!”면 몸을 낮춰요", "주먹이 머리 위로 지나가요"], ["side", "“위빙!”이면 옆으로 피해요", "화살표 쪽으로 몸을 기울여요"], ["punch", "표적이 뜨면 주먹 팡!", "피한 다음 때리면 +15점"]] },
    face: { goal: "폰 앞에 가까이 앉아 얼굴로 놀아요", steps: [["😮", "입을 벌려 간식 냠냠", "간식 쪽으로 얼굴을 옮겨요"], ["🤐", "폭탄이 오면 입 꾹!", "입을 다물면 안 먹어요"], ["😉", "카드에 나온 표정 짓기", "윙크, 미소, 오리입, 눈썹 번쩍"]] },
    conduct: { goal: "움직이는 빛을 오른손으로 따라가요", steps: [["baton", "1, 2, 3, 4 순서로 짚어요", "아래, 왼쪽, 오른쪽, 위"], ["batonbeat", "박자에 맞춰 지나가요", "딱 맞으면 완벽! +15점"], ["volume", "왼손은 소리 크기", "“포르테”면 높이, “피아노”면 낮게"]] },
    bridge: { goal: "팔로 다리를 놓아 병아리를 집에 보내요", steps: [["span", "두 팔을 양옆으로 쫙!", "병아리가 팔 위로 걸어가요"], ["spantilt", "집 높이에 맞춰요", "집이 오르내리면 팔도 따라가요"], ["spanstill", "천천히 움직여요", "팔을 확 내리면 병아리가 떨어져요"]], duo: "나란히 서서 가운데 손을 가까이 모으면 긴 다리가 돼요" },
    clone: { goal: "내 분신과 힘을 합쳐 왕꼬꼬를 이겨요", steps: [["touchstar", "첫 판: 별을 짚어요", "내 움직임이 그대로 녹화돼요"], ["sync", "다음 판: 분신과 동시에!", "동그라미가 다 줄어든 순간 별을 짚어요"], ["fight", "마지막: 왕꼬꼬 때리기", "분신들과 함께 손으로 마구 쳐요"]] },
    tug: { goal: "박자에 맞춰 줄을 당겨 상대를 진흙에 빠뜨려요", steps: [["pull", "⬇ 에 몸을 낮춰 당겨요", "“영차!” 박자마다 무릎을 굽혀요"], ["tughold", "“버텨!”면 꼼짝 마", "움직이면 미끄러져요"], ["release", "상대가 “으라차차!” 하면 만세", "줄을 놓으면 상대가 벌러덩!"]] },
    penguin: { goal: "눈길을 가장 멀리 달려요", steps: [["run", "제자리에서 달려요", "무릎이나 팔을 번갈아 움직여요"], ["side", "옆으로 가서 물고기 잡기", "구멍과 물개는 피해요"], ["jump", "얼음벽은 점프!", "내리막은 저절로 미끄러져요"]] },
    laundry: { goal: "더러운 빨래를 털어 바구니에 넣어요", steps: [["grab", "빨래에 손을 대요", "손에 척 붙어요"], ["wash", "힘껏 흔들어 털어요", "때가 다 빠질 때까지"], ["basket", "같은 표시 바구니에 쏙!", "● 는 ● 에, ▲ 는 ▲ 에"]] },
    diner: { goal: "몸으로 요리해 배고픈 몬스터를 먹여요", steps: [["stir", "화면의 요리사를 따라 해요", "볶기는 두 손을 옆으로 흔들기"], ["pepper", "글자로도 알려 줘요", "후추 팍팍은 두 손을 머리 위에서"], ["run", "밟기는 제자리걸음", "동작을 다 끝내면 음식 완성!"]] },
    copycat: { goal: "포즈를 외워 순서대로 따라 해요", steps: [["star", "카드의 포즈를 따라 해요", "똑같이 잠깐만 멈춰요"], ["poses", "성공하면 하나 늘어요", "처음부터 순서대로 다시!"], ["hold", "기회는 세 번", "세 번 틀리면 끝나요"]],
      steps2: [["star", "노란 칸이 내 차례", "카드의 포즈를 순서대로 따라 해요"], ["poses", "다 맞히면 새 포즈 만들기", "3초 동안 웃긴 포즈로 멈춰요"], ["hold", "다음 사람이 이어서!", "두 번 틀리면 탈락이에요"]] },
    hipwrite: { goal: "엉덩이로 글씨를 써요", steps: [["hip", "엉덩이를 움직여 써요", "꼬꼬가 엉덩이를 따라다녀요"], ["hip", "점을 차례로 지나가요", "글자가 다 이어지면 완성!"], ["penup", "손을 들면 안 써져요", "다른 자리로 옮길 때"]],
      steps2: [["peek", "출제자만 글자를 봐요", "나머지는 3초 동안 눈 감기"], ["hip", "엉덩이로 글씨를 써요", "크게 움직여야 잘 보여요"], ["vote", "손을 들어 정답 고르기", "왼손, 양손, 오른손 중 하나"]] }
  };

  // ── 막대 인형 ── 어깨 가운데가 (0,0), 어깨너비가 1. l과 r은 화면에서 왼쪽과 오른쪽 손(거울처럼 보인다)
  const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sin = (t, p) => Math.sin(t / p * TAU);
  const on = (t, p = 1.8) => clamp(.5 + sin(t, p), 0, 1), saw = (t, p) => t % p / p, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const L = [-.75, 1.15], R = [.75, 1.15];   // 내린 손
  const line = (g, pts, w, c) => { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); pts.forEach((p, i) => g[i ? "lineTo" : "moveTo"](...p)); g.stroke(); };
  const span = t => { const k = saw(t, 3.2) * 4.6 - 2.3; return ["🐥", k, -.3 - .08 * Math.abs(sin(t, .3)) - (Math.abs(k) < .4 ? .75 : 0), .55]; };
  const tilt = (t, item) => { const s = sin(t, 3) * .4; return { l: [-1.3, .35 - s], r: [1.3, .35 + s], front: g => line(g, [[-1.5, .35 - s * 1.15], [1.5, .35 + s * 1.15]], .14, "#ffb347"), props: [["🔵", sin(t - .5, 3), .17 + s * sin(t - .5, 3), .3], ...item] }; };
  const glass = (s, hit) => ({ l: [-1, .5 + s], r: [1, .5 - s], front: g => { line(g, [[-1, .5 + s], [1, .5 - s]], .13, "#7ff3ff"); line(g, [[-1.6, -1.6], [0, .5], [1.6 + s, -1.2 + s * .8]], .07, "#fff36b"); }, props: [["💎", 1.7 + (hit ? s : .25), -1.3 + (hit ? s * .8 : .3), hit ? .75 : .6], ...(hit ? [["✨", 1.35, -1.6, .5]] : [])] });
  const hip = t => ({ hip: sin(t, 1.6) * .38, l: [-1, .5], r: [1, .5], props: [["✏️", sin(t, 1.6) * .38 + .1, 1.3 + .12 * sin(t, .8), .55]] });
  const run = t => { const s = sin(t, .55); return { kl: clamp(s, 0, 1), kr: clamp(-s, 0, 1), l: [-.6, .35 + s * .4], r: [.6, .35 - s * .4] }; };
  const POSE = {
    hold: () => ({ l: [-1.1, -.5], r: [1, .5], props: [["🧊", 1.8, -.9, .7]] }),
    swing: t => { const k = on(t, 1.2); return { l: L, r: mix([.5, .6], [1.5, -.8], k), props: [[k > .85 ? "💥" : "🎈", 1.75, -.95, .85]] }; },
    gold: t => { const k = on(t, 1.2); return { l: mix([-.5, .6], [-1.5, -.8], k), r: R, props: [[k > .85 ? "💥" : "🌟", -1.75, -.95, .85]] }; },
    bombstay: t => ({ x: .35 + .15 * sin(t, 2), l: [-.4, .7], r: R, props: [["💣", -1.7, -.4 + .15 * sin(t, 1.5), .85]] }),
    wall: t => { const k = saw(t, 2.4); return { l: L, r: R, front: g => { const s = .5 + k * 1.2; g.globalAlpha = .75; g.lineWidth = .14; g.strokeStyle = "#ff8a3c"; g.strokeRect(-1.5 * s, .55 - 1.45 * s, 3 * s, 2.75 * s); g.globalAlpha = 1; } }; },
    star: t => { const k = on(t, 2.4); return { l: mix(L, [-1.35, -1.05], k), r: mix(R, [1.35, -1.05], k), wide: k * .4 }; },
    poses: t => [{ l: [-1.35, -1.05], r: [1.35, -1.05], wide: .4 }, { l: [-.6, .75], r: [1.5, -.9], n: .15 }, { l: [-1.6, 0], r: [1.6, 0], q: .45 }][Math.floor(t / .8) % 3],
    eat: t => ({ x: sin(t, 2.4) * .8, l: L, r: R, props: [["🍎", sin(t, 2.4) * .8 + .05, -1.75 + saw(t, 1.2) * .95, .55]] }),
    eatstar: t => ({ x: sin(t, 2.4) * .8, l: L, r: R, props: [["⭐", sin(t, 2.4) * .8 + .05, -1.75 + saw(t, 1.2) * .95, .6]] }),
    eatbomb: t => ({ x: -.8 * on(t, 2.4), l: L, r: R, props: [["💣", .8, -1.6 + saw(t, 1.2) * 2.6, .65]] }),
    run,
    caught: t => ({ x: sin(t, .2) * .04, l: [-1.1, -.9], r: [1.1, -.9], props: [["❗", 1.7, -1.1, .8]] }),
    duck: t => ({ q: on(t) * .75, l: [-.6, .5], r: [.6, .5], props: [["🟥", -1.6, -.95, .4], ["🟥", -.8, -.95, .4], ["🟥", 0, -.95, on(t) > .8 ? .4 : 0], ["🟥", .8, -.95, .4], ["🟥", 1.6, -.95, .4]] }),
    duckpunch: t => ({ q: on(t) * .75, l: [-.5, .1], r: [.5, .1], props: [["🥊", 2 - saw(t, 1.8) * 4, -.85, on(t) > .8 ? .9 : 0]] }),
    side: t => ({ x: sin(t, 2.2) * .9, l: L, r: R, props: [["⬅️", -2, .6, .5], ["➡️", 2, .6, .5]] }),
    jump: t => ({ y: -Math.max(0, sin(t, 1.3)) * .6, l: [-1, -.1], r: [1, -.1], props: [["🟥", -1.2, 2.45, .35], ["🟥", 0, 2.45, .35], ["🟥", 1.2, 2.45, .35]] }),
    stepfoot: t => { const k = on(t, 1.4); return { l: L, r: R, foot: k * .8, props: [["🟡", 1.3, 2.45, .6]] }; },
    reach: t => { const k = on(t, 1.4); return { l: mix(L, [-1.6, -.9], k), r: R, props: [["🖐️", -1.85, -1.15, .7]] }; },
    beat: t => { const k = on(t, .9); return { q: k * .2, l: mix([-1, .3], [-1.4, -.8], k), r: mix([1, .3], [1.4, -.8], k), props: [["🎵", -1.9, -1.1 - k * .2, .6], ["🎵", 1.9, -1.3 + k * .2, .6]] }; },
    volley: t => throwIt(t, "🏐"), volleybomb: t => throwIt(t, "💣"),
    toss: t => { const k = Math.abs(sin(t, 2)); return { l: L, r: [.7, -.35 - (k < .3 ? .15 : 0)], props: [["🏐", .75, -.75 - k * .8, .6]] }; },
    smash: t => { const k = saw(t, 1.6); return { y: k < .5 ? -.35 * Math.sin(k * TAU) : 0, l: L, r: k < .35 ? [.7, -1.35] : mix([.9, -1.3], [1.4, .3], clamp((k - .35) * 6, 0, 1)), props: [["🏐", k < .4 ? 1 : 1 + (k - .4) * 3, k < .4 ? -1.6 : -1.6 + (k - .4) * 6, .6]] }; },
    zero: t => { const c = 3 - Math.floor(saw(t, 3.2) * 4); return { l: [-1.1, -.7], r: [1.1, -.7], props: [[c ? "💣" : "💥", 1.75, .2, c ? .8 : 1.3], [c ? String(c) : "", 1.75, -.55, .6]] }; },
    drop: t => { const k = saw(t, 1.6); return { l: L, r: [1, .4], props: [[k > .75 ? "💥" : "💣", 1.6, -1.2 + Math.min(k / .75, 1) * 3.4, k > .75 ? 1.1 : .7]] }; },
    gather: t => { const k = saw(t, 1.8); return { l: [-.2, .5], r: [.2, .5], props: [["🔵", 0, .5, .25 + k * .75]] }; },
    blast: t => { const k = saw(t, 1.8), o = clamp((k - .45) * 7, 0, 1); return { l: mix([-.2, .5], [-1.5, .1], o), r: mix([.2, .5], [1.5, .1], o), props: o ? [["💥", 0, .4, .6 + o * .9]] : [["🔵", 0, .5, .9]] }; },
    shake: t => ({ l: [-1.35, .1 + .6 * sin(t, .4)], r: [1.35, .1 - .6 * sin(t, .4)], props: [["⚡", -2, -.6, .6], ["⚡", 2, -.6, .6]] }),
    blue: t => flags(on(t, 2.2), 0), white: t => flags(0, on(t, 2.2)),
    tilt: t => tilt(t, []), tiltbomb: t => tilt(t, [["💣", 1.9, -.9, .7]]),
    lift: t => { const y = .1 + sin(t, 2.4) * .55; return { l: [-1.3, y], r: [1.3, y], front: g => line(g, [[-1.5, y], [1.5, y]], .14, "#ffb347"), props: [["🔵", 0, y - .2, .3], ["⭐", 0, -1.65, .5]] }; },
    mirror: t => glass(0), mirrortilt: t => glass(sin(t, 2.6) * .35), mirrorhit: t => glass(.2, true),
    cut: t => ({ l: L, r: [.6, .5], props: [["🍉", 1.6, -.5, .9], ["➡️", 1.6, -1.3 + .08 * sin(t, .7), .6]] }),
    cutdown: t => { const k = clamp(saw(t, 1.3) * 3 - .8, 0, 1); return { l: L, r: mix([.2, -.4], [1.85, -.4], k), front: g => k && k < 1 && line(g, [[.5, -.4], [.3 + k * 1.6, -.4]], .1, "#fff"), props: k < .7 ? [["🍉", 1.3, -.4, .9]] : [["🍉", 1.3, -.95, .5], ["🍉", 1.4, .2, .5]] }; },
    cross: t => { const k = on(t, 2.2); return { l: mix([-1, .4], [.38, .15], k), r: mix([1, .4], [-.38, .15], k), props: [["🔴", 1.7, -.7, .8], ...(k > .9 ? [["🛡️", 0, .3, .8]] : [])] }; },
    punch: t => { const k = clamp(sin(t, .9) * 2, 0, 1); return { l: [-.4, .1], r: mix([.5, .1], [1.6, -.4], k), props: [[k > .9 ? "💥" : "🎯", 1.85, -.5, .85]] }; },
    baton: t => baton(t, .7), batonbeat: t => baton(t, .5),
    volume: t => { const k = on(t, 3); return { l: mix([-1.1, 1], [-1.1, -1.2], k), r: [.6, .3], props: [[k > .5 ? "🔊" : "🔈", -1.9, mix([1], [-1.2], k)[0], .7]] }; },
    span: t => ({ l: [-1.75, .05], r: [1.75, .05], props: [span(t)] }),
    spantilt: t => { const s = sin(t, 3.2) * .5; return { l: [-1.7, .05], r: [1.65, .05 + s], props: [["🏠", 2.35, -.05 + s, .8]] }; },
    spanstill: t => ({ l: [-1.75, .05 + .1 * sin(t, 3)], r: [1.75, .05 - .1 * sin(t, 3)], props: [["🐥", -1.2, -.25, .55], ["🐥", 1.1, -.25, .55], ["🐢", 0, 2, .6]] }),
    touchstar: t => { const k = on(t, 1.5); return { l: L, r: mix(R, [1.45, -.9], k), props: [[k > .9 ? "✨" : "🌟", 1.65, -1.1, .8], ["🔴", -2.1, -1.5, .3]] }; },
    sync: t => { const k = saw(t, 1.8), h = clamp(k * 3 - 1.4, 0, 1); return { l: mix(L, [-1.4, -.8], h), r: mix(R, [1.4, -.8], h), ghost: true, front: g => { for (const x of [-1.55, 1.55]) { g.lineWidth = .07; g.strokeStyle = "#fff"; g.beginPath(); g.arc(x, -.95, .35 + Math.max(0, .8 - k) * .7, 0, TAU); g.stroke(); } }, props: [["🌟", -1.55, -.95, .55], ["🌟", 1.55, -.95, .55]] }; },
    fight: t => { const s = sin(t, .5); return { l: mix([-.5, .2], [-1, -.9], clamp(s, 0, 1)), r: mix([.5, .2], [1.35, -.7], clamp(-s, 0, 1)), ghost: true, props: [["🐔", 1.95, -.9 + .06 * sin(t, .25), 1.1]] }; },
    pull: t => { const k = on(t, 1.2); return { q: k * .5, x: -k * .25, l: [.55, .55 + k * .2], r: [.95, .55 + k * .2], front: g => line(g, [[.4, .55 + k * .2], [2.8, .4]], .13, "#d9a45c"), props: [["⬇️", -1.7, -.4 + k * .4, .7]] }; },
    tughold: () => ({ q: .25, l: [.55, .6], r: [.95, .6], front: g => line(g, [[.4, .6], [2.8, .45]], .13, "#d9a45c"), props: [["✋", -1.7, -.2, .8]] }),
    release: t => { const k = on(t, 2); return { l: mix([-.3, .5], [-.95, -1.35], k), r: mix([.7, .5], [.95, -1.35], k), props: [["🐔", 2.1 + k * .2, 1 + k * .7, 1]] }; },
    grab: t => { const k = on(t, 1.8); return { l: L, r: mix(R, [1.35, -.35], k), props: [["👕", 1.55, -.45, 1]] }; },
    wash: t => { const s = sin(t, .4) * .5; return { l: L, r: [1.2 + s, -.2], props: [["👕", 1.3 + s, 0, 1], ["💨", 2.1, .7 + s * .3, .5]] }; },
    basket: t => { const k = on(t, 2); return { l: L, r: mix([1, -.4], [1.5, .9], k), props: [["🧺", 1.85, 1.5, 1.1], ["👕", 1.1 + k * .6, -.2 + k * 1.2, .8]] }; },
    stir: t => { const s = sin(t, .7) * .5; return { l: [-.3 + s, .7], r: [.4 + s, .7], props: [["🍳", .1 + s, .75, .9]] }; },
    pepper: t => { const s = sin(t, .5) * .35; return { l: [-.4 + s, -1.3], r: [.4 + s, -1.3], props: [["🧂", .0 + s, -1.5, .7]] }; },
    hip, penup: () => ({ l: L, r: [.9, -1.35], props: [["✋", 1.6, -1.2, .7]] }),
    peek: t => ({ l: [-.25, -.55], r: [.25, -.55], props: [["🙈", 0, -.62, 1]] }),
    vote: t => { const k = Math.floor(t / .9) % 3; return { l: k < 2 ? [-.95, -1.3] : L, r: k > 0 ? [.95, -1.3] : R, props: [[["왼손", "양손", "오른손"][k], 1.9, 1.2, .55]] }; }
  };
  function throwIt(t, ball) { const k = saw(t, 1.7), h = clamp(1 - Math.abs(k - .3) * 5, 0, 1); return { l: L, r: mix([.6, .3], [1.25, -.9], h), props: [[ball, k < .3 ? .9 + (1 - k / .3) * .8 : 1.4 + (k - .3) * 2, k < .3 ? -1.6 + k * 2 : -1.05 - Math.sin((k - .3) * 4.5) * .55, .7]], net: true }; }
  function flags(a, b) { const l = mix([-1, .9], [-1, -.75], a), r = mix([1, .9], [1, -.75], b); return { l, r, front: g => [[l, "#2f7bff", -1], [r, "#fff", 1]].forEach(([h, c, s]) => { line(g, [h, [h[0], h[1] - .85]], .06, "#c98a4a"); g.fillStyle = c; g.fillRect(s < 0 ? h[0] - .85 : h[0], h[1] - .85, .85, .5); }) }; }
  function baton(t, beat) {
    const N = [[0, .95], [-.95, 0], [.95, 0], [0, -1.2]], k = Math.floor(t / beat), f = clamp(saw(t, beat) * 1.6 - .5, 0, 1), h = mix(N[k % 4], N[(k + 1) % 4], f);
    return { l: L, r: h, front: g => N.forEach((p, i) => { g.fillStyle = i === (k + 1) % 4 ? "#ffe83d" : "#ffffff55"; g.beginPath(); g.arc(p[0], p[1], .24, 0, TAU); g.fill(); text(g, String(i + 1), p[0], p[1], .32, "#1a2c6b"); }), props: [["✨", h[0], h[1], .5]] };
  }
  function text(g, s, x, y, size, color = "#fff") {   // 아주 작은 글자 크기를 못 그리는 브라우저가 있어 크게 그려 줄인다
    if (!s || !size) return; g.save(); g.translate(x, y); g.scale(size / 50, size / 50); g.font = "900 50px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = color; g.fillText(s, 0, 3); g.restore();
  }
  function doll(g, p, color) {
    const q = p.q || 0, x = p.x || 0, y = (p.y || 0) + q, n = p.n || 0, hx = x + (p.hip || 0), hy = 1.2 + (p.y || 0) + q * .75, floor = 2.4 + (p.y || 0);
    for (const s of [-1, 1]) {
      const up = (s < 0 ? p.kl : p.kr) || 0, fx = x + s * (.35 + (p.wide || 0)) + (s > 0 ? p.foot || 0 : 0), fy = floor - up * .55;
      line(g, [[hx, hy], [(hx + s * .25 + fx) / 2 + s * q * .4, (hy + fy) / 2 - up * .25], [fx, fy]], .3, color);
    }
    line(g, [[x + n, y], [hx, hy]], .5, color); line(g, [[x + n - .4, y + .05], [x + n + .4, y + .05]], .3, color);
    for (const [s, h] of [[-1, p.l], [1, p.r]]) {
      const a = [x + n + s * .45, y + .05], b = [h[0] + x, h[1] + y], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.max(.01, Math.hypot(dx, dy)), bend = Math.sqrt(Math.max(0, .85 ** 2 - d * d / 4)) * .7;
      const e = [(a[0] + b[0]) / 2 + s * Math.abs(dy) / d * bend, (a[1] + b[1]) / 2 + Math.abs(dx) / d * bend];
      line(g, [a, e, b], .25, color); g.fillStyle = "#fff"; g.beginPath(); g.arc(b[0], b[1], .19, 0, TAU); g.fill();
    }
    g.fillStyle = color; g.beginPath(); g.arc(x + n, y - .62, .42, 0, TAU); g.fill();
    g.fillStyle = "#3a2408"; for (const s of [-1, 1]) { g.beginPath(); g.arc(x + n + s * .15, y - .66, .055, 0, TAU); g.fill(); }
    g.lineWidth = .06; g.strokeStyle = "#3a2408"; g.beginPath(); g.arc(x + n, y - .58, .16, .3, Math.PI - .3); g.stroke();
  }
  function paint(c, name, t) {
    const g = c.getContext("2d"), S = c.height / 4.6;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(S, 0, 0, S, c.width / 2, S * 1.95); g.lineCap = g.lineJoin = "round";
    if (!POSE[name]) return text(g, name, 0, .35 + .06 * sin(t, 1.4), 2.5 + .12 * sin(t, 1.4));
    const p = POSE[name](t);
    g.fillStyle = "#0004"; g.beginPath(); g.ellipse(p.x || 0, 2.5, .95, .13, 0, 0, TAU); g.fill();
    if (p.net) line(g, [[2.3, .1], [2.3, 2.45]], .1, "#fff");
    if (p.ghost) { g.save(); g.globalAlpha = .4; g.translate(-.55, 0); doll(g, p, "#6fd8ff"); g.restore(); }
    doll(g, p, "#ffd23e"); p.front?.(g);
    for (const o of p.props || []) text(g, ...o);
  }

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let box, timer;
  const close = () => { cancelAnimationFrame(timer); box?.remove(); box = null; };
  // start를 주면 "시작하기" 단추도 보인다
  window.howto = { has: id => id in HOW, close, open(id, title, players, start) {
    close(); const how = HOW[id], steps = players > 1 && how.steps2 || how.steps;
    document.body.insertAdjacentHTML("beforeend", `<div id="how" role="dialog" aria-modal="true" aria-label="${title} 하는 법"><h2>${title}</h2><p>🏆 ${how.goal}</p>
      <ol>${steps.map(([, big, small], i) => `<li><canvas width="480" height="368" aria-hidden="true"></canvas><div><b><i>${i + 1}</i>${big}</b><span>${small}</span></div></li>`).join("")}</ol>
      ${players > 1 && how.duo ? `<p>👥 ${how.duo}</p>` : ""}<footer><button class="shut">닫기</button>${start ? `<button class="go">시작하기</button>` : ""}</footer></div>`);
    box = document.querySelector("#how"); const views = [...box.querySelectorAll("canvas")];
    box.querySelector(".shut").onclick = close; if (start) box.querySelector(".go").onclick = () => { close(); start(); };
    box.querySelector("footer button:last-child").focus({ preventScroll: true });
    const t0 = performance.now(), draw = now => { views.forEach((c, i) => paint(c, steps[i][0], still ? .75 : Math.max(0, now - t0) / 1000)); if (!still) timer = requestAnimationFrame(draw); };
    draw(t0);
  } };
  addEventListener("keydown", e => { if (e.key === "Escape") close(); });
})();
