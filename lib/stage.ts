import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { clock } from "./audio";
import type { Spot } from "./guitar";
import type { View } from "./dj-console";
import { DjPage } from "./dj-page";
import { DrumPage, studio } from "./drum-page";
import type { Kit } from "./drum-sounds";
import type { Lane } from "./drums";
import type { FluteKey } from "./flute";
import { FlutePage, type FluteBody } from "./flute-page";
import { GuitarPage } from "./guitar-page";
import { arc, type BallView } from "./juggle";
import type { Point } from "./keys";
import type { ChordView, Look, Mark, Page, Rect } from "./page";
import { PianoPage } from "./piano-page";
import type { Stroke } from "./tabla";
import { TablaPage } from "./tabla-page";
import type { StageColors } from "./theme";

export type Instrument = "piano" | "guitar" | "flute" | "drums" | "tabla" | "dj";
/** In the order they sit side by side. */
export const INSTRUMENTS: Instrument[] = ["piano", "guitar", "flute", "drums", "tabla", "dj"];
export type Layout = Record<Instrument, Rect[]>;

/** Seconds to turn a whole page. */
const TURN = 0.8;
const RADIUS = 0.27;
const TRAIL = 40;

/** Draws the instruments next to each other, like pages, and slides between them. */
export class Stage {
  onFrame?: (now: number) => BallView[];
  onLayout?: (rects: Layout) => void;
  /** How far each instrument is from its place, in stage widths. */
  onSlide?: (offsets: number[]) => void;

  private renderer: THREE.WebGLRenderer;
  private piano: PianoPage;
  private guitar: GuitarPage;
  private flute: FlutePage;
  private drums: DrumPage;
  private tabla: TablaPage;
  private dj: DjPage;
  private balls: { mesh: THREE.Mesh; ring: THREE.Mesh; ringMat: THREE.MeshBasicMaterial; path: THREE.Line; spots: Float32Array }[] = [];
  /** The ball to play next wears the home colour. The rest are bare steel. */
  private steel = new THREE.MeshPhysicalMaterial({ color: "#dcdad4", metalness: 1, roughness: 0.16, envMapIntensity: 2.6 });
  private lead = new THREE.MeshPhysicalMaterial({ metalness: 0.1, roughness: 0.28, envMapIntensity: 1.6 });
  private toys = new THREE.Group();
  private observer: ResizeObserver;
  private raf = 0;
  private then = 0;
  private reserve = 176;
  /** The flute can have less text above it than the others. */
  private fluteReserve = 176;
  private size = { w: 0, h: 0 };
  /** Where the slide is: 0 on the first instrument, 1 on the second. */
  private at = 0;
  private speed = 0;
  private turn: { from: number; speed: number; t: number; length: number } | null = null;
  /** Page spacing in stage widths, wide enough for the body of the guitar to clear the piano. */
  private spacing = 1;
  private warm = false;
  private target = 0;
  private held: number | null = null;
  private look: Look = { marks: Array<Mark>(12).fill("blank"), chord: null, home: new THREE.Color("#d29a35"), signature: new THREE.Color("#4f93c8"), plain: new THREE.Color("#74b894") };

  constructor(private canvas: HTMLCanvasElement) {
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true }));
    r.setPixelRatio(Math.min(devicePixelRatio, 2));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.VSMShadowMap;
    r.toneMapping = THREE.NeutralToneMapping;
    r.autoClear = false;

    const pmrem = new THREE.PMREMGenerator(r);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    const lights = studio();
    const drumEnv = pmrem.fromScene(lights, 0.015).texture;
    lights.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
    pmrem.dispose();
    this.piano = new PianoPage(env);
    this.guitar = new GuitarPage(env);
    this.flute = new FlutePage(drumEnv);
    this.drums = new DrumPage(drumEnv);
    this.tabla = new TablaPage(drumEnv);
    this.dj = new DjPage(drumEnv);
    this.buildBalls();
    this.piano.scene.add(this.toys);

    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(canvas);
    this.raf = requestAnimationFrame(this.loop);
  }

  private get pages(): Page[] { return INSTRUMENTS.map((i) => this[i]); }

  private buildBalls() {
    const sphere = new THREE.SphereGeometry(RADIUS, 40, 28);
    const ringGeo = new THREE.RingGeometry(0.93, 1, 64);
    for (let i = 0; i < 7; i++) {
      const mesh = new THREE.Mesh(sphere, this.steel);
      mesh.castShadow = true;
      const ringMat = new THREE.MeshBasicMaterial({ color: this.look.home, transparent: true, depthTest: false, toneMapped: false });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.renderOrder = 2;
      const spots = new Float32Array(TRAIL * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(spots, 3));
      const path = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: "#e9e4d8", transparent: true, opacity: 0.32, toneMapped: false }));
      path.frustumCulled = false;
      mesh.visible = ring.visible = path.visible = false;
      this.toys.add(mesh, ring, path);
      this.balls.push({ mesh, ring, ringMat, path, spots });
    }
  }

  setTheme(c: StageColors) {
    this.look.home = new THREE.Color(c.home);
    this.look.signature = new THREE.Color(c.signature);
    this.look.plain = new THREE.Color(c.plain);
    this.pages.forEach((p) => p.setTheme(c));
    this.lead.color.copy(this.look.home);
    this.balls.forEach((b) => b.ringMat.color.copy(this.look.home));
  }
  /** One mark for each of the twelve pitch classes, starting at C. */
  setMarks(marks: Mark[]) { this.look.marks = marks; }
  setChord(chord: ChordView | null) {
    this.look.chord = chord;
    this.guitar.setShape(chord?.spots ?? []);
    if (this.guitar.narrow) this.resize();
  }
  /** The last place the player touched on the neck, which stays marked. */
  setTouched(spot: Spot | null) { this.guitar.setTouched(spot); }
  /** Keys where the page writes a finger number in place of the dot. */
  setFingered(midis: number[]) { this.piano.fingered = new Set(midis); }
  setHome(midi: number) {
    if (this.piano.home === midi) return;
    this.piano.home = midi;
    this.resize();
  }
  /** The fingering to show on the neck, and whether the rest of the scale is shown dimly around it. */
  setPath(path: Spot[], all: boolean) {
    this.guitar.setPath(path, all);
    // Only a phone follows the hand along the neck.
    if (this.guitar.narrow) this.resize();
  }
  /** Height of the text above the instrument, which it must not cover. */
  setReserve(px: number) {
    if (Math.abs(this.reserve - px) < 1) return;
    this.reserve = px;
    this.resize();
  }
  /** The keys held down on the flute, and the note they give. */
  setGrip(keys: FluteKey[], midi: number | null) { this.flute.setGrip(keys, midi); }
  setFluteBody(body: FluteBody, sa: number) { this.flute.setBody(body, sa); this.resize(); }
  /** Where a ball lands on the flute's chart, from 0 at its left end to 1. */
  chartPoint(along: number): Point { return this.flute.chartPoint(along); }
  setFluteReserve(px: number) {
    if (Math.abs(this.fluteReserve - px) < 1) return;
    this.fluteReserve = px;
    this.resize();
  }
  /** Moves a drum or cymbal as if it had been hit. */
  strikeDrum(lane: Lane, vel: number, byPlayer: boolean) { this.drums.hit(lane, vel, byPlayer); }
  /** Drums that the beat on show makes use of, which stay lit. */
  setLanes(lanes: Lane[]) { this.drums.used = new Set(lanes); }
  /** Which kit to show. Each has its own finish, and the electronic ones have pads. */
  setKit(kit: Kit) { this.drums.setKit(kit); }
  /** The step of the beat now sounding, or -1. */
  setStep(step: number) { this.drums.setStep(step); }
  /** The part of the page the kit has to itself. */
  setKitFrame(frame: Rect) { this.drums.frame = frame; this.resize(); }
  /** Lights the place on the tabla that was struck. */
  strikeTabla(stroke: Stroke, vel: number, byPlayer: boolean) { this.tabla.hit(stroke, vel, byPlayer); }
  /** A higher tuning needs a smaller drum. */
  setTablaSize(size: number) { this.tabla.setSize(size); this.resize(); }
  /** The part of the page the tabla has to itself. */
  setTablaFrame(frame: Rect) { this.tabla.frame = frame; this.resize(); }
  /** The part of the page the DJ console has to itself, and how much of the console to show there. */
  setConsole(frame: Rect, view: View) { this.dj.frame = frame; this.dj.view = view; this.resize(); }
  strike(midi: number, spot?: Spot) { this.pages[this.target].strike(midi, spot); }
  /** Keeps the flute sounding on screen while a note is held. */
  holdFlute(on: boolean) { this.flute.hold(on); }
  /** Where a ball touches a place on the neck. */
  spotPoint(s: Spot): Point { return this.guitar.touchPoint(s); }

  goTo(instrument: Instrument, jump = false) {
    this.target = INSTRUMENTS.indexOf(instrument);
    this.held = null;
    if (jump) {
      this.turn = null;
      this.moveTo(this.target);
    } else this.release();
    this.pages[this.target].scene.add(this.toys);
  }
  /** Follows a finger. `by` is in stage widths, positive towards the next instrument. Null lets go. */
  drag(by: number | null) {
    if (by === null) { this.held = null; this.release(); return; }
    this.turn = null;
    const raw = this.target + by / this.spacing;
    const last = INSTRUMENTS.length - 1;
    // Past the first or last instrument the page gives a little, then resists.
    const over = raw < 0 ? raw : raw > last ? raw - last : 0;
    this.held = raw - over + Math.tanh(over * 2) * 0.09;
  }

  /** Glides to the target from wherever the page is, at whatever speed it already has. */
  private release() {
    const way = this.target - this.at;
    if (!way) return;
    const length = TURN * (0.45 + 0.55 * Math.min(1, Math.abs(way)));
    // Faster than this and the curve would swing past the page and come back.
    const most = (3 * way) / length;
    const speed = way > 0 ? Math.max(0, Math.min(most, this.speed)) : Math.min(0, Math.max(most, this.speed));
    this.turn = { from: this.at, speed, t: 0, length };
  }
  private slide(dt: number) {
    let next = this.at;
    if (this.held !== null) next += (this.held - next) * (1 - Math.exp(-dt * 32));
    else if (this.turn) {
      const { from, speed, length } = this.turn;
      // A slow frame pauses the glide instead of making it skip ahead.
      this.turn.t += Math.min(dt, 0.02);
      const s = Math.min(1, this.turn.t / length);
      const eased = s * s * (3 - 2 * s);
      next = from + (this.target - from) * eased + speed * length * s * (1 - s) ** 2;
      if (s === 1) { next = this.target; this.turn = null; }
    }
    this.speed += ((next - this.at) / Math.max(dt, 0.004) - this.speed) * 0.5;
    if (next !== this.at) this.moveTo(next);
  }
  private moveTo(at: number) {
    this.at = at;
    this.onSlide?.(INSTRUMENTS.map((_, i) => (i - at) * this.spacing));
  }

  private shade() { this.pages.forEach((p) => { p.lamp.shadow.needsUpdate = true; }); }

  private resize() {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (!w || !h) return;
    if (this.size.w !== w || this.size.h !== h) this.renderer.setSize(w, h, false);
    this.size = { w, h };
    this.onLayout?.({ piano: this.piano.layout(w, h, this.reserve), guitar: this.guitar.layout(w, h, this.reserve), flute: this.flute.layout(w, h, this.fluteReserve), drums: this.drums.layout(w, h), tabla: this.tabla.layout(w, h), dj: this.dj.layout(w, h) });
    this.spacing = this.guitar.narrow ? 1 : 1.04 + this.guitar.overhang / w;
    this.moveTo(this.at);
    this.shade();
    if (this.warm) return;
    // Drawn once out of sight, so the first swipe doesn't wait for textures and shaders.
    this.warm = true;
    this.pages.forEach((page) => this.renderer.render(page.scene, page.camera));
  }

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    const now = clock();
    const dt = Math.min(0.05, now - this.then);
    this.then = now;
    const ease = 1 - Math.exp(-dt * 14);

    this.slide(dt);
    const views = this.onFrame?.(now) ?? [];
    this.placeBalls(views);
    // Shadows are the costly part of a frame, and nothing that casts one changes during a slide.
    const still = this.held === null && !this.turn;
    if (still || views.length) this.pages[this.target].lamp.shadow.needsUpdate = true;

    const { w, h } = this.size;
    if (!w) return;
    this.renderer.clear();
    this.pages.forEach((page, i) => {
      const away = i - this.at;
      // Pages out of sight keep up with the scale, so they arrive already showing it.
      page.tick(now, ease, this.look);
      if (Math.abs(away) >= 1) return;
      const x = away * this.spacing * w;
      page.camera.setViewOffset(w, h, -x - (page.shift ?? 0), page.lift, w, h);
      this.renderer.clearDepth();
      // On a phone both instruments run off the edges, so each is cut at the edge of its page.
      this.renderer.setScissorTest(this.guitar.narrow);
      if (this.guitar.narrow) this.renderer.setScissor(x, 0, w, h);
      this.renderer.render(page.scene, page.camera);
    });
    this.renderer.setScissorTest(false);
  };

  private placeBalls(views: BallView[]) {
    const { scale, tilt } = this.pages[this.target].ball;
    const radius = RADIUS * scale;
    this.balls.forEach((b, i) => {
      const v = views[i];
      const f = v?.flight;
      b.mesh.visible = !!v;
      b.path.visible = !!f;
      b.ring.visible = !!f && f.near > 0;
      if (!v) return;
      b.mesh.position.set(v.at.x, v.at.y + radius, v.at.z);
      b.mesh.scale.setScalar(Math.max(0.001, v.scale * scale));
      b.mesh.material = f?.next ? this.lead : this.steel;
      if (!f) return;
      (b.path.material as THREE.LineBasicMaterial).opacity = f.next ? 0.6 : 0.14;
      for (let n = 0; n < TRAIL; n++) {
        const p = arc(f, f.p + ((1 - f.p) * n) / (TRAIL - 1));
        b.spots.set([p.x, p.y + radius * (1 - n / (TRAIL - 1)) + 0.02, p.z], n * 3);
      }
      b.path.geometry.attributes.position.needsUpdate = true;
      b.ring.position.set(f.to.x, f.to.y + 0.03, f.to.z);
      b.ring.rotation.x = tilt - Math.PI / 2;
      b.ring.scale.setScalar((0.3 + (1 - f.near) * 0.9) * (scale + 1) / 2);
      b.ringMat.opacity = f.next ? f.near : f.near * 0.3;
    });
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.observer.disconnect();
    this.piano.scene.environment?.dispose();
    this.guitar.dispose();
    this.flute.dispose();
    this.drums.dispose();
    this.tabla.dispose();
    this.dj.dispose();
    for (const { scene } of this.pages) {
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.Line) {
          o.geometry.dispose();
          (o.material as THREE.Material).dispose();
        }
      });
    }
    this.steel.dispose();
    this.lead.dispose();
    this.renderer.dispose();
  }
}
