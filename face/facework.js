// 얼굴 인식 전용 Worker (draw/handwork.js와 같은 방식). 얼굴 하나의 관절과 표정 점수를 돌려준다
const CDN = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
const MODEL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const SHAPES = ["jawOpen", "eyeBlinkLeft", "eyeBlinkRight", "browInnerUp", "mouthSmileLeft", "mouthSmileRight", "cheekPuff", "mouthPucker"];
let lm, stamp = 0;
const run = (m, img) => m.detectForVideo(img, stamp = Math.max(stamp + 1, performance.now()));
function detect(img) {
  const res = run(lm, img), blendshapes = {};
  for (const c of res.faceBlendshapes?.[0]?.categories ?? []) if (SHAPES.includes(c.categoryName)) blendshapes[c.categoryName] = c.score;
  return { landmarks: res.faceLandmarks[0] ?? null, blendshapes };
}

async function load(img, safe) {
  const { FilesetResolver, FaceLandmarker } = await import(CDN + "/vision_bundle.mjs");
  const files = await FilesetResolver.forVisionTasks(CDN + "/wasm");
  const make = async delegate => {
    const m = await FaceLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: MODEL, delegate }, runningMode: "VIDEO", numFaces: 1, outputFaceBlendshapes: true, minFaceDetectionConfidence: .4, minFacePresenceConfidence: .4, minTrackingConfidence: .4, ...(delegate === "GPU" && { canvas: new OffscreenCanvas(1, 1) }) });
    for (let i = 0; i < 3; i++) run(m, img);
    const ms = Array.from({ length: 6 }, () => { const t = performance.now(); run(m, img); return performance.now() - t; }).sort((a, b) => a - b)[3];
    return { m, ms, name: delegate };
  };
  let best = safe ? await make("CPU") : await make("GPU").catch(e => { console.warn("얼굴 인식 GPU 못 씀:", e.message); return make("CPU"); });
  if (best.name === "GPU" && best.ms > 45) {
    const cpu = await make("CPU").catch(() => null);
    if (cpu) { const win = cpu.ms < best.ms; (win ? best : cpu).m.close(); if (win) best = cpu; }
  }
  lm = best.m;
  return { name: best.name, ms: Math.round(best.ms) };
}
onmessage = async ({ data: { load: first, safe, img }, ports: [port] }) => {
  try { port.postMessage({ r: first ? await load(img, safe) : detect(img) }); }
  catch (e) { port.postMessage({ err: e.message || String(e) }); }
  finally { img?.close(); }
};
