// 브라우저가 녹화한 mp4는 몇 초짜리 조각(moof)을 이어 놓은 파일이라, 카카오톡처럼 첫 조각만 읽는 앱에서는 3.5초로 잘린다.
// 전체 목차를 맨 앞에 둔 보통 mp4로 바꾼다. 화면과 소리 데이터는 그대로 옮기고, 모르는 모양이면 원본을 돌려준다.
export async function whole(film) {
  if (!film?.type.includes("mp4")) return film;
  try { return remux(film, new DataView(await film.arrayBuffer())); } catch (e) { console.error("영상 정리 실패", e); return film; }
}

const HOLDS = ["moov", "trak", "mdia", "minf", "stbl", "mvex", "moof", "traf"];
function boxes(d, at, end) {
  const out = [];
  while (at + 8 <= end) {
    let size = d.getUint32(at), head = 8; const type = String.fromCharCode(...[4, 5, 6, 7].map(i => d.getUint8(at + i)));
    if (size === 1) { size = Number(d.getBigUint64(at + 8)); head = 16; } else if (!size) size = end - at;
    if (size < head || at + size > end) throw Error("잘린 상자 " + type);
    out.push({ type, at, body: at + head, end: at + size, kids: HOLDS.includes(type) ? boxes(d, at + head, at + size) : [] }); at += size;
  }
  return out;
}
const kid = (b, ...path) => path.reduce((b, t) => b?.kids.find(k => k.type === t), b);

function remux(film, d) {
  const top = boxes(d, 0, d.byteLength), moov = top.find(b => b.type === "moov"), u8 = new Uint8Array(d.buffer), long = b => d.getUint8(b.body) === 1;
  const tracks = moov.kids.filter(b => b.type === "trak").map(trak => {
    const head = kid(trak, "tkhd"), clock = kid(trak, "mdia", "mdhd");
    return { trak, id: d.getUint32(head.body + (long(head) ? 20 : 12)), rate: d.getUint32(clock.body + (long(clock) ? 20 : 12)), time: [], size: [], key: [], runs: [], next: 0 };
  });
  const rest = new Map((kid(moov, "mvex")?.kids ?? []).filter(b => b.type === "trex").map(b => [d.getUint32(b.body + 4), [12, 16, 20].map(i => d.getUint32(b.body + i))]));

  // 조각마다 적힌 길이, 크기, 시각을 모은다
  const parts = []; let filled = 0;
  for (const moof of top.filter(b => b.type === "moof")) for (const traf of moof.kids.filter(b => b.type === "traf")) {
    const h = kid(traf, "tfhd"), hf = d.getUint32(h.body) & 0xffffff, t = tracks.find(t => t.id === d.getUint32(h.body + 4)), when = kid(traf, "tfdt"); let p = h.body + 8;
    if (hf & 1 || !(hf & 0x20000)) throw Error("모르는 위치 표시");
    if (hf & 2) p += 4;
    const [len, big, flag] = [8, 16, 32].map((bit, i) => { if (!(hf & bit)) return (rest.get(t.id) ?? [0, 0, 0])[i]; p += 4; return d.getUint32(p - 4); });
    if (when) t.next = long(when) ? Number(d.getBigUint64(when.body + 4)) : d.getUint32(when.body + 4);
    for (const run of traf.kids.filter(b => b.type === "trun")) {
      const f = d.getUint32(run.body) & 0xffffff, n = d.getUint32(run.body + 4); let q = run.body + 8, sum = 0;
      if (!(f & 1) || f & 0x800) throw Error("모르는 조각");
      const from = moof.at + d.getInt32(q); q += 4; let first = f & 4 ? d.getUint32((q += 4) - 4) : null;
      for (let i = 0; i < n; i++) {
        const take = (bit, or) => f & bit ? d.getUint32((q += 4) - 4) : or, l = take(0x100, len), s = take(0x200, big), g = take(0x400, i || first === null ? flag : first);
        t.time.push(t.next); t.next += l; t.size.push(s); sum += s; if (!(g & 0x10000)) t.key.push(t.size.length);
      }
      if (from + sum > d.byteLength) throw Error("잘린 조각");
      t.runs.push({ n, at: filled }); parts.push(film.slice(from, from + sum)); filled += sum;
    }
  }
  if (!parts.length) return film;   // 이미 보통 mp4

  const join = list => { const out = new Uint8Array(list.reduce((n, a) => n + a.length, 0)); let at = 0; for (const a of list) { out.set(a, at); at += a.length; } return out; };
  const ints = list => { const v = new DataView(new ArrayBuffer(list.length * 4)); list.forEach((n, i) => v.setUint32(i * 4, n)); return new Uint8Array(v.buffer); };
  const box = (type, ...body) => { const b = join(body); return join([ints([b.length + 8]), new TextEncoder().encode(type), b]); };
  const lasts = (b, skip, n) => { const c = u8.slice(b.at, b.end), v = new DataView(c.buffer), o = b.body - b.at; long(b) ? v.setBigUint64(o + skip[1], BigInt(n)) : v.setUint32(o + skip[0], n); return c; };   // 길이 칸만 채운다
  const pairs = list => { const out = []; for (const n of list) out.length && out.at(-1)[1] === n ? out.at(-1)[0]++ : out.push([1, n]); return out; };
  const scale = kid(moov, "mvhd"), beat = d.getUint32(scale.body + (long(scale) ? 20 : 12)), real = t => Math.round(t.next / t.rate * beat);
  const index = base => {
    const table = t => {
      const steps = pairs(t.time.map((v, i) => (t.time[i + 1] ?? t.next) - (i ? v : 0))), old = kid(t.trak, "mdia", "minf", "stbl", "stsd"), chunks = [];   // 늦게 시작한 만큼은 첫 장면을 늘려 소리와 맞춘다
      t.runs.forEach((r, i) => { if (r.n !== t.runs[i - 1]?.n) chunks.push([i + 1, r.n, 1]); });
      return box("stbl", u8.slice(old.at, old.end), box("stts", ints([0, steps.length, ...steps.flat()])), ...(t.key.length < t.size.length ? [box("stss", ints([0, t.key.length, ...t.key]))] : []),
        box("stsc", ints([0, chunks.length, ...chunks.flat()])), box("stsz", ints([0, 0, t.size.length, ...t.size])), box("stco", ints([0, t.runs.length, ...t.runs.map(r => r.at + base)])));
    };
    const copy = (b, t) => b.type === "tkhd" ? lasts(b, [20, 28], real(t)) : b.type === "mdhd" ? lasts(b, [16, 24], t.next) : b.type === "stbl" ? table(t) : b.kids.length ? box(b.type, ...b.kids.map(k => copy(k, t))) : u8.slice(b.at, b.end);
    return box("moov", lasts(scale, [16, 24], Math.max(...tracks.map(real))), ...tracks.map(t => copy(t.trak, t)));
  };
  const type = box("ftyp", new TextEncoder().encode("isom\0\0\u0002\0isomiso2avc1mp41")), base = type.length + index(0).length + 8;
  return new Blob([type, index(base), ints([filled + 8]), "mdat", ...parts], { type: film.type });
}
