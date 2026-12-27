import * as THREE from "three";
import type { StageColors } from "./theme";
import type { Held, Spot } from "./guitar";

/** out: not in the scale. blank: an unmarked note. */
export type Mark = "home" | "signature" | "plain" | "out" | "blank" | "wrong";
export type Rect = { left: number; top: number; width: number; height: number };
/** A control as the camera sees it: its outline as a path, the middle of its top, and how far its handle can go. All in pixels from the corner of the box. */
export type Shape = Rect & { path?: string; face?: { x: number; y: number }; travel?: number };

/** Colours of a chord's notes, from the root up. */
export const TONES = ["home", "signature", "plain"] as const;

/**
 * The chord to show. `keys` and `spots` are the exact places it is played; with none, its notes are only stressed.
 * `solo` clears everything else away. Colours follow the order of `pcs`: root, then the notes above it.
 */
export type ChordView = { pcs: number[]; keys: number[]; spots: Held[]; solo: boolean };

/** What the current scale looks like, shared by every instrument. Marks are per pitch class. */
export type Look = { marks: Mark[]; chord: ChordView | null; home: THREE.Color; signature: THREE.Color; plain: THREE.Color };

/** One instrument in its own scene, laid out to fill the stage. */
export interface Page {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  lamp: THREE.DirectionalLight;
  /** How far the picture is moved up, in pixels, after the camera is set. */
  lift: number;
  /** How far it is moved to the right, when the instrument doesn't sit in the middle. */
  shift?: number;
  /** Size of the juggling balls, and the angle of the surface they land on. */
  ball: { scale: number; tilt: number };
  layout(w: number, h: number, reserve: number): Rect[];
  tick(now: number, ease: number, look: Look): void;
  strike(midi: number, spot?: Spot): void;
  setTheme(c: StageColors): void;
}

export const FOV = 8;
export const CAMERA_TILT = THREE.MathUtils.degToRad(34);

/** The room light, and a warm lamp from the upper left that throws the shadows. */
export function light(scene: THREE.Scene, env: THREE.Texture) {
  scene.environment = env;
  scene.environmentIntensity = 0.38;
  const lamp = new THREE.DirectionalLight("#ffeeda", 2.1);
  lamp.position.set(-6, 13, 2);
  lamp.target.position.set(0, 0, 2.5);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(2048, 2048);
  lamp.shadow.radius = 4;
  lamp.shadow.blurSamples = 14;
  lamp.shadow.bias = -0.0005;
  Object.assign(lamp.shadow.camera, { left: -10, right: 10, top: 7, bottom: -7, near: 1, far: 30 });
  // The stage decides when shadows need drawing again.
  lamp.shadow.autoUpdate = false;
  scene.add(lamp, lamp.target);
  return lamp;
}

/** Points the camera so that `units` of the scene fill `span` pixels of a stage `w` by `h`. */
export function aim(camera: THREE.PerspectiveCamera, w: number, h: number, units: number, span: number, x: number, z: number) {
  const dist = (units * h) / (span * 2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)));
  camera.aspect = w / h;
  camera.position.set(x, Math.sin(CAMERA_TILT) * dist, z + Math.cos(CAMERA_TILT) * dist);
  camera.lookAt(x, 0, z);
  camera.clearViewOffset();
  camera.updateMatrixWorld();
}

/** Where a point of the scene lands on the stage, in pixels. */
export function toScreen(camera: THREE.Camera, w: number, h: number, p: THREE.Vector3) {
  p.project(camera);
  return { x: ((p.x + 1) / 2) * w, y: ((1 - p.y) / 2) * h };
}
