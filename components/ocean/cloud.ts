/**
 * Round 14 (AC): the hurricane's cloud, drawn once into an offscreen canvas and then rotated and
 * scaled every frame. Spiral rain bands of soft puffs (a seeded generator, so every page draws the
 * same storm), a bright eyewall and a clear eye. Drawn for a counterclockwise (Northern Hemisphere)
 * storm; the Southern Hemisphere draws it mirrored.
 */
import { mulberry32 } from "@/lib/ocean/particles";

const SIZE = 640;
let sprite: HTMLCanvasElement | null = null;

export function cloudSprite(): HTMLCanvasElement {
  if (sprite) return sprite;
  const c = document.createElement("canvas");
  c.width = SIZE;
  c.height = SIZE;
  const g = c.getContext("2d")!;
  const R = SIZE / 2;
  const rand = mulberry32(20261211);
  g.translate(R, R);

  // A faint overcast disc that thins toward the edge.
  const base = g.createRadialGradient(0, 0, 0, 0, 0, R);
  base.addColorStop(0, "rgba(235, 242, 250, 0.55)");
  base.addColorStop(0.25, "rgba(225, 235, 245, 0.42)");
  base.addColorStop(0.6, "rgba(210, 222, 236, 0.16)");
  base.addColorStop(1, "rgba(200, 215, 230, 0)");
  g.fillStyle = base;
  g.beginPath();
  g.arc(0, 0, R, 0, Math.PI * 2);
  g.fill();

  // Spiral bands: in a counterclockwise storm a band curls clockwise going outward on the map,
  // i.e. counterclockwise on screen (y down) — the screen angle decreases outward.
  const arms = 5;
  for (let a = 0; a < arms; a++) {
    const phase = (a / arms) * Math.PI * 2 + rand() * 0.5;
    const puffs = 260;
    for (let p = 0; p < puffs; p++) {
      const s = p / puffs;
      const r = R * (0.12 + 0.86 * s);
      const theta = phase - 3.6 * s - 0.25 * Math.log(1 + 6 * s);
      const jitter = R * 0.035 * (rand() - 0.5);
      const x = (r + jitter) * Math.cos(theta);
      const y = (r + jitter) * -Math.sin(theta);
      const size = R * (0.025 + 0.06 * (1 - s) * rand() + 0.02 * s);
      const alpha = 0.08 + 0.16 * (1 - s) * (0.5 + rand());
      const puff = g.createRadialGradient(x, y, 0, x, y, size);
      puff.addColorStop(0, `rgba(248, 251, 255, ${alpha.toFixed(3)})`);
      puff.addColorStop(1, "rgba(248, 251, 255, 0)");
      g.fillStyle = puff;
      g.beginPath();
      g.arc(x, y, size, 0, Math.PI * 2);
      g.fill();
    }
  }

  // The eyewall: a bright ring, then the clear eye.
  const wall = g.createRadialGradient(0, 0, R * 0.035, 0, 0, R * 0.16);
  wall.addColorStop(0, "rgba(255, 255, 255, 0)");
  wall.addColorStop(0.35, "rgba(255, 255, 255, 0.75)");
  wall.addColorStop(1, "rgba(255, 255, 255, 0)");
  g.fillStyle = wall;
  g.beginPath();
  g.arc(0, 0, R * 0.16, 0, Math.PI * 2);
  g.fill();
  g.globalCompositeOperation = "destination-out";
  const eye = g.createRadialGradient(0, 0, 0, 0, 0, R * 0.05);
  eye.addColorStop(0, "rgba(0, 0, 0, 1)");
  eye.addColorStop(1, "rgba(0, 0, 0, 0)");
  g.fillStyle = eye;
  g.beginPath();
  g.arc(0, 0, R * 0.05, 0, Math.PI * 2);
  g.fill();
  g.globalCompositeOperation = "source-over";
  sprite = c;
  return c;
}
