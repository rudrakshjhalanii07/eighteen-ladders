import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { BLACK_LENGTH, BLACK_RISE, HIGH, LOW, MIDIS, WHITE_LENGTH, isBlack, keyX, touchPoint } from "./keys";
import { FOV, aim, light, toScreen, type Look, type Page } from "./page";
import type { StageColors } from "./theme";

const COLORS = {
  ivory: new THREE.Color("#e9e4d8"),
  ivoryOut: new THREE.Color("#4a4947"),
  ebony: new THREE.Color("#0c0c0d"),
  ebonyIn: new THREE.Color("#2b2b2e"),
  wrong: new THREE.Color("#c8463c"),
};

type Key = {
  midi: number;
  black: boolean;
  group: THREE.Group;
  mat: THREE.MeshPhysicalMaterial;
  dot: THREE.Mesh;
  dotMat: THREE.MeshStandardMaterial;
  hit: number;
};

export class PianoPage implements Page {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(FOV, 1, 10, 600);
  lamp: THREE.DirectionalLight;
  lift = 0;
  ball = { scale: 1, tilt: 0 };
  /** The home key, which a phone centres its single octave on. */
  home = 60;
  private keys: Key[] = [];
  private struck: { midi: number }[] = [];
  private lacquer = new THREE.MeshPhysicalMaterial({ color: "#101011", roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.12 });
  private felt = new THREE.MeshStandardMaterial({ color: "#5e1a1f", roughness: 1 });

  constructor(env: THREE.Texture) {
    this.lamp = light(this.scene, env);
    this.buildCase();
    this.buildKeys();
  }

  private buildCase() {
    const { lacquer, felt } = this;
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
      this.keys.push({ midi, black: b, group, mat, dot, dotMat, hit: -10 });
    }
  }

  fingered = new Set<number>();
  private stain = new THREE.Color();

  setTheme(c: StageColors) {
    this.lacquer.color.set(c.lacquer);
    this.felt.color.set(c.felt);
  }

  strike(midi: number) {
    if (midi >= LOW && midi <= HIGH) this.struck.push({ midi });
  }

  layout(w: number, h: number, reserve: number) {
    // A phone shows the octave from home; wider screens show the whole keyboard.
    const narrow = w < 720;
    const units = narrow ? 8.4 : 17.6;
    const focus = narrow ? (keyX(this.home) + keyX(this.home + 12)) / 2 : 0;
    const at = (x: number, y: number, z: number) => toScreen(this.camera, w, h, new THREE.Vector3(x, y, z));
    const fit = (span: number) => {
      aim(this.camera, w, h, units, span, focus, WHITE_LENGTH / 2);
      const foot = at(focus, -1, WHITE_LENGTH + 0.27).y;
      return { foot, tall: foot - at(focus, 0.62, -0.44).y };
    };
    // Fill the width unless that would cover the text above the keyboard.
    const room = Math.max(120, h - reserve);
    const { tall } = fit(w);
    const { foot } = fit(tall > room ? (w * room) / tall : w);
    this.lift = foot - h + 12;

    return MIDIS.map((m) => {
      const b = isBlack(m);
      const x = keyX(m);
      const y = b ? BLACK_RISE : 0;
      const half = b ? 0.29 : 0.5;
      const end = b ? BLACK_LENGTH : WHITE_LENGTH;
      const c = at(x - half, y, end * 0.7);
      const d = at(x + half, y, end * 0.7);
      const top = at(x, y, 0).y;
      return { left: c.x, width: d.x - c.x, top: top - this.lift, height: at(x, y, end).y - top };
    });
  }

  tick(now: number, ease: number, look: Look) {
    for (const { midi } of this.struck) this.keys[midi - LOW].hit = now;
    this.struck = [];
    for (const k of this.keys) {
      const mark = look.marks[k.midi % 12];
      const on = mark !== "out" && mark !== "blank";
      const base = k.black ? (on ? COLORS.ebonyIn : COLORS.ebony) : mark === "out" ? COLORS.ivoryOut : COLORS.ivory;
      const tint =
        mark === "home" ? look.home : mark === "signature" ? look.signature : mark === "wrong" ? COLORS.wrong : look.plain;
      const { chord } = look;
      const tone = chord?.keys.includes(k.midi) ? chord.pcs.indexOf(k.midi % 12) : -1;
      const color = tone < 0 ? tint : [look.home, look.signature, look.plain][tone];
      // The keys of a chord stay stained in its colours.
      k.mat.color.lerp(tone < 0 ? base : this.stain.copy(base).lerp(color, k.black ? 0.5 : 0.42), ease);
      if (on) k.dotMat.color.lerp(color, ease);
      const stressed = chord && !chord.keys.length && chord.pcs.includes(k.midi % 12);
      // The page writes a finger number where a chord's dots would be.
      const size = !on || tone >= 0 || chord?.solo || this.fingered.has(k.midi) ? 0.001 : stressed ? 1.75 : 1;
      k.dot.visible = on || k.dot.scale.x > 0.05;
      k.dot.scale.setScalar(k.dot.scale.x + (size - k.dot.scale.x) * ease);
      const t = now - k.hit;
      const down = t < 0.16 ? Math.min(1, t / 0.025) : Math.exp(-(t - 0.16) * 16);
      k.group.rotation.x = down * 0.045;
      k.mat.emissive.copy(mark === "signature" ? look.signature : look.home);
      k.mat.emissiveIntensity = t < 1.5 ? Math.exp(-t * 4) * (k.black ? 0.7 : 0.38) : 0;
    }
  }
}
