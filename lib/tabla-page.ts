import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { dice, flatMap, painted, tube, woven } from "./drum-page";
import { FOV, light, toScreen, type Look, type Page, type Rect } from "./page";
import { STROKES, kindOfStroke, type Stroke } from "./tabla";
import type { StageColors } from "./theme";

/*
 * The two drums as the player sees them, sitting cross-legged on the floor and looking down.
 * x runs from the bass drum on the left to the small drum on the right, y is up, and z comes towards the player.
 */
const TILT = THREE.MathUtils.degToRad(57);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** The small wooden dayan and the big metal bayan. `spot` is the black patch: how large it is, and where. */
const RIGHT = { at: V(2.55, 3.5, 0.1), r: 1.62, lean: [0.12, 0.05], spot: { r: 0.76, x: 0, z: 0 } };
const LEFT = { at: V(-2.15, 3.25, 0), r: 2.3, lean: [0.14, -0.06], spot: { r: 0.86, x: 0.3, z: -0.5 } };
type Drum = typeof RIGHT;
/** Where the ring of thicker skin ends, as a share of the head. */
const EDGE = 0.79;

/** Goatskin: a pale inner skin under a second one that has been cut away to a ring. */
const skin = (drum: Drum, edge: number) => painted(1024, (c, s) => {
  const r = dice(drum === RIGHT ? 17 : 29);
  const half = s / 2;
  c.fillStyle = "#e3d3b3";
  c.fillRect(0, 0, s, s);
  for (let i = 0; i < 900; i++) {
    const [x, y, size] = [r() * s, r() * s, 12 + r() * 60];
    const g = c.createRadialGradient(x, y, 0, x, y, size);
    g.addColorStop(0, r() > 0.5 ? "rgba(255,246,222,.10)" : "rgba(150,104,56,.07)");
    g.addColorStop(1, "rgba(200,160,110,0)");
    c.fillStyle = g;
    c.fillRect(x - size, y - size, size * 2, size * 2);
  }
  // Pores and the odd hair.
  for (let i = 0; i < 9000; i++) { c.fillStyle = r() > 0.4 ? "rgba(120,82,44,.10)" : "rgba(255,250,235,.16)"; c.fillRect(r() * s, r() * s, 1 + r() * 2, 1 + r()); }
  // Talcum powder, rubbed in so that the hand can slide.
  const powder = c.createRadialGradient(half, half * 1.25, 0, half, half * 1.25, half * 0.7);
  powder.addColorStop(0, "rgba(255,255,252,.34)");
  powder.addColorStop(1, "rgba(255,255,252,0)");
  c.fillStyle = powder;
  c.fillRect(0, 0, s, s);
  // The upper ring, and the shadow under its cut edge.
  const cut = half * edge;
  c.beginPath();
  c.arc(half, half, half, 0, Math.PI * 2);
  c.arc(half, half, cut, 0, Math.PI * 2, true);
  c.fillStyle = "rgba(196,150,96,.62)";
  c.fill();
  for (let i = 0; i < 260; i++) {
    const a = r() * Math.PI * 2;
    c.strokeStyle = r() > 0.5 ? "rgba(255,232,190,.10)" : "rgba(96,58,24,.10)";
    c.lineWidth = 1 + r() * 4;
    c.beginPath();
    c.moveTo(half + Math.cos(a) * cut, half + Math.sin(a) * cut);
    c.lineTo(half + Math.cos(a + 0.03) * half, half + Math.sin(a + 0.03) * half);
    c.stroke();
  }
  for (const [d, wide, colour] of [[cut - 3, 9, "rgba(70,40,16,.26)"], [cut + 1, 3, "rgba(70,40,16,.6)"], [cut + 5, 3, "rgba(255,236,200,.45)"]] as const) { c.strokeStyle = colour; c.lineWidth = wide; c.beginPath(); c.arc(half, half, d, 0, Math.PI * 2); c.stroke(); }
  const rim = c.createRadialGradient(half, half, half * 0.86, half, half, half);
  rim.addColorStop(0, "rgba(70,40,18,0)");
  rim.addColorStop(1, "rgba(60,32,12,.6)");
  c.fillStyle = rim;
  c.fillRect(0, 0, s, s);
});
/** Iron dust and rice paste, rubbed on in thin layers with a stone until it cracks into tiny islands. */
const paste = () => painted(1024, (c, s) => {
  const r = dice(41);
  const half = s / 2;
  c.fillStyle = "#1c1b1d";
  c.fillRect(0, 0, s, s);
  // The layers get smaller towards the middle, which leaves faint steps.
  for (let i = 9; i > 0; i--) { c.fillStyle = `rgba(${i % 2 ? "255,255,255" : "0,0,0"},.028)`; c.beginPath(); c.arc(half, half, (half * i) / 9.4, 0, Math.PI * 2); c.fill(); }
  for (let i = 0; i < 5200; i++) {
    const a = i * 2.39996;
    const d = Math.sqrt(i / 5200) * half;
    const [x, y] = [half + Math.cos(a) * d + (r() - 0.5) * 5, half + Math.sin(a) * d + (r() - 0.5) * 5];
    c.fillStyle = r() > 0.45 ? `rgba(150,148,156,${0.05 + r() * 0.12})` : `rgba(0,0,0,${0.2 + r() * 0.3})`;
    c.beginPath();
    c.arc(x, y, 1.6 + r() * 2.6, 0, Math.PI * 2);
    c.fill();
  }
  // Worn smooth and a little shiny where the fingers land.
  const worn = c.createRadialGradient(half, half, 0, half, half, half * 0.75);
  worn.addColorStop(0, "rgba(150,148,152,.2)");
  worn.addColorStop(1, "rgba(120,118,122,0)");
  c.fillStyle = worn;
  c.fillRect(0, 0, s, s);
});
/** Sheesham, the dark rosewood of the north, turned on a lathe. The grain runs up the shell. */
const sheesham = () => {
  const t = painted(1024, (c, s) => {
    const r = dice(53);
    c.fillStyle = "#5c3018";
    c.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 2 + r() * 7) {
      const dark = r() > 0.45;
      c.strokeStyle = dark ? `rgba(24,9,4,${0.12 + r() * 0.42})` : `rgba(190,112,58,${0.08 + r() * 0.24})`;
      c.lineWidth = 1 + r() * 5;
      const bend = (r() - 0.5) * 40;
      c.beginPath();
      c.moveTo(x, 0);
      c.bezierCurveTo(x + bend, s * 0.35, x - bend, s * 0.7, x + bend * 0.4, s);
      c.stroke();
    }
    for (const y of [0.16, 0.19, 0.8]) { c.fillStyle = "rgba(14,5,2,.6)"; c.fillRect(0, y * s, s, 7); c.fillStyle = "rgba(230,160,100,.2)"; c.fillRect(0, y * s + 8, s, 3); }
  });
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.x = 2;
  return t;
};
/** Bands of cloth wound round a ring of straw. Pale, so that the colour of the theme can soak in. */
const cloth = () => {
  const t = painted(512, (c, s) => {
    const r = dice(61);
    c.fillStyle = "#c9c3bb";
    c.fillRect(0, 0, s, s);
    for (let i = 0; i < 16; i++) {
      const x = (i * s) / 16;
      const g = c.createLinearGradient(x, 0, x + s / 16, 0);
      g.addColorStop(0, "rgba(0,0,0,.5)");
      g.addColorStop(0.25, "rgba(0,0,0,0)");
      g.addColorStop(0.8, "rgba(255,255,255,.12)");
      g.addColorStop(1, "rgba(0,0,0,.35)");
      c.fillStyle = g;
      c.fillRect(x, 0, s / 16 + 1, s);
      // A line of gold thread along each band.
      if (i % 2) { c.fillStyle = "rgba(255,226,150,.75)"; c.fillRect(x + s / 34, 0, 4, s); }
    }
    for (let i = 0; i < 9000; i++) { c.fillStyle = r() > 0.5 ? "rgba(255,255,255,.06)" : "rgba(0,0,0,.10)"; c.fillRect(r() * s, r() * s, 1, 2 + r() * 3); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 1);
  return t;
};

type Flash = { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; hit: number; glow: number; closed: boolean };
const join = (list: THREE.BufferGeometry[]) => mergeGeometries(list.map((g) => { const flat = g.index ? g.toNonIndexed() : g; flat.deleteAttribute("uv"); return flat; }))!;

export class TablaPage implements Page {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(FOV, 1, 10, 900);
  lamp: THREE.DirectionalLight;
  lift = 0;
  shift = 0;
  ball = { scale: 1, tilt: 0 };
  frame: Rect = { left: 0, top: 0, width: 0, height: 0 };

  private textures: THREE.Texture[] = [];
  private right = new THREE.Group();
  private left = new THREE.Group();
  private flashes = new Map<Stroke, Flash>();
  private struck: { stroke: Stroke; vel: number; own: boolean }[] = [];
  private leather = new THREE.MeshPhysicalMaterial({ color: "#c08d56", roughness: 0.72 });
  private strap = new THREE.MeshPhysicalMaterial({ color: "#d0a670", roughness: 0.66 });
  private wood = new THREE.MeshPhysicalMaterial({ map: this.keep(sheesham()), roughness: 0.42, clearcoat: 0.8, clearcoatRoughness: 0.16 });
  private metal = new THREE.MeshPhysicalMaterial({ color: "#e0b27c", metalness: 1, roughness: 0.17 });
  private brass = new THREE.MeshPhysicalMaterial({ color: "#c79a4e", metalness: 1, roughness: 0.24 });
  private ring = new THREE.MeshStandardMaterial({ map: this.keep(cloth()), roughness: 0.95, envMapIntensity: 0.6 });
  private rug = new THREE.MeshStandardMaterial({ map: this.keep(woven()), roughness: 1, envMapIntensity: 0.5 });
  private black = new THREE.MeshPhysicalMaterial({ map: this.keep(paste()), roughness: 0.5, metalness: 0.25, envMapIntensity: 0.8 });

  constructor(env: THREE.Texture) {
    this.lamp = light(this.scene, env);
    this.lamp.position.set(-8, 22, 3);
    this.lamp.target.position.set(0, 2, 0);
    this.lamp.intensity = 2;
    this.lamp.shadow.radius = 8;
    this.lamp.shadow.blurSamples = 22;
    Object.assign(this.lamp.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 4, far: 40 });
    this.scene.environmentIntensity = 0.6;
    this.buildDrum(this.right, RIGHT, [[0, 0], [0.05, -0.5], [0.2, -1.4], [0.27, -2.1], [0.2, -2.7], [0, -3]], this.wood, 16);
    this.buildDrum(this.left, LEFT, [[0, 0], [0.1, -0.35], [0.24, -0.9], [0.18, -1.5], [-0.14, -2.1], [-0.72, -2.6], [-1.3, -2.8]], this.metal, 18);
    this.buildPegs();
    this.buildHammer();
    // Shallow zones over the skin, one for each stroke. They light up where the hand has landed.
    const { r } = RIGHT;
    const spot = RIGHT.spot.r;
    this.zone("na", this.right, new THREE.RingGeometry(r * EDGE, r * 0.985, 80));
    this.zone("tin", this.right, new THREE.RingGeometry(spot * 1.03, r * EDGE, 80));
    this.zone("tun", this.right, new THREE.CircleGeometry(spot, 64));
    this.zone("te", this.right, new THREE.CircleGeometry(spot, 64), true);
    this.zone("ge", this.left, new THREE.CircleGeometry(LEFT.r * 0.985, 80));
    this.zone("ka", this.left, new THREE.CircleGeometry(LEFT.spot.r, 64).translate(LEFT.spot.x, -LEFT.spot.z, 0), true);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 40).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.2 }));
    floor.receiveShadow = true;
    this.scene.add(floor);
    const rug = new THREE.Mesh(new RoundedBoxGeometry(11.4, 0.12, 7.6, 2, 0.05), this.rug);
    flatMap(rug.geometry, 0.5, 11.4, 7.6);
    // It ends soon after the small drum, or it would run in under the syllables beside it.
    rug.position.set(-0.5, 0.02, 0.2);
    rug.receiveShadow = true;
    this.scene.add(rug);
  }

  private keep<T extends THREE.Texture>(t: T) { this.textures.push(t); t.anisotropy = 8; return t; }
  private add(geo: THREE.BufferGeometry, mat: THREE.Material, to: THREE.Object3D) {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = m.receiveShadow = true;
    to.add(m);
    return m;
  }
  private zone(stroke: Stroke, to: THREE.Group, geo: THREE.BufferGeometry, closed = false) {
    const mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
    const mesh = new THREE.Mesh(geo.rotateX(-Math.PI / 2), mat);
    mesh.position.y = 0.12;
    mesh.renderOrder = 2;
    mesh.visible = false;
    to.add(mesh);
    this.flashes.set(stroke, { mesh, mat, hit: -10, glow: 0, closed });
  }

  /** A shell, its head, the braid round it, the strap that pulls it tight, and the cushion below. `line` is the outline, measured from the rim. */
  private buildDrum(group: THREE.Group, drum: Drum, line: [number, number][], shell: THREE.Material, turns: number) {
    const { at, r, lean, spot } = drum;
    group.position.copy(at);
    group.rotation.set(lean[0], 0, -lean[1]);
    this.scene.add(group);
    const curve = new THREE.SplineCurve(line.map(([out, y]) => new THREE.Vector2(r + out, y)));
    this.add(new THREE.LatheGeometry(curve.getPoints(40).reverse(), 96), shell, group);
    this.add(flatMap(new THREE.CylinderGeometry(r, r, 0.07, 96).translate(0, 0.02, 0), r), new THREE.MeshPhysicalMaterial({ map: this.keep(skin(drum, EDGE)), roughness: 0.74, envMapIntensity: 0.75 }), group);
    // Built up in the middle, thin at its edge.
    this.add(flatMap(new THREE.LatheGeometry([[spot.r, 0.054], [spot.r * 0.97, 0.072], [spot.r * 0.6, 0.086], [0.001, 0.092]].map(([x, y]) => new THREE.Vector2(x, y)), 72), spot.r).translate(spot.x, 0, spot.z), this.black, group);

    // The braid: three strands that pass over and under each other.
    const beads: THREE.BufferGeometry[] = [];
    const count = Math.round(r * 30);
    for (let i = 0; i < count; i++) for (const row of [0, 1]) {
      const a = ((i + row * 0.5) / count) * Math.PI * 2;
      beads.push(new THREE.SphereGeometry(0.1, 10, 8).scale(1.75, 0.82, 0.95).rotateZ(row ? 0.55 : -0.55).translate(0, row ? -0.17 : -0.02, r + 0.09).rotateY(a));
    }
    this.add(join(beads), this.leather, group);

    // One long strap runs up and down the whole shell.
    const bottom = line.length === 7 ? 0.8 : 0.92;
    const strips: THREE.BufferGeometry[] = [];
    for (let i = 0; i < turns; i++) for (const side of [-1, 1]) {
      const [from, to] = [(i / turns) * Math.PI * 2, ((i + side * 0.34) / turns) * Math.PI * 2];
      const path = Array.from({ length: 9 }, (_, k) => {
        const p = curve.getPoint(0.04 + (k / 8) * (bottom - 0.04));
        const a = from + (to - from) * (k / 8);
        return V(Math.sin(a) * (p.x + 0.045), p.y - 0.1 * (1 - k / 8), Math.cos(a) * (p.x + 0.045));
      });
      strips.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path), 16, 0.05, 6));
    }
    this.add(join(strips), this.strap, group);
    const foot = curve.getPoint(bottom);
    this.add(new THREE.TorusGeometry(foot.x + 0.04, 0.09, 10, 80).rotateX(Math.PI / 2).translate(0, foot.y, 0), this.leather, group);
    // The cushion lies flat on the floor, however the drum leans.
    const wide = drum === RIGHT ? 1.75 : 1.95;
    const seat = this.add(new THREE.TorusGeometry(wide, 0.52, 24, 96).rotateX(Math.PI / 2).scale(1, 0.95, 1), this.ring, this.scene);
    seat.position.set(at.x, 0.5, at.z);
  }

  /** Wooden pegs under the strap. Pushed down, they stretch the head and raise the note. */
  private buildPegs() {
    const pegs: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 8; i++) pegs.push(new THREE.CylinderGeometry(0.17, 0.17, 0.62, 18).rotateZ(Math.PI / 2).translate(0, -1.35 - (i % 3) * 0.06, RIGHT.r + 0.36).rotateY(((i + 0.25) / 8) * Math.PI * 2));
    this.add(join(pegs), new THREE.MeshPhysicalMaterial({ color: "#a8703c", roughness: 0.5, clearcoat: 0.3 }), this.right);
  }
  /** The little hammer that taps the braid when a note has slipped. */
  private buildHammer() {
    const group = new THREE.Group();
    group.position.set(0.15, 0.28, 3.05);
    group.rotation.y = 0.22;
    this.scene.add(group);
    this.add(tube(V(-1.1, 0, 0), V(0.75, 0, 0), 0.07), this.brass, group);
    this.add(new THREE.CapsuleGeometry(0.16, 0.5, 8, 20).rotateX(Math.PI / 2).translate(0.85, 0.02, 0), this.brass, group);
    this.add(new THREE.SphereGeometry(0.12, 18, 14).translate(-1.15, 0, 0), this.brass, group);
  }

  // Playing ---------------------------------------------------------------

  setTheme(c: StageColors) {
    this.ring.color.set(c.felt).offsetHSL(0, 0.04, 0.12);
    this.rug.color.set(c.felt).lerp(new THREE.Color("#7d7a78"), 0.72);
  }
  setSize(size: number) { this.right.scale.set(size, 1, size); }
  strike() { /* The tabla is moved by hit(). */ }
  hit(stroke: Stroke, vel: number, own: boolean) { this.struck.push({ stroke, vel, own }); }

  /** Points round a circle on one of the heads, in the scene. */
  private circle(group: THREE.Group, r: number, x = 0, z = 0) {
    group.updateMatrixWorld();
    return Array.from({ length: 24 }, (_, i) => group.localToWorld(V(x + Math.cos((i / 12) * Math.PI) * r, 0.08, z + Math.sin((i / 12) * Math.PI) * r)));
  }

  /** One rectangle for each stroke, in the order of STROKES. Tun and Te share the black spot, the far half and the near half. */
  layout(w: number, h: number): Rect[] {
    const frame = this.frame.width > 0 && this.frame.height > 0 ? this.frame : { left: 0, top: h * 0.3, width: w, height: h * 0.7 };
    const cam = this.camera;
    const middle = V(0.2, 2.6, 0);
    const place = (units: number) => {
      const dist = units / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)));
      cam.aspect = w / h;
      cam.position.set(middle.x, middle.y + Math.sin(TILT) * dist, middle.z + Math.cos(TILT) * dist);
      cam.lookAt(middle);
      cam.clearViewOffset();
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
    };
    const box = (points: THREE.Vector3[]) => {
      const on = points.map((p) => toScreen(cam, w, h, p.clone()));
      const [l, r] = [Math.min(...on.map((p) => p.x)), Math.max(...on.map((p) => p.x))];
      const [t, b] = [Math.min(...on.map((p) => p.y)), Math.max(...on.map((p) => p.y))];
      return { left: l, top: t, width: r - l, height: b - t };
    };
    const size = this.right.scale.x;
    this.right.scale.set(1.1, 1, 1.1);
    // The widest drum decides the view, so a change of tuning is a change of drum and not of distance.
    const edges = [...this.circle(this.left, LEFT.r + 0.35), ...this.circle(this.right, RIGHT.r + 0.35), V(LEFT.at.x, 0, 2.45), V(RIGHT.at.x, 0, 2.3)];
    this.setSize(size);
    place(12);
    const first = box(edges);
    place(12 * Math.max(first.width / frame.width, first.height / frame.height));
    const now = box(edges);
    this.shift = frame.left + (frame.width - now.width) / 2 - now.left;
    this.lift = now.top - (frame.top + (frame.height - now.height) / 2);

    const spot = box(this.circle(this.right, RIGHT.spot.r));
    const rects: Record<Stroke, Rect> = {
      na: box(this.circle(this.right, RIGHT.r)), tin: box(this.circle(this.right, RIGHT.r * EDGE)),
      tun: { ...spot, height: spot.height / 2 }, te: { ...spot, top: spot.top + spot.height / 2, height: spot.height / 2 },
      ge: box(this.circle(this.left, LEFT.r)), ka: box(this.circle(this.left, LEFT.spot.r, LEFT.spot.x, LEFT.spot.z)),
    };
    return STROKES.map((s) => ({ ...rects[s], left: rects[s].left + this.shift, top: rects[s].top - this.lift }));
  }

  tick(now: number, _ease: number, look: Look) {
    for (const { stroke, vel, own } of this.struck) {
      const f = this.flashes.get(stroke)!;
      f.hit = now;
      // What the player strikes shines brighter than what the app plays.
      f.glow = own ? 0.85 : 0.35 + vel * 0.3;
    }
    this.struck = [];
    const colors = { home: look.home, signature: look.signature };
    for (const [stroke, f] of this.flashes) {
      const t = now - f.hit;
      // An open stroke rings on, and a closed one is over at once.
      const level = f.glow * Math.exp(-t * (f.closed ? 13 : 5.5));
      f.mesh.visible = t >= 0 && level > 0.01;
      if (!f.mesh.visible) continue;
      f.mat.color.copy(colors[kindOfStroke(stroke)]);
      f.mat.opacity = level;
    }
  }

  dispose() { this.textures.forEach((t) => t.dispose()); }
}
