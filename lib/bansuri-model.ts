import * as THREE from "three";
import { dice, painted } from "./drum-page";
import { HOLES, type FluteKey } from "./flute";

/** A bansuri in millimetres, with the mouth hole at 0. The blown end is stopped, and the far end is open. */
export const REED = { from: -118, to: 640, r: 14 };

/** Bamboo: long straight fibres, a little darker where the skin was scraped or scorched. */
const bamboo = () => painted(1024, (c, s) => {
  const r = dice(83);
  c.fillStyle = "#d2a55e";
  c.fillRect(0, 0, s, s);
  for (let i = 0; i < 70; i++) {
    const [x, y, wide] = [r() * s, r() * s, 60 + r() * 200];
    const g = c.createRadialGradient(x, y, 0, x, y, wide);
    g.addColorStop(0, r() > 0.55 ? "rgba(255,224,150,.2)" : "rgba(120,62,20,.16)");
    g.addColorStop(1, "rgba(200,150,80,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, s, s);
  }
  for (let i = 0; i < 1500; i++) {
    const [x, y] = [r() * s, r() * s];
    c.strokeStyle = r() > 0.5 ? `rgba(92,48,16,${0.05 + r() * 0.2})` : `rgba(255,234,180,${0.05 + r() * 0.16})`;
    c.lineWidth = 0.6 + r() * 1.8;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + 90 + r() * 420, y + (r() - 0.5) * 3);
    c.stroke();
  }
  for (let i = 0; i < 34; i++) { c.fillStyle = `rgba(80,38,12,${0.12 + r() * 0.25})`; c.beginPath(); c.ellipse(r() * s, r() * s, 2 + r() * 9, 1 + r() * 2, 0, 0, Math.PI * 2); c.fill(); }
});

export class Bansuri {
  group = new THREE.Group();
  private tips: { key: FluteKey; mesh: THREE.Mesh; mat: THREE.MeshPhysicalMaterial; on: number; side: number }[] = [];
  private thread = new THREE.MeshStandardMaterial({ color: "#7a2024", roughness: 0.72 });
  private skin: THREE.Texture;

  constructor() {
    this.skin = bamboo();
    const cane = new THREE.MeshPhysicalMaterial({ map: this.skin, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.35, envMapIntensity: 0.7 });
    const burnt = new THREE.MeshStandardMaterial({ color: "#160b05", roughness: 0.95 });
    const rim = new THREE.MeshStandardMaterial({ color: "#5b3114", roughness: 0.85 });
    const { from, to, r } = REED;
    const line: [number, number][] = [[from, 0.01], [from, r - 2.4], [from + 1.6, r - 0.5], [from + 5, r]];
    // Grown and not turned, so it is never quite straight.
    for (let x = from + 30; x < to - 10; x += 30) line.push([x, r + Math.sin(x * 0.021) * 0.22 + Math.sin(x * 0.057) * 0.1]);
    line.push([to - 4, r], [to - 0.8, r - 0.6], [to, r - 1.6], [to, r - 3.6]);
    const body = new THREE.LatheGeometry(line.map(([x, y]) => new THREE.Vector2(y, x)), 72).rotateZ(-Math.PI / 2);
    const { uv, position } = body.attributes;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (position.getX(i) - from) / (to - from), uv.getX(i));
    this.add(body, cane);
    this.add(new THREE.CircleGeometry(r - 3, 40).rotateY(Math.PI / 2).translate(to - 1, 0, 0), burnt);

    // Holes are burnt through with a hot rod, which leaves a dark edge. They stand just clear of the air column drawn over the cane.
    const hole = (x: number, size: number, long = 1) => {
      this.add(new THREE.CylinderGeometry(size + 0.9, size + 0.9, 1, 40).scale(long, 1, 1).translate(x, r + 0.02, 0), rim);
      this.add(new THREE.CylinderGeometry(size, size, 1, 40).scale(long, 1, 1).translate(x, r + 0.2, 0), burnt);
    };
    hole(0, 5.4, 1.18);
    HOLES.forEach((h) => hole(h.x, 5.2));
    hole(575, 3.8);

    // Thread wound tightly round the cane keeps it from splitting.
    for (const [x, turns] of [[-104, 9], [-34, 7], [36, 7], [160, 9], [262, 6], [390, 5], [524, 7], [616, 9]]) {
      const wound: THREE.Vector2[] = [];
      for (let i = 0; i <= turns * 8; i++) wound.push(new THREE.Vector2(r + 0.35 + Math.abs(Math.sin((i / 8) * Math.PI)) * 0.85, (i / 8) * 1.7));
      this.add(new THREE.LatheGeometry(wound, 64).rotateZ(-Math.PI / 2).translate(x - turns * 0.85, 0, 0), this.thread);
    }

    // The pad of a finger, which can lie right over a hole or be rolled half off it.
    for (const h of HOLES) {
      const mat = new THREE.MeshPhysicalMaterial({ roughness: 0.5, clearcoat: 0.3 });
      const mesh = this.add(new THREE.SphereGeometry(1, 36, 20).scale(9.6, 2.6, 8.6), mat);
      mesh.position.set(h.x, r + 0.5, 0);
      this.tips.push({ key: h.id, mesh, mat, on: 0, side: 0 });
    }
  }
  private add(geo: THREE.BufferGeometry, mat: THREE.Material) {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = m.receiveShadow = true;
    this.group.add(m);
    return m;
  }
  setTheme(felt: string) { this.thread.color.set(felt).offsetHSL(0, 0.12, 0.1); }

  tick(grip: Set<FluteKey>, tint: THREE.Color, glow: number, ease: number) {
    for (const t of this.tips) {
      const half = grip.has(`${t.key}-half` as FluteKey);
      const goal = half || grip.has(t.key) ? 1 : 0;
      t.on += (goal - t.on) * Math.min(1, ease * 1.8);
      if (goal) t.side += ((half ? 8 : 0) - t.side) * Math.min(1, ease * 1.8);
      t.mesh.visible = t.on > 0.03;
      t.mesh.scale.setScalar(Math.max(0.01, t.on));
      // Rolled towards the player, the pad also follows the curve of the cane.
      t.mesh.position.set(t.mesh.position.x, Math.sqrt(Math.max(0, (REED.r + 0.5) ** 2 - t.side ** 2)) + (1 - t.on) * 9, t.side);
      t.mesh.rotation.x = Math.asin(t.side / (REED.r + 0.5));
      t.mat.color.copy(tint);
      t.mat.emissive.copy(tint);
      t.mat.emissiveIntensity = 0.28 + 0.3 * glow;
    }
  }
  dispose() { this.skin.dispose(); }
}
