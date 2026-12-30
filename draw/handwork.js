// 손 인식 전용 Worker (posework.js와 같은 방식). 손 하나의 관절 21개를 돌려준다
const CDN = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
const MODEL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
let lm, palm, stamp = 0;
const detect = (m, img) => m.detectForVideo(img, stamp = Math.max(stamp + 1, performance.now())).landmarks[0] ?? null;

// 폰의 GPU는 오류 없이 "손 없음"만 돌려줄 때가 있다. 손바닥 사진을 보여줘서 정말 알아보는지 시험한다 (사진을 바꾸면 다시 확인할 것)
async function sample() {
  const pic = await createImageBitmap(await (await fetch("../img/ar/rd-palm.webp")).blob()), s = Math.max(pic.width, pic.height) * 1.6, c = new OffscreenCanvas(s, s), g = c.getContext("2d");
  g.fillStyle = "#777"; g.fillRect(0, 0, s, s); g.drawImage(pic, (s - pic.width) / 2, (s - pic.height) / 2);
  return c;
}
const works = m => !palm || [1, 2, 3].some(() => detect(m, palm));

async function load(img, safe) {
  palm ??= await sample().catch(() => null);   // 사진을 못 받으면 시험 없이 쓴다
  const { FilesetResolver, HandLandmarker } = await import(CDN + "/vision_bundle.mjs");
  const files = await FilesetResolver.forVisionTasks(CDN + "/wasm");
  const make = async delegate => {
    const m = await HandLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: MODEL, delegate }, runningMode: "VIDEO", numHands: 1, minHandDetectionConfidence: .4, minHandPresenceConfidence: .4, minTrackingConfidence: .4, ...(delegate === "GPU" && { canvas: new OffscreenCanvas(1, 1) }) });
    if (delegate === "GPU" && !works(m)) { m.close(); throw Error("GPU가 손을 못 알아봄"); }
    img = palm ?? img;   // 손이 보일 때가 더 오래 걸려서 손 사진으로 잰다
    for (let i = 0; i < 3; i++) detect(m, img);
    const ms = Array.from({ length: 6 }, () => { const t = performance.now(); detect(m, img); return performance.now() - t; }).sort((a, b) => a - b)[3];
    return { m, ms, name: delegate };
  };
  let best = safe ? await make("CPU") : await make("GPU").catch(e => { console.warn("손 인식 GPU 못 씀:", e.message); return make("CPU"); });
  if (best.name === "GPU" && best.ms > 35) {
    const cpu = await make("CPU").catch(() => null);
    if (cpu) { const win = cpu.ms < best.ms; (win ? best : cpu).m.close(); if (win) best = cpu; }
  }
  lm = best.m;
  return `${best.name} ${best.ms.toFixed(0)}ms`;
}
onmessage = async ({ data: { load: first, safe, check, img }, ports: [port] }) => {
  try { port.postMessage({ r: first ? await load(img, safe) : check ? works(lm) : detect(lm, img) }); }
  catch (e) { port.postMessage({ err: e.message || String(e) }); }
  finally { img?.close(); }
};
