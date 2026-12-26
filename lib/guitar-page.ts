import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { SPOTS, TUNING, midiAt, spotIndex, type Spot } from "./guitar";
import type { Point } from "./keys";
import { FOV, aim, light, toScreen, type Look, type Page, type Rect } from "./page";
import type { StageColors } from "./theme";
import { HOLE, rosewood, spruceTop, tortoise, winding } from "./wood";

/*
 * A 14-fret acoustic, modelled in millimetres and lying on its side. x runs along the strings
 * from the nut, y points out of the fretboard, and z runs across it towards the low E.
 * It is then turned round to face the viewer the way a right-handed player holds it:
 * body on the left, headstock on the right, low E on top.
 */
const SCALE_LENGTH = 648;
const ALL_FRETS = 20;
const BOARD_END = 447;
const JOINT = 360;
const TOP = -6;
const RADIUS = 400;
const HEAD_ANGLE = 0.24;

const VIEW = { left: -40, right: 524 };
const UNIT = 17.6 / (VIEW.right - VIEW.left);
const CENTER = (VIEW.left + VIEW.right) / 2;
/** The guitar leans towards the viewer, so its face is seen almost straight on. */
const BODY_END = 864;
const LEAN = THREE.MathUtils.degToRad(40);
const DOT = 4.1;
const WHITE = new THREE.Color("#ffffff");
const OPEN_X = -11.5;
/** Where the strings can be strummed, between the end of the fretboard and the far side of the hole. */
const STRUM = { left: 452, right: 524 };

const fretX = (n: number) => SCALE_LENGTH * (1 - 2 ** (-n / 12));
const boardHalf = (x: number) => 26 + (5.6 * Math.max(0, x)) / fretX(12);
const crown = (z: number) => (-z * z) / (2 * RADIUS);
/** The strings fan out from the nut to the bridge. */
const stringZ = (s: number, x: number) => (2.5 - s) * (8.6 + (2.3 * x) / SCALE_LENGTH);
const stringY = (s: number, x: number) => 1.7 + (4.1 * x) / SCALE_LENGTH + crown(stringZ(s, x));
const spotX = (s: Spot) => (s.fret === 0 ? OPEN_X : fretX(s.fret - 1) + (fretX(s.fret) - fretX(s.fret - 1)) * 0.5);

const STRINGS = [
  { gauge: 1.42, wound: true }, { gauge: 1.14, wound: true }, { gauge: 0.9, wound: true },
  { gauge: 0.7, wound: true }, { gauge: 0.52, wound: false }, { gauge: 0.42, wound: false },
];

type Dot = { spot: Spot; pc: number; mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; size: number; color: THREE.Color; hit: number };
type Wire = {
  mat: THREE.MeshStandardMaterial; ring: THREE.Mesh; ringMat: THREE.MeshBasicMaterial;
  shake: { value: number }; from: { value: number }; press: { value: number };
  hit: number; fret: number;
};

const OUTSIDE = new THREE.Color("#d9d2c4");

/** How brightly a played note is lit: full while it is struck, then fading. */
const lit = (t: number) => (t < 0.25 ? 1 : t < 2 ? Math.exp(-(t - 0.25) * 4.5) : 0);

/** The same for a chord, where up to six notes light at once: it swells gently and takes its time to fade. */
const swell = (t: number) => {
  if (t < 0 || t > 3) return 0;
  const rise = Math.min(1, t / 0.1);
  return rise * rise * (3 - 2 * rise) * Math.exp(-Math.max(0, t - 0.1) * 2.4);
};

/** Joins cross-sections, each a list of [y, z] with the same number of points, into one skin. */
function loft(sections: { x: number; ring: [number, number][] }[], closed = true) {
  const around = sections[0].ring.length;
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const length = sections[sections.length - 1].x - sections[0].x || 1;
  sections.forEach(({ x, ring }) => {
    for (const [y, z] of ring) {
      position.push(x, y, z);
      uv.push((x - sections[0].x) / length, z / 70 + 0.5);
    }
  });
  for (let i = 0; i < sections.length - 1; i++) {
    for (let j = 0; j < (closed ? around : around - 1); j++) {
      const a = i * around + j;
      const b = i * around + ((j + 1) % around);
      index.push(a, b, a + around, b, b + around, a + around);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

const steps = (n: number) => Array.from({ length: n + 1 }, (_, i) => i / n);

/** Half of the body, from the neck joint round to the end pin. The other half mirrors it. */
const HALF: [number, number][] = [
  [360, 0], [360.3, 30], [362, 66], [369, 98], [386, 124], [414, 140], [450, 146], [488, 141], [528, 130], [566, 125],
  [604, 132], [644, 153], [688, 178], [736, 192], [786, 188], [826, 160], [850, 112], [859, 54], [861, 0],
];

export class GuitarPage implements Page {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(FOV, 1, 10, 600);
  lamp: THREE.DirectionalLight;
  lift = 0;
  ball = { scale: 0.62, tilt: LEAN };
  /** How far the body carries on past the left edge of the stage, in pixels. */
  overhang = 0;
  /** Whether only the hand position fits, as on a phone. */
  narrow = false;
  private guitar = new THREE.Group();
  private dots: Dot[] = [];
  private wires: Wire[] = [];
  private path = new Set<number>();
  private all = false;
  private focus: Spot[] = [];
  /** The chord being held, if any. */
  private shape: Spot[] = [];
  /** The last place the player touched, or -1. */
  private touched = -1;
  private struck: { midi: number; spot?: Spot }[] = [];
  private textures: THREE.Texture[] = [];
  private top!: THREE.MeshPhysicalMaterial;
  private wrong = new THREE.Color("#c8463c");
  private shade = new THREE.Color("#33261f");
  private tint = new THREE.Color();
  private hot = new THREE.Color();

  constructor(private env: THREE.Texture) {
    this.lamp = light(this.scene, env);
    this.lamp.shadow.radius = 2.5;
    this.guitar.scale.setScalar(UNIT);
    this.guitar.position.x = CENTER * UNIT;
    this.guitar.rotation.set(LEAN, Math.PI, 0);
    this.scene.add(this.guitar);
    this.buildBody();
    this.buildNeck();
    this.buildHead();
    this.buildStrings();
    this.buildDots();
    this.guitar.updateMatrixWorld(true);
  }

  // Building --------------------------------------------------------------

  private keep(t: THREE.Texture) {
    this.textures.push(t);
    return t;
  }

  private add(geometry: THREE.BufferGeometry, material: THREE.Material, to: THREE.Object3D = this.guitar) {
    const m = new THREE.Mesh(geometry, material);
    m.castShadow = m.receiveShadow = true;
    to.add(m);
    return m;
  }

  private metal(color: string, roughness: number) {
    return new THREE.MeshStandardMaterial({ color, metalness: 1, roughness, envMap: this.env, envMapIntensity: 1.25 });
  }

  private buildBody() {
    const half = new THREE.SplineCurve(HALF.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(180);
    const outline = [...half, ...half.slice(1, -1).reverse().map((p) => new THREE.Vector2(p.x, -p.y))];
    const [x0, w, h] = [355, 512, 400];

    const shape = new THREE.Shape(outline);
    const hole = new THREE.Path();
    hole.absarc(HOLE.x, 0, HOLE.r, 0, Math.PI * 2, true);
    shape.holes.push(hole);
    const flat = new THREE.ShapeGeometry(shape, 72);
    const p = flat.attributes.position;
    const uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) uv.set([(p.getX(i) - x0) / w, p.getY(i) / h + 0.5], i * 2);
    flat.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    this.top = new THREE.MeshPhysicalMaterial({ map: this.keep(spruceTop(outline, x0, w, h)), roughness: 0.52, clearcoat: 0.65, clearcoatRoughness: 0.16 });
    this.add(flat.rotateX(-Math.PI / 2).translate(0, TOP, 0), this.top);

    // The rim of the hole shows how thin the top is, and the dark behind it is the inside of the back.
    const raw = new THREE.MeshStandardMaterial({ color: "#a97a4a", roughness: 0.9, side: THREE.DoubleSide });
    this.add(new THREE.CylinderGeometry(HOLE.r, HOLE.r, 3, 72, 1, true).translate(HOLE.x, TOP - 1.5, 0), raw);
    const inside = new THREE.MeshStandardMaterial({ color: "#3a2216", roughness: 1 });
    this.add(new THREE.PlaneGeometry(300, 260).rotateX(-Math.PI / 2).translate(HOLE.x + 40, TOP - 92, 0), inside);

    const mahogany = new THREE.MeshPhysicalMaterial({ color: "#5a2b19", roughness: 0.42, clearcoat: 0.8, clearcoatRoughness: 0.12, side: THREE.DoubleSide });
    const wall = outline.concat(outline[0]);
    const side: number[] = [];
    const index: number[] = [];
    wall.forEach((q, i) => {
      side.push(q.x, TOP, -q.y, q.x, TOP - 100, -q.y);
      if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
    });
    const sides = new THREE.BufferGeometry();
    sides.setAttribute("position", new THREE.Float32BufferAttribute(side, 3));
    sides.setIndex(index);
    sides.computeVertexNormals();
    this.add(sides, mahogany);

    const edge = new THREE.CatmullRomCurve3(outline.filter((_, i) => i % 3 === 0).map((q) => new THREE.Vector3(q.x, TOP - 1, -q.y)), true);
    this.add(new THREE.TubeGeometry(edge, 420, 1.7, 8, true), new THREE.MeshPhysicalMaterial({ color: "#efe3c8", roughness: 0.35, clearcoat: 0.6 }));

    // The pickguard hugs the rosette on the treble side.
    const guard = new THREE.Shape();
    guard.absarc(HOLE.x, 0, HOLE.r + 22.5, Math.PI * 0.62, Math.PI * 0.03, true);
    guard.bezierCurveTo(588, 22, 610, 52, 606, 84);
    guard.bezierCurveTo(602, 112, 560, 112, 530, 104);
    guard.bezierCurveTo(500, 97, 478, 90, HOLE.x + Math.cos(Math.PI * 0.62) * (HOLE.r + 22.5), Math.sin(Math.PI * 0.62) * (HOLE.r + 22.5));
    const plate = new THREE.ExtrudeGeometry(guard, { depth: 0.8, bevelSize: 0.5, bevelThickness: 0.5, bevelSegments: 3, curveSegments: 48 });
    const shell = this.keep(tortoise());
    shell.repeat.set(1 / 140, 1 / 140);
    shell.offset.set(-470 / 140, 0);
    this.add(plate.rotateX(-Math.PI / 2).translate(0, TOP + 0.2, 0), new THREE.MeshPhysicalMaterial({ map: shell, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.06 }));

    const dark = new THREE.MeshStandardMaterial({ map: this.keep(rosewood(150, 36, 9)), roughness: 0.6 });
    this.add(new RoundedBoxGeometry(34, 8, 152, 4, 3).translate(SCALE_LENGTH + 6, TOP + 4, 0), dark);
    const bone = new THREE.MeshPhysicalMaterial({ color: "#f1e8d2", roughness: 0.4, clearcoat: 0.4 });
    this.add(new RoundedBoxGeometry(2.8, 6, 74, 3, 1).translate(SCALE_LENGTH, TOP + 9, 0), bone);
    TUNING.forEach((_, s) => this.add(new THREE.SphereGeometry(3.4, 20, 12).scale(1, 0.7, 1).translate(SCALE_LENGTH + 14, TOP + 8.6, stringZ(s, SCALE_LENGTH + 14)), bone));
  }

  private buildNeck() {
    const board = (x: number) => {
      const half = boardHalf(x);
      const top = steps(16).map((t): [number, number] => { const z = half - 2 * half * t; return [crown(z), z]; });
      return { x, ring: ([[TOP, half], ...top, [TOP, -half]] as [number, number][]).reverse() };
    };
    const wood = new THREE.MeshPhysicalMaterial({ map: this.keep(rosewood(BOARD_END, 72)), roughness: 0.5, clearcoat: 0.18, clearcoatRoughness: 0.45 });
    // Flat shading keeps the long top edges crisp; the crown is shallow enough not to show facets.
    const skin = loft(steps(24).map((t) => board(t * BOARD_END))).toNonIndexed();
    skin.computeVertexNormals();
    this.add(skin, wood);
    const cap = new THREE.PlaneGeometry(boardHalf(BOARD_END) * 2, 5.4).rotateY(Math.PI / 2).translate(BOARD_END, TOP / 2 - 0.4, 0);
    this.add(cap, wood);

    const neck = new THREE.MeshPhysicalMaterial({ color: "#6b351f", roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.25, side: THREE.DoubleSide });
    const belly = (x: number, deep: number) => ({
      x,
      ring: steps(18).map((t): [number, number] => [TOP - Math.sin(t * Math.PI) ** 0.8 * deep, boardHalf(x) * Math.cos(t * Math.PI)]),
    });
    this.add(loft([belly(-2, 15), belly(150, 16), belly(300, 18), belly(335, 34), belly(JOINT, 88)], false), neck);

    // Each fret is a bead of nickel silver that follows the curve of the board.
    const beads = Array.from({ length: ALL_FRETS }, (_, i) => {
      const x = fretX(i + 1);
      const half = boardHalf(x) - 0.3;
      const bead = loft(
        steps(18).map((t) => {
          const z = -half + 2 * half * t;
          const tall = 1.25 * Math.min(1, (1 - Math.abs(t * 2 - 1)) * 14 + 0.15);
          return { x: z, ring: steps(8).map((a): [number, number] => [crown(z) + Math.sin(a * Math.PI) * tall, Math.cos(a * Math.PI) * 1.05]) };
        }),
        false,
      );
      return bead.rotateY(-Math.PI / 2).translate(x, 0, 0);
    });
    const fret = this.metal("#a8a49a", 0.3);
    fret.side = THREE.DoubleSide;
    this.add(mergeGeometries(beads)!, fret);

    const pearl = new THREE.MeshPhysicalMaterial({ color: "#aeb4ae", roughness: 0.22, iridescence: 0.9, iridescenceIOR: 1.7, iridescenceThicknessMinimum: 180, iridescenceThicknessMaximum: 480, clearcoat: 0.6 });
    const inlay = (n: number, z: number, r = 2.7) => {
      const x = (fretX(n) + fretX(n - 1)) / 2;
      const m = this.add(new THREE.CylinderGeometry(r, r, 0.3, 40).translate(x, crown(z) + 0.02, z), pearl);
      m.castShadow = false;
    };
    [3, 5, 7, 9, 15, 17, 19].forEach((n) => inlay(n, 0));
    [-1, 1].forEach((side) => inlay(12, side * stringZ(1.5, fretX(12))));
    // The player's own markers, along the edge of the board.
    const marker = new THREE.MeshStandardMaterial({ color: "#efe6d0", roughness: 0.5 });
    for (const n of [3, 5, 7, 9, 12, 15]) {
      const x = (fretX(n) + fretX(n - 1)) / 2;
      (n === 12 ? [-4, 4] : [0]).forEach((shift) => this.add(new THREE.CylinderGeometry(1, 1, 0.4, 20).rotateX(Math.PI / 2).translate(x + shift, -3.4, boardHalf(x) + 0.05), marker));
    }

    const bone = new THREE.MeshPhysicalMaterial({ color: "#f3ead4", roughness: 0.38, clearcoat: 0.5 });
    this.add(new RoundedBoxGeometry(5, 8.4, 52, 4, 1.2).translate(-2.5, -2.4, 0), bone);
  }

  private buildHead() {
    const head = new THREE.Group();
    head.position.set(-4, -1.6, 0);
    head.rotation.z = HEAD_ANGLE;
    this.guitar.add(head);

    const shape = new THREE.Shape();
    shape.moveTo(0, 25.5);
    shape.bezierCurveTo(-14, 26, -22, 35, -36, 36);
    shape.lineTo(-184, 39);
    shape.bezierCurveTo(-190, 20, -186, 8, -193, 0);
    shape.bezierCurveTo(-186, -8, -190, -20, -184, -39);
    shape.lineTo(-36, -36);
    shape.bezierCurveTo(-22, -35, -14, -26, 0, -25.5);
    const back = new THREE.ExtrudeGeometry(shape, { depth: 13, bevelSize: 0.8, bevelThickness: 0.8, bevelSegments: 3, curveSegments: 24 });
    this.add(back.rotateX(-Math.PI / 2).translate(0, -16, 0), new THREE.MeshPhysicalMaterial({ color: "#6b351f", roughness: 0.45, clearcoat: 0.6 }), head);
    const veneer = new THREE.ExtrudeGeometry(shape, { depth: 1.2, bevelSize: 0.5, bevelThickness: 0.4, bevelSegments: 2, curveSegments: 24 });
    const grain = this.keep(rosewood(200, 90, 5));
    grain.repeat.set(1 / 200, 1 / 90);
    grain.offset.set(1, 0.5);
    this.add(veneer.rotateX(-Math.PI / 2).translate(0, -1.8, 0), new THREE.MeshPhysicalMaterial({ map: grain, roughness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.12 }), head);

    const chrome = this.metal("#d8d8d6", 0.14);
    const steel = this.metal("#d9d6cd", 0.28);
    const bronze = this.metal("#b98a55", 0.36);
    TUNING.forEach((_, s) => {
      const low = s < 3;
      const row = low ? s : 5 - s;
      const x = -44 - row * 46;
      const z = (low ? 1 : -1) * (24 + row);
      this.add(new THREE.CylinderGeometry(6.6, 7, 1.6, 32).translate(x, 0.4, z), chrome, head);
      this.add(new THREE.CylinderGeometry(3, 3, 11, 24).translate(x, 5.5, z), chrome, head);
      this.add(new THREE.CylinderGeometry(1.6, 1.6, 26, 12).rotateX(Math.PI / 2).translate(x, -10, z + (low ? 22 : -22)), chrome, head);
      this.add(new RoundedBoxGeometry(17, 9, 10, 4, 4).translate(x, -10, z + (low ? 36 : -36)), chrome, head);
      const { gauge, wound } = STRINGS[s];
      const wire = wound ? bronze : steel;
      const from = new THREE.Vector3(0, 3.2, stringZ(s, 0));
      const to = new THREE.Vector3(x + 1, 6, z - (low ? 3 : -3));
      this.add(new THREE.TubeGeometry(new THREE.LineCurve3(from, to), 1, gauge / 2, 8), wire, head);
      for (let turn = 0; turn < 3; turn++) this.add(new THREE.TorusGeometry(3 + gauge / 2, gauge / 2, 8, 28).rotateX(Math.PI / 2).translate(x, 6 - turn * gauge * 1.05, z), wire, head);
    });
  }

  private buildStrings() {
    const ridges = this.keep(winding());
    const halo = new THREE.RingGeometry(DOT * 0.82, DOT, 48).rotateX(-Math.PI / 2);
    ridges.repeat.set(SCALE_LENGTH / 1.3, 1);
    TUNING.forEach((_, s) => {
      const { gauge, wound } = STRINGS[s];
      const at = (x: number) => new THREE.Vector3(x, stringY(s, x), stringZ(s, x));
      const mat = this.metal(wound ? "#c9955c" : "#e6e3da", wound ? 0.34 : 0.2);
      // Only one note sounds on a string, so each string needs a single ring.
      const ringMat = new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, toneMapped: false });
      const ring = new THREE.Mesh(halo, ringMat);
      ring.renderOrder = 2;
      ring.visible = false;
      this.guitar.add(ring);
      const wire: Wire = { mat, ring, ringMat, shake: { value: 0 }, from: { value: 0 }, press: { value: 0 }, hit: -10, fret: 0 };
      if (wound) mat.map = ridges;
      // A plucked string swings most in the middle of the part that is free to move.
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uShake = wire.shake;
        shader.uniforms.uFrom = wire.from;
        shader.uniforms.uPress = wire.press;
        shader.vertexShader = shader.vertexShader
          .replace("#include <common>", "#include <common>\nuniform float uShake;\nuniform float uFrom;\nuniform float uPress;")
          .replace(
            "#include <begin_vertex>",
            `#include <begin_vertex>
            float along = clamp((position.x - uFrom) / (${SCALE_LENGTH.toFixed(1)} - uFrom), 0.0, 1.0);
            transformed.z += uShake * (sin(along * PI) + 0.25 * sin(along * PI * 2.0));
            float dip = (position.x - uFrom + 5.0) / 14.0;
            transformed.y -= uPress * exp(-dip * dip);`,
          );
      };
      this.add(new THREE.TubeGeometry(new THREE.LineCurve3(at(-1), at(SCALE_LENGTH)), 260, gauge / 2, 10), mat);
      const pin = new THREE.Vector3(SCALE_LENGTH + 13, TOP + 8, stringZ(s, SCALE_LENGTH + 13));
      this.add(new THREE.TubeGeometry(new THREE.LineCurve3(at(SCALE_LENGTH), pin), 1, gauge / 2, 8), mat);
      this.wires.push(wire);
    });
  }

  private buildDots() {
    const disc = new THREE.CylinderGeometry(DOT, DOT, 0.7, 40);
    for (const spot of SPOTS) {
      const mat = new THREE.MeshStandardMaterial({ roughness: 0.55 });
      const mesh = new THREE.Mesh(disc, mat);
      const x = spotX(spot);
      // Open strings are marked behind the nut, where the headstock falls away.
      mesh.position.set(x, stringY(spot.string, x) + 1.6, stringZ(spot.string, x));
      mesh.scale.setScalar(0.001);
      mesh.castShadow = true;
      this.guitar.add(mesh);
      this.dots.push({ spot, pc: midiAt(spot) % 12, mesh, mat, size: 0, color: new THREE.Color("#74b894"), hit: -10 });
    }
  }

  // Playing ---------------------------------------------------------------

  setTheme(c: StageColors) { this.top.color.set(c.spruce); }

  setPath(path: Spot[], all: boolean) {
    this.path = new Set(path.map(spotIndex));
    this.focus = path;
    this.all = all;
  }

  setTouched(spot: Spot | null) { this.touched = spot ? spotIndex(spot) : -1; }
  setShape(shape: Spot[]) { this.shape = shape; }

  strike(midi: number, spot?: Spot) { this.struck.push({ midi, spot }); }

  touchPoint(s: Spot): Point {
    const x = spotX(s);
    const p = this.guitar.localToWorld(new THREE.Vector3(x, stringY(s.string, x) + 2, stringZ(s.string, x)));
    return { x: p.x, y: p.y, z: p.z };
  }

  layout(w: number, h: number, reserve: number) {
    const at = (x: number, y: number, z: number) => toScreen(this.camera, w, h, this.guitar.localToWorld(new THREE.Vector3(x, y, z)));
    // A phone shows the hand position being learned; wider screens show the neck and part of the body.
    const narrow = (this.narrow = w < 720 && this.focus.length > 0);
    const frets = (this.shape.length ? this.shape : this.focus).map((s) => s.fret);
    const left = narrow ? Math.max(VIEW.left + 14, fretX(Math.max(0, Math.min(...frets) - 1)) - 24) : VIEW.left;
    const right = narrow ? Math.max(left + 150, fretX(Math.max(...frets)) + 12) : VIEW.right;
    const room = Math.max(120, h - reserve);
    // A chord on a phone is drawn larger, so its notes can be read.
    const tall = (w * (narrow && this.shape.length ? 66 : 92)) / (right - left);
    const span = tall > room ? (w * room) / tall : w;
    // When height is the limit, the extra width shows more of the body.
    const middle = narrow ? (left + right) / 2 : left + ((right - left) * w) / span / 2;
    aim(this.camera, w, h, (right - left) * UNIT, span, (CENTER - middle) * UNIT, 0);
    this.overhang = Math.max(0, -at(BODY_END, TOP, 0).x);
    this.lift = at(middle, 0, 0).y - (reserve + room * 0.5);

    const cell = (string: number, x: number, from: number, to: number): Rect => {
      const half = Math.abs(stringZ(0, x) - stringZ(1, x)) / 2;
      const y = stringY(string, x) + 2;
      const z = stringZ(string, x);
      const a = at(from, y, z - half);
      const b = at(to, y, z + half);
      return { left: Math.min(a.x, b.x), width: Math.abs(b.x - a.x), top: Math.min(a.y, b.y) - this.lift, height: Math.abs(b.y - a.y) };
    };
    return [
      ...SPOTS.map((s) => (s.fret ? cell(s.string, spotX(s), fretX(s.fret - 1), fretX(s.fret)) : cell(s.string, OPEN_X, OPEN_X * 2, 0))),
      ...TUNING.map((_, s) => cell(s, (STRUM.left + STRUM.right) / 2, STRUM.left, STRUM.right)),
    ];
  }

  tick(now: number, ease: number, look: Look) {
    for (const { spot } of this.struck) {
      if (!spot) continue;
      this.dots[spotIndex(spot)].hit = now;
      Object.assign(this.wires[spot.string], { hit: now, fret: spot.fret });
    }
    this.struck = [];
    this.hot.copy(look.home).lerp(WHITE, 0.08);

    const { chord } = look;
    const shape = new Set(this.shape.map(spotIndex));
    // Dots come and go at half the pace of everything else.
    const gentle = 1 - Math.sqrt(1 - ease);
    for (const d of this.dots) {
      const mark = look.marks[d.pc];
      const tone = chord && shape.has(spotIndex(d.spot)) ? chord.pcs.indexOf(d.pc) : -1;
      // Under a chord the fingering steps back. Open strings of a chord are drawn as rings by the page.
      const touched = tone < 0 && spotIndex(d.spot) === this.touched;
      const main = tone >= 0 || touched || (!shape.size && this.path.has(spotIndex(d.spot)));
      const on = tone >= 0 ? d.spot.fret > 0 : touched || (mark !== "out" && mark !== "blank" && !chord?.solo && (this.path.has(spotIndex(d.spot)) || this.all));
      const soft = tone >= 0;
      const glow = soft ? swell(now - d.hit) : lit(now - d.hit);
      const size = on ? (tone >= 0 ? 1.05 : main ? 1 : 0.8) * (chord && !shape.size && chord.pcs.includes(d.pc) ? 1.14 : 1) : glow > 0.05 ? 0.8 : 0.001;
      d.size += (size - d.size) * gentle;
      d.mesh.scale.setScalar(d.size * (1 + glow * (soft ? 0.17 : 0.32)));
      d.mesh.visible = d.size > 0.05;
      if (!d.mesh.visible && !soft) continue;
      this.tint.copy(tone >= 0 ? [look.home, look.signature, look.plain][tone] : mark === "home" ? look.home : mark === "signature" ? look.signature : mark === "wrong" ? this.wrong : look.plain);
      // A touched note takes its colour from the chord or the scale, and stays plain if it belongs to neither.
      if (touched && shape.size) this.tint.copy([look.home, look.signature, look.plain][chord?.pcs.indexOf(d.pc) ?? -1] ?? OUTSIDE);
      else if (touched && (mark === "out" || mark === "blank")) this.tint.copy(OUTSIDE);
      if (!main && on) this.tint.lerp(this.shade, 0.72);
      d.color.lerp(this.tint, gentle);
      // Mostly its own light, so the colour stays vivid under the lamp.
      // In a chord each note keeps its own colour and brightens.
      d.mat.color.copy(d.color).lerp(this.shade, soft ? 0 : glow);
      d.mat.emissive.copy(soft ? d.color : this.hot);
      d.mat.emissiveIntensity = glow * (soft ? 0.6 : 1.25);
    }

    for (const w of this.wires) {
      const t = now - w.hit;
      const string = this.wires.indexOf(w);
      const soft = shape.has(spotIndex({ string, fret: w.fret }));
      const glow = soft ? swell(t) * 0.5 : lit(t);
      w.mat.emissive.copy(look.home);
      w.mat.emissiveIntensity = glow * 0.9;
      // A chord's halos are fainter, slower and in the colour of each note.
      const life = soft ? 0.95 : 0.7;
      w.ring.visible = t < life;
      if (w.ring.visible) {
        const x = spotX({ string, fret: w.fret });
        w.ring.position.set(x, stringY(string, x) + 2.4, stringZ(string, x));
        w.ring.scale.setScalar(1.35 + (soft ? 0.75 : 1.5) * (1 - (1 - t / life) ** 3));
        w.ringMat.color.copy(soft ? this.dots[spotIndex({ string, fret: w.fret })].color : this.hot);
        w.ringMat.opacity = (1 - t / life) * (soft ? 0.5 : 1);
      }
      w.from.value = fretX(w.fret);
      // Too fast to follow, so the frames catch it at different points and the eye sees a blur.
      w.shake.value = t < 2.5 ? (soft ? 1 : 1.5) * Math.exp(-t * 2.6) * Math.sin(now * 187) * (1 - w.fret / 40) : 0;
      w.press.value = !soft && w.fret && t < 0.6 ? 1.3 * Math.min(1, (0.6 - t) * 6) : 0;
    }
  }

  dispose() { this.textures.forEach((t) => t.dispose()); }
}
