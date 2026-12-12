// Small 2D explainers embedded in the text: <div data-widget="lambert|ramp2|ramp3|hull"></div>
import S from './generated/scene.json';
const deg = (r: number) => (r * 180) / Math.PI;
const rad = (d: number) => (d * Math.PI) / 180;
const srgb = (v: number) => {
  v = Math.min(Math.max(v, 0), 1);
  return v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
};
const grey = (lin: number) => {
  const c = Math.round(srgb(lin) * 255);
  return `rgb(${c},${c},${c})`;
};

function canvas(host: HTMLElement, w: number, h: number) {
  const c = document.createElement('canvas');
  const r = devicePixelRatio || 1;
  c.width = w * r;
  c.height = h * r;
  c.style.width = '100%';
  c.style.maxWidth = w + 'px';
  c.style.aspectRatio = `${w} / ${h}`;
  host.append(c);
  const g = c.getContext('2d')!;
  g.scale(r, r);
  // labels are 13 px at full size; a phone shows the canvas at about half size, so they grow up to 1.5x
  const font = () => (g.font = `${13 * Math.min(1.5, Math.max(1, w / (c.clientWidth || w)))}px system-ui`);
  return { c, g, font };
}

function slider(host: HTMLElement, label: string, min: number, max: number, step: number, value: number, on: (v: number) => void) {
  const l = document.createElement('label');
  l.className = 'wslider';
  l.innerHTML = `<span>${label}</span><input type="range" min="${min}" max="${max}" step="${step}" value="${value}">`;
  const i = l.querySelector('input')!;
  i.oninput = () => on(+i.value);
  host.append(l);
  return i;
}

function arrow(g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, col: string, w = 2.5) {
  g.strokeStyle = g.fillStyle = col;
  g.lineWidth = w;
  g.beginPath();
  g.moveTo(x0, y0);
  g.lineTo(x1, y1);
  g.stroke();
  const a = Math.atan2(y1 - y0, x1 - x0);
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x1 - 11 * Math.cos(a - 0.4), y1 - 11 * Math.sin(a - 0.4));
  g.lineTo(x1 - 11 * Math.cos(a + 0.4), y1 - 11 * Math.sin(a + 0.4));
  g.closePath();
  g.fill();
}

function readout(host: HTMLElement) {
  const d = document.createElement('div');
  d.className = 'wread';
  host.append(d);
  return d;
}

// ---------------------------------------------------------------- Lambert: count rays per tile
// The beam is 8 parallel rays, each carrying the same amount of light. The surface is cut into tiles.
// Facing the light, the beam lands on 4 tiles (2 rays each). Tilted, the same 8 rays spread over more tiles.
function lambert(host: HTMLElement) {
  const W = 600, H = 330;
  const { c, g } = canvas(host, W, H);
  const out = readout(host);
  let th = 60;
  const cx = 300, gy = 240, tile = 40, x0 = 20, x1 = 580, beam = 160, rays = 8;
  // labels drawn on a dark backing so the rays don't run through them
  const tag = (s: string, x: number, y: number, col: string) => {
    g.font = '12px system-ui'; g.textAlign = 'left';
    g.fillStyle = 'rgba(17,19,23,0.85)';
    g.fillRect(x - 3, y - 11, g.measureText(s).width + 6, 15);
    g.fillStyle = col; g.fillText(s, x, y);
  };
  const draw = () => {
    g.clearRect(0, 0, W, H);
    const t = rad(th), cos = Math.cos(t), sin = Math.sin(t);
    const lit = cos > 0.02;
    const ux = sin, uy = -cos; // screen direction from the surface toward the light
    const half = beam / 2 / Math.max(cos, 1e-3);
    const fl = cx - half, fr = cx + half; // footprint on the surface
    // tiles: brightness = light landing per tile, relative to a tile facing the light
    g.font = '12px system-ui';
    g.textAlign = 'center';
    for (let x = x0; x < x1; x += tile) {
      const cover = lit ? Math.max(0, Math.min(x + tile, fr) - Math.max(x, fl)) / tile : 0;
      const v = cover * cos;
      g.fillStyle = v > 0.005 ? grey(v) : '#1b1e24';
      g.fillRect(x + 1, gy + 2, tile - 2, 30);
      if (v > 0.005) {
        g.fillStyle = v > 0.45 ? '#111' : '#ddd';
        g.fillText(v.toFixed(2), x + tile / 2, gy + 21);
      }
    }
    g.strokeStyle = '#8a93a3'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(x0, gy); g.lineTo(x1, gy); g.stroke();
    // normal
    g.setLineDash([5, 5]);
    arrow(g, cx, gy, cx, gy - 150, '#6ea8ff', 2);
    g.setLineDash([]);
    if (lit) {
      // the rays, landing evenly spaced inside the footprint
      for (let k = 0; k < rays; k++) {
        const hx = cx + (-beam / 2 + beam / rays / 2 + (k * beam) / rays) / cos;
        arrow(g, hx + ux * 260, gy + uy * 260, hx, gy - 2, 'rgba(255,213,74,0.9)', 1.6);
        g.fillStyle = '#ffd54a'; g.beginPath(); g.arc(hx, gy, 3, 0, 7); g.fill();
      }
      // the beam's own width: the short side of a right triangle whose long side is the footprint
      if (Math.abs(th) > 3 && fl >= x0 && fr <= x1) {
        const [sx, sy] = th > 0 ? [fr, gy] : [fl, gy];
        const ex = sx + (th > 0 ? -1 : 1) * beam * cos, ey = sy - Math.abs(sin) * beam;
        g.setLineDash([4, 3]); g.strokeStyle = '#ff5aa8'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.stroke(); g.setLineDash([]);
        tag('beam width: 4 tiles', (sx + ex) / 2 + (th > 0 ? 8 : -124), (sy + ey) / 2, '#ff5aa8');
      }
      // footprint bracket
      const bl = Math.max(fl, x0), br = Math.min(fr, x1);
      g.strokeStyle = '#ffd54a'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(bl, gy + 40); g.lineTo(bl, gy + 46); g.lineTo(br, gy + 46); g.lineTo(br, gy + 40); g.stroke();
      g.fillStyle = '#ffd54a'; g.textAlign = 'center';
      g.fillText(`lands on ${(2 * half / tile).toFixed(1)} tiles${fr > x1 ? ' (runs off the picture)' : ''}`, cx, gy + 62);
      g.textAlign = 'left';
      const n = (2 * half) / tile;
      out.innerHTML = th === 0
        ? `Tilt <b>0°</b>: facing the light. The beam is 8 rays, 4 tiles wide, and lands on exactly 4 tiles: <b>2 rays per tile</b>. Call that 1.00, the most a tile can get. Now drag the slider.
          <span class="sw" style="background:${grey(1)}"></span>`
        : `Tilt <b>${th.toFixed(0)}°</b>. The beam is always the same 8 rays, 4 tiles wide. Facing the light it lands on 4 tiles: <b>2 rays per tile</b>, and each tile gets 1.00.
        Tilted, the same 8 rays land on <b>${n.toFixed(1)} tiles</b>, so each tile gets <b>8 / ${n.toFixed(1)} = ${(8 / n).toFixed(2)} rays</b>, which is <b>${cos.toFixed(2)}</b> of the head-on amount (cos ${Math.abs(th).toFixed(0)}° = ${cos.toFixed(2)}).
        No light was lost: ${n.toFixed(1)} tiles × ${cos.toFixed(2)} ≈ 4 tiles × 1.00. It's just spread thinner, and a pixel shows how much light lands on <i>its</i> bit of surface.
        <span class="sw" style="background:${grey(cos)}"></span>`;
    } else {
      for (let k = 0; k < rays; k++) {
        const hx = cx - beam / 2 + beam / rays / 2 + (k * beam) / rays;
        arrow(g, hx + ux * 260, gy + uy * 260, hx + ux * 40, gy + uy * 40, 'rgba(255,213,74,0.3)', 1.4);
      }
      out.innerHTML = `Tilt <b>${th.toFixed(0)}°</b>: the light runs along or behind the surface, so no ray lands on this side. Every tile gets <b>0</b>.`;
    }
    tag('normal', cx + 6, gy - 140, '#6ea8ff');
  };
  slider(host, 'tilt the light', -90, 90, 1, th, (v) => { th = v; draw(); });
  c.onpointermove = (e) => {
    if (!e.buttons) return;
    const r = c.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W - cx, y = gy - ((e.clientY - r.top) / r.height) * H;
    th = Math.max(-90, Math.min(90, Math.round(deg(Math.atan2(x, y)))));
    (host.querySelector('input') as HTMLInputElement).value = String(th);
    draw();
  };
  draw();
}

// ---------------------------------------------------------------- Color Ramp: a number in, a colour out
// The Skin material's Key ramp as the guide sets it: 'two' = step 2.3 (Constant), 'band' = step 2.5 (Ease, 3 stops).
type Stop = [number, string]; // position, hex
const hexLin = (h: string) => [1, 3, 5].map((i) => {
  const c = parseInt(h.slice(i, i + 2), 16) / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
});
const ease = (t: number) => t * t * (3 - 2 * t);
/** what a Color Ramp outputs for v: Constant holds each stop's colour until the next stop; Ease blends along an S-curve */
function rampAt(stops: Stop[], v: number, constant: boolean) {
  if (v <= stops[0][0]) return hexLin(stops[0][1]);
  for (let i = 0; i < stops.length - 1; i++) {
    const [a, ca] = stops[i], [b, cb] = stops[i + 1];
    if (v >= b) continue;
    if (constant) return hexLin(ca);
    const t = ease((v - a) / (b - a)), A = hexLin(ca), B = hexLin(cb);
    return A.map((x, k) => x + (B[k] - x) * t);
  }
  return hexLin(stops[stops.length - 1][1]);
}
const hexOf = (lin: number[]) => lin.map((x) => Math.round(srgb(x) * 255).toString(16).padStart(2, '0')).join('').toUpperCase();

function ramp(host: HTMLElement, kind: 'two' | 'band') {
  const M = S.mats.Skin;
  const constant = kind === 'two';
  const stops: Stop[] = constant ? [[0, M.shadow], [M.key[1], M.lit]] : [[M.key[0], M.shadow], [M.key[1], M.band], [M.key[2], M.lit]];
  const W = 600, H = 190;
  const { c, g, font } = canvas(host, W, H);
  const out = readout(host);
  let ang = 70;
  const x0 = 30, x1 = W - 30, X = (t: number) => x0 + t * (x1 - x0);
  const draw = () => {
    g.clearRect(0, 0, W, H);
    font();
    g.textAlign = 'left';
    g.fillStyle = '#c9d1dc';
    g.fillText('In (Fac): the measurement, 0 to 1', x0, 16);
    for (let i = 0; i < 256; i++) {
      g.fillStyle = grey(i / 255);
      g.fillRect(X(i / 256), 24, (x1 - x0) / 256 + 1, 26);
    }
    g.fillStyle = '#8a93a3';
    g.textAlign = 'center';
    for (const a of [90, 75, 60, 45, 0]) { // where a point turned a° from the sun lands on the bar
      const v = Math.cos(rad(a));
      g.fillRect(X(v), 50, 1, 6);
      g.fillText(`${a}°`, X(v), 70);
    }
    g.textAlign = 'left';
    g.fillStyle = '#c9d1dc';
    g.fillText(`Out (Color), Interpolation ${constant ? 'Constant' : 'Ease'}`, x0, 98);
    for (let i = 0; i < 256; i++) {
      g.fillStyle = '#' + hexOf(rampAt(stops, i / 255, constant));
      g.fillRect(X(i / 256), 106, (x1 - x0) / 256 + 1, 26);
    }
    g.textAlign = 'center';
    for (const [p, col] of stops) {
      g.fillStyle = col;
      g.strokeStyle = '#000';
      g.beginPath(); g.moveTo(X(p), 134); g.lineTo(X(p) - 7, 148); g.lineTo(X(p) + 7, 148); g.closePath();
      g.fill(); g.stroke();
      g.fillStyle = '#8a93a3';
      g.fillText(p.toFixed(2), X(p), 164);
    }
    const v = Math.max(0, Math.cos(rad(ang)));
    arrow(g, X(v), 52, X(v), 104, '#ff5aa8', 2.5);
    const hex = hexOf(rampAt(stops, v, constant));
    out.innerHTML = `A point turned <b>${ang}°</b> from the sun measures ${ang >= 90 ? '<b>0</b>: the sun is behind it' : `cos ${ang}° = <b>${v.toFixed(2)}</b>`}.
      The ramp finds ${v.toFixed(2)} on its bar and outputs the colour there: <span class="sw" style="background:#${hex}"></span> <code>${hex}</code>.`;
  };
  slider(host, 'angle from the sun (°)', 0, 120, 1, ang, (x) => { ang = x; draw(); });
  new ResizeObserver(draw).observe(c); // draws now, and again when the label size changes
}

// ---------------------------------------------------------------- the outline shell, cut through and seen from above
// A round body inside a slightly bigger shell whose faces point inward (Flip). The camera looks from the left.
function hull(host: HTMLElement) {
  const W = 600, H = 300;
  const { c, g, font } = canvas(host, W, H);
  const out = readout(host);
  let t = 14, cull = true;
  const cx = 330, cy = 150, R = 95, camX = 62, stripX = 14;
  const SKIN = S.mats.Skin.lit, LINE = S.outline.color, BG = S.background;
  /** what the camera ray at height y hits first: the colour and where it stops */
  const hit = (y: number): [string, number] => {
    const d = Math.abs(y - cy), Rs = R + t;
    if (d >= Rs) return [BG, W - 20];
    const near = cx - Math.sqrt(Rs * Rs - d * d), far = cx + Math.sqrt(Rs * Rs - d * d);
    if (!cull) return [LINE, near]; // the shell's near side is drawn and covers everything behind it
    if (d < R) return [SKIN, cx - Math.sqrt(R * R - d * d)]; // passes the culled near side, hits the body
    return [LINE, far]; // passes the body's edge, hits the far side of the shell, which faces the camera
  };
  const draw = () => {
    g.clearRect(0, 0, W, H);
    font();
    const Rs = R + t;
    // rays from the camera, each stopping where it first hits something that is drawn
    for (let y = cy - Rs - 24; y <= cy + Rs + 24; y += 9) {
      const [col, end] = hit(y);
      g.strokeStyle = col === BG ? 'rgba(138,147,163,0.25)' : col === LINE ? '#ff5aa8' : 'rgba(250,196,166,0.55)';
      g.lineWidth = 1;
      g.beginPath(); g.moveTo(camX + 14, y); g.lineTo(end, y); g.stroke();
    }
    // the body
    g.fillStyle = SKIN;
    g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
    // the shell: the half facing the camera, then the far half
    g.lineWidth = t;
    g.strokeStyle = LINE;
    g.setLineDash(cull ? [5, 6] : []);
    g.globalAlpha = cull ? 0.5 : 1;
    g.beginPath(); g.arc(cx, cy, R + t / 2, Math.PI / 2, (3 * Math.PI) / 2); g.stroke();
    g.setLineDash([]);
    g.globalAlpha = 1;
    g.beginPath(); g.arc(cx, cy, R + t / 2, -Math.PI / 2, Math.PI / 2); g.stroke();
    g.lineWidth = 1;
    g.strokeStyle = '#8a93a3';
    for (const r of [R, Rs]) { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); }
    // the shell's faces point inward (Flip): small arrows toward the centre
    for (let a = 0; a < 360; a += 30) {
      const ca = Math.cos(rad(a)), sa = Math.sin(rad(a));
      arrow(g, cx + ca * (Rs + 16), cy + sa * (Rs + 16), cx + ca * (Rs + 2), cy + sa * (Rs + 2), '#6ea8ff', 1.5);
    }
    // the camera, and the column of pixels it sees
    g.fillStyle = '#c9d1dc';
    g.beginPath(); g.moveTo(camX + 14, cy); g.lineTo(camX - 4, cy - 12); g.lineTo(camX - 4, cy + 12); g.closePath(); g.fill();
    for (let y = 14; y < H - 14; y++) {
      g.fillStyle = hit(y)[0];
      g.fillRect(stripX, y, 18, 1);
    }
    g.strokeStyle = '#8a93a3';
    g.strokeRect(stripX, 14, 18, H - 28);
    g.textAlign = 'left';
    g.fillStyle = '#c9d1dc';
    g.fillText('what the camera sees', stripX + 26, 26);
    g.fillText('body', cx - 16, cy + 4);
    g.fillStyle = '#6ea8ff';
    g.fillText('blue arrows: where the shell\'s faces point', cx + R - 40, 18);
    out.innerHTML = cull
      ? `<b>Culling on.</b> The shell's near half (dashed) faces away from the camera, so it is skipped: the camera sees the skin through it.
        A ray that just misses the body reaches the shell's far half, which faces the camera, and draws the line colour.
        So the line is a ring exactly as wide as the shell. Make the shell thicker and the line gets wider.`
      : `<b>Culling off.</b> The shell's near half is drawn too, and it covers the whole body. This is what you saw in 4.1.`;
  };
  slider(host, 'shell thickness (drawn far thicker than the real 1.5 mm)', 2, 34, 1, t, (x) => { t = x; draw(); });
  const l = document.createElement('label');
  l.className = 'wslider';
  l.innerHTML = '<span>Backface Culling: Camera</span><input type="checkbox" checked>';
  const box = l.querySelector('input')!;
  box.onchange = () => { cull = box.checked; draw(); };
  host.append(l);
  new ResizeObserver(draw).observe(c);
}

const ALL: Record<string, (h: HTMLElement) => void> = {
  lambert, hull, ramp2: (h) => ramp(h, 'two'), ramp3: (h) => ramp(h, 'band'),
};
export function mountWidgets(root: HTMLElement) {
  for (const h of root.querySelectorAll<HTMLElement>('[data-widget]')) {
    h.classList.add('widget');
    ALL[h.dataset.widget!]?.(h);
  }
}
