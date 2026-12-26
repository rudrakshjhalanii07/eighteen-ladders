import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { clock } from "./audio";
import type { StageColors } from "./theme";
import { arc, type BallView } from "./juggle";
import { BLACK_LENGTH, BLACK_RISE, HIGH, LOW, MIDIS, WHITE_LENGTH, isBlack, keyX, touchPoint } from "./keys";

/** out: not in the scale. blank: an unmarked key. */
export type Mark = "home" | "signature" | "plain" | "out" | "blank" | "wrong";
export type Rect = { left: number; top: number; width: number; height: number };

const FOV = 8;
const TILT = THREE.MathUtils.degToRad(34);
const RADIUS = 0.27;
const TRAIL = 40;

const COLORS = {
  ivory: new THREE.Color("#e9e4d8"),
  ivoryOut: new THREE.Color("#4a4947"),
  ebony: new THREE.Color("#0c0c0d"),
  ebonyIn: new THREE.Color("#2b2b2e"),
  wrong: new THREE.Color("#c8463c"),
  dotOnWhite: new THREE.Color("#2a2a2c"),
  dotOnBlack: new THREE.Color("#e9e4d8"),
};

type Key = {
  midi: number;
  black: boolean;
  group: THREE.Group;
  mat: THREE.MeshPhysicalMaterial;
  dot: THREE.Mesh;
  dotMat: THREE.MeshStandardMaterial;
  mark: Mark;
  chord: boolean;
  hit: number;
};

export class Stage {
  onFrame?: (now: number) => BallView[];
  onLayout?: (rects: Rect[]) => void;

  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(FOV, 1, 10, 600);
  private keys: Key[] = [];
  private balls: { mesh: THREE.Mesh; ring: THREE.Mesh; ringMat: THREE.MeshBasicMaterial; path: THREE.Line; spots: Float32Array }[] = [];
  private observer: ResizeObserver;
  private raf = 0;
  private then = 0;
  private home = 60;
  private homeColor = new THREE.Color("#d29a35");
  private signatureColor = new THREE.Color("#4f93c8");
  private reserve = 176;

  constructor(private canvas: HTMLCanvasElement) {
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true }));
    r.setPixelRatio(Math.min(devicePixelRatio, 2));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.VSMShadowMap;
    r.toneMapping = THREE.NeutralToneMapping;

    const pmrem = new THREE.PMREMGenerator(r);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.38;
    pmrem.dispose();

    const lamp = new THREE.DirectionalLight("#ffeeda", 2.1);
    lamp.position.set(-6, 13, 2);
    lamp.target.position.set(0, 0, 2.5);
    lamp.castShadow = true;
    lamp.shadow.mapSize.set(2048, 2048);
    lamp.shadow.radius = 4;
    lamp.shadow.blurSamples = 14;
    lamp.shadow.bias = -0.0005;
    Object.assign(lamp.shadow.camera, { left: -10, right: 10, top: 7, bottom: -7, near: 1, far: 30 });
    this.scene.add(lamp, lamp.target);

    this.buildCase();
    this.buildKeys();
    this.buildBalls();
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(canvas);
    this.raf = requestAnimationFrame(this.loop);
  }

  private lacquer!: THREE.MeshPhysicalMaterial;
  private felt!: THREE.MeshStandardMaterial;

  private buildCase() {
    const lacquer = (this.lacquer = new THREE.MeshPhysicalMaterial({ color: "#101011", roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.12 }));
    const felt = (this.felt = new THREE.MeshStandardMaterial({ color: "#5e1a1f", roughness: 1 }));
    const box = (w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material) => {
      const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(w, h, d) * 0.2), mat);
      m.position.set(x, y, z);
      m.castShadow = m.receiveShadow = true;
      this.scene.add(m);
    };
    box(16.2, 1.2, 0.34, 0, 0.02, -0.27, lacquer);
    box(15.1, 0.1, 0.14, 0, 0.02, -0.03, felt);
    for (const side of [-1, 1]) box(0.52, 1.25, WHITE_LENGTH + 0.55, side * 7.82, -0.3, WHITE_LENGTH / 2 - 0.12, lacquer);
    box(16.2, 0.2, 0.3, 0, -0.9, WHITE_LENGTH + 0.12, lacquer);
  }

  private buildKeys() {
    const white = new RoundedBoxGeometry(0.965, 0.8, WHITE_LENGTH, 4, 0.05).translate(0, -0.4, WHITE_LENGTH / 2);
    const black = new RoundedBoxGeometry(0.56, 1, BLACK_LENGTH, 4, 0.07).translate(0, BLACK_RISE - 0.5, BLACK_LENGTH / 2);
    const disc = new THREE.CylinderGeometry(0.1, 0.1, 0.02, 32);
    for (const midi of MIDIS) {
      const b = isBlack(midi);
      const mat = new THREE.MeshPhysicalMaterial({ color: b ? COLORS.ebony : COLORS.ivory, roughness: b ? 0.42 : 0.5, clearcoat: b ? 0.4 : 0.25, clearcoatRoughness: 0.25 });
      const mesh = new THREE.Mesh(b ? black : white, mat);
      mesh.castShadow = mesh.receiveShadow = true;
      const dotMat = new THREE.MeshStandardMaterial({ roughness: 0.5 });
      const dot = new THREE.Mesh(disc, dotMat);
      const p = touchPoint(midi);
      dot.position.set(0, p.y + 0.004, p.z);
      dot.scale.setScalar(0.001);
      const group = new THREE.Group();
      group.position.x = keyX(midi);
      group.add(mesh, dot);
      this.scene.add(group);
      this.keys.push({ midi, black: b, group, mat, dot, dotMat, mark: "blank", chord: false, hit: -10 });
    }
  }

  private buildBalls() {
    const steel = new THREE.MeshPhysicalMaterial({ color: "#dcdad4", metalness: 1, roughness: 0.16, envMapIntensity: 2.6 });
    const sphere = new THREE.SphereGeometry(RADIUS, 40, 28);
    const ringGeo = new THREE.RingGeometry(0.93, 1, 64);
    for (let i = 0; i < 7; i++) {
      const mesh = new THREE.Mesh(sphere, steel);
      mesh.castShadow = true;
      const ringMat = new THREE.MeshBasicMaterial({ color: this.homeColor, transparent: true, depthTest: false, toneMapped: false });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.renderOrder = 2;
      const spots = new Float32Array(TRAIL * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(spots, 3));
      const path = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: "#e9e4d8", transparent: true, opacity: 0.32, toneMapped: false }));
      path.frustumCulled = false;
      mesh.visible = ring.visible = path.visible = false;
      this.scene.add(mesh, ring, path);
      this.balls.push({ mesh, ring, ringMat, path, spots });
    }
  }

  setTheme(c: StageColors) {
    this.homeColor = new THREE.Color(c.home);
    this.signatureColor = new THREE.Color(c.signature);
    this.lacquer.color.set(c.lacquer);
    this.felt.color.set(c.felt);
    this.balls.forEach((b) => b.ringMat.color.copy(this.homeColor));
  }
  setMarks(marks: Mark[]) { this.keys.forEach((k, i) => { k.mark = marks[i]; }); }
  setChord(pcs: number[]) { this.keys.forEach((k) => { k.chord = pcs.includes(k.midi % 12); }); }
  setHome(midi: number) {
    if (this.home === midi) return;
    this.home = midi;
    this.resize();
  }
  /** Height of the text above the keyboard, which the instrument must not cover. */
  setReserve(px: number) {
    if (Math.abs(this.reserve - px) < 1) return;
    this.reserve = px;
    this.resize();
  }
  strike(midi: number) { if (midi >= LOW && midi <= HIGH) this.keys[midi - LOW].hit = clock(); }

  private resize() {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    // A phone shows the octave from home; wider screens show the whole keyboard.
    const narrow = w < 720;
    const units = narrow ? 8.4 : 17.6;
    const focus = narrow ? (keyX(this.home) + keyX(this.home + 12)) / 2 : 0;
    const mid = WHITE_LENGTH / 2;
    this.camera.aspect = w / h;
    const at = (x: number, y: number, z: number) => {
      const v = new THREE.Vector3(x, y, z).project(this.camera);
      return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h };
    };
    const aim = (span: number) => {
      const dist = (units * h) / (span * 2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)));
      this.camera.position.set(focus, Math.sin(TILT) * dist, mid + Math.cos(TILT) * dist);
      this.camera.lookAt(focus, 0, mid);
      this.camera.clearViewOffset();
      this.camera.updateMatrixWorld();
      const foot = at(focus, -1, WHITE_LENGTH + 0.27).y;
      return { foot, tall: foot - at(focus, 0.62, -0.44).y };
    };
    // Fill the width unless that would cover the text above the keyboard.
    const room = Math.max(120, h - this.reserve);
    const { tall } = aim(w);
    const { foot } = aim(tall > room ? (w * room) / tall : w);
    this.camera.setViewOffset(w, h, 0, foot - h + 12, w, h);

    this.onLayout?.(
      MIDIS.map((m) => {
        const b = isBlack(m);
        const x = keyX(m);
        const y = b ? BLACK_RISE : 0;
        const half = b ? 0.29 : 0.5;
        const end = b ? BLACK_LENGTH : WHITE_LENGTH;
        const c = at(x - half, y, end * 0.7);
        const d = at(x + half, y, end * 0.7);
        const top = at(x, y, 0).y;
        return { left: c.x, width: d.x - c.x, top, height: at(x, y, end).y - top };
      }),
    );
  }

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    const now = clock();
    const dt = Math.min(0.05, now - this.then);
    this.then = now;
    const ease = 1 - Math.exp(-dt * 14);

    for (const k of this.keys) {
      const on = k.mark === "home" || k.mark === "signature" || k.mark === "plain" || k.mark === "wrong";
      const base = k.black ? (on ? COLORS.ebonyIn : COLORS.ebony) : k.mark === "out" ? COLORS.ivoryOut : COLORS.ivory;
      k.mat.color.lerp(base, ease);
      const tint =
        k.mark === "home" ? this.homeColor : k.mark === "signature" ? this.signatureColor : k.mark === "wrong" ? COLORS.wrong
          : k.black ? COLORS.dotOnBlack : COLORS.dotOnWhite;
      if (on) k.dotMat.color.lerp(tint, ease);
      const size = on ? (k.chord ? 1.75 : 1) : 0.001;
      k.dot.visible = on || k.dot.scale.x > 0.05;
      k.dot.scale.setScalar(k.dot.scale.x + (size - k.dot.scale.x) * ease);
      const t = now - k.hit;
      const down = t < 0.16 ? Math.min(1, t / 0.025) : Math.exp(-(t - 0.16) * 16);
      k.group.rotation.x = down * 0.045;
      k.mat.emissive.copy(k.mark === "signature" ? this.signatureColor : this.homeColor);
      k.mat.emissiveIntensity = t < 1.5 ? Math.exp(-t * 4) * (k.black ? 0.7 : 0.38) : 0;
    }

    const views = this.onFrame?.(now) ?? [];
    this.balls.forEach((b, i) => {
      const v = views[i];
      const f = v?.flight;
      b.mesh.visible = !!v;
      b.path.visible = !!f;
      b.ring.visible = !!f && f.near > 0;
      if (!v) return;
      b.mesh.position.set(v.at.x, v.at.y + RADIUS, v.at.z);
      b.mesh.scale.setScalar(Math.max(0.001, v.scale));
      if (!f) return;
      for (let n = 0; n < TRAIL; n++) {
        const p = arc(f, f.p + ((1 - f.p) * n) / (TRAIL - 1));
        b.spots.set([p.x, p.y + RADIUS * (1 - n / (TRAIL - 1)) + 0.02, p.z], n * 3);
      }
      b.path.geometry.attributes.position.needsUpdate = true;
      b.ring.position.set(f.to.x, f.to.y + 0.03, f.to.z);
      b.ring.scale.setScalar(0.3 + (1 - f.near) * 0.9);
      b.ringMat.opacity = f.near;
    });
    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    cancelAnimationFrame(this.raf);
    this.observer.disconnect();
    this.scene.traverse((o) => {
      if (o instanceof THREE.Mesh || o instanceof THREE.Line) {
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      }
    });
    this.scene.environment?.dispose();
    this.renderer.dispose();
  }
}
