import * as THREE from "three";

/** Painted textures for the guitar. Everything is drawn in millimetres. */
type Paint = (c: CanvasRenderingContext2D) => void;

/** The same grain on every visit. */
function dice(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function painted(w: number, h: number, perMm: number, paint: Paint) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * perMm);
  canvas.height = Math.round(h * perMm);
  const c = canvas.getContext("2d")!;
  c.scale(canvas.width / w, canvas.height / h);
  paint(c);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** One growth line running along the wood, wandering a little. */
function grain(c: CanvasRenderingContext2D, y: number, w: number, sway: number, phase: number) {
  c.beginPath();
  for (let x = 0; x <= w; x += 24) c.lineTo(x, y + Math.sin(x * 0.006 + phase) * sway + Math.sin(x * 0.017 + phase * 2) * sway * 0.3);
  c.stroke();
}

export const HOLE = { x: 497, r: 50 };

/**
 * A bookmatched spruce top with its rosette and purfling. `outline` is the edge of the body,
 * measured from the nut and the centre line; the picture covers x0 to x0 + w.
 */
export function spruceTop(outline: THREE.Vector2[], x0: number, w: number, h: number) {
  return painted(w, h, 4.6, (c) => {
    const random = dice(7);
    c.fillStyle = "#f4dcb4";
    c.fillRect(0, 0, w, h);
    // One half, then its mirror image, the way a split board is opened like a book.
    for (const side of [-1, 1]) {
      const r = dice(21);
      c.save();
      c.translate(0, h / 2);
      c.scale(1, side);
      for (let y = 0.5; y < h / 2 + 4; y += 0.65 + (y / h) * 1.7 + r() * 0.6) {
        const late = r();
        c.strokeStyle = `rgba(${150 + late * 30},${88 + late * 20},38,${0.14 + late * 0.24})`;
        c.lineWidth = 0.18 + late * 0.3;
        grain(c, y, w, 1.6, y * 0.014);
      }
      // Bear claw and silk: short pale marks across the grain.
      for (let i = 0; i < 1500; i++) {
        const x = r() * w;
        const y = r() * (h / 2);
        const long = 2 + r() * 7;
        c.strokeStyle = `rgba(255,240,205,${0.05 + r() * 0.13})`;
        c.lineWidth = 0.4 + r() * 1.1;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + long * 0.35, y + long);
        c.stroke();
      }
      c.restore();
    }
    // Wide, faint changes of tone across the board.
    for (let i = 0; i < 26; i++) {
      const x = random() * w;
      const y = random() * h;
      const r = 40 + random() * 90;
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      const warm = random() > 0.5;
      g.addColorStop(0, warm ? "rgba(190,115,45,.09)" : "rgba(255,238,200,.12)");
      g.addColorStop(1, "rgba(200,130,60,0)");
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }

    // Lacquer ages darker towards the edge.
    const age = c.createRadialGradient(w * 0.52, h / 2, 60, w * 0.5, h / 2, w * 0.52);
    age.addColorStop(0, "rgba(150,80,25,0)");
    age.addColorStop(1, "rgba(150,80,25,.34)");
    c.fillStyle = age;
    c.fillRect(0, 0, w, h);

    const ring = (r: number, width: number, color: string) => {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.beginPath();
      c.arc(HOLE.x - x0, h / 2, r, 0, Math.PI * 2);
      c.stroke();
    };
    ring(HOLE.r + 5, 1.6, "#17110d");
    ring(HOLE.r + 5, 0.5, "#eee2c6");
    ring(HOLE.r + 12.5, 9, "#17110d");
    ring(HOLE.r + 12.5, 7.6, "#eee2c6");
    // Abalone, set in slivers that each catch the light differently.
    const shell = ["#2f8d8a", "#5bb5a4", "#8fd0c0", "#b9a3c9", "#d48fae", "#3f6f9c", "#79b58a", "#d9e4d0"];
    for (let a = 0; a < Math.PI * 2; ) {
      const wide = 0.022 + random() * 0.05;
      c.strokeStyle = shell[Math.floor(random() * shell.length)];
      c.lineWidth = 6.2;
      c.beginPath();
      c.arc(HOLE.x - x0, h / 2, HOLE.r + 12.5, a, a + wide + 0.004);
      c.stroke();
      c.strokeStyle = "rgba(20,40,45,.4)";
      c.lineWidth = 0.25;
      c.beginPath();
      c.arc(HOLE.x - x0, h / 2, HOLE.r + 11 + random() * 3, a, a + wide);
      c.stroke();
      a += wide;
    }
    ring(HOLE.r + 20, 1.6, "#17110d");
    ring(HOLE.r + 20, 0.5, "#eee2c6");

    c.save();
    c.beginPath();
    outline.forEach((p) => c.lineTo(p.x - x0, h / 2 - p.y));
    c.closePath();
    c.clip();
    for (const [width, color] of [[9.6, "#17110d"], [8, "#eee2c6"], [6.4, "#17110d"], [5, "#eee2c6"]] as const) {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    }
    c.restore();
  });
}

/** Rosewood: dark, streaked, with short open pores. */
export function rosewood(w: number, h: number, seed = 3) {
  return painted(w, h, 4.6, (c) => {
    const r = dice(seed);
    c.fillStyle = "#4a2d20";
    c.fillRect(0, 0, w, h);
    for (let y = -2; y < h + 2; y += 0.35 + r() * 1.1) {
      const dark = r() > 0.42;
      c.strokeStyle = dark ? `rgba(18,8,6,${0.15 + r() * 0.4})` : `rgba(140,82,52,${0.08 + r() * 0.24})`;
      c.lineWidth = 0.3 + r() * 1.5;
      grain(c, y, w, 1.1, r() * 0.8 + y * 0.03);
    }
    for (let i = 0; i < w * h * 0.11; i++) {
      const x = r() * w;
      const y = r() * h;
      c.strokeStyle = r() > 0.2 ? `rgba(10,4,3,${0.3 + r() * 0.4})` : "rgba(172,112,76,.25)";
      c.lineWidth = 0.12 + r() * 0.16;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + 1.2 + r() * 5, y + (r() - 0.5) * 0.3);
      c.stroke();
    }
  });
}

/** The ridges of a wound string. It repeats along the length. */
export function winding() {
  const t = painted(4, 1, 8, (c) => {
    const g = c.createLinearGradient(0, 0, 4, 0);
    g.addColorStop(0, "#555");
    g.addColorStop(0.5, "#fff");
    g.addColorStop(1, "#555");
    c.fillStyle = g;
    c.fillRect(0, 0, 4, 1);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Tortoiseshell for the pickguard. */
export function tortoise() {
  return painted(140, 140, 4, (c) => {
    const r = dice(11);
    c.fillStyle = "#2a100a";
    c.fillRect(0, 0, 140, 140);
    for (let i = 0; i < 700; i++) {
      const x = r() * 140;
      const y = r() * 140;
      const size = 1.5 + r() * r() * 12;
      const g = c.createRadialGradient(x, y, 0, x, y, size);
      g.addColorStop(0, r() > 0.45 ? "rgba(158,70,24,.5)" : "rgba(12,4,3,.7)");
      g.addColorStop(1, "rgba(60,20,10,0)");
      c.fillStyle = g;
      c.fillRect(x - size, y - size, size * 2, size * 2);
    }
  });
}
