import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { dice, painted, tube } from "./drum-page";
import { Bansuri, REED } from "./bansuri-model";
import { FLUTE_KEYS, HOLES, airOf, gripOf, type FluteKey } from "./flute";
import { LUNGS } from "./flute-sound";
import type { Point } from "./keys";
import { FOV, TONES, aim, light, toScreen, type Look, type Mark, type Page, type Rect } from "./page";
import type { StageColors } from "./theme";

/*
 * A concert flute in millimetres, as the player sees it: mouthpiece on the left, foot on the right.
 * x runs along the tube from the middle of the mouth hole, y points out of the keys, and z towards the player.
 */
const R = 9.6;
const END = 607;
const CROWN = -66;
const UNIT = 17.6 / (END - CROWN + 16);
const LEAN = THREE.MathUtils.degToRad(42);
const TOP = R + 6.4;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const REED_UNIT = 17.6 / (REED.to - REED.from + 16);

export type FluteBody = "bansuri" | "silver" | "wood";
type Has = (k: FluteKey) => boolean;
/** Every pad on the tube, and when it is shut. Several have no finger of their own: a neighbour closes them. */
const PADS: { x: number; z?: number; r: number; shut: (has: Has) => boolean; by?: FluteKey }[] = [
  { x: 237, r: 5.6, shut: (h) => h("l1") },
  { x: 262, r: 8.6, shut: (h) => h("l1"), by: "l1" },
  { x: 290, r: 8.6, shut: (h) => h("l2") || h("r1") },
  { x: 313, r: 8.6, shut: (h) => h("l2"), by: "l2" },
  { x: 338, z: -3, r: 8.6, shut: (h) => h("l3"), by: "l3" },
  { x: 359, z: -3, r: 8.6, shut: (h) => h("l3") },
  { x: 382, r: 8.6, shut: (h) => h("r1") || h("r2") || h("r3") },
  { x: 408, r: 8.8, shut: (h) => h("r1"), by: "r1" },
  { x: 436, r: 8.8, shut: (h) => h("r2"), by: "r2" },
  { x: 465, r: 8.8, shut: (h) => h("r3"), by: "r3" },
  { x: 497, r: 8.8, shut: (h) => !h("eb") },
  { x: 531, r: 8.8, shut: (h) => h("cs") || h("c") },
  { x: 565, r: 8.8, shut: (h) => h("c") },
];
/** The levers beside the tube, which the thumb and little fingers reach. */
const LEVERS: { key: FluteKey; long: number; deep: number }[] = [
  { key: "t", long: 23, deep: 8 }, { key: "gs", long: 23, deep: 7 }, { key: "d1", long: 9, deep: 6 }, { key: "d2", long: 9, deep: 6 },
  { key: "eb", long: 24, deep: 9 }, { key: "cs", long: 22, deep: 5.5 }, { key: "c", long: 22, deep: 5.5 },
];
const placeOf = (id: FluteKey) => FLUTE_KEYS.find((k) => k.id === id)!;

type Part = { mesh: THREE.Group; mat: THREE.MeshPhysicalMaterial; key?: FluteKey; shut: (has: Has) => boolean; at: number };

/** Air moves most where the column is open, at both ends, and least in the middle. */
const breath = () => {
  const t = painted(256, (c, s) => {
    const g = c.createLinearGradient(0, 0, s, 0);
    for (let i = 0; i <= 16; i++) g.addColorStop(i / 16, `rgba(255,255,255,${0.1 + 0.9 * Math.abs(Math.cos((i / 16) * Math.PI)) ** 1.6})`);
    c.clearRect(0, 0, s, s);
    c.fillStyle = g;
    c.fillRect(0, 0, s, s);
  });
  t.wrapS = THREE.RepeatWrapping;
  return t;
};
const grenadilla = () => {
  const t = painted(1024, (c, s) => {
    const r = dice(71);
    c.fillStyle = "#2b1a14";
    c.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 2 + r() * 6) {
      c.strokeStyle = r() > 0.5 ? `rgba(6,3,2,${0.2 + r() * 0.4})` : `rgba(140,82,54,${0.05 + r() * 0.2})`;
      c.lineWidth = 1 + r() * 4;
      const bend = (r() - 0.5) * 26;
      c.beginPath();
      c.moveTo(0, y);
      c.bezierCurveTo(s * 0.3, y + bend, s * 0.7, y - bend, s, y + bend * 0.3);
      c.stroke();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
/** A shape turned round the tube's own axis. `line` lists distance along the tube and radius. */
const turned = (line: [number, number][], around = 72) => new THREE.LatheGeometry(line.map(([x, r]) => new THREE.Vector2(r, x)), around).rotateZ(-Math.PI / 2);
const joined = (list: THREE.BufferGeometry[]) => mergeGeometries(list.map((g) => { const flat = g.index ? g.toNonIndexed() : g; flat.deleteAttribute("uv"); return flat; }))!;

export class FlutePage implements Page {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(FOV, 1, 10, 900);
  lamp: THREE.DirectionalLight;
  lift = 0;
  ball = { scale: 1, tilt: 0 };

  private flute = new THREE.Group();
  private reed = new Bansuri();
  /** The Sa of the bansuri in hand, or nothing while the concert flute is out. */
  private sa: number | undefined;
  private parts: Part[] = [];
  private textures: THREE.Texture[] = [];
  private grip = new Set<FluteKey>();
  private note = 60;
  private hit = -10;
  private fresh = false;
  private air: THREE.Mesh;
  private reedAir: THREE.Mesh;
  private airMat: THREE.MeshBasicMaterial;
  private airMap: THREE.Texture;
  private length = 300;
  private tint = new THREE.Color("#d29a35");
  private goal = new THREE.Color();
  private silver = new THREE.MeshPhysicalMaterial({ color: "#d9dade", metalness: 1, roughness: 0.2, envMapIntensity: 1.15 });
  private shell = new THREE.MeshPhysicalMaterial({ color: "#d9dade", metalness: 1, roughness: 0.2, envMapIntensity: 1.15 });
  private grain: THREE.Texture;
  /** The two ends of the top edge of the chart, where the balls land. */
  private edge = { from: V(-8, 0, 3), to: V(8, 0, 3) };

  constructor(env: THREE.Texture) {
    this.lamp = light(this.scene, env);
    this.lamp.shadow.radius = 5;
    this.scene.environmentIntensity = 0.75;
    this.grain = this.keep(grenadilla());
    this.grain.repeat.set(1, 1);
    this.flute.scale.setScalar(UNIT);
    this.flute.position.set((-(END + CROWN) / 2) * UNIT, 0, 0);
    this.flute.rotation.x = LEAN;
    this.scene.add(this.flute);
    this.buildTube();
    this.buildPads();
    this.buildRods();
    this.airMap = this.keep(breath());
    this.airMat = new THREE.MeshBasicMaterial({ map: this.airMap, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
    const column = (r: number) => {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 48, 1, true).rotateZ(-Math.PI / 2).translate(0.5, 0, 0), this.airMat);
      // The texture has to run along the tube and not round it.
      const { uv, position } = mesh.geometry.attributes;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, position.getX(i), 0.5);
      mesh.renderOrder = 1;
      return mesh;
    };
    this.air = column(R + 0.35);
    this.flute.add(this.air);
    this.reedAir = column(REED.r + 0.45);
    this.reed.group.add(this.reedAir);
    this.reed.group.rotation.x = LEAN;
    this.reed.group.visible = false;
    this.scene.add(this.reed.group);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.ShadowMaterial({ opacity: 0.26 }));
    wall.rotation.x = -Math.PI / 2;
    wall.position.y = -1.1;
    wall.receiveShadow = true;
    this.scene.add(wall);
    this.flute.updateMatrixWorld(true);
  }

  private keep<T extends THREE.Texture>(t: T) { this.textures.push(t); return t; }
  private add(geo: THREE.BufferGeometry, mat: THREE.Material, to: THREE.Object3D = this.flute) {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = m.receiveShadow = true;
    to.add(m);
    return m;
  }

  private buildTube() {
    // The head joint narrows towards the crown. The body and foot are straight.
    this.add(turned([[CROWN + 9, 8.7], [-20, 8.8], [60, 9.2], [168, R], [470, R], [END - 3, R]]), this.shell);
    const crown = turned([[CROWN, 0.01], [CROWN + 0.6, 4], [CROWN + 2, 7.4], [CROWN + 5, 9.2], [CROWN + 8, 9.3], [CROWN + 9, 8.6], [CROWN + 9.6, 9.4], [CROWN + 11, 9.4], [CROWN + 12, 8.7]]);
    const ring = (x: number, wide: number, r: number) => turned([[x, R - 0.4], [x + 0.6, r - 0.4], [x + 1.6, r], [x + wide - 1.6, r], [x + wide - 0.6, r - 0.4], [x + wide, R - 0.4]]);
    const rings = [crown, ring(166, 26, R + 1), ring(170, 2.6, R + 1.6), ring(186, 2.6, R + 1.6), ring(478, 5, R + 1), ring(END - 6, 6, R + 1.1)];
    this.add(joined(rings), this.silver);
    const dark = new THREE.MeshStandardMaterial({ color: "#08080a", roughness: 0.9 });
    this.add(new THREE.CircleGeometry(R - 0.4, 40).rotateY(Math.PI / 2).translate(END - 0.4, 0, 0), dark);

    // The lip plate wraps over the tube, with the hole that splits the air.
    const [across, along] = [40, 56];
    const position: number[] = [];
    const index: number[] = [];
    for (let i = 0; i <= along; i++) for (let j = 0; j <= across; j++) {
      const [u, v] = [(i / along) * 2 - 1, (j / across) * 2 - 1];
      // An oval, laid round the tube.
      const wide = Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 2.4));
      const a = v * wide * 1.25;
      const h = 9 + 3.4 * (1 - (u * u) * 0.55) * (1 - Math.abs(v) ** 6 * 0.75) * (0.35 + 0.65 * wide);
      position.push(u * 32, Math.cos(a) * h, Math.sin(a) * h);
      if (i < along && j < across) { const k = i * (across + 1) + j; index.push(k, k + 1, k + across + 1, k + 1, k + across + 2, k + across + 1); }
    }
    const plate = new THREE.BufferGeometry();
    plate.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
    plate.setIndex(index);
    plate.computeVertexNormals();
    const lip = this.silver.clone();
    lip.side = THREE.DoubleSide;
    this.add(plate, lip);
    this.add(new THREE.CylinderGeometry(5.6, 5.6, 0.5, 48).scale(1.1, 1, 0.9).translate(0, 12.5, 0), dark);
    this.add(new THREE.TorusGeometry(5.7, 0.45, 10, 56).rotateX(Math.PI / 2).scale(1.1, 1, 0.9).translate(0, 12.55, 0), this.silver);
  }

  /** A padded cup: a flat rim, a shallow dish and a raised button in the middle. */
  private cup(r: number) {
    return new THREE.LatheGeometry([[0.01, 1.5], [r * 0.34, 1.35], [r * 0.4, 0.75], [r * 0.78, 0.8], [r * 0.86, 1.3], [r * 0.96, 1.1], [r, 0.4], [r, -1.7], [r * 0.94, -2.1], [0.01, -2.1]].map(([x, y]) => new THREE.Vector2(x, y)), 56);
  }
  private part(key: FluteKey | undefined, shut: Part["shut"]) {
    const mesh = new THREE.Group();
    this.flute.add(mesh);
    const mat = this.silver.clone();
    // The flat tops face the dark of the room, so they need more of its light than the round tube does.
    mat.roughness = 0.34;
    mat.envMapIntensity = 2;
    this.parts.push({ mesh, mat, key, shut, at: 0 });
    return { mesh, mat };
  }
  private buildPads() {
    const chimneys: THREE.BufferGeometry[] = [];
    for (const p of PADS) {
      const z = p.z ?? 0;
      chimneys.push(new THREE.CylinderGeometry(p.r - 0.9, p.r - 0.7, 5, 40, 1, true).translate(p.x, R + 1, z));
      const { mesh, mat } = this.part(p.by, p.shut);
      mesh.position.set(p.x, TOP, z);
      this.add(this.cup(p.r), mat, mesh);
      // A pointed arm reaches from the rod to the middle of the cup.
      const out = z ? -1 : 1;
      const arm = new THREE.ConeGeometry(2.1, 14, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 0.45).rotateX(-Math.PI / 2 * out).translate(0, 1.5, out * 7.4);
      this.add(arm, mat, mesh);
    }
    this.add(joined(chimneys), this.silver);
    for (const l of LEVERS) {
      const { x, side } = placeOf(l.key);
      const { mesh, mat } = this.part(l.key, (h) => h(l.key));
      mesh.position.set(x, 8.6, side * 13);
      const shape = new THREE.Shape();
      shape.absellipse(0, 0, l.long / 2, l.deep / 2, 0, Math.PI * 2);
      this.add(new THREE.ExtrudeGeometry(shape, { depth: 1.1, bevelSize: 0.7, bevelThickness: 0.7, bevelSegments: 4, curveSegments: 40 }).rotateX(-Math.PI / 2), mat, mesh);
      const inward = -Math.sign(side);
      this.add(tube(V(0, 0.2, 0), V(-3, 0.4, inward * (Math.abs(side) * 13 - 11)), 1.1), mat, mesh);
    }
  }
  /** Steel rods that the keys turn on, held by little posts with round heads. */
  private buildRods() {
    const bits: THREE.BufferGeometry[] = [];
    const rod = (from: number, to: number, z: number, posts: number[]) => {
      bits.push(tube(V(from, 11, z), V(to, 11, z), 1.35));
      bits.push(tube(V(from - 5, R - 1, z * 0.62), V(to + 5, R - 1, z * 0.62), 0.9));
      posts.forEach((x) => bits.push(new THREE.SphereGeometry(2.3, 18, 14).translate(x, 11, z), tube(V(x, 11, z), V(x, 5, z * 0.66), 1.1)));
      for (let x = from + 11; x < to - 6; x += 23) bits.push(new THREE.CylinderGeometry(1.75, 1.75, 5, 18).rotateZ(Math.PI / 2).translate(x, 11, z));
    };
    rod(226, 326, 12.6, [226, 279, 326]);
    rod(326, 372, -13, [326, 372]);
    rod(372, 476, 12.6, [372, 422, 476]);
    rod(488, 578, 12.6, [488, 514, 578]);
    this.add(joined(bits), this.silver);
  }

  // Playing ---------------------------------------------------------------

  setTheme(c: StageColors) { this.reed.setTheme(c.felt); }
  /** Picks up a flute. A bansuri has one Sa, so every key is an instrument of its own size. */
  setBody(body: FluteBody, sa: number) {
    const bamboo = body === "bansuri";
    this.sa = bamboo ? sa : undefined;
    this.flute.visible = !bamboo;
    this.reed.group.visible = bamboo;
    // Real ones differ even more. This keeps the smallest large enough to play.
    const size = 2 ** ((-(sa - 60) / 12) * 0.36);
    this.reed.group.scale.setScalar(REED_UNIT * size);
    this.reed.group.position.x = (-(REED.to + REED.from) / 2) * REED_UNIT * size;
    this.reed.group.updateMatrixWorld(true);
    if (bamboo) return;
    const wood = body === "wood";
    this.shell.map = wood ? this.grain : null;
    this.shell.color.set(wood ? "#ffffff" : "#d9dade");
    this.shell.metalness = wood ? 0 : 1;
    this.shell.roughness = wood ? 0.38 : 0.2;
    this.shell.clearcoat = wood ? 0.5 : 0;
    this.shell.envMapIntensity = wood ? 0.8 : 1.15;
    this.shell.needsUpdate = true;
  }
  /** The keys held down, and the note they give, if they give one. */
  setGrip(keys: FluteKey[], midi: number | null) {
    this.grip = new Set(keys);
    if (midi !== null) this.note = midi;
  }
  /** Whether someone is holding the note. The air keeps glowing for as long. */
  hold(on: boolean) { this.held = on; if (!on) this.letGo = true; }
  private held = false;
  private letGo = false;
  strike(midi: number) { this.setGrip(gripOf(midi, this.sa), midi); this.fresh = true; }
  /** Where a ball lands on the chart, given how far along it the note is. */
  chartPoint(along: number): Point {
    const p = this.edge.from.clone().lerp(this.edge.to, along);
    return { x: p.x, y: p.y, z: p.z };
  }

  /** One rectangle for each key or hole, in the order of FLUTE_KEYS or HOLES, then one for the chart below. */
  layout(w: number, h: number, reserve: number): Rect[] {
    const narrow = w < 720;
    const room = Math.max(150, h - reserve);
    const pad = narrow ? 10 : Math.min(32, Math.max(14, w * 0.022));
    // A phone leaves out the head joint, so the keys can be told apart.
    const bamboo = this.sa !== undefined;
    const model = bamboo ? this.reed.group : this.flute;
    const [from, to] = bamboo ? [REED.from, REED.to] : [CROWN, END];
    const [left, right] = narrow ? (bamboo ? [264, 606] : [224, END + 6]) : [from - 8, to + 8];
    // A small bansuri looks small beside a large one. On a phone each fills the width.
    const unit = bamboo && !narrow ? REED_UNIT : model.scale.x;
    const middle = ((left + right) / 2 - (to + from) / 2) * model.scale.x;
    aim(this.camera, w, h, (right - left) * unit, w - pad * 2, middle, 0);
    const at = (x: number, y: number, z: number) => toScreen(this.camera, w, h, model.localToWorld(V(x, y, z)));
    const scale = at(to, 0, 0).x - at(to - 1, 0, 0).x;
    // The flute, its levers and the finger numbers beside them.
    const band = Math.max((bamboo ? 40 : 62) * scale, 74);
    const tall = Math.max(76, Math.min(w > 1000 ? 138 : 216, room - band - 18));
    const spare = Math.max(0, room - band - tall - 12);
    const centre = reserve + spare * 0.4 + band / 2;
    this.lift = at((left + right) / 2, 4, 0).y - centre;
    const chart = { left: pad, top: h - tall - 12 - spare * 0.25, width: w - pad * 2, height: tall };

    const floor = (x: number, y: number) => {
      const p = V((x / w) * 2 - 1, 1 - ((y + this.lift) / h) * 2, 0.5).unproject(this.camera);
      const way = p.sub(this.camera.position);
      return this.camera.position.clone().addScaledVector(way, -this.camera.position.y / way.y);
    };
    this.edge = { from: floor(chart.left, chart.top), to: floor(chart.left + chart.width, chart.top) };
    return [
      ...(bamboo ? HOLES : FLUTE_KEYS).map((k) => {
        const p = at(k.x, bamboo ? REED.r : k.side ? 9 : TOP, k.side * 13);
        const wide = Math.max(k.wide * scale, 15);
        const high = Math.max((bamboo ? 30 : Math.abs(k.side) > 1 ? 14 : 20) * scale, narrow ? 20 : 15);
        return { left: p.x - wide / 2, top: p.y - this.lift - high / 2, width: wide, height: high };
      }),
      chart,
    ];
  }

  tick(now: number, ease: number, look: Look) {
    if (this.fresh) { this.hit = now; this.fresh = false; }
    // While a chord is studied, colours stand for its parts.
    const mark: Mark | undefined = look.chord?.solo ? TONES[look.chord.pcs.indexOf(this.note % 12)] : look.marks[this.note % 12];
    const spent = now - this.hit > LUNGS;
    if (this.letGo) { this.hit = Math.min(this.hit, now - 0.9); this.letGo = false; }
    const t = this.held && !spent ? 0 : now - this.hit;
    const glow = t < 0.9 ? 1 : Math.exp(-(t - 0.9) * 3);
    this.goal.copy(mark === "home" ? look.home : mark === "signature" ? look.signature : mark === "plain" ? look.plain : OUTSIDE);
    this.tint.lerp(this.goal, ease);

    if (this.sa !== undefined) this.reed.tick(this.grip, this.tint, glow, ease);
    const has: Has = (k) => this.grip.has(k);
    for (const p of this.parts) {
      const goal = p.shut(has) ? 1 : 0;
      p.at += (goal - p.at) * Math.min(1, ease * 1.8);
      // The cups sit open above their holes. The levers only dip a little.
      p.mesh.position.y = (p.mesh.userData.y ??= p.mesh.position.y) + (1 - p.at) * 2.6;
      const lit = p.key && has(p.key) ? 1 : 0;
      const by = (p.mesh.userData.lit = (p.mesh.userData.lit ?? 0) + (lit - (p.mesh.userData.lit ?? 0)) * ease);
      p.mat.color.copy(this.silver.color).lerp(this.tint, by * 0.92);
      p.mat.metalness = 1 - by * 0.55;
      p.mat.emissive.copy(this.tint);
      p.mat.emissiveIntensity = by * (0.3 + 0.35 * glow);
    }

    const { length, parts } = airOf(this.note, this.sa);
    this.length += (length - this.length) * ease;
    this.air.scale.x = this.reedAir.scale.x = this.length;
    // Drawn in whole parts only, so the seams never sit in the wrong place.
    this.airMap.repeat.x = parts;
    this.airMat.color.copy(this.tint);
    this.airMat.opacity = 0.16 + 0.5 * glow * (0.92 + 0.08 * Math.sin(now * 31));
  }

  dispose() { this.reed.dispose(); this.textures.forEach((t) => t.dispose()); }
}
const OUTSIDE = new THREE.Color("#d9d2c4");
