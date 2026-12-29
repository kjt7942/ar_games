const shapes = {
  piano: '<rect x="3" y="5" width="26" height="22" rx="4"/><path d="M9 6v12h4V6m6 0v12h4V6M11 19v8m10-8v8M16 6v21"/>',
  guitar: '<path d="M17 15c-4-4-8-1-7 3-4-1-8 3-6 7s8 5 11 1c2-2 1-4 4-6l9-12-3-3-10 11"/><circle cx="13" cy="21" r="2"/><path d="m24 5 3-2 3 3-2 3M7 23l3 3"/>',
  flute: '<path d="m5 24 18-18a3 3 0 0 1 4 4L9 28a3 3 0 0 1-4-4zM21 8l4 4M7 22l4 4M12 21l.1-.1m4-4 .1-.1m4-4 .1-.1"/>',
  chip: '<path d="M2 18h6l3-9 5 15 4-12 3 6h7M5 7h3m17 18h3"/>',
  rest: '<rect x="8" y="6" width="5" height="20" rx="2"/><rect x="19" y="6" width="5" height="20" rx="2"/>',
  song: '<path d="M12 23V8l14-4v15M12 12l14-4"/><ellipse cx="8" cy="23" rx="4" ry="3"/><ellipse cx="22" cy="19" rx="4" ry="3"/>',
  undo: '<path d="m11 6-7 7 7 7M4 13h14a8 8 0 0 1 0 16h-4"/>',
  wipe: '<rect x="4" y="4" width="24" height="24" rx="5"/><path d="M16 10v12m-6-6h12"/>',
  save: '<rect x="3" y="7" width="18" height="18" rx="4"/><path d="m21 13 8-4v14l-8-4"/><circle cx="12" cy="16" r="3"/>',
  exit: '<path d="M15 5H7a3 3 0 0 0-3 3v16a3 3 0 0 0 3 3h8m-1-11h15m-6-6 6 6-6 6"/>',
  disco: '<circle cx="16" cy="18" r="10"/><ellipse cx="16" cy="18" rx="5" ry="10"/><path d="M7 14h18M7 22h18M16 8V3m10 4v5m-2.5-2.5h5"/>',
  arcade: '<path d="M8 9h16c3 0 4 3 5 9 1 5-2 6-5 3l-3-3H11l-3 3c-3 3-6 2-5-3 1-6 2-9 5-9zM7 14h6m-3-3v6m12-3h.1m3-2h.1"/>',
  trot: '<rect x="11" y="3" width="10" height="17" rx="5"/><path d="M7 14v2a9 9 0 0 0 18 0v-2m-9 11v4m-5 0h10M12 9h3m-3 5h3"/>',
  beach: '<circle cx="22" cy="10" r="5"/><path d="M3 19q4-4 8 0t8 0 10 0M3 25q4-4 8 0t8 0 10 0"/>',
  lofi: '<path d="M5 13h17v8a6 6 0 0 1-6 6h-5a6 6 0 0 1-6-6zm17 1h3a4 4 0 0 1 0 8h-3M9 9c-3-3 3-3 0-6m7 6c-3-3 3-3 0-6"/>',
  edm: '<path d="m18 3-13 15h10l-1 11 13-15H17z"/>',
  hiphop: '<rect x="3" y="4" width="26" height="24" rx="4"/><circle cx="12" cy="16" r="6"/><path d="M12 16h.1M22 9h3m-1 5v8m-2 0h4"/>',
  ballad: '<path d="M21 23A11 11 0 0 1 11 5a11 11 0 1 0 10 18zM24 5v8m-4-4h8"/>',
  pinch: '<path d="M9 21 5 15a2 2 0 1 1 4-2l4 5V7a2 2 0 0 1 4 0v6a2 2 0 0 1 4 0 2 2 0 0 1 4 0v8a7 7 0 0 1-7 7h-3a7 7 0 0 1-6-7zM5 5l2 2m1-5v3"/>',
  palm: '<path d="M10 19 6 14a2 2 0 0 0-3 2l6 9a8 8 0 0 0 7 4h2a8 8 0 0 0 8-8v-9a2 2 0 0 0-4 0v3-8a2 2 0 0 0-4 0v7-10a2 2 0 0 0-4 0v10-7a2 2 0 0 0-4 0z"/>',
  fist: '<path d="M8 23 5 17v-5a3 3 0 0 1 4-3 3 3 0 0 1 5-2 3 3 0 0 1 5 0 3 3 0 0 1 5 2v11l-3 7H11zm1-14v6m5-8v5m5-5v5m-8 8v-3l4-4h8"/>'
};

export const icon = name => `<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${shapes[name]}</svg>`;
export const genreIcons = ["disco", "arcade", "trot", "beach", "lofi", "edm", "hiphop", "ballad"];
const pitches = {
  0: ["도", "#fa5574"], 2: ["레", "#ff9b42"], 4: ["미", "#ffe264"],
  5: ["파", "#c1e963"], 7: ["솔", "#59df99"], 9: ["라", "#68b9ff"], 11: ["시", "#bd8dfb"]
};
const beats = [0, 2, 4, 7, 9, 11, 5, 7].map(m => pitches[m][1]);
const ribbonBands = [[3.8,0,.12],[2.9,0,.2],[2.05,0,.34],[1.25,0,.62],[1,0,1],[.52,-.2,.97],[.21,-.36,.97]];

export function stage(g, { ink, outX, lines, yOf, lineOf, calm }) {
  const grid = document.createElement("canvas"), scan = document.createElement("canvas");
  const colors = {};
  let notes = [], liveRibbon;
  const links = [[0,1,2,3,4], [0,5,6,7,8], [5,9,10,11,12], [9,13,14,15,16], [13,17,18,19,20,19,18,17,0]];
  let W, H, U, x0, x1;

  function resize(w, h) {
    liveRibbon = null;
    grid.width = W = w; grid.height = H = h; U = Math.min(W, H);
    x0 = outX(0) * W; x1 = outX(1) * W;
    for (const [voice, [, , hue]] of Object.entries(ink)) {
      const color = g.createLinearGradient(x0, 0, x1, H * .18);
      for (let i = 0; i <= 8; i++) color.addColorStop(i / 8, `hsl(${hue + Math.sin(i * 2.2) * 19} 100% ${i % 2 ? 64 : 49}%)`);
      colors[voice] = color;
    }
    const gg = grid.getContext("2d");
    for (let i = 0; i <= 16; i++) {
      const x = outX(i / 16) * W, major = i % 4 === 0;
      gg.fillStyle = major ? "#08102778" : "#08102736"; gg.fillRect(x - 1, 0, 3, H);
      gg.fillStyle = major ? "#d3eeff70" : "#c0dcff40"; gg.fillRect(x, 0, 1, H);
    }
    gg.font = `800 ${U * .026}px system-ui,sans-serif`; gg.textBaseline = "middle";
    drawNotes(gg);
    gg.strokeStyle = "#081121b8"; gg.lineWidth = 3; gg.strokeRect(x0 + 1.5, 1.5, x1 - x0 - 3, H - 3);
    gg.strokeStyle = "#eaeaff8a"; gg.lineWidth = 1; gg.strokeRect(x0 + 3.5, 3.5, x1 - x0 - 7, H - 7);
    for (let i = 0; i < 16; i++) lamp(gg, i, false);
    scan.width = Math.ceil(U * .14); scan.height = 1;
    const sg = scan.getContext("2d"), gradient = sg.createLinearGradient(0, 0, scan.width, 0);
    gradient.addColorStop(0, "#67e3ff00"); gradient.addColorStop(.9, "#67e3ff29"); gradient.addColorStop(1, "#e5fcffab");
    sg.fillStyle = gradient; sg.fillRect(0, 0, scan.width, 1);
  }

  function drawNotes(gg) {
    notes = lines().map(() => null);
    lines().forEach((m, i) => {
      const y = yOf(i) * H, home = m % 12 === 0, thick = Math.max(1, U * (home ? .003 : .0018));
      gg.fillStyle = "#061122a8"; gg.fillRect(x0, y - thick * 1.5, x1 - x0, thick * 3);
      gg.fillStyle = pitches[m % 12][1] + (home ? "e4" : "a5");
      gg.fillRect(x0, y - thick / 2, x1 - x0, thick);
      key(gg, m, y, false);
    });
  }

  function key(ctx, midi, y, active) {
    const [name, color] = pitches[midi % 12], h = U * .047, w = U * .070;
    const x = x0 + 4, top = y - h / 2 + (active ? U * .002 : 0);
    ctx.fillStyle = active ? "#fff5c4" : "#111b30";
    ctx.beginPath(); ctx.roundRect(x, top, w, h + 2, h * .29); ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.roundRect(x + 1, top + 1, w - 2, h - 1, h * .26); ctx.fill();
    ctx.fillStyle = active ? "#fffc" : "#fff7";
    ctx.beginPath(); ctx.roundRect(x + 3, top + 2, w - 6, h * .3, h * .16); ctx.fill();
    ctx.fillStyle = "#101b32"; ctx.font = `950 ${U * .035}px system-ui,sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(name, x + w / 2, top + h * .51);
  }

  function lamp(ctx, i, active) {
    const cell = (x1 - x0) / 16, r = Math.min(U * .016, cell * .2), x = x0 + (i + .5) * cell;
    const color = beats[i % 8];
    ctx.fillStyle = active ? color : "#141a33cf";
    ctx.beginPath(); ctx.roundRect(x-r, H-U*.024, r*2, U*.012, U*.006); ctx.fill();
    ctx.fillStyle = active ? "#fffdf0" : color + "82";
    ctx.fillRect(x-r*.56, H-U*.020, r*1.12, U*.003);
  }

  function gridFrame(at, voice, t) {
    g.drawImage(grid, 0, 0);
    notes.forEach((n, i) => {
      const age = n ? (t - n.t) / 360 : 1;
      if (age >= 1 && i !== at) return;
      const y = yOf(i) * H;
      g.fillStyle = ink[age < 1 ? n.voice : voice][1];
      g.globalAlpha = age < 1 ? (1 - age) * (calm ? .45 : .85) : .48;
      g.fillRect(x0, y - U * .002, x1 - x0, U * .004);
      if (!calm && age < 1) {
        g.globalAlpha = (1 - age) * .22;
        const width = U * (.08 + age * .57), x = outX(n.x) * W, r = U * (.008 + age * .018);
        g.beginPath(); g.ellipse(x, y, width, r, 0, 0, Math.PI * 2); g.fill();
        g.globalAlpha = (1 - age) * .65;
        g.fillStyle = "#f3fbff"; g.fillRect(x - width * .64, y - 1, width * 1.28, 2);
      }
      g.globalAlpha = 1;
      key(g, lines()[i], y, true);
    });
  }

  function ribbon(ctx, line) {
    const p = line.points, hue = ink[line.voice][2];
    if (!p.length) return;
    const live = ctx === g;
    const paths = live && liveRibbon?.line === line && liveRibbon.count === p.length ? liveRibbon.paths : ribbonPaths(p);
    if (live) liveRibbon = { line, count: p.length, paths };
    const tint = `hsl(${hue} 100% 62%)`, paint = [tint, tint, tint, tint, colors[line.voice], `hsl(${hue} 100% 81%)`, "#fffcf4"];
    for (let i = 0; i < paths.length; i++) {
      ctx.fillStyle = paint[i]; ctx.globalAlpha = ribbonBands[i][2]; ctx.fill(paths[i]);
    }
    ctx.globalAlpha = 1;
  }

  function ribbonPaths(p) {
    // 표시 좌표에만 이웃 일곱 점을 섞고, 높이 이동을 반 줄보다 작게 제한한다.
    const points = p.map((point, i) => {
      let x = 0, y = 0, w = 0, total = 0;
      for (let j = -3; j <= 3; j++) {
        const q = p[i + j]; if (!q) continue;
        const k = 4 - Math.abs(j); x += q.x * k; y += q.y * k; w += q.w * k; total += k;
      }
      const end = i === 0 || i === p.length - 1;
      return {
        x: outX(end ? point.x : x / total) * W,
        y: (end ? point.y : point.y + Math.max(-.014, Math.min(.014, y / total - point.y))) * H,
        r: U * (.0056 + .0088 * w / total)
      };
    });
    if (points.length === 1) points.push({ ...points[0], x: points[0].x + .01 });
    points.forEach((q, i) => {
      const a = points[Math.max(0, i - 1)], b = points[Math.min(i + 1, points.length - 1)];
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
      q.nx = -dy / d * q.r; q.ny = dx / d * q.r;
    });
    const last = points.length - 1;
    function edge(path, from, to, step, offset) {
      let q = points[from], x = q.x + q.nx * offset, y = q.y + q.ny * offset;
      if (step > 0) path.moveTo(x, y); else path.lineTo(x, y);
      for (let i = from + step; i !== to + step; i += step) {
        q = points[i];
        const nx = q.x + q.nx * offset, ny = q.y + q.ny * offset;
        path.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
        x = nx; y = ny;
      }
      path.lineTo(x, y);
    }
    return ribbonBands.map(([scale, offset]) => {
      const path = new Path2D();
      edge(path, 0, last, 1, offset + scale); edge(path, last, 0, -1, offset - scale); path.closePath();
      for (const q of [points[0], points[last]]) {
        const x = q.x + q.nx * offset, y = q.y + q.ny * offset, r = q.r * scale;
        path.moveTo(x + r, y); path.arc(x, y, r, 0, Math.PI * 2, true);
      }
      return path;
    });
  }

  function flash(n, t) {
    notes[lineOf(n.y)] = { ...n, t };
  }

  function playhead(x, t, layer) {
    const px = outX(x) * W, beat = x * 16 % 1;
    if (!calm) {
      const start = Math.max(x0, px - U * .064), w = px - start;
      if (w > 0 && layer) {
        g.globalCompositeOperation = "lighter"; g.globalAlpha = .4;
        g.drawImage(layer, start, 0, w, H, start, 0, w, H);
        g.globalCompositeOperation = "source-over";
      }
      g.globalAlpha = .8 + (1 - beat) * .2;
      g.drawImage(scan, px - scan.width, 0, scan.width, H);
      g.globalAlpha = 1;
    }
    g.fillStyle = "#d7faff"; g.fillRect(px - 1, 0, 2, H);
    lamp(g, Math.floor(x * 16), true);
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, r = U * (i % 2 ? .005 : .015);
      g.lineTo(px + Math.cos(a) * r, U * .019 + Math.sin(a) * r);
    }
    g.closePath(); g.fillStyle = "#fff5bf"; g.fill();
    for (const n of notes) {
      if (!n) continue;
      const age = (t - n.t) / 360;
      if (age >= 1) continue;
      const cx = outX(n.x) * W, cy = n.y * H, r = U * (.022 + (calm ? 0 : age * .052));
      g.globalAlpha = (1 - age) * (calm ? .45 : .9);
      g.strokeStyle = ink[n.voice][1]; g.lineWidth = U * .003;
      g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
      if (!calm) {
        g.globalAlpha *= .5;
        g.lineWidth = U * .009; g.stroke();
        g.globalAlpha = (1 - age) * .9;
        g.fillStyle = "#fff"; g.beginPath();
        g.moveTo(cx, cy-r); g.lineTo(cx+r*.22, cy-r*.22); g.lineTo(cx+r, cy); g.lineTo(cx+r*.22, cy+r*.22);
        g.lineTo(cx, cy+r); g.lineTo(cx-r*.22, cy+r*.22); g.lineTo(cx-r, cy); g.lineTo(cx-r*.22, cy-r*.22);
        g.fill();
      }
    }
    g.globalAlpha = 1;
  }

  function handLayer(q, pen, mode, voice) {
    const x = pen.x * W, y = pen.y * H, color = mode === "draw" ? ink[voice][1] : mode === "rub" ? "#ffab69" : "#b7f5ff";
    g.beginPath();
    for (const chain of links) {
      const first = q[chain[0]]; g.moveTo(first.x * W, first.y * H);
      for (const id of chain.slice(1)) g.lineTo(q[id].x * W, q[id].y * H);
    }
    g.lineWidth = U * .006; g.strokeStyle = "#071023be"; g.stroke();
    g.lineWidth = U * .002; g.strokeStyle = color; g.stroke();
    g.beginPath();
    for (const p of q) { const r = U * .004; g.moveTo(p.x * W + r, p.y * H); g.arc(p.x * W, p.y * H, r, 0, Math.PI * 2); }
    g.fillStyle = "#fff"; g.fill();
    const r = U * (mode === "rub" ? .075 : mode === "draw" ? .017 : .026);
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2);
    g.fillStyle = mode === "rub" ? "#ff8e3226" : "#101e398c"; g.fill();
    g.lineWidth = U * .007; g.strokeStyle = "#071023"; g.stroke();
    g.lineWidth = U * .0035; g.strokeStyle = color;
    if (mode !== "draw") g.setLineDash([r * .22, r * .25]);
    g.stroke(); g.setLineDash([]);
    g.beginPath(); g.arc(x, y, U * (mode === "draw" ? .007 : .0035), 0, Math.PI * 2); g.fillStyle = color; g.fill();
  }

  function hint(text) {
    const size = Math.min(U * .037, (x1 - x0) / (text.length * .85));
    g.font = `800 ${size}px system-ui,sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
    const w = g.measureText(text).width + size * 1.5, y = H * .07;
    g.beginPath(); g.roundRect((W - w) / 2, y - size * .86, w, size * 1.72, size);
    g.fillStyle = "#0a142cee"; g.fill(); g.strokeStyle = "#85dffe75"; g.lineWidth = 1; g.stroke();
    g.fillStyle = "#effaff"; g.fillText(text, W / 2, y);
  }
  return { resize, gridFrame, ribbon, flash, playhead, handLayer, hint };
}
