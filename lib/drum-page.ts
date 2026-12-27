import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Kit } from "./drum-sounds";
import { LANES, kindOf, type Lane } from "./drums";
import { FOV, light, toScreen, type Look, type Page, type Rect } from "./page";
import type { StageColors } from "./theme";

/*
 * A five-piece kit seen from the drummer's seat, slightly raised. One unit is ten centimetres.
 * x runs from the hi-hat to the ride, y is up, and z comes towards the player.
 */
const TILT = THREE.MathUtils.degToRad(43);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

type Skin = { at: THREE.Vector3; r: number; deep: number; /** Leans towards the player, then sideways, in radians. */ lean: [number, number] };
const SKINS: Partial<Record<Lane, Skin>> = {
  tom1: { at: V(-1.75, 7.5, -2.5), r: 1.5, deep: 1.9, lean: [0.36, -0.1] },
  tom2: { at: V(1.95, 7.4, -2.5), r: 1.7, deep: 2.1, lean: [0.36, 0.1] },
  tom3: { at: V(4.7, 5.9, 1.5), r: 2.05, deep: 3.7, lean: [0.06, 0.05] },
  snare: { at: V(-2.7, 6, 1.75), r: 1.85, deep: 1.35, lean: [0.05, 0] },
};
const PLATES: Partial<Record<Lane, Skin>> = {
  crash: { at: V(-5.1, 10.1, -3.1), r: 2.15, deep: 0, lean: [0.34, -0.16] },
  ride: { at: V(5.5, 9, -2.7), r: 2.6, deep: 0, lean: [0.36, 0.2] },
  hat: { at: V(-6.5, 7.9, 0.6), r: 1.8, deep: 0, lean: [0.03, 0] },
};
const KICK = { at: V(0.35, 2.9, -0.7), r: 2.8, deep: 4.2 };
/** Small labels for the ways of playing a drum that is already there. */
const CHIPS: Partial<Record<Lane, { at: THREE.Vector3 }>> = {
  rim: { at: V(-2.7, 5.55, 3.65) },
  open: { at: V(-8.45, 7.9, 0.4) },
  pedal: { at: V(-6.4, 3.6, 2.1) },
};

/** The same marks on every visit. */
export function dice(seed: number) {
  return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
}
export function painted(size: number, paint: (c: CanvasRenderingContext2D, s: number) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  paint(canvas.getContext("2d")!, size);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
/** A coated head: warm white with a rough grain, darker where it bends over the edge of the shell. */
const headSkin = () => painted(1024, (c, s) => {
  const r = dice(11);
  c.fillStyle = "#dcd7cb";
  c.fillRect(0, 0, s, s);
  for (let i = 0; i < 26000; i++) {
    c.fillStyle = r() > 0.5 ? "rgba(255,255,255,.13)" : "rgba(70,60,45,.07)";
    c.fillRect(r() * s, r() * s, 1 + r() * 2, 1 + r() * 2);
  }
  // Grey dust from the sticks, in short strokes that never quite meet in one place.
  c.lineCap = "round";
  for (let i = 0; i < 90; i++) {
    const a = r() * 7;
    const d = Math.sqrt(r()) * s * 0.17;
    const [x, y] = [s / 2 + Math.cos(a) * d, s * 0.54 + Math.sin(a) * d];
    c.strokeStyle = `rgba(80,74,66,${0.03 + r() * 0.07})`;
    c.lineWidth = 2 + r() * 4;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + (r() - 0.5) * 16, y + 8 + r() * 18);
    c.stroke();
  }
  const edge = c.createRadialGradient(s / 2, s / 2, s * 0.3, s / 2, s / 2, s / 2);
  edge.addColorStop(0, "rgba(60,48,34,0)");
  edge.addColorStop(0.72, "rgba(60,48,34,.07)");
  edge.addColorStop(0.9, "rgba(50,40,28,.2)");
  edge.addColorStop(1, "rgba(30,24,18,.62)");
  c.fillStyle = edge;
  c.fillRect(0, 0, s, s);
  // The ring laid under the skin to dampen it.
  c.strokeStyle = "rgba(70,58,42,.26)";
  c.lineWidth = 2.5;
  c.beginPath();
  c.arc(s / 2, s / 2, s * 0.425, 0, Math.PI * 2);
  c.stroke();
});
/** Bronze turned on a lathe: bands of fine rings, with the raw bell left darker. */
const bronze = () => painted(1024, (c, s) => {
  const r = dice(5);
  const base = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  for (const [at, colour] of [[0, "#9a7440"], [0.2, "#a57d45"], [0.24, "#c9a263"], [0.55, "#c39a59"], [0.8, "#d0aa6b"], [0.97, "#b98f50"], [1, "#e6c98f"]] as const) base.addColorStop(at, colour);
  c.fillStyle = base;
  c.fillRect(0, 0, s, s);
  // The blade moves in passes, so the rings come in bands.
  let band = 0;
  for (let d = s / 2, left = 0; d > 0; d -= 1.7, left--) {
    if (left <= 0) { left = 6 + r() * 16; band = (r() - 0.5) * 0.24; }
    const tone = band + (r() - 0.5) * 0.26;
    c.strokeStyle = tone > 0 ? `rgba(255,232,180,${tone})` : `rgba(66,40,12,${-tone * 1.25})`;
    c.lineWidth = 1.8;
    c.beginPath();
    c.arc(s / 2, s / 2, d, 0, Math.PI * 2);
    c.stroke();
  }
  // Patches of age, where hands have held it.
  for (let i = 0; i < 26; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * s * 0.48;
    const size = 40 + r() * 110;
    const [x, y] = [s / 2 + Math.cos(a) * d, s / 2 + Math.sin(a) * d];
    const g = c.createRadialGradient(x, y, 0, x, y, size);
    g.addColorStop(0, r() > 0.45 ? "rgba(92,52,20,.13)" : "rgba(255,226,170,.1)");
    g.addColorStop(1, "rgba(120,80,30,0)");
    c.fillStyle = g;
    c.fillRect(x - size, y - size, size * 2, size * 2);
  }
});
/** Heights for the same bronze: the dents of the hammer, and the grooves of the blade. */
const hammered = () => {
  const t = painted(1024, (c, s) => {
    const r = dice(23);
    c.fillStyle = "#808080";
    c.fillRect(0, 0, s, s);
    for (let i = 0; i < 620; i++) {
      const a = i * 2.39996;
      const d = Math.sqrt((i + 6) / 626) * s * 0.47;
      const [x, y] = [s / 2 + Math.cos(a) * d + (r() - 0.5) * 16, s / 2 + Math.sin(a) * d + (r() - 0.5) * 16];
      const size = 11 + r() * 9;
      const g = c.createRadialGradient(x, y, 0, x, y, size);
      g.addColorStop(0, `rgba(20,20,20,${0.25 + r() * 0.3})`);
      g.addColorStop(1, "rgba(128,128,128,0)");
      c.fillStyle = g;
      c.fillRect(x - size, y - size, size * 2, size * 2);
    }
    for (let d = s / 2; d > 0; d -= 4) {
      c.strokeStyle = `rgba(0,0,0,${0.05 + r() * 0.1})`;
      c.lineWidth = 1.6;
      c.beginPath();
      c.arc(s / 2, s / 2, d, 0, Math.PI * 2);
      c.stroke();
    }
  });
  t.colorSpace = THREE.NoColorSpace;
  return t;
};
/** Tells the light that the grooves run in circles, which makes the bright wedges that turn as a cymbal tips. */
function grooves() {
  const n = 256;
  const data = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const [x, y] = [(i + 0.5) / n - 0.5, (j + 0.5) / n - 0.5];
    const d = Math.hypot(x, y) || 1;
    data.set([(x / d) * 127 + 128, (y / d) * 127 + 128, 255, 255], (j * n + i) * 4);
  }
  const t = new THREE.DataTexture(data, n, n);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
/** Flamed maple under stain. It is painted pale, so that the colour of the theme can soak into it. */
const maple = () => {
  const t = painted(1024, (c, s) => {
    const r = dice(31);
    c.fillStyle = "#cfcac4";
    c.fillRect(0, 0, s, s);
    // The flame: soft bands across the grain, each leaning a little differently.
    for (let x = 0; x < s;) {
      const wide = 12 + r() * 34;
      const lean = (r() - 0.5) * 46;
      const g = c.createLinearGradient(x, 0, x + wide, 0);
      const deep = 0.12 + r() * 0.34;
      g.addColorStop(0, "rgba(30,14,8,0)");
      g.addColorStop(0.5, `rgba(30,14,8,${deep})`);
      g.addColorStop(1, "rgba(30,14,8,0)");
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(x, 0);
      c.bezierCurveTo(x + lean, s * 0.3, x - lean, s * 0.7, x, s);
      c.lineTo(x + wide, s);
      c.bezierCurveTo(x + wide - lean, s * 0.7, x + wide + lean, s * 0.3, x + wide, 0);
      c.fill();
      x += wide * 0.8;
    }
    // The grain runs round the shell.
    for (let i = 0; i < 520; i++) {
      const y = r() * s;
      const bend = (r() - 0.5) * 12;
      c.strokeStyle = r() > 0.35 ? `rgba(24,10,4,${0.05 + r() * 0.16})` : `rgba(255,245,230,${0.04 + r() * 0.12})`;
      c.lineWidth = 0.6 + r() * 1.7;
      c.beginPath();
      c.moveTo(0, y);
      c.bezierCurveTo(s * 0.33, y + bend, s * 0.66, y - bend, s, y);
      c.stroke();
    }
    // The stain is sprayed darker towards both edges.
    const burst = c.createLinearGradient(0, 0, 0, s);
    for (const [at, a] of [[0, 0.88], [0.14, 0.66], [0.36, 0.08], [0.64, 0.08], [0.86, 0.66], [1, 0.88]]) burst.addColorStop(at, `rgba(8,3,3,${a})`);
    c.fillStyle = burst;
    c.fillRect(0, 0, s, s);
  });
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.x = 2;
  return t;
};
/** White pearl: folded sheets of plastic that catch the light in different directions. */
const pearl = () => {
  const t = painted(1024, (c, s) => {
    const r = dice(71);
    c.fillStyle = "#d6d2c8";
    c.fillRect(0, 0, s, s);
    for (let i = 0; i < 620; i++) {
      const [x, y, a] = [r() * s, r() * s, r() * Math.PI];
      const [long, wide] = [40 + r() * 120, 14 + r() * 44];
      // Drawn again past the edge, so that no seam shows where the sheet meets itself.
      for (const over of [0, s, -s]) {
        c.save();
        c.translate(x + over, y);
        c.rotate(a);
        const g = c.createLinearGradient(0, -wide, 0, wide);
        const [bright, deep] = [0.2 + (i % 7) * 0.05, 0.12 + (i % 5) * 0.05];
        g.addColorStop(0, "rgba(255,255,255,0)");
        g.addColorStop(0.45, `rgba(255,254,248,${bright})`);
        g.addColorStop(0.55, `rgba(118,116,116,${deep})`);
        g.addColorStop(1, "rgba(118,116,116,0)");
        c.fillStyle = g;
        c.beginPath();
        c.ellipse(0, 0, long, wide, 0, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
    }
  });
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.x = 2;
  return t;
};
/** The rubber of a practice pad, with rings moulded into it. */
const rubber = () => painted(512, (c, s) => {
  const r = dice(83);
  c.fillStyle = "#3a3b3f";
  c.fillRect(0, 0, s, s);
  for (let i = 0; i < 9000; i++) { c.fillStyle = r() > 0.5 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.12)"; c.fillRect(r() * s, r() * s, 1 + r() * 2, 1 + r() * 2); }
  const ring = (d: number, wide: number, colour: string) => { c.strokeStyle = colour; c.lineWidth = wide; c.beginPath(); c.arc(s / 2, s / 2, d * s, 0, Math.PI * 2); c.stroke(); };
  for (const d of [0.12, 0.44]) { ring(d, 5, "rgba(0,0,0,.5)"); ring(d + 0.008, 2, "rgba(255,255,255,.16)"); }
  const edge = c.createRadialGradient(s / 2, s / 2, s * 0.4, s / 2, s / 2, s / 2);
  edge.addColorStop(0, "rgba(0,0,0,0)");
  edge.addColorStop(1, "rgba(0,0,0,.55)");
  c.fillStyle = edge;
  c.fillRect(0, 0, s, s);
});
/** A woven mesh head, which gives under the stick like a skin but makes no sound. */
const mesh = () => painted(1024, (c, s) => {
  c.fillStyle = "#d3d1ca";
  c.fillRect(0, 0, s, s);
  for (let i = 0; i < s; i += 6) {
    c.fillStyle = "rgba(70,70,74,.2)";
    c.fillRect(i, 0, 2, s);
    c.fillRect(0, i, s, 2);
  }
  const edge = c.createRadialGradient(s / 2, s / 2, s * 0.34, s / 2, s / 2, s / 2);
  edge.addColorStop(0, "rgba(40,40,44,0)");
  edge.addColorStop(0.8, "rgba(40,40,44,.16)");
  edge.addColorStop(1, "rgba(20,20,24,.6)");
  c.fillStyle = edge;
  c.fillRect(0, 0, s, s);
});
/** The printing on a drum machine. The knobs and buttons are solid, and sit on top of it. */
const PANEL = { w: 4.7, d: 2.7 };
const panel = (ground: string, band: string, ink: string, accent: string, name: string) => painted(1024, (c, s) => {
  // Drawn in the units of the panel, from its back left corner.
  c.scale(s / PANEL.w, s / PANEL.d);
  c.fillStyle = ground;
  c.fillRect(0, 0, PANEL.w, PANEL.d);
  c.fillStyle = band;
  c.fillRect(0.12, 0.12, PANEL.w - 0.24, 1.32);
  c.fillStyle = accent;
  c.fillRect(0.12, 1.5, PANEL.w - 0.24, 0.035);
  c.fillRect(0.12, 0.12, PANEL.w - 0.24, 0.03);
  c.fillStyle = ink;
  for (let i = 1; i < 11; i++) c.fillRect(0.22 + i * 0.387, 0.22, 0.008, 1.14);
  for (let i = 0; i < 11; i++) c.fillRect(0.31 + i * 0.387, 1.3, 0.21, 0.03);
  c.font = "700 0.27px Arial, sans-serif";
  c.textBaseline = "middle";
  c.fillStyle = accent;
  c.fillText(name, 0.2, 1.72);
  c.fillStyle = ink;
  for (let i = 0; i < 4; i++) c.fillRect(0.2 + i * 1.09, 2.55, 0.98, 0.02);
});

/** What each kit is made of. The studio kit takes its stain from the theme. */
type Finish = { pads: boolean; shell?: string; pearl?: boolean; head: string; metal: string };
const LOOKS: Record<Kit, Finish> = {
  studio: { pads: false, head: "#ffffff", metal: "#ffffff" },
  jazz: { pads: false, shell: "#ecc188", head: "#fffaf0", metal: "#a9a8ae" },
  brushes: { pads: false, shell: "#f6f2e8", pearl: true, head: "#f8ebd6", metal: "#cfced6" },
  machine: { pads: true, head: "#ffffff", metal: "#ffffff" },
  nine: { pads: true, head: "#ffffff", metal: "#b9babd" },
};
/** The buttons of the 808 went from red to cream, four at a time. Its pads borrow the same four colours. */
const EIGHT = ["#c93a2b", "#e07a2c", "#e4b93a", "#e9e2d0"];
const RIMS: Partial<Record<Lane, number>> = { kick: 0, snare: 1, tom1: 2, tom2: 2, tom3: 2, crash: 3, ride: 3, hat: 3 };

/** The rug that keeps a kit from walking across the stage. Pale, like the wood, to take the colour of the theme. */
export const woven = () => painted(1024, (c, s) => {
  const r = dice(47);
  c.fillStyle = "#4a4644";
  c.fillRect(0, 0, s, s);
  const frame = (inset: number, wide: number, colour: string) => {
    c.strokeStyle = colour;
    c.lineWidth = wide;
    c.strokeRect(inset, inset, s - inset * 2, s - inset * 2);
  };
  frame(34, 44, "#a39a90");
  frame(74, 5, "#e6dccb");
  frame(96, 14, "#77706a");
  frame(116, 4, "#e6dccb");
  // A row of diamonds in the border, and larger ones across the field.
  const diamond = (x: number, y: number, a: number, colour: string) => {
    c.fillStyle = colour;
    c.beginPath();
    c.moveTo(x, y - a); c.lineTo(x + a, y); c.lineTo(x, y + a); c.lineTo(x - a, y);
    c.fill();
  };
  for (let i = 0; i <= 24; i++) {
    const at = 34 + (i * (s - 68)) / 24;
    for (const [x, y] of [[at, 34], [at, s - 34], [34, at], [s - 34, at]]) diamond(x, y, 12, "#2b2726");
  }
  for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) {
    const [x, y] = [170 + i * 85.5, 170 + j * 85.5];
    diamond(x, y, 34, (i + j) % 2 ? "#5d5753" : "#3a3635");
    diamond(x, y, 17, (i + j) % 2 ? "#3a3635" : "#8a8178");
  }
  for (let y = 0; y < s; y += 3) { c.fillStyle = `rgba(0,0,0,${0.1 + r() * 0.16})`; c.fillRect(0, y, s, 1.4); }
  for (let i = 0; i < 30000; i++) { c.fillStyle = r() > 0.5 ? "rgba(255,245,230,.07)" : "rgba(0,0,0,.13)"; c.fillRect(r() * s, r() * s, 1 + r() * 3, 1.5); }
});

/** A dark photo studio. Chrome and lacquer only look like themselves when there are bright shapes to reflect. */
export function studio() {
  const room = new THREE.Scene();
  const flat = (colour: string, power: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(power), side: THREE.DoubleSide });
  room.add(new THREE.Mesh(new THREE.BoxGeometry(40, 24, 40), flat("#6a686a", 0.85)));
  const panel = (w: number, h: number, x: number, y: number, z: number, colour: string, power: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), flat(colour, power));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  panel(13, 7, -7, 11, 4, "#fff1dc", 7);
  panel(3, 17, 17, 4, 5, "#e8f0ff", 8);
  panel(2.4, 17, -18, 3, 3, "#fff4e4", 9);
  panel(15, 2.4, 3, 8, -18, "#eef3ff", 7);
  panel(5, 5, 9, 11, -5, "#ffffff", 5);
  panel(3, 10, 5, 3, 19, "#ffffff", 3.5);
  return room;
}

/** Lays a texture flat over a round shape, seen from above. */
export function flatMap(geo: THREE.BufferGeometry, r: number, w = 2 * r, d = 2 * r) {
  const { position, uv } = geo.attributes;
  for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / w + 0.5, 0.5 - position.getZ(i) / d);
  return geo;
}
/** A straight tube between two points. */
export function tube(a: THREE.Vector3, b: THREE.Vector3, r: number) {
  const way = b.clone().sub(a);
  const geo = new THREE.CylinderGeometry(r, r, way.length(), 14);
  geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), way.clone().normalize()));
  return geo.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}

type Moving = {
  lane: Lane; group: THREE.Group; rest: THREE.Euler;
  skin: THREE.MeshPhysicalMaterial; /** The two surfaces it can have, of which `skin` is the one on show. */ wood: THREE.MeshPhysicalMaterial; pad: THREE.MeshPhysicalMaterial; rim: THREE.MeshPhysicalMaterial;
  /** The colour of the surface at full light, and how much of that light it gets. */
  tone: THREE.Color; shade: number; ring: THREE.Mesh; ringMat: THREE.MeshBasicMaterial;
  glow: number; hit: number; vel: number; plate: boolean;
};

export class DrumPage implements Page {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(FOV, 1, 10, 900);
  lamp: THREE.DirectionalLight;
  lift = 0;
  shift = 0;
  ball = { scale: 1, tilt: 0 };
  used = new Set<Lane>();
  frame: Rect = { left: 0, top: 0, width: 0, height: 0 };

  private kit = new THREE.Group();
  private parts = new Map<Lane, Moving>();
  private textures: THREE.Texture[] = [];
  private shell = new THREE.MeshPhysicalMaterial({ map: this.keep(maple()), roughness: 0.5, clearcoat: 1, clearcoatRoughness: 0.05 });
  private chrome = new THREE.MeshPhysicalMaterial({ color: "#e4e4e2", metalness: 1, roughness: 0.13 });
  private brass = new THREE.MeshPhysicalMaterial({ color: "#c79a4e", metalness: 1, roughness: 0.25 });
  private felt = new THREE.MeshStandardMaterial({ color: "#6d675d", roughness: 1 });
  private rug = new THREE.MeshStandardMaterial({ map: this.keep(woven()), roughness: 1, envMapIntensity: 0.5 });
  private dark = new THREE.MeshPhysicalMaterial({ color: "#131315", roughness: 0.5, clearcoat: 0.3 });
  private stain = this.shell.map!;
  private sheet = this.keep(pearl());
  private rubber = this.keep(rubber());
  private mesh = this.keep(mesh());
  private body = new THREE.MeshPhysicalMaterial({ roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3 });
  private rack = new THREE.MeshPhysicalMaterial({ metalness: 0.85, roughness: 0.34 });
  private faces = { machine: this.keep(panel("#2b2b2d", "#1d1d1f", "#8d8a83", "#e07a2c", "808")), nine: this.keep(panel("#d8d5cb", "#c3c1b8", "#5a5a5c", "#e8662a", "909")) };
  private face = new THREE.MeshPhysicalMaterial({ map: this.faces.machine, roughness: 0.55 });
  private buttons = EIGHT.map((color) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.4, clearcoat: 0.4 }));
  private knobs = new THREE.MeshPhysicalMaterial({ roughness: 0.4 });
  /** The light over the step now sounding. */
  private light = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), new THREE.MeshBasicMaterial({ color: "#ff4a2e", toneMapped: false }));
  /** Pieces that belong to only one of the two builds. */
  private builds: { wood: THREE.Object3D[]; pads: THREE.Object3D[]; brushes: THREE.Object3D[] } = { wood: [], pads: [], brushes: [] };
  private building: "wood" | "pads" | "brushes" | null = "wood";
  private look: Kit = "studio";
  private felted = "#5e1a1f";
  private beater = new THREE.Group();
  private hatTop = new THREE.Group();
  private struck: { lane: Lane; vel: number; own: boolean }[] = [];
  private openUntil = -10;
  private head = this.keep(headSkin());
  private metal = this.keep(bronze());
  private dents = this.keep(hammered());
  private turned = this.keep(grooves());
  private tint = new THREE.Color();

  constructor(env: THREE.Texture) {
    this.lamp = light(this.scene, env);
    // The kit is taller than the other instruments, so its lamp hangs higher.
    this.lamp.position.set(-9, 26, 9);
    this.lamp.target.position.set(0, 3, 0);
    this.lamp.intensity = 1.9;
    // A large lamp close by: the shadows of the cymbals melt over the drums instead of cutting them in half.
    this.lamp.shadow.radius = 11;
    this.lamp.shadow.blurSamples = 25;
    Object.assign(this.lamp.shadow.camera, { left: -13, right: 13, top: 12, bottom: -12, near: 4, far: 48 });
    this.scene.environmentIntensity = 0.62;
    this.scene.add(this.kit);
    this.buildKick();
    for (const lane of ["tom1", "tom2", "tom3", "snare"] as const) this.buildDrum(lane, SKINS[lane]!);
    for (const lane of ["crash", "ride", "hat"] as const) this.buildPlate(lane, PLATES[lane]!);
    this.buildStands();
    this.buildPads();
    this.buildMachine();
    this.buildBrushes();
    this.building = null;
    this.setKit("studio");
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 40).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.2 }));
    floor.receiveShadow = true;
    this.scene.add(floor);
    const rug = new THREE.Mesh(new RoundedBoxGeometry(17.5, 0.12, 13, 2, 0.05), this.rug);
    flatMap(rug.geometry, 0.5, 17.5, 13);
    rug.position.set(0, 0.02, -0.6);
    rug.receiveShadow = true;
    this.scene.add(rug);
  }

  private keep<T extends THREE.Texture>(t: T) { this.textures.push(t); return t; }
  private add(geo: THREE.BufferGeometry, mat: THREE.Material, to: THREE.Object3D = this.kit) {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = m.receiveShadow = true;
    to.add(m);
    if (this.building) this.builds[this.building].push(m);
    return m;
  }

  /** Dresses the stage for a kit: its finish, or pads in place of the drums. */
  setKit(kit: Kit) {
    this.look = kit;
    const { pads, shell, pearl: sheet, head, metal } = LOOKS[kit];
    this.builds.wood.forEach((o) => { o.visible = !pads; });
    this.builds.pads.forEach((o) => { o.visible = pads; });
    this.builds.brushes.forEach((o) => { o.visible = kit === "brushes"; });
    this.shell.map = sheet ? this.sheet : this.stain;
    if (shell) this.shell.color.set(shell);
    // Stain darkens the pale wood, so it is mixed stronger than it should look.
    else this.shell.color.set(this.felted).offsetHSL(0, -0.02, 0.13);
    for (const p of this.parts.values()) {
      p.skin = pads ? p.pad : p.wood;
      p.tone.set(p.plate ? metal : head);
      if (!pads) continue;
      p.pad.map = kit === "nine" && !p.plate ? this.mesh : this.rubber;
      p.rim.color.set(kit === "nine" ? "#e8662a" : EIGHT[RIMS[p.lane]!]);
    }
    if (!pads) { this.light.visible = false; return; }
    const nine = kit === "nine";
    this.body.color.set(nine ? "#d8d5cb" : "#242427");
    this.rack.color.set(nine ? "#c9cacd" : "#8a8b92");
    this.face.map = this.faces[nine ? "nine" : "machine"];
    this.knobs.color.set(nine ? "#3a3a3d" : "#d9d4c6");
    this.buttons.forEach((b, i) => b.color.set(nine ? "#f0ede4" : EIGHT[i]));
  }
  /** The step now sounding, or -1. The machine has sixteen lights. */
  setStep(step: number) {
    this.light.visible = LOOKS[this.look].pads && step >= 0 && step < 16;
    this.light.position.x = this.stepX(step);
  }
  private stepX(i: number) { return -PANEL.w / 2 + 0.29 + i * 0.262 + Math.floor(i / 4) * 0.046; }

  /** The hoops, lugs and tension rods round a shell whose top is at y = 0. */
  private hardware(r: number, deep: number, lugs: number, to: THREE.Object3D, both = true) {
    const hoop = (y: number) => new THREE.LatheGeometry([[r + 0.02, -0.16], [r + 0.13, -0.16], [r + 0.13, 0.12], [r + 0.2, 0.17], [r + 0.12, 0.21], [r + 0.04, 0.15], [r + 0.02, -0.16]].map(([x, h]) => new THREE.Vector2(x, h + y)), 72);
    const bits: THREE.BufferGeometry[] = [hoop(0), ...(both ? [hoop(-deep)] : [])];
    for (let i = 0; i < lugs; i++) {
      const a = ((i + 0.5) / lugs) * Math.PI * 2;
      const turn = (g: THREE.BufferGeometry) => g.rotateY(-a).translate(Math.cos(a) * (r + 0.1), 0, Math.sin(a) * (r + 0.1));
      // Each lug is a rounded casting on a foot. Deep drums have a second one, upside down, for the lower head.
      for (const [from, up] of (deep > 1.6 ? [[0, 1], [-deep, -1]] : [[0, 1]]) as [number, number][]) {
        const y = (h: number) => from + h * up;
        const lug = deep > 1.6 ? 0.36 : deep - 1.1;
        bits.push(turn(new THREE.CapsuleGeometry(0.115, lug, 6, 14).translate(0.06, y(-0.68 - lug / 2), 0)));
        bits.push(turn(new RoundedBoxGeometry(0.1, lug + 0.3, 0.3, 3, 0.045).translate(-0.06, y(-0.68 - lug / 2), 0)));
        bits.push(turn(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 10).translate(0.07, y(-0.28), 0)));
        // The hoop has an ear for each rod, and the rod a square head for the key.
        bits.push(turn(new RoundedBoxGeometry(0.2, 0.09, 0.3, 3, 0.04).translate(0.08, y(0.1), 0)));
        bits.push(turn(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 16).translate(0.08, y(0.17), 0)));
        bits.push(turn(new RoundedBoxGeometry(0.1, 0.15, 0.1, 2, 0.02).translate(0.08, y(0.25), 0)));
      }
    }
    // Merging needs every piece to be described the same way.
    this.add(mergeGeometries(bits.map((g) => { const flat = g.index ? g.toNonIndexed() : g; flat.deleteAttribute("uv"); return flat; }))!, this.chrome, to);
  }

  /** The maker's plate on the front of a shell, round the hole that lets the air out. */
  private badge(r: number, y: number, to: THREE.Object3D) {
    this.add(new THREE.CylinderGeometry(0.2, 0.22, 0.05, 32).rotateX(Math.PI / 2).scale(1.25, 0.85, 1).translate(0, y, r + 0.015), this.brass, to);
    this.add(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 16).rotateX(Math.PI / 2).translate(0, y, r + 0.05), this.dark, to);
  }

  private moving(lane: Lane, group: THREE.Group, skin: THREE.MeshPhysicalMaterial, r: number, plate: boolean) {
    const ringMat = new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, toneMapped: false, opacity: 0 });
    const ring = new THREE.Mesh(new THREE.RingGeometry(r * 0.9, r * 0.96, 72).rotateX(-Math.PI / 2), ringMat);
    ring.position.y = plate ? 0.2 : 0.08;
    ring.renderOrder = 2;
    ring.visible = false;
    group.add(ring);
    const pad = new THREE.MeshPhysicalMaterial({ map: this.rubber, roughness: 0.82, envMapIntensity: 0.8 });
    const rim = new THREE.MeshPhysicalMaterial({ roughness: 0.38, clearcoat: 0.6 });
    this.parts.set(lane, { lane, group, rest: group.rotation.clone(), skin, wood: skin, pad, rim, tone: new THREE.Color("#ffffff"), shade: 1, ring, ringMat, glow: 0, hit: -10, vel: 0, plate });
  }

  private buildDrum(lane: Lane, { at, r, deep, lean }: Skin) {
    const group = new THREE.Group();
    group.position.copy(at);
    group.rotation.set(lean[0], 0, -lean[1]);
    this.kit.add(group);
    const steel = lane === "snare";
    // The snare is rolled from steel, with a bead round the middle that keeps it stiff.
    const wall = [[0, 0], [0, 0.4], [0.02, 0.44], [0.075, 0.5], [0.02, 0.56], [0, 0.6], [0, 1]].map(([out, h]) => new THREE.Vector2(r + out, (h - 1) * deep));
    this.add(steel ? new THREE.LatheGeometry(wall, 96) : new THREE.CylinderGeometry(r, r, deep, 96, 1, true).translate(0, -deep / 2, 0), steel ? this.chrome : this.shell, group);
    if (!steel) this.badge(r, -deep * 0.5, group);
    this.hardware(r, deep, lane === "tom1" ? 6 : lane === "snare" ? 10 : 8, group);
    const skin = new THREE.MeshPhysicalMaterial({ map: this.head, roughness: 0.8, envMapIntensity: 0.75 });
    this.add(flatMap(new THREE.CylinderGeometry(r, r, 0.06, 72), r), skin, group);
    this.moving(lane, group, skin, r, false);
    if (lane === "tom3") {
      for (const a of [0.6, 2.6, 4.7]) this.add(tube(V(Math.cos(a) * (r + 0.24), -deep * 0.35, Math.sin(a) * (r + 0.24)), V(Math.cos(a) * (r + 0.24), 0.2 - at.y, Math.sin(a) * (r + 0.24)), 0.09), this.chrome, group);
      for (const a of [0.6, 2.6, 4.7]) {
        const [x, z] = [Math.cos(a), Math.sin(a)];
        this.add(new RoundedBoxGeometry(0.42, 0.62, 0.42, 3, 0.09).rotateY(-a).translate(x * (r + 0.16), -deep * 0.6, z * (r + 0.16)), this.chrome, group);
        this.add(new THREE.CapsuleGeometry(0.17, 0.2, 6, 14).translate(x * (r + 0.24), 0.3 - at.y, z * (r + 0.24)), this.dark, group);
      }
    }
  }

  private buildKick() {
    // Built standing up like the others, then laid on its side with the played head towards the drummer.
    const group = new THREE.Group();
    group.position.copy(KICK.at);
    group.rotation.x = Math.PI / 2;
    this.kit.add(group);
    const { r, deep } = KICK;
    this.add(new THREE.CylinderGeometry(r, r, deep, 88, 1, true).translate(0, -deep / 2, 0), this.shell, group);
    const wood = [0, -deep].map((y) => new THREE.LatheGeometry([[-0.03, -0.3], [0.2, -0.3], [0.25, -0.24], [0.25, 0.2], [0.2, 0.26], [0.02, 0.26], [-0.03, 0.2], [-0.03, -0.3]].map(([x, h]) => new THREE.Vector2(r + x, h)), 120).translate(0, y, 0));
    this.add(mergeGeometries(wood)!, this.shell, group);
    // A pale line let into the hoop.
    const line = [0, -deep].map((y) => new THREE.TorusGeometry(r + 0.11, 0.028, 8, 120).rotateX(Math.PI / 2).translate(0, y + 0.255, 0));
    this.add(mergeGeometries(line)!, this.brass, group);
    const claws = Array.from({ length: 10 }, (_, i) => {
      const a = ((i + 0.5) / 10) * Math.PI * 2;
      const turn = (g: THREE.BufferGeometry) => g.rotateY(-a).translate(Math.cos(a) * r, 0, Math.sin(a) * r);
      const parts = [
        new RoundedBoxGeometry(0.34, 0.1, 0.3, 3, 0.045).translate(0.12, 0.31, 0),
        new RoundedBoxGeometry(0.1, 0.66, 0.3, 3, 0.045).translate(0.3, 0.02, 0),
        new THREE.CylinderGeometry(0.045, 0.045, 1.5, 10).translate(0.4, -0.55, 0),
        new RoundedBoxGeometry(0.1, 0.1, 0.44, 3, 0.045).translate(0.4, 0.22, 0),
        new THREE.CapsuleGeometry(0.13, 0.5, 6, 14).translate(0.16, -1.45, 0),
      ];
      return mergeGeometries(parts.map((g) => { const flat = turn(g.index ? g.toNonIndexed() as typeof g : g); flat.deleteAttribute("uv"); return flat; }))!;
    });
    this.add(mergeGeometries(claws)!, this.chrome, group);
    // The patch that saves the skin from the beater.
    this.add(new THREE.CylinderGeometry(0.5, 0.5, 0.02, 48).translate(0, 0.035, 0.28), new THREE.MeshStandardMaterial({ color: "#1b1a1a", roughness: 0.85 }), group);
    const skin = new THREE.MeshPhysicalMaterial({ map: this.head, roughness: 0.7, envMapIntensity: 0.75 });
    this.add(flatMap(new THREE.CylinderGeometry(r, r, 0.06, 88), r), skin, group);
    this.moving("kick", group, skin, r, false);

    // Both builds share the pedal.
    this.building = null;
    // The pedal: a plate under the foot, and a felt beater that swings into the head.
    this.add(new RoundedBoxGeometry(0.95, 0.12, 2.7, 3, 0.05).rotateX(0.16).translate(KICK.at.x, 0.5, 1.75), this.chrome);
    this.beater.position.set(KICK.at.x, 0.7, 0.3);
    this.add(tube(V(0, 0, 0), V(0, 2, 0), 0.07), this.chrome, this.beater);
    this.add(new THREE.SphereGeometry(0.36, 24, 18).scale(1, 1.15, 0.9).translate(0, 2.1, 0), new THREE.MeshStandardMaterial({ color: "#d8cfbd", roughness: 1 }), this.beater);
    this.beater.rotation.x = 0.55;
    this.kit.add(this.beater);
    this.building = "wood";
    for (const side of [-1, 1]) this.add(tube(V(KICK.at.x + side * r * 0.9, 1.7, -3.4), V(KICK.at.x + side * (r + 0.9), 0, -2.6), 0.1), this.chrome);
    // The post that both rack toms hang from.
    this.add(tube(V(0.1, 5.5, -2.9), V(0.1, 6.9, -3.2), 0.16), this.chrome);
    this.add(tube(V(-0.6, 6.6, -3), V(0.8, 6.6, -3), 0.12), this.chrome);
  }

  private plateShape(r: number, bell: number) {
    // From the hole in the middle: the bell, the long slope, and the thin edge.
    const line = [[0.08, 0.34], [bell * 0.5, 0.33], [bell * 0.85, 0.24], [bell, 0.15], [bell * 1.12, 0.13], [r * 0.6, 0.07], [r * 0.9, 0.005], [r - 0.02, -0.03], [r, -0.045], [r - 0.02, -0.06], [r * 0.9, -0.035], [r * 0.6, 0.03], [bell, 0.1]];
    return flatMap(new THREE.LatheGeometry(line.map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 96), r);
  }
  private buildPlate(lane: Lane, { at, r, lean }: Skin) {
    const group = new THREE.Group();
    group.position.copy(at);
    group.rotation.set(lean[0], 0, -lean[1]);
    this.kit.add(group);
    const skin = new THREE.MeshPhysicalMaterial({
      map: this.metal, metalness: 1, roughness: lane === "ride" ? 0.42 : 0.38, envMapIntensity: 1.35, side: THREE.DoubleSide,
      bumpMap: this.dents, bumpScale: 0.8, anisotropy: 0.7, anisotropyMap: this.turned,
    });
    const bell = lane === "ride" ? 0.62 : 0.5;
    const body = lane === "hat" ? this.hatTop : group;
    if (lane === "hat") {
      group.add(this.hatTop);
      this.add(this.plateShape(r, bell).scale(1, -1, 1).translate(0, -0.14, 0), skin, group);
    }
    this.add(this.plateShape(r, bell), skin, body);
    // Felt and a wing nut hold it on the stand.
    this.add(new THREE.CylinderGeometry(0.17, 0.2, 0.14, 28).translate(0, 0.4, 0), this.felt, body);
    this.add(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 24).translate(0, 0.5, 0), this.chrome, body);
    this.add(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 12).translate(0, 0.62, 0), this.chrome, body);
    this.add(new THREE.CylinderGeometry(0.085, 0.1, 0.16, 16).translate(0, 0.6, 0), this.chrome, body);
    if (lane !== "hat") for (const side of [-1, 1]) this.add(new THREE.CapsuleGeometry(0.055, 0.16, 6, 12).rotateZ(-side * 0.95).translate(side * 0.17, 0.68, 0), this.chrome, body);
    this.moving(lane, group, skin, r, true);
  }

  private buildStands() {
    const pipes: THREE.BufferGeometry[] = [];
    const feet: THREE.BufferGeometry[] = [];
    const collar = (x: number, y: number, z: number, r = 0.2) => {
      pipes.push(new THREE.CylinderGeometry(r, r, 0.34, 24).translate(x, y, z));
      // The screw that holds the height.
      pipes.push(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 10).rotateX(Math.PI / 2).translate(x, y, z + r + 0.1), new THREE.CylinderGeometry(0.13, 0.13, 0.06, 6).rotateX(Math.PI / 2).translate(x, y, z + r + 0.26));
    };
    const tripod = (x: number, z: number, high: number) => {
      collar(x, high, z);
      collar(x, 0.62, z, 0.17);
      for (const a of [0.5, 2.6, 4.7]) {
        const out = (d: number, y: number, side = 0) => V(x + Math.cos(a) * d - Math.sin(a) * side, y, z + Math.sin(a) * d + Math.cos(a) * side);
        // Two flat bars for each leg, and a strut back to the post.
        for (const side of [-0.09, 0.09]) pipes.push(tube(out(0.16, high, side), out(1.75, 0.16, side), 0.045));
        pipes.push(tube(out(0.12, 0.62), out(1, high * 0.5), 0.045));
        feet.push(new THREE.CapsuleGeometry(0.12, 0.2, 6, 12).rotateX(Math.PI / 2).rotateY(Math.PI / 2 - a).translate(x + Math.cos(a) * 1.8, 0.16, z + Math.sin(a) * 1.8));
      }
    };
    const { crash, ride, hat } = PLATES as Record<"crash" | "ride" | "hat", Skin>;
    // The stands lean out, and an arm brings each cymbal in over the drums.
    for (const [plate, x, z] of [[crash, -6, -4.4], [ride, 6.9, -4]] as const) {
      const top = plate.at.clone().add(V(0, -0.1, 0));
      pipes.push(tube(V(x, 0.3, z), V(x, 4.3, z), 0.15), tube(V(x, 4.2, z), V(x, 7.4, z), 0.105), tube(V(x, 7.3, z), top, 0.075));
      collar(x, 4.3, z);
      pipes.push(new THREE.CylinderGeometry(0.24, 0.24, 0.3, 24).rotateZ(Math.PI / 2).translate(x, 7.3, z), new THREE.SphereGeometry(0.16, 20, 14).translate(top.x, top.y, top.z));
      tripod(x, z, 2);
    }
    pipes.push(tube(V(hat.at.x, 0.3, hat.at.z), V(hat.at.x, hat.at.y - 0.3, hat.at.z), 0.13), tube(V(hat.at.x, hat.at.y - 0.4, hat.at.z), V(hat.at.x, hat.at.y + 1.7, hat.at.z), 0.05));
    tripod(hat.at.x, hat.at.z, 1.6);
    const snare = SKINS.snare!.at;
    pipes.push(tube(V(snare.x, 1, snare.z), V(snare.x, snare.y - 1.7, snare.z), 0.12));
    tripod(snare.x, snare.z, 1.8);
    for (const a of [0.4, 2.5, 4.6]) pipes.push(tube(V(snare.x, 4, snare.z), V(snare.x + Math.cos(a) * 1.8, snare.y - 1.4, snare.z + Math.sin(a) * 1.8), 0.075));
    collar(hat.at.x, 4.6, hat.at.z);
    const plain = (list: THREE.BufferGeometry[]) => mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g)))!;
    this.add(plain(pipes), this.chrome);
    this.add(plain(feet), this.dark);
    this.building = null;
    this.add(new RoundedBoxGeometry(0.9, 0.12, 2.3, 3, 0.05).rotateX(0.18).translate(hat.at.x + 0.1, 0.5, 2.4), this.chrome);
  }

  /** Pads where the drums would be, clamped to a rack of steel tube. */
  private buildPads() {
    this.building = "pads";
    const lathe = (line: [number, number][], turns = 96) => new THREE.LatheGeometry(line.map(([x, y]) => new THREE.Vector2(x, y)), turns);
    for (const lane of ["tom1", "tom2", "tom3", "snare", "kick"] as const) {
      const { r } = SKINS[lane] ?? KICK;
      const { group, pad, rim } = this.parts.get(lane)!;
      const deep = lane === "kick" ? 0.9 : lane === "snare" ? 0.85 : 0.65;
      this.add(lathe([[0.3, -deep], [r * 0.82, -deep], [r + 0.04, -deep + 0.18], [r + 0.14, -deep + 0.34], [r + 0.14, -0.12], [r + 0.02, -0.06]]), this.body, group);
      this.add(lathe([[r + 0.01, -0.14], [r + 0.17, -0.14], [r + 0.21, -0.08], [r + 0.21, 0.06], [r + 0.16, 0.13], [r + 0.06, 0.13], [r + 0.01, 0.07], [r + 0.01, -0.14]]), rim, group);
      this.add(flatMap(new THREE.CylinderGeometry(r + 0.02, r + 0.02, 0.08, 96), r + 0.02), pad, group);
    }
    for (const lane of ["crash", "ride", "hat"] as const) {
      const { r } = PLATES[lane]!;
      const { group, pad, rim } = this.parts.get(lane)!;
      const to = lane === "hat" ? this.hatTop : group;
      const bell = lane === "ride" ? 0.62 : 0.5;
      this.add(flatMap(lathe([[r - 0.03, -0.12], [r, -0.07], [r - 0.03, -0.01], [r * 0.6, 0.09], [bell, 0.14], [bell * 0.86, 0.25], [bell * 0.5, 0.33], [0.02, 0.34]]), r), pad, to);
      this.add(lathe([[0.1, 0], [r * 0.6, 0], [r - 0.03, -0.12]]), this.body, to);
      // A strip of colour round the edge, where the cymbal is grabbed to stop it.
      this.add(new THREE.TorusGeometry(r - 0.02, 0.045, 10, 120).rotateX(Math.PI / 2).translate(0, -0.06, 0), rim, to);
      this.add(new THREE.CylinderGeometry(0.13, 0.15, 0.2, 24).translate(0, 0.42, 0), this.dark, to);
    }
    const bars: THREE.BufferGeometry[] = [];
    const clamps: THREE.BufferGeometry[] = [];
    const bar = (a: THREE.Vector3, b: THREE.Vector3, r = 0.15) => bars.push(tube(a, b, r));
    const clamp = (x: number, y: number, z: number) => clamps.push(new RoundedBoxGeometry(0.46, 0.46, 0.46, 3, 0.09).translate(x, y, z));
    const [left, right, back, top] = [-5.7, 6.1, -3.6, 6];
    for (const x of [left, right]) {
      bar(V(x, 0.2, back), V(x, 8, back));
      // An arm towards the player, on a second leg.
      bar(V(x, 5, back), V(x, 5, 1.6));
      bar(V(x, 0.2, 1.4), V(x, 5, 1.4));
      for (const z of [back, 1.4]) clamp(x, 5, z);
      for (const z of [back, 1.4]) clamps.push(new THREE.CapsuleGeometry(0.2, 0.2, 6, 14).translate(x, 0.26, z));
      clamp(x, top, back);
    }
    bar(V(left, top, back), V(right, top, back));
    const under = (lane: Lane, down: number) => { const { at } = (SKINS[lane] ?? PLATES[lane])!; return V(at.x, at.y - down, at.z); };
    for (const lane of ["tom1", "tom2"] as const) { const end = under(lane, 0.7); bar(V(end.x, top, back), end, 0.1); clamp(end.x, top, back); }
    bar(V(left, 5, 1.2), under("snare", 0.8), 0.1);
    bar(V(right, 5, 1.2), under("tom3", 0.6), 0.1);
    bar(V(left, 5, 0.6), under("hat", 0.1), 0.09);
    clamp(left, 5, 0.6);
    bar(V(left, 7.9, back), under("crash", 0.05), 0.09);
    bar(V(right, 7.9, back), under("ride", 0.05), 0.09);
    // The kick stands on its own feet.
    for (const side of [-1, 1]) bar(V(KICK.at.x + side * 1.6, 1.2, KICK.at.z - 0.8), V(KICK.at.x + side * 2.3, 0.2, KICK.at.z - 1.9), 0.13);
    bar(V(0.1, top, back), V(0.1, 8.6, -5.7), 0.13);
    clamp(0.1, top, back);
    const plain = (list: THREE.BufferGeometry[]) => mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g)))!;
    this.add(plain(bars), this.rack);
    this.add(plain(clamps), this.dark);
  }

  /** The machine the pads are plugged into. Its lights follow the beat. */
  private buildMachine() {
    this.building = "pads";
    const { w, d } = PANEL;
    const group = new THREE.Group();
    group.position.set(0.1, 8.95, -5.75);
    group.scale.setScalar(0.92);
    group.rotation.x = 0.62;
    this.kit.add(group);
    this.add(new RoundedBoxGeometry(w + 0.16, 0.5, d + 0.16, 4, 0.1).translate(0, -0.26, 0), this.body, group);
    this.add(flatMap(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(0, 0.0, 0), 1, w, d), this.face, group);
    const knobs: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 11; i++) for (const z of i % 3 === 1 ? [0.42, 0.78, 1.12] : [0.42, 0.85]) knobs.push(new THREE.CylinderGeometry(0.095, 0.115, 0.15, 20).translate(-w / 2 + 0.415 + i * 0.387, 0.08, -d / 2 + z));
    this.add(mergeGeometries(knobs)!, this.knobs, group);
    const lamps: THREE.BufferGeometry[] = [];
    for (let four = 0; four < 4; four++) {
      const keys = [0, 1, 2, 3].map((i) => new RoundedBoxGeometry(0.205, 0.12, 0.42, 3, 0.03).translate(this.stepX(four * 4 + i), 0.05, d / 2 - 0.42));
      this.add(mergeGeometries(keys)!, this.buttons[four], group);
      for (let i = 0; i < 4; i++) lamps.push(new THREE.SphereGeometry(0.035, 10, 8).translate(this.stepX(four * 4 + i), 0.02, d / 2 - 0.74));
    }
    this.add(mergeGeometries(lamps)!, this.dark, group);
    this.light.position.set(0, 0.03, d / 2 - 0.74);
    this.light.visible = false;
    group.add(this.light);
  }

  /** A pair of brushes, laid down across the floor tom. */
  private buildBrushes() {
    this.building = "brushes";
    const tom = this.parts.get("tom3")!.group;
    for (const [z, turn] of [[-1.02, 0.1], [-1.3, -0.06]]) {
      const brush = new THREE.Group();
      brush.position.set(0.1, 0.17, z);
      brush.rotation.y = turn;
      tom.add(brush);
      this.add(new THREE.CapsuleGeometry(0.085, 1.15, 8, 16).rotateZ(Math.PI / 2).translate(0.75, 0, 0), this.dark, brush);
      this.add(new THREE.CylinderGeometry(0.07, 0.07, 0.16, 16).rotateZ(Math.PI / 2).translate(0.06, 0, 0), this.chrome, brush);
      const wires = Array.from({ length: 26 }, (_, i) => { const a = (i / 25 - 0.5) * 0.62; return tube(V(0, 0, 0), V(-1.25 * Math.cos(a), -0.05 + (i % 3) * 0.015, 1.25 * Math.sin(a)), 0.009); });
      this.add(mergeGeometries(wires)!, this.chrome, brush);
    }
  }

  // Playing ---------------------------------------------------------------

  setTheme(c: StageColors) { 
    this.felted = c.felt;
    this.setKit(this.look);
    this.rug.color.set(c.felt).lerp(new THREE.Color("#7d7a78"), 0.72);
  }
  strike() { /* Drums have no pitch. They are moved by hit(). */ }
  hit(lane: Lane, vel: number, own: boolean) { this.struck.push({ lane, vel, own }); }

  /** Points round the edge of a drum, in the scene. */
  private rim(lane: Lane) {
    const part = this.parts.get(lane)!;
    const r = (SKINS[lane] ?? PLATES[lane] ?? KICK).r;
    const now = part.group.rotation.clone();
    part.group.rotation.copy(part.rest);
    part.group.updateMatrixWorld();
    const points = Array.from({ length: 24 }, (_, i) => part.group.localToWorld(V(Math.cos((i / 12) * Math.PI) * r, 0, Math.sin((i / 12) * Math.PI) * r)));
    part.group.rotation.copy(now);
    return points;
  }

  layout(w: number, h: number): Rect[] {
    const frame = this.frame.width > 0 && this.frame.height > 0 ? this.frame : { left: 0, top: h * 0.3, width: w, height: h * 0.7 };
    const cam = this.camera;
    const middle = V(0, 5.4, 0);
    const place = (units: number) => {
      const dist = units / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)));
      cam.aspect = w / h;
      cam.position.set(middle.x, middle.y + Math.sin(TILT) * dist, middle.z + Math.cos(TILT) * dist);
      cam.lookAt(middle);
      cam.clearViewOffset();
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
    };
    const at = (p: THREE.Vector3) => toScreen(cam, w, h, p.clone());
    const box = (points: THREE.Vector3[]) => {
      const on = points.map(at);
      const [l, r] = [Math.min(...on.map((p) => p.x)), Math.max(...on.map((p) => p.x))];
      const [t, b] = [Math.min(...on.map((p) => p.y)), Math.max(...on.map((p) => p.y))];
      return { left: l, top: t, width: r - l, height: b - t };
    };
    // Everything that has to stay in view. The feet of the stands may run off the bottom.
    const edges = [...this.parts.keys()].flatMap((lane) => this.rim(lane)).concat(CHIPS.open!.at.clone().add(V(-0.7, 0, 0)));
    place(14);
    const first = box(edges);
    place(14 * Math.max(first.width / frame.width, first.height / frame.height));
    const now = box(edges);
    this.shift = frame.left + (frame.width - now.width) / 2 - now.left;
    this.lift = now.top - (frame.top + (frame.height - now.height) / 2);

    const chip = { width: Math.max(40, Math.min(66, now.width * 0.1)), height: Math.max(24, Math.min(32, now.width * 0.055)) };
    return LANES.map((lane) => {
      const small = CHIPS[lane];
      let r: Rect;
      if (small) {
        const p = at(small.at);
        r = { left: p.x - chip.width / 2, top: p.y - chip.height / 2, ...chip };
      } else r = box(this.rim(lane));
      return { ...r, left: r.left + this.shift, top: r.top - this.lift };
    });
  }

  tick(now: number, ease: number, look: Look) {
    for (const { lane, vel, own } of this.struck) {
      const body = lane === "rim" ? "snare" : lane === "open" || lane === "pedal" ? "hat" : lane;
      const part = this.parts.get(body)!;
      part.hit = now;
      part.vel = vel;
      // What the player hits shines brighter than what the app plays.
      part.glow = own ? 1 : 0.45 + vel * 0.25;
      if (lane === "open") this.openUntil = now + 0.5;
      if (lane === "hat" || lane === "pedal") this.openUntil = -10;
    }
    this.struck = [];
    const colors = { home: look.home, signature: look.signature, plain: look.plain };
    for (const p of this.parts.values()) {
      const t = now - p.hit;
      const on = [...this.used].some((l) => l === p.lane || (p.lane === "snare" && l === "rim") || (p.lane === "hat" && (l === "open" || l === "pedal")));
      this.tint.copy(colors[kindOf(p.lane)]);
      const flash = t < 1.4 ? Math.exp(-t * 7) * p.glow : 0;
      p.skin.emissive.lerp(this.tint, ease * 2 > 1 ? 1 : ease * 2);
      p.skin.emissiveIntensity = flash * (p.plate ? 0.85 : 0.75);
      // Drums the beat leaves out step into the background.
      const rest = p.plate ? (on ? 1 : 0.8) : on ? 1 : 0.68;
      p.shade += (rest - p.shade) * ease;
      p.skin.color.copy(p.tone).multiplyScalar(p.shade);
      p.ring.visible = t < 0.5;
      if (p.ring.visible) {
        p.ringMat.color.copy(this.tint);
        p.ringMat.opacity = (1 - t / 0.5) * p.glow;
        p.ring.scale.setScalar(0.35 + 0.68 * (1 - (1 - t / 0.5) ** 3));
      }
      if (p.plate && p.lane !== "hat") {
        // A cymbal rocks on its stand and settles, tipping first where it was struck.
        const swing = t < 3 ? Math.exp(-t * 1.9) * Math.sin(t * 13) * 0.13 * p.vel : 0;
        p.group.rotation.set(p.rest.x + swing, p.rest.y, p.rest.z + swing * 0.4 * (p.lane === "crash" ? -1 : 1));
      } else if (!p.plate && p.lane !== "kick") {
        const dip = t < 0.4 ? Math.exp(-t * 18) * Math.sin(t * 60) * 0.018 * p.vel : 0;
        p.group.rotation.x = p.rest.x + dip;
      }
    }
    const gap = now < this.openUntil ? 0.42 : 0.06;
    this.hatTop.position.y += (gap - this.hatTop.position.y) * Math.min(1, ease * 2.4);
    const hat = this.parts.get("hat")!;
    const shake = now - hat.hit;
    this.hatTop.rotation.x = shake < 1 ? Math.exp(-shake * 9) * Math.sin(shake * 44) * 0.05 : 0;
    const kick = now - this.parts.get("kick")!.hit;
    // Into the head at once, then an easy swing back.
    this.beater.rotation.x = kick < 0.05 ? 0.55 - (kick / 0.05) * 0.85 : -0.3 + 0.85 * (1 - Math.exp(-(kick - 0.05) * 14));
  }

  dispose() {
    this.textures.forEach((t) => t.dispose());
    this.scene.environment?.dispose();
    this.scene.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
  }
}
