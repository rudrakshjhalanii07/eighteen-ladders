/*
 * A sleeve for every record, painted when it is first seen. Light is built up from soft gradients, as on a photograph,
 * and everything gets the grain and the sheen of a printed cover at the end.
 */
type C = CanvasRenderingContext2D;
type Paint = (c: C, r: () => number) => void;
const SIZE = 240;
const TAU = Math.PI * 2;

const random = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const seedOf = (id: string) => [...id].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 2147483629, 7) + 1;

/** From top to bottom. */
const wash = (c: C, stops: [number, string][], y0 = 0, y1 = 1, x = 0, w = 1) => {
  const g = c.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([at, colour]) => g.addColorStop(at, colour));
  c.fillStyle = g;
  c.fillRect(x, y0, w, y1 - y0);
};
/** A light with no edge. The colour is given as r, g, b. */
const glow = (c: C, x: number, y: number, r: number, rgb: string, a = 1, core = 0) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  if (core) g.addColorStop(core, `rgba(${rgb},${a})`);
  g.addColorStop(core + (1 - core) * 0.45, `rgba(${rgb},${a * 0.32})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
};
/** A light far out of focus: a flat disc with a slightly brighter rim. */
const bokeh = (c: C, x: number, y: number, r: number, rgb: string, a: number) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a * 0.7})`);
  g.addColorStop(0.86, `rgba(${rgb},${a})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
};
const add = (c: C, draw: () => void) => { c.save(); c.globalCompositeOperation = "lighter"; draw(); c.restore(); };
const shape = (c: C, points: [number, number][], fill: string) => { c.fillStyle = fill; c.beginPath(); points.forEach(([x, y]) => c.lineTo(x, y)); c.fill(); };
const line = (c: C, points: [number, number][], stroke: string, width: number) => { c.strokeStyle = stroke; c.lineWidth = width; c.beginPath(); points.forEach(([x, y]) => c.lineTo(x, y)); c.stroke(); };

const COVERS: Record<string, Paint> = {
  "night-bus": (c, r) => {
    wash(c, [[0, "#070b18"], [0.55, "#16203a"], [0.62, "#0b101d"], [1, "#04060c"]]);
    add(c, () => { for (let i = 0; i < 26; i++) bokeh(c, r(), 0.1 + r() * 0.42, 0.03 + r() * 0.06, ["255,176,84", "255,92,60", "120,170,255", "255,226,170"][i % 4], 0.16 + r() * 0.3); });
    // The bus goes by with its windows lit.
    wash(c, [[0, "#7c1d18"], [0.5, "#a62a20"], [1, "#4a0f0d"]], 0.3, 0.68, -0.1, 0.92);
    for (let i = 0; i < 6; i++) wash(c, [[0, "#fff0c2"], [0.6, "#f5c26a"], [1, "#a9692b"]], 0.36, 0.5, -0.06 + i * 0.145, 0.125);
    c.fillStyle = "rgba(40,18,10,.75)";
    for (const [x, h] of [[0.02, 0.07], [0.12, 0.08], [0.31, 0.07], [0.6, 0.08]]) { c.beginPath(); c.arc(x, 0.5 - h, 0.022, 0, TAU); c.fill(); c.fillRect(x - 0.032, 0.5 - h + 0.022, 0.064, h - 0.022); }
    c.fillStyle = "#08080a";
    for (const x of [0.1, 0.64]) { c.beginPath(); c.arc(x, 0.68, 0.062, 0, TAU); c.fill(); }
    add(c, () => { glow(c, 0.83, 0.6, 0.24, "255,238,200", 0.95); for (let i = 0; i < 90; i++) { const y = 0.74 + r() * 0.26; const lamp = i % 4 === 0; glow(c, lamp ? 0.82 + (r() - 0.5) * 0.08 : (Math.floor(r() * 6) + 0.4) * 0.145 + (r() - 0.5) * 0.06, y, 0.02 + r() * 0.05, lamp ? "255,230,190" : "245,160,70", (lamp ? 0.4 : 0.26) * (1.04 - y) * 3.6); } });
  },
  lantern: (c) => {
    wash(c, [[0, "#160608"], [1, "#34100c"]]);
    const lamp = (x: number, y: number, s: number, a: number) => {
      add(c, () => glow(c, x, y, s * 2.5, "255,96,32", 0.42 * a));
      line(c, [[x, 0], [x, y - s]], `rgba(10,4,4,${a})`, 0.006);
      c.save();
      c.globalAlpha = a;
      c.beginPath(); c.ellipse(x, y, s, s * 0.84, 0, 0, TAU); c.clip();
      const g = c.createRadialGradient(x, y + s * 0.2, 0, x, y, s);
      [[0, "#fff3bf"], [0.3, "#ffc04f"], [0.7, "#e8561c"], [1, "#8c1c0c"]].forEach(([at, colour]) => g.addColorStop(at as number, colour as string));
      c.fillStyle = g; c.fillRect(x - s, y - s, s * 2, s * 2);
      // Bamboo hoops under the paper.
      c.strokeStyle = "rgba(90,18,6,.42)"; c.lineWidth = s * 0.02;
      for (let i = -5; i <= 5; i++) { const yy = i / 6; c.beginPath(); c.ellipse(x, y + yy * s * 0.84, s * Math.sqrt(1 - yy * yy), s * 0.09, 0, 0, Math.PI); c.stroke(); }
      c.restore();
      c.fillStyle = `rgba(16,6,5,${a})`;
      for (const side of [-1, 1]) c.fillRect(x - s * 0.36, y + side * s * 0.84 - s * 0.06, s * 0.72, s * 0.12);
    };
    lamp(0.84, 0.24, 0.1, 0.65); lamp(0.12, 0.34, 0.12, 0.75); lamp(0.8, 0.72, 0.15, 0.9); lamp(0.44, 0.5, 0.29, 1);
  },
  "low-tide": (c, r) => {
    wash(c, [[0, "#26365c"], [0.55, "#c0708a"], [0.88, "#ffb884"], [1, "#ffdba4"]], 0, 0.52);
    wash(c, [[0, "#c98d86"], [0.2, "#5a5576"], [1, "#151a30"]], 0.52, 1);
    add(c, () => { glow(c, 0.62, 0.48, 0.42, "255,190,110", 0.75); glow(c, 0.62, 0.48, 0.07, "255,250,225", 1, 0.6); });
    c.fillStyle = "#3b3a5c"; c.beginPath(); c.moveTo(0, 0.52); c.quadraticCurveTo(0.12, 0.43, 0.3, 0.52); c.fill();
    // Wet sand holds the sky in long flat pools.
    for (let i = 0; i < 60; i++) { const t = r() ** 1.4; const y = 0.54 + t * 0.46; const w = (0.06 + r() * 0.3) * (0.4 + t); c.fillStyle = r() < 0.5 ? `rgba(255,186,140,${0.34 * (1 - t)})` : `rgba(18,18,40,${0.3 * (0.3 + t)})`; c.beginPath(); c.ellipse(0.62 + (r() - 0.5) * 1.2, y, w, 0.003 + t * 0.012, 0, 0, TAU); c.fill(); }
    add(c, () => { for (let i = 0; i < 18; i++) { c.fillStyle = `rgba(255,214,150,${0.5 - i * 0.025})`; c.fillRect(0.62 - 0.02 - r() * 0.05, 0.53 + i * 0.022, 0.05 + r() * 0.07, 0.007); } });
  },
  pavement: (c, r) => {
    wash(c, [[0, "#0b0e14"], [1, "#1b2029"]]);
    for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "160,176,200"},${r() * 0.16})`; c.fillRect(r(), r(), 0.004 + r() * 0.008, 0.003 + r() * 0.005); }
    // A crossing seen from the kerb, with the signs of the shops lying in the water.
    for (let i = 0; i < 6; i++) { const [a, b] = [(i - 3) * 0.13 + 0.5, (i - 3) * 0.36 + 0.56]; shape(c, [[a, 0.3], [a + 0.07, 0.3], [b + 0.2, 1], [b, 1]], "rgba(198,206,216,.62)"); }
    add(c, () => { for (const [x, rgb] of [[0.16, "255,42,120"], [0.42, "50,190,255"], [0.72, "255,140,40"], [0.92, "120,70,255"]] as const) for (let i = 0; i < 26; i++) { const y = i / 26; glow(c, x + (r() - 0.5) * 0.08, y, 0.07 + r() * 0.09, rgb, 0.24 * (1 - y * 0.6)); } });
    c.strokeStyle = "rgba(220,235,255,.4)";
    for (let i = 0; i < 9; i++) { const [x, y, s] = [r(), 0.4 + r() * 0.6, 0.03 + r() * 0.04]; for (const k of [1, 0.55]) { c.lineWidth = 0.004; c.beginPath(); c.ellipse(x, y, s * k, s * k * 0.45, 0, 0, TAU); c.stroke(); } }
  },
  "mirror-room": (c, r) => {
    wash(c, [[0, "#12091f"], [1, "#2c0f33"]]);
    add(c, () => { for (let i = 0; i < 46; i++) { const a = r() * TAU; const d = 0.3 + r() * 0.6; c.save(); c.translate(0.5 + Math.cos(a) * d, 0.48 + Math.sin(a) * d); c.rotate(a); c.fillStyle = `rgba(${["255,150,210", "150,190,255", "255,225,180"][i % 3]},${0.14 + r() * 0.3})`; c.fillRect(-0.022, -0.011, 0.044, 0.022); c.restore(); } });
    line(c, [[0.5, 0], [0.5, 0.16]], "#8c8794", 0.01);
    const R = 0.33;
    c.fillStyle = "#17131c"; c.beginPath(); c.arc(0.5, 0.48, R, 0, TAU); c.fill();
    const rows = 17;
    for (let i = 0; i < rows; i++) {
      const lat = ((i + 0.5) / rows - 0.5) * Math.PI;
      const n = Math.max(3, Math.round(Math.cos(lat) * 17));
      for (let k = 0; k < n; k++) {
        const lon = ((k + 0.5) / n - 0.5) * Math.PI;
        const [nx, ny, nz] = [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)];
        const lit = Math.max(0, -nx * 0.5 - ny * 0.62 + nz * 0.6);
        // Each tile points at some other part of the room.
        const v = Math.min(1, 0.1 + lit ** 2 * 0.62 + (r() < 0.16 ? 0.55 * lit + 0.1 : 0) + r() * 0.13);
        c.fillStyle = `rgb(${Math.round(255 * v)},${Math.round((225 + 20 * nx) * v)},${Math.round((235 - 30 * nx) * v + 12)})`;
        const [w, h] = [(R * Math.PI * Math.cos(lat)) / n * Math.cos(lon), (R * Math.PI) / rows * Math.cos(lat)];
        c.fillRect(0.5 + nx * R - w * 0.45, 0.48 + ny * R - h * 0.44, w * 0.9, h * 0.88);
      }
    }
    add(c, () => { glow(c, 0.38, 0.32, 0.2, "255,244,250", 0.75); line(c, [[0.24, 0.32], [0.52, 0.32]], "rgba(255,255,255,.6)", 0.005); line(c, [[0.38, 0.18], [0.38, 0.46]], "rgba(255,255,255,.6)", 0.005); });
  },
  pylon: (c) => {
    wash(c, [[0, "#5f6d74"], [0.6, "#c1c6bf"], [1, "#6d7672"]]);
    glow(c, 0.7, 0.55, 0.5, "255,246,222", 0.6);
    const tower = (x: number, base: number, s: number, ink: string) => {
      const w = Math.max(0.0035, s * 0.016);
      const at = (t: number) => s * (0.17 * (1 - t) ** 1.7 + 0.022);
      const steps = 9;
      for (let i = 0; i < steps; i++) { const [a, b] = [i / steps, (i + 1) / steps]; const [ya, yb] = [base - a * s, base - b * s]; line(c, [[x - at(a), ya], [x - at(b), yb], [x + at(a), ya]], ink, w); line(c, [[x + at(a), ya], [x + at(b), yb], [x - at(a), ya]], ink, w); }
      for (const [t, r] of [[0.64, 0.25], [0.78, 0.2], [0.92, 0.15]]) { const y = base - t * s; line(c, [[x, y - s * 0.05], [x - r * s, y], [x + r * s, y], [x, y - s * 0.05]], ink, w); for (const side of [-1, 1]) line(c, [[x + side * r * s, y], [x + side * r * s, y + s * 0.045]], ink, w); }
    };
    tower(0.79, 0.76, 0.3, "rgba(82,94,98,.55)"); tower(0.64, 0.82, 0.48, "rgba(56,66,70,.75)");
    c.strokeStyle = "rgba(24,30,33,.75)"; c.lineWidth = 0.004;
    for (const [t, r] of [[0.64, 0.25], [0.78, 0.2], [0.92, 0.15]]) for (const side of [-1, 1]) { const [x, y] = [0.33 + side * r * 0.95, 1.02 - (t - 0.045) * 0.95]; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + 0.64) / 2, y + 0.14, 0.64 + side * r * 0.48, 0.82 - (t - 0.045) * 0.48); c.stroke(); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - 0.3, y + 0.1, x - 0.6, y - 0.12); c.stroke(); }
    tower(0.33, 1.02, 0.95, "#161b1e");
    wash(c, [[0, "rgba(190,196,188,0)"], [1, "rgba(44,52,50,.9)"]], 0.76, 1);
  },
  switchyard: (c, r) => {
    wash(c, [[0, "#0a0f18"], [0.44, "#2a3140"], [0.46, "#0e1116"], [1, "#16181c"]]);
    for (let i = 0; i < 1500; i++) { const t = r(); c.fillStyle = `rgba(${r() < 0.6 ? "0,0,0" : "150,140,130"},${0.24 * t})`; c.fillRect(r(), 0.46 + t * 0.54, 0.004 + t * 0.012, 0.003 + t * 0.007); }
    for (const [foot, bend] of [[0.2, 0], [0.78, 0.0]]) {
      for (let i = 0; i < 15; i++) { const t = (i / 15) ** 2.2; const [y, x] = [0.47 + t * 0.55, 0.5 + (foot - 0.5) * t + bend]; const w = 0.012 + t * 0.29; c.fillStyle = "#070809"; c.fillRect(x - w * 0.72, y, w * 1.44, 0.004 + t * 0.03); }
      for (const side of [-1, 1]) { const x = foot + side * 0.13; shape(c, [[0.4985, 0.46], [0.5015, 0.46], [x + 0.015, 1], [x - 0.015, 1]], "#7f8a98"); shape(c, [[0.499, 0.46], [0.5005, 0.46], [x + 0.004, 1], [x - 0.006, 1]], "#e4edf8"); }
    }
    line(c, [[0.8, 0.12], [0.8, 0.6]], "#050608", 0.022);
    c.fillStyle = "#050608"; c.fillRect(0.735, 0.08, 0.13, 0.27);
    add(c, () => { glow(c, 0.8, 0.15, 0.4, "255,40,24", 0.75); glow(c, 0.8, 0.15, 0.05, "255,205,180", 1, 0.55); glow(c, 0.5, 0.46, 0.16, "255,214,150", 0.85); for (let i = 0; i < 9; i++) glow(c, r() * 0.7, 0.4 + r() * 0.05, 0.04, "255,200,130", 0.7); });
  },
  "corner-shop": (c, r) => {
    wash(c, [[0, "#0d1322"], [0.8, "#1a2033"], [1, "#0a0c13"]]);
    for (let y = 0; y < 15; y++) for (let x = 0; x < 11; x++) { c.fillStyle = `rgba(${96 + r() * 40},${52 + r() * 18},44,.36)`; c.fillRect(x * 0.1 - (y % 2) * 0.05, y * 0.05, 0.094, 0.044); }
    wash(c, [[0, "#fff2c8"], [1, "#e9a54c"]], 0.36, 0.8, 0.1, 0.8);
    // Shelves full of packets behind the glass.
    for (let row = 0; row < 4; row++) { for (let x = 0.12; x < 0.62; ) { const w = 0.018 + r() * 0.026; const h = 0.05 + r() * 0.035; c.fillStyle = ["#c33a2c", "#2f7d59", "#e8c13d", "#2c62a8", "#f2ede0", "#d8762a"][Math.floor(r() * 6)]; c.fillRect(x, 0.47 + row * 0.1 - h, w, h); x += w + 0.004; } c.fillStyle = "#7c5226"; c.fillRect(0.11, 0.47 + row * 0.1, 0.54, 0.009); }
    c.fillStyle = "#1c1a1c"; for (const x of [0.09, 0.37, 0.65, 0.88]) c.fillRect(x, 0.34, 0.018, 0.48); c.fillRect(0.09, 0.78, 0.81, 0.04);
    c.fillStyle = "rgba(20,14,12,.88)"; c.beginPath(); c.arc(0.77, 0.52, 0.032, 0, TAU); c.fill(); c.beginPath(); c.moveTo(0.72, 0.8); c.lineTo(0.73, 0.59); c.quadraticCurveTo(0.77, 0.53, 0.81, 0.59); c.lineTo(0.82, 0.8); c.fill();
    for (let i = 0; i < 10; i++) shape(c, [[0.08 + i * 0.084, 0.24], [0.08 + (i + 1) * 0.084, 0.24], [0.05 + (i + 1) * 0.09, 0.37], [0.05 + i * 0.09, 0.37]], i % 2 ? "#e9e2d0" : "#1f7a56");
    wash(c, [[0, "rgba(0,0,0,.05)"], [1, "rgba(0,0,0,.45)"]], 0.24, 0.37, 0.04, 0.92);
    add(c, () => { glow(c, 0.5, 0.6, 0.6, "255,176,84", 0.3); wash(c, [[0, "rgba(255,180,90,.6)"], [1, "rgba(255,150,60,0)"]], 0.83, 1, 0.12, 0.76); });
  },
  "loose-change": (c, r) => {
    wash(c, [[0, "#3a2416"], [1, "#1c100a"]]);
    for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "190,120,70"},.09)`; c.fillRect(0, r(), 1, 0.003 + r() * 0.007); }
    for (let i = 0; i < 15; i++) {
      const [x, y, s] = [((i * 0.382 + r() * 0.1) % 1), (i / 15) * 0.95 + 0.04, 0.13 + r() * 0.06];
      const [dark, mid, bright] = [["#5b3413", "#b9752f", "#ffd79a"], ["#4c4f55", "#a5a9b0", "#ffffff"], ["#6a4d0d", "#d0a23a", "#fff0b0"]][i % 3];
      c.fillStyle = "rgba(0,0,0,.5)"; c.beginPath(); c.arc(x + 0.014, y + 0.02, s * 1.02, 0, TAU); c.fill();
      const g = c.createConicGradient(r() * 0.5 + 0.4, x, y);
      [[0, mid], [0.12, bright], [0.25, mid], [0.42, dark], [0.6, mid], [0.68, bright], [0.8, mid], [0.92, dark], [1, mid]].forEach(([at, colour]) => g.addColorStop(at as number, colour as string));
      c.fillStyle = g; c.beginPath(); c.arc(x, y, s, 0, TAU); c.fill();
      c.strokeStyle = dark; c.lineWidth = 0.006; c.beginPath(); c.arc(x, y, s * 0.85, 0, TAU); c.stroke();
      c.strokeStyle = bright; c.lineWidth = 0.003; c.beginPath(); c.arc(x, y, s * 0.87, 2.6, 5.2); c.stroke();
      // A head in low relief: shadow first, then the lit side.
      for (const [dx, tone] of [[0.006, dark], [0, mid]] as const) { c.fillStyle = tone; c.beginPath(); c.ellipse(x + dx, y - s * 0.16 + dx, s * 0.27, s * 0.34, -0.15, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x + dx, y + s * 0.5 + dx, s * 0.44, s * 0.24, 0, Math.PI, TAU); c.fill(); }
    }
  },
  rooftop: (c, r) => {
    wash(c, [[0, "#2b2450"], [0.4, "#a8476a"], [0.68, "#ff8a4c"], [0.8, "#ffd08a"], [1, "#ffd08a"]]);
    add(c, () => glow(c, 0.3, 0.7, 0.4, "255,214,130", 0.8));
    for (const [base, ink, tall] of [[0.6, "rgba(120,56,84,.7)", 0.2], [0.7, "rgba(66,34,62,.92)", 0.24]] as const) for (let x = -0.02; x < 1; ) { const w = 0.06 + r() * 0.1; const y = base - r() * tall; c.fillStyle = ink; c.fillRect(x, y, w, 1 - y); if (ink.startsWith("rgba(66")) for (let i = 0; i < 10; i++) if (r() < 0.6) { c.fillStyle = "rgba(255,204,120,.85)"; c.fillRect(x + 0.008 + r() * (w - 0.02), y + 0.02 + r() * 0.2, 0.009, 0.013); } x += w; }
    c.fillStyle = "#140d18"; c.fillRect(0, 0.83, 1, 0.17);
    // The water tank that stands on every old roof.
    c.fillRect(0.61, 0.42, 0.24, 0.24); shape(c, [[0.59, 0.425], [0.73, 0.32], [0.87, 0.425]], "#140d18");
    for (const x of [0.63, 0.73, 0.83]) line(c, [[x, 0.64], [x + (x - 0.73) * 0.3, 0.85]], "#140d18", 0.016);
    line(c, [[0.63, 0.68], [0.85, 0.82]], "#140d18", 0.007); line(c, [[0.83, 0.68], [0.61, 0.82]], "#140d18", 0.007);
    wash(c, [[0, "rgba(255,150,90,.5)"], [1, "rgba(255,130,80,.2)"]], 0.43, 0.66, 0.61, 0.02);
    line(c, [[0.14, 0.84], [0.14, 0.56]], "#140d18", 0.008); for (const y of [0.58, 0.62, 0.66]) line(c, [[0.07, y], [0.21, y]], "#140d18", 0.006);
  },
  "signal-loss": (c, r) => {
    wash(c, [[0, "#02090a"], [1, "#04100f"]]);
    for (let i = 0; i < 120; i++) { const y = i / 120; const tear = Math.abs(y - 0.55) < 0.07 || Math.abs(y - 0.24) < 0.03; const shift = tear ? (r() - 0.3) * 0.4 : Math.sin(y * 21) * 0.012; const a = 0.25 + r() * 0.5; [["255,50,80", -0.016], ["40,255,190", 0], ["50,110,255", 0.016]].forEach(([rgb, off]) => add(c, () => { const half = Math.sqrt(Math.max(0, 0.1 - (y - 0.5) ** 2)); if (half) { const x = 0.5 + shift + (off as number); const g = c.createLinearGradient(x - half, 0, x + half, 0); g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(0.15, `rgba(${rgb},${a})`); g.addColorStop(0.55, `rgba(${rgb},${a * 0.35})`); g.addColorStop(1, `rgba(${rgb},${a * 0.8})`); c.fillStyle = g; c.fillRect(x - half, y, half * 2, 0.0052); } })); }
    for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(190,255,235,${r() * 0.4})`; c.fillRect(r(), 0.52 + r() * 0.07, 0.01 + r() * 0.05, 0.004); }
    c.fillStyle = "rgba(0,0,0,.42)"; for (let i = 0; i < 80; i++) c.fillRect(0, i / 80, 1, 0.005);
  },
  undertow: (c, r) => {
    wash(c, [[0, "#8fe0e0"], [0.16, "#2590a8"], [0.5, "#0a4364"], [1, "#021324"]]);
    add(c, () => { for (let i = 0; i < 10; i++) { const x = 0.2 + r() * 0.5; const g = c.createLinearGradient(0, 0, 0, 0.9); g.addColorStop(0, "rgba(190,255,250,.17)"); g.addColorStop(1, "rgba(120,220,255,0)"); c.fillStyle = g; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 0.05, 0); c.lineTo(x + (x - 0.35) * 1.3 + 0.18, 0.95); c.lineTo(x + (x - 0.35) * 1.3, 0.95); c.fill(); } });
    // The underside of a breaking wave.
    for (let i = 0; i < 9; i++) { const y = 0.13 + i * 0.022; c.strokeStyle = i % 2 ? "rgba(235,255,252,.5)" : "rgba(20,110,140,.5)"; c.lineWidth = 0.004 + r() * 0.016; c.beginPath(); for (let x = -0.05; x <= 1.06; x += 0.03) c.lineTo(x, y + Math.sin(x * 7 + i * 0.7) * 0.03 + Math.sin(x * 19 + i) * 0.011); c.stroke(); }
    for (let i = 0; i < 150; i++) { const t = r(); c.fillStyle = `rgba(225,255,252,${(1 - t) * 0.6})`; c.beginPath(); c.arc(0.25 + r() * 0.6, 0.2 + t * 0.5, 0.002 + r() * 0.007, 0, TAU); c.fill(); }
    c.fillStyle = "rgba(1,14,26,.88)"; c.save(); c.translate(0.56, 0.6); c.rotate(0.5); c.beginPath(); c.ellipse(0, 0, 0.03, 0.1, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(0.004, -0.13, 0.027, 0, TAU); c.fill(); c.restore();
    for (const p of [[[0.6, 0.53], [0.7, 0.47], [0.72, 0.38]], [[0.57, 0.55], [0.47, 0.5], [0.4, 0.55]], [[0.53, 0.68], [0.45, 0.76], [0.47, 0.86]], [[0.51, 0.68], [0.4, 0.71], [0.33, 0.79]]] as [number, number][][]) { c.lineCap = "round"; line(c, p, "rgba(1,14,26,.88)", 0.022); }
  },
  static: (c, r) => {
    wash(c, [[0, "#141416"], [1, "#060607"]]);
    c.save();
    c.beginPath(); c.moveTo(0.1, 0.17); c.quadraticCurveTo(0.5, 0.11, 0.9, 0.17); c.quadraticCurveTo(0.95, 0.5, 0.9, 0.83); c.quadraticCurveTo(0.5, 0.89, 0.1, 0.83); c.quadraticCurveTo(0.05, 0.5, 0.1, 0.17); c.clip();
    for (let y = 0.1; y < 0.9; y += 0.0085) for (let x = 0.05; x < 0.95; x += 0.0085) { const band = 0.6 + 0.4 * Math.sin(y * 9 + 1); const v = Math.round(r() ** 1.7 * 255 * band); c.fillStyle = `rgb(${v * 0.93},${v * 0.97},${v})`; c.fillRect(x, y, r() < 0.3 ? 0.018 : 0.0085, 0.0075); }
    const g = c.createRadialGradient(0.5, 0.5, 0.2, 0.5, 0.5, 0.56); g.addColorStop(0, "rgba(150,190,255,.16)"); g.addColorStop(1, "rgba(0,0,0,.85)"); c.fillStyle = g; c.fillRect(0, 0, 1, 1);
    c.restore();
  },
};

/** A song of the player's own comes as a plain record, with a label in a colour of its own. */
const vinyl = (id: string): Paint => (c) => {
  wash(c, [[0, "#2a2a2d"], [1, "#151517"]]);
  c.fillStyle = "#0a0a0b"; c.beginPath(); c.arc(0.5, 0.5, 0.47, 0, TAU); c.fill();
  c.lineWidth = 0.002;
  for (let i = 0; i < 46; i++) { c.strokeStyle = `rgba(255,255,255,${i % 9 ? 0.05 : 0.13})`; c.beginPath(); c.arc(0.5, 0.5, 0.19 + i * 0.0059, 0, TAU); c.stroke(); }
  const g = c.createConicGradient(-0.9, 0.5, 0.5);
  for (const [at, a] of [[0, 0], [0.07, 0.34], [0.14, 0], [0.5, 0], [0.57, 0.26], [0.64, 0], [1, 0]]) g.addColorStop(at, `rgba(235,240,255,${a})`);
  c.fillStyle = g; c.beginPath(); c.arc(0.5, 0.5, 0.465, 0, TAU); c.fill();
  c.fillStyle = `hsl(${seedOf(id) % 360} 55% 52%)`; c.beginPath(); c.arc(0.5, 0.5, 0.165, 0, TAU); c.fill();
  c.strokeStyle = "rgba(0,0,0,.35)"; c.lineWidth = 0.004; c.beginPath(); c.arc(0.5, 0.5, 0.145, 0, TAU); c.stroke();
  c.fillStyle = "#0c0c0d"; c.beginPath(); c.arc(0.5, 0.5, 0.017, 0, TAU); c.fill();
};

const DONE = new Map<string, HTMLCanvasElement>();
export function sleeve(id: string) {
  const old = DONE.get(id);
  if (old) return old;
  const el = document.createElement("canvas");
  el.width = el.height = SIZE;
  const c = el.getContext("2d")!;
  const r = random(seedOf(id));
  c.scale(SIZE, SIZE);
  c.save();
  (COVERS[id] ?? vinyl(id))(c, r);
  c.restore();
  // Print grain, a darker border, and light falling on the card from the top left.
  for (let i = 0; i < 5200; i++) { c.fillStyle = r() < 0.5 ? "rgba(0,0,0,.07)" : "rgba(255,255,255,.055)"; c.fillRect(r(), r(), 0.006, 0.006); }
  const edge = c.createRadialGradient(0.5, 0.5, 0.42, 0.5, 0.5, 0.76);
  edge.addColorStop(0, "rgba(0,0,0,0)"); edge.addColorStop(1, "rgba(0,0,0,.4)");
  c.fillStyle = edge; c.fillRect(0, 0, 1, 1);
  const sheen = c.createLinearGradient(0, 0, 0.8, 1);
  sheen.addColorStop(0, "rgba(255,255,255,.15)"); sheen.addColorStop(0.35, "rgba(255,255,255,.02)"); sheen.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = sheen; c.fillRect(0, 0, 1, 1);
  DONE.set(id, el);
  return el;
}
