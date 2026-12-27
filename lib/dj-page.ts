import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { DECKS, type Band, type DeckId } from "./dj";
import { BEAT_LOOPS, BODY, JOG, LONG, MIXER, PARTS, VIEWS, partOf, solidOf, type Part, type View } from "./dj-console";
import { engine } from "./dj-engine";
import { dj, isSecret } from "./dj-machine";
import { dice, painted } from "./drum-page";
import { light, toScreen, type Look, type Page, type Rect, type Shape } from "./page";
import type { StageColors } from "./theme";

/*
 * A two-channel controller seen from where the DJ stands: matte black plastic, rubber pads, turned metal round the buttons.
 * One unit is two centimetres. x runs from left to right, y is up, and z comes towards the player.
 */
const TILT = THREE.MathUtils.degToRad(58);
/** A longer lens than the eye, but short enough that the near edge comes forward. */
const LENS = 20;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const PIXELS = 4096;

/** The printing on the panel: thin and small, as silk screen on plastic is. */
const print = () => painted(PIXELS, (c, s) => {
  c.fillStyle = "#17191d";
  c.fillRect(0, 0, s, s);
  c.scale(s / BODY.w, s / BODY.d);
  c.translate(BODY.w / 2, BODY.d / 2);
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineCap = "butt";
  const word = (text: string, x: number, z: number, size = 0.23, alpha = 0.78, align: CanvasTextAlign = "center") => {
    c.fillStyle = `rgba(232,232,228,${alpha})`;
    c.font = `600 ${size < 0.3 ? size * 1.22 : size}px "Helvetica Neue", Arial, sans-serif`;
    c.textAlign = align;
    c.fillText(text, x, z);
  };
  const line = (x1: number, z1: number, x2: number, z2: number, width = 0.022, alpha = 0.6) => {
    c.strokeStyle = `rgba(232,232,228,${alpha})`;
    c.lineWidth = width;
    c.beginPath(); c.moveTo(x1, z1); c.lineTo(x2, z2); c.stroke();
  };
  // The shell is made of three plates. A seam is a dark gap with light on its far edge.
  for (const x of [-MIXER, MIXER]) {
    c.fillStyle = "#050506"; c.fillRect(x - 0.03, -7, 0.06, 14);
    c.fillStyle = "rgba(255,255,255,.12)"; c.fillRect(x + 0.03, -7, 0.018, 14);
  }
  const ruler = (x: number, z: number, long: number, across: boolean, steps: number) => {
    for (let i = 0; i <= steps; i++) {
      const at = (i / steps - 0.5) * 2 * long;
      const major = i === steps / 2 || i === 0 || i === steps;
      const [near, far] = [0.24, major ? 0.5 : 0.4];
      for (const side of [-1, 1]) if (across) line(x + at, z + side * near, x + at, z + side * far, 0.022, major ? 0.8 : 0.45); else line(x + side * near, z + at, x + side * far, z + at, 0.022, major ? 0.8 : 0.45);
    }
  };
  for (const deck of DECKS) {
    const at = (k: string) => partOf(`${deck}-${k}`);
    const side = deck === 1 ? -1 : 1;
    word("LOOP", at("loop").x, at("loop").z + 0.7, 0.19);
    word("SYNC", at("sync").x, at("sync").z + 0.7, 0.19);
    word("CUE", at("cue").x, at("cue").z + 0.93, 0.19);
    word("PLAY/PAUSE", at("play").x, at("play").z + 0.93, 0.17);
    word("HOT CUE", at("pad0").x - 0.6, 1.84, 0.18, 0.7, "left");
    word("BEAT LOOP", at("beat0").x - 0.6, 5.5, 0.18, 0.7, "left");
    const tempo = at("tempo");
    word("TEMPO", tempo.x, tempo.z + LONG.tempo + 0.62, 0.19);
    word("−", tempo.x - 0.5, tempo.z - LONG.tempo - 0.3, 0.3);
    word("+", tempo.x - 0.5, tempo.z + LONG.tempo + 0.3, 0.3);
    ruler(tempo.x, tempo.z, LONG.tempo, false, 16);
    for (const [k, name] of [["high", "HI"], ["mid", "MID"], ["low", "LOW"], ["filter", "FILTER"]] as const) {
      const p = at(k);
      word(name, p.x + side * 0.82, p.z + 0.06, 0.2, 0.85, side < 0 ? "right" : "left");
      // An arc from off to full, broken at the ends, with a mark for the middle.
      for (let i = 0; i <= 10; i++) {
        const a = ((-135 + i * 27 - 90) * Math.PI) / 180;
        const [r1, r2] = [0.56, i % 5 ? 0.63 : 0.68];
        line(p.x + Math.cos(a) * r1, p.z + Math.sin(a) * r1, p.x + Math.cos(a) * r2, p.z + Math.sin(a) * r2, 0.024, i % 5 ? 0.5 : 0.9);
      }
    }
    word("ECHO", at("echo").x, at("echo").z + 0.62, 0.19);
    word(`${deck}`, at("fader").x + side * 1.1, at("fader").z, 0.62, 0.9);
    ruler(at("fader").x, at("fader").z, LONG.fader, false, 10);
  }
  ruler(0, 5.5, LONG.cross, true, 8);
  word("1", -LONG.cross - 0.85, 5.5, 0.26);
  word("2", LONG.cross + 0.85, 5.5, 0.26);
  // The name of the app, small enough to stay clear of the knobs on both sides.
  word("EIGHTEEN LADDERS", 0, -5.8, 0.14, 0.8);
});

/** The line round a set of points, as a rubber band would lie. */
function hull(points: { x: number; y: number }[]) {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  const half = (from: typeof points) => {
    const out: typeof points = [];
    for (const p of from) {
      for (let a = out.at(-2), b = out.at(-1); a && b && (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x) <= 0; a = out.at(-2), b = out.at(-1)) out.pop();
      out.push(p);
    }
    return out.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.reverse())];
}
/** Points round a level circle, or round a rectangle with soft corners. */
function around(p: Part, y: number, w: number, d: number, round: boolean) {
  const soft = 0.1;
  return Array.from({ length: round ? 72 : 24 }, (_, i, all = round ? 72 : 24) => {
    const a = ((i + 0.5) / all) * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    return round ? V(p.x + (c * w) / 2, y, p.z + (s * d) / 2) : V(p.x + Math.sign(c) * (w / 2 - soft) + c * soft, y, p.z + Math.sign(s) * (d / 2 - soft) + s * soft);
  });
}

/** Fine sparks of moulded plastic, for the roughness and the relief. */
const grain = () => {
  const t = painted(512, (c, s) => {
    const r = dice(29);
    const all = c.createImageData(s, s);
    for (let i = 0; i < all.data.length; i += 4) { const v = 118 + r() * 137; all.data.set([v, v, v, 255], i); }
    c.putImageData(all, 0, 0);
  });
  t.colorSpace = THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

/** The middle of a platter: a flat black plate with a small lit display, whose ring has one gap so that you see it turn. */
const centre = () => painted(1024, (c, s) => {
  const h = s / 2;
  const u = h / JOG.inner;
  c.fillStyle = "#171719";
  c.fillRect(0, 0, s, s);
  c.strokeStyle = "rgba(0,0,0,.75)";
  c.lineWidth = 0.035 * u;
  for (const r of [1.32, 2.3]) { c.beginPath(); c.arc(h, h, r * u, 0, 7); c.stroke(); }
  c.fillStyle = "#08080a";
  c.beginPath(); c.arc(h, h, 1.22 * u, 0, 7); c.fill();
});
const display = () => painted(1024, (c, s) => {
  const h = s / 2;
  const u = h / 1.22;
  c.clearRect(0, 0, s, s);
  c.strokeStyle = "#fff";
  // Fine ticks, bright over most of the round and faint over the rest.
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * Math.PI * 2 - Math.PI / 2;
    c.globalAlpha = i < 4 || i > 116 ? 1 : 0.3;
    c.lineWidth = (i < 4 || i > 116 ? 0.05 : 0.022) * u;
    c.beginPath(); c.moveTo(h + Math.cos(a) * 1.0 * u, h + Math.sin(a) * 1.0 * u); c.lineTo(h + Math.cos(a) * 1.14 * u, h + Math.sin(a) * 1.14 * u); c.stroke();
  }
  c.globalAlpha = 0.85;
  c.lineWidth = 0.05 * u;
  c.beginPath(); c.arc(h, h, 0.88 * u, 0, 7); c.stroke();
  c.fillStyle = "#fff";
  c.globalAlpha = 0.75;
  const bar = (x: number, y: number, w: number, d: number) => c.fillRect(h + x * u, h + y * u, w * u, d * u);
  bar(-0.24, -0.4, 0.07, 0.8);
  bar(0.17, -0.4, 0.07, 0.8);
  for (const y of [-0.28, -0.1, 0.08, 0.26]) bar(-0.24, y, 0.48, 0.055);
});

/** The rim of a platter: a sloping wall with an oval hollow for every fingertip. */
function rim() {
  const { r, inner } = JOG;
  const wall: [number, number][] = [[inner - 0.08, 0.88], [inner, 0.95], [inner + 0.07, 0.95], [inner + 0.13, 0.91]];
  const slope = 26;
  for (let i = 1; i <= slope; i++) { const t = i / slope; wall.push([inner + 0.13 + (r - inner - 0.13) * Math.sin((t * Math.PI) / 2) ** 0.85, 0.91 - 0.7 * t ** 1.25]); }
  wall.push([r, 0.1], [r - 0.06, 0.02]);
  const COUNT = 24;
  const around = COUNT * 20;
  const geo = new THREE.LatheGeometry(wall.reverse().map(([x, y]) => new THREE.Vector2(x, y)), around);
  const at = geo.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
    const radius = Math.hypot(x, z);
    const turn = ((Math.atan2(x, z) / (Math.PI * 2)) * COUNT + COUNT) % 1;
    // Half way between two hollows the lathe joins up, so the join lies on smooth ground.
    const u = (turn - 0.5) / 0.37;
    const v = (y - 0.52) / 0.3;
    const deep = Math.max(0, 1 - u * u - v * v);
    if (!deep) continue;
    const cut = 0.17 * Math.sqrt(deep) * Math.min(1, deep * 3);
    at.setXYZ(i, x * (1 - (cut * 0.8) / radius), y - cut * 0.55, z * (1 - (cut * 0.8) / radius));
  }
  geo.computeVertexNormals();
  return geo;
}

/** A turned knob: a wide foot, a waist, and a slim head with flutes for the fingers. */
function knob() {
  const body = new THREE.LatheGeometry([[0, 0.98], [0.2, 0.98], [0.245, 0.95], [0.26, 0.9], [0.285, 0.34], [0.33, 0.22], [0.44, 0.12], [0.465, 0.07], [0.465, 0]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 48);
  const flutes = Array.from({ length: 18 }, (_, i) => new THREE.CapsuleGeometry(0.026, 0.46, 3, 6).translate(0, 0.62, 0.272).rotateX(0).rotateY(((i + 0.5) / 18) * Math.PI * 2));
  return mergeGeometries([body.toNonIndexed(), ...flutes.map((f) => f.toNonIndexed())].map((g) => { g.deleteAttribute("uv"); return g; }))!;
}
/** A fader cap: a saddle, high at both ends and low where the finger rests. */
function cap(long: number) {
  const s = new THREE.Shape();
  const [a, b] = [0.36, 0.27];
  s.moveTo(-a, 0.12); s.lineTo(-b, 0.72); s.quadraticCurveTo(-b + 0.02, 0.78, -b + 0.08, 0.77);
  s.quadraticCurveTo(0, 0.6, b - 0.08, 0.77); s.quadraticCurveTo(b - 0.02, 0.78, b, 0.72); s.lineTo(a, 0.12); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: long, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 16 });
  // The profile faces the direction of travel.
  return g.translate(0, 0, -long / 2).rotateY(Math.PI / 2);
}

type Knob = { id: string; group: THREE.Group; at: number };
type Glow = "home" | "plain" | "white";
type Lamp = { id: string; mat: THREE.MeshPhysicalMaterial; glow: number; colour: Glow; /** How bright it is while it waits. */ rest: number };

export class DjPage implements Page {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(LENS, 1, 5, 400);
  lamp: THREE.DirectionalLight;
  lift = 0;
  shift = 0;
  ball = { scale: 1, tilt: 0 };
  frame: Rect = { left: 0, top: 0, width: 0, height: 0 };
  view: View = "all";

  private textures: THREE.Texture[] = [];
  private grain = this.keep(grain());
  private skin = this.repeat(14, 8);
  private shell = this.plastic("#1b1b1d", 0.62);
  private panel: THREE.MeshPhysicalMaterial;
  private black = this.plastic("#0a0a0b", 0.5);
  private rubber = new THREE.MeshPhysicalMaterial({ color: "#161618", roughness: 0.72, bumpMap: this.skin, bumpScale: 0.25, sheen: 0.25, sheenRoughness: 0.6 });
  private wheel = new THREE.MeshPhysicalMaterial({ color: "#19191b", roughness: 0.4, clearcoat: 0.22, clearcoatRoughness: 0.45 });
  private stem = new THREE.MeshPhysicalMaterial({ color: "#121214", roughness: 0.46, clearcoat: 0.15 });
  private gloss = new THREE.MeshPhysicalMaterial({ color: "#070708", roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08 });
  private steel = new THREE.MeshPhysicalMaterial({ color: "#b9bbc0", metalness: 1, roughness: 0.24 });
  private white = new THREE.MeshPhysicalMaterial({ color: "#f4f3ee", roughness: 0.45, emissive: "#f4f3ee", emissiveIntensity: 0.18 });
  private dark = new THREE.MeshBasicMaterial({ color: "#020203" });
  private jogs: Record<DeckId, { group: THREE.Group; screen: THREE.MeshBasicMaterial; glow: number }>;
  private knobs: Knob[] = [];
  private caps: { id: string; mesh: THREE.Object3D }[] = [];
  private lamps: Lamp[] = [];
  private meters: { deck: DeckId; bars: THREE.Mesh[]; level: number }[] = [];
  private leds = ["#3fd76a", "#ffb02e", "#ff4a35"].map((color) => new THREE.MeshBasicMaterial({ color, toneMapped: false }));
  private off = new THREE.MeshPhysicalMaterial({ color: "#26282a", roughness: 0.4 });
  private tint = new THREE.Color();
  private hot = new THREE.Color();

  constructor(env: THREE.Texture) {
    this.lamp = light(this.scene, env);
    this.lamp.color.set("#fbfaff");
    this.lamp.position.set(-11, 22, -9);
    this.lamp.target.position.set(0, 0, 0);
    this.lamp.intensity = 3.1;
    this.lamp.shadow.radius = 5;
    // Flat inlays and low collars would otherwise throw a row of teeth on the panel beside them.
    this.lamp.shadow.bias = -0.0022;
    Object.assign(this.lamp.shadow.camera, { left: -16, right: 16, top: 12, bottom: -12, near: 4, far: 48 });
    this.scene.environmentIntensity = 1.05;
    // A soft light from the player's side, so that the front and the near edge of the platters keep their shape.
    const fill = new THREE.DirectionalLight("#e9f0ff", 1.5);
    fill.position.set(7, 7, 18);
    this.scene.add(fill);

    const { w, d, h } = BODY;
    this.add(new RoundedBoxGeometry(w, h, d, 6, 0.3).translate(0, -h / 2, 0), this.shell);
    const rough = this.repeat(20, 11);
    this.panel = new THREE.MeshPhysicalMaterial({ map: this.keep(print()), roughness: 0.62, bumpMap: rough, bumpScale: 0.3, roughnessMap: rough });
    this.add(new THREE.PlaneGeometry(w - 0.56, d - 0.56).rotateX(-Math.PI / 2).translate(0, 0.004, 0), this.panel);
    // The printing was laid out for the whole top. The plate leaves out the round edge.
    const map = this.panel.map!;
    map.repeat.set(1 - 0.56 / w, 1 - 0.56 / d);
    map.offset.set(0.28 / w, 0.28 / d);
    // The seams run down the front as well, and there are two sockets for headphones.
    for (const x of [-MIXER, MIXER]) this.add(new THREE.BoxGeometry(0.05, h - 0.5, 0.02).translate(x, -h / 2, d / 2), this.dark);
    for (const [x, r] of [[-4.6, 0.26], [-5.5, 0.17]] as const) {
      this.add(new THREE.TorusGeometry(r, 0.05, 12, 36).translate(x, -h / 2, d / 2), this.steel);
      this.add(new THREE.CircleGeometry(r, 30).translate(x, -h / 2, d / 2 + 0.012), this.dark);
    }
    const slot = (x: number, z: number, sw: number, sd: number) => {
      this.add(new RoundedBoxGeometry(sw + 0.16, 0.03, sd + 0.16, 2, 0.014).translate(x, 0.008, z), this.black);
      this.add(new THREE.PlaneGeometry(sw, sd).rotateX(-Math.PI / 2).translate(x, 0.026, z), this.dark);
    };
    this.jogs = { 1: this.buildJog(1), 2: this.buildJog(2) };
    const [knobShape, long, wide] = [knob(), cap(0.74), cap(0.62)];
    for (const p of PARTS) {
      if (p.kind === "tempo") slot(p.x, p.z, 0.1, LONG.tempo * 2 + 0.3);
      if (p.kind === "fader") slot(p.x, p.z, 0.1, LONG.fader * 2 + 0.3);
      if (p.kind === "cross") slot(p.x, p.z, LONG.cross * 2 + 0.3, 0.1);
      this.build(p, knobShape, p.kind === "fader" ? long : wide);
    }
    for (const deck of DECKS) {
      const bars = Array.from({ length: 12 }, (_, i) => {
        const m = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.05, 0.13, 1, 0.02).translate(deck === 1 ? -0.2 : 0.2, 0.02, 0 - i * 0.3), this.off);
        this.scene.add(m);
        return m;
      });
      this.meters.push({ deck, bars, level: 0 });
    }
    const table = new THREE.Mesh(new THREE.PlaneGeometry(90, 60).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.45 }));
    table.position.y = -h - 0.05;
    table.receiveShadow = true;
    this.scene.add(table);
  }

  private keep<T extends THREE.Texture>(t: T) { this.textures.push(t); return t; }
  private repeat(x: number, y: number) { const t = this.keep(this.grain.clone()); t.repeat.set(x, y); return t; }
  private plastic(color: string, roughness: number) { return new THREE.MeshPhysicalMaterial({ color, roughness, bumpMap: this.skin, bumpScale: 0.2 }); }
  private add(geo: THREE.BufferGeometry, mat: THREE.Material, to: THREE.Object3D = this.scene) {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = m.receiveShadow = true;
    to.add(m);
    return m;
  }

  private buildJog(deck: DeckId) {
    const p = partOf(`${deck}-jog`);
    const base = new THREE.Group();
    base.position.set(p.x, 0, p.z);
    this.scene.add(base);
    // The platter floats over a dark gap in the panel.
    this.add(new THREE.RingGeometry(JOG.r - 0.2, JOG.r + 0.1, 128).rotateX(-Math.PI / 2).translate(0, 0.012, 0), this.dark, base);
    this.add(new THREE.TorusGeometry(JOG.r + 0.1, 0.035, 8, 140).rotateX(Math.PI / 2).translate(0, 0.01, 0), this.black, base);
    const group = new THREE.Group();
    base.add(group);
    this.add(rim(), this.wheel, group);
    const plate = new THREE.MeshPhysicalMaterial({ map: this.keep(centre()), roughness: 0.42, clearcoat: 0.2, clearcoatRoughness: 0.4 });
    this.add(new THREE.CircleGeometry(JOG.inner - 0.05, 120).rotateX(-Math.PI / 2).translate(0, 0.9, 0), plate, group);
    this.add(new THREE.TorusGeometry(1.27, 0.035, 10, 120).rotateX(Math.PI / 2).translate(0, 0.905, 0), this.steel, group);
    const screen = new THREE.MeshBasicMaterial({ map: this.keep(display()), transparent: true, toneMapped: false });
    group.add(new THREE.Mesh(new THREE.CircleGeometry(1.22, 80).rotateX(-Math.PI / 2).translate(0, 0.912, 0), screen));
    return { group, screen, glow: 0.4 };
  }

  /** A light behind smoky plastic. */
  private glowing(id: string, colour: Glow, rest: number) {
    const mat = new THREE.MeshPhysicalMaterial({ color: "#2a2018", roughness: 0.4, clearcoat: 0.3 });
    this.lamps.push({ id, mat, glow: rest, colour, rest });
    return mat;
  }

  private build(p: Part, knobShape: THREE.BufferGeometry, capShape: THREE.BufferGeometry) {
    switch (p.kind) {
      case "high": case "mid": case "low": case "filter": {
        const group = new THREE.Group();
        group.position.set(p.x, 0, p.z);
        this.scene.add(group);
        this.add(knobShape, this.stem, group);
        // One white line, over the top and down the front.
        this.add(new THREE.BoxGeometry(0.05, 0.012, 0.23).translate(0, 0.985, -0.125), this.white, group);
        this.add(new THREE.BoxGeometry(0.05, 0.62, 0.02).rotateX(0.045).translate(0, 0.65, -0.283), this.white, group);
        this.knobs.push({ id: p.id, group, at: 0.5 });
        break;
      }
      case "tempo": case "fader": case "cross": {
        const group = new THREE.Group();
        group.position.set(p.x, 0, p.z);
        this.scene.add(group);
        const slider = new THREE.Group();
        if (p.kind === "cross") slider.rotation.y = Math.PI / 2;
        group.add(slider);
        this.add(new THREE.BoxGeometry(0.07, 0.3, 0.26).translate(0, 0.1, 0), this.steel, slider);
        this.add(capShape, this.stem, slider);
        const span = p.kind === "fader" ? 0.78 : 0.66;
        this.add(new THREE.BoxGeometry(span, 0.012, 0.055).translate(0, 0.722, 0), this.white, slider);
        for (const side of [-1, 1]) this.add(new THREE.BoxGeometry(0.012, 0.5, 0.055).translate(side * (span / 2 + 0.002), 0.43, 0), this.white, slider);
        this.caps.push({ id: p.id, mesh: slider });
        break;
      }
      case "jog": case "platter": break;
      case "pad": case "beat": {
        // Soft black rubber in a frame that lets the light out.
        this.add(new RoundedBoxGeometry(p.w - 0.02, 0.2, p.d - 0.02, 3, 0.07).translate(p.x, 0.03, p.z), this.glowing(p.id, "home", 0.62));
        this.add(new RoundedBoxGeometry(p.w - 0.14, 0.26, p.d - 0.14, 4, 0.09).translate(p.x, 0.12, p.z), this.rubber);
        break;
      }
      case "cue": case "play": {
        const r = p.w / 2 - 0.06;
        const place = (g: THREE.BufferGeometry) => g.translate(p.x, 0, p.z);
        this.add(place(new THREE.LatheGeometry([[r - 0.13, 0.17], [r - 0.09, 0.22], [r - 0.03, 0.21], [r, 0.15], [r, 0]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 80)), this.steel);
        this.add(place(new THREE.TorusGeometry(r - 0.16, 0.035, 10, 80).rotateX(Math.PI / 2).translate(0, 0.17, 0)), this.glowing(p.id, p.kind === "cue" ? "home" : "plain", 0.12));
        this.add(place(new THREE.CylinderGeometry(r - 0.19, r - 0.19, 0.16, 72).translate(0, 0.09, 0)), this.gloss);
        break;
      }
      case "phones":
        this.add(new RoundedBoxGeometry(p.w - 0.14, 0.05, p.d - 0.14, 2, 0.02).translate(p.x, 0.01, p.z), this.black);
        this.add(new RoundedBoxGeometry(p.w - 0.24, 0.2, p.d - 0.24, 3, 0.07).translate(p.x, 0.09, p.z), this.glowing(p.id, "home", 0.05));
        break;
      case "half": case "double":
        this.add(new THREE.CylinderGeometry(0.4, 0.42, 0.06, 56).translate(p.x, 0.015, p.z), this.steel);
        this.add(new THREE.CylinderGeometry(0.34, 0.355, 0.12, 56).translate(p.x, 0.06, p.z), this.stem);
        break;
      default: {
        // Round keys of tinted plastic in a dark collar.
        this.add(new THREE.CylinderGeometry(0.46, 0.48, 0.05, 56).translate(p.x, 0.015, p.z), this.black);
        this.add(new THREE.LatheGeometry([[0.405, 0], [0.4, 0.17], [0.37, 0.215], [0.3, 0.23], [0, 0.235]].map(([x, y]) => new THREE.Vector2(x, y)), 56).translate(p.x, 0, p.z), this.glowing(p.id, "home", p.kind === "echo" ? 0.42 : 0.5));
      }
    }
  }

  setTheme(c: StageColors) {
    // The light of the keys is the first colour of the theme, a little deeper, as a lamp behind plastic is.
    const hsl = { h: 0, s: 0, l: 0 };
    this.hot.set(c.home).getHSL(hsl);
    this.hot.setHSL((hsl.h + 0.982) % 1, Math.min(1, hsl.s * 1.35), Math.min(0.58, hsl.l));
  }
  strike() { /* The console makes no notes of its own. */ }

  layout(w: number, h: number): Shape[] {
    // While the page is being laid out its box can have no height for a moment.
    const frame = this.frame.width > 0 && this.frame.height > 0 ? this.frame : { left: 0, top: h * 0.3, width: w, height: h * 0.7 };
    const [from, to] = VIEWS[this.view];
    const cam = this.camera;
    const middle = V((from + to) / 2, 0, 0);
    const place = (units: number) => {
      const dist = units / (2 * Math.tan(THREE.MathUtils.degToRad(LENS / 2)));
      cam.aspect = w / h;
      cam.position.set(middle.x, Math.sin(TILT) * dist, Math.cos(TILT) * dist);
      cam.lookAt(middle);
      cam.clearViewOffset();
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
    };
    const box = (points: THREE.Vector3[]) => {
      const on = points.map((p) => toScreen(cam, w, h, p));
      const [l, r] = [Math.min(...on.map((p) => p.x)), Math.max(...on.map((p) => p.x))];
      const [t, b] = [Math.min(...on.map((p) => p.y)), Math.max(...on.map((p) => p.y))];
      return { left: l, top: t, width: r - l, height: b - t };
    };
    const { d } = BODY;
    const edges = () => [V(from - 0.15, 0, -d / 2 - 0.15), V(to + 0.15, 0, -d / 2 - 0.15), V(from - 0.15, -BODY.h, d / 2 + 0.15), V(to + 0.15, -BODY.h, d / 2 + 0.15)];
    // Near things grow faster than far ones as the camera comes closer, so the fit is approached in a few steps.
    let units = 20;
    for (let i = 0; i < 4; i++) { place(units); const b = box(edges()); units *= Math.max(b.width / frame.width, b.height / frame.height); }
    place(units);
    const now = box(edges());
    // A single deck stays at its own edge of the screen. Room to spare shows more of the mixer.
    const side = this.view === "one" ? 0 : this.view === "two" ? 1 : 0.5;
    this.shift = frame.left + (frame.width - now.width) * side - now.left;
    this.lift = now.top - (frame.top + (frame.height - now.height) / 2);
    return PARTS.map((p) => {
      const { round, at, face } = solidOf(p);
      const line = hull(at.flatMap(([y, w1, d1]) => around(p, y, w1, d1, round).map((v) => toScreen(cam, w, h, v))));
      const xs = line.map((q) => q.x);
      const ys = line.map((q) => q.y);
      const [left, top] = [Math.min(...xs), Math.min(...ys)];
      const middleOf = toScreen(cam, w, h, V(p.x, face, p.z));
      const long = p.kind === "cross" ? LONG.cross : p.kind === "tempo" ? LONG.tempo : p.kind === "fader" ? LONG.fader : 0;
      const ends = [-long, long].map((by) => toScreen(cam, w, h, p.kind === "cross" ? V(p.x + by, face, p.z) : V(p.x, face, p.z + by)));
      return {
        left: left + this.shift, top: top - this.lift, width: Math.max(...xs) - left, height: Math.max(...ys) - top,
        path: `M${line.map((q) => `${(q.x - left).toFixed(1)} ${(q.y - top).toFixed(1)}`).join("L")}Z`,
        face: { x: middleOf.x - left, y: middleOf.y - top },
        travel: p.kind === "cross" ? ends[1].x - ends[0].x : ends[1].y - ends[0].y,
      };
    });
  }

  tick(_now: number, ease: number, look: Look) {
    const s = dj.get();
    for (const d of DECKS) {
      const jog = this.jogs[d];
      // A record turns once in 1.8 seconds.
      jog.group.rotation.y = -(engine.at(d) / 1.8) * Math.PI * 2;
      jog.glow += ((s.decks[d].playing ? 1 : 0.42) - jog.glow) * ease;
      jog.screen.color.setScalar(jog.glow);
    }
    for (const k of this.knobs) {
      const [d, c] = k.id.split("-");
      k.at += (s.decks[Number(d) as DeckId].levels[c as Band] - k.at) * Math.min(1, ease * 2.6);
      k.group.rotation.y = -THREE.MathUtils.degToRad(-135 + k.at * 270);
    }
    for (const c of this.caps) {
      const [d, kind] = c.id.split("-");
      const deck = s.decks[Number(d) as DeckId];
      if (c.id === "cross") c.mesh.position.x = (s.cross - 0.5) * 2 * LONG.cross;
      // Down is faster on the tempo slider, as on every record player since the first ones.
      else if (kind === "tempo") c.mesh.position.z = isSecret(s) ? 0 : deck.tempo * LONG.tempo;
      else c.mesh.position.z = (0.5 - deck.levels.fader) * 2 * LONG.fader;
    }
    const colours: Record<Glow, THREE.Color> = { home: this.hot, plain: look.plain, white: this.white.color };
    for (const l of this.lamps) {
      const [n, kind] = l.id.split("-");
      const deck = s.decks[Number(n) as DeckId];
      const on = kind === "play" ? deck.playing : kind === "cue" ? !deck.playing : kind === "phones" ? deck.phones : kind === "echo" ? deck.echo : kind === "loop" ? !!deck.loop
        : kind === "sync" ? Math.abs(dj.bpmOf(1) - dj.bpmOf(2)) < 0.06 : kind.startsWith("beat") ? deck.loop === BEAT_LOOPS[Number(kind.slice(4))] : false;
      l.glow += ((on ? 1.5 : l.rest) - l.glow) * Math.min(1, ease * 2);
      this.tint.copy(colours[l.colour]);
      l.mat.color.set("#1d1a18").lerp(this.tint, Math.min(0.9, l.glow * 0.9));
      l.mat.emissive.copy(this.tint);
      l.mat.emissiveIntensity = l.glow * 0.5;
    }
    for (const m of this.meters) {
      m.level = Math.max(engine.level(m.deck), m.level - 0.018);
      const n = Math.round(Math.min(1, m.level * 1.15) * m.bars.length);
      m.bars.forEach((b, i) => { b.material = i >= n ? this.off : this.leds[i > 10 ? 2 : i > 8 ? 1 : 0]; });
    }
  }

  dispose() { this.textures.forEach((t) => t.dispose()); }
}
