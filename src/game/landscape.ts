import { Mesh, Point, TAU, clamp, mix } from './mesh';

// Decorative geography only: this horizon does not participate in the
// playable island's terrain, triggers, route markers or collision model.
// A single deterministic mesh is uploaded once, as with the old horizon.
function stream(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

type Palette = { shore: number; cliff: number; shade: number; seam: number; moss: number; sun: number };
const near: Palette = { shore: 0xc3bb8c, cliff: 0x7d8d85, shade: 0x4a697c, seam: 0x9dab98, moss: 0x4e9275, sun: 0x9bc88b };
const middle: Palette = { shore: 0xa8c6b6, cliff: 0x759cab, shade: 0x557c9c, seam: 0x91b3c1, moss: 0x6da4ad, sun: 0x9ec5b8 };
const far: Palette = { shore: 0xb4d0d5, cliff: 0x9abcca, shade: 0x85acc0, seam: 0xa2c2d2, moss: 0x92b9c9, sun: 0xb1ced2 };

type Island = {
  x: number; z: number; width: number; length: number; height: number;
  yaw: number; seed: number; palette: Palette; style: 'ridge' | 'mesa' | 'hill';
  altitude?: number; teeth?: boolean;
};

// Connected cross-sections, not superposed cones. Every coastline has a
// coherent silhouette from any orbit angle. The gently folded turf shares
// its actual edge with the stone and includes asymmetrical raised ridges.
function island(m: Mesh, f: Island) {
  const random = stream(f.seed), n = f.altitude ? 22 : 28;
  const phase = random() * TAU, q = random() * TAU;
  const levels = f.style === 'mesa'
    ? [[1.02, .02], [.97, .10], [.91, .21], [.88, .70], [.86, .75], [.84, .80], [.61, .85], [.34, .94], [.11, .96]]
    : f.style === 'ridge'
      ? [[1.02, .01], [.96, .08], [.89, .14], [.83, .39], [.78, .43], [.75, .48], [.56, .68], [.34, .89], [.10, .97]]
      : [[1.02, .01], [.96, .07], [.89, .17], [.83, .29], [.78, .33], [.74, .40], [.56, .68], [.36, .86], [.12, .96]];
  const base = f.altitude ?? -.8, rotation = f.yaw;
  function outline(a: number) {
    return 1 + .14 * Math.sin(a * 2 + phase) + .09 * Math.cos(a * 3 + q) + .045 * Math.sin(a * 5 - phase);
  }
  function point(a: number, radius: number, yFactor: number, ring: number): Point {
    const o = outline(a);
    // Topographic lean is shared by all rings, so no land tears due to
    // separately seeded contour noise. Stepped cliffs slant slightly.
    const sway = .11 * yFactor;
    const u = Math.cos(a) * radius * o * f.width + sway * f.width * Math.sin(q);
    const v = Math.sin(a) * radius * o * f.length + sway * f.length * Math.cos(q);
    const h = Math.sin(a * 2 + phase) * .11 + Math.sin(a * 3 + q) * .052;
    const ridge = f.style === 'ridge' ? .19 * Math.cos(a + q) * Math.sin(Math.PI * radius) : 0;
    const undulation = (ring < 3 ? .10 : ring < 6 ? .82 : 1 - radius * .55) * h + (ring >= 6 ? ridge : 0);
    return [f.x + u * Math.cos(rotation) - v * Math.sin(rotation), base + f.height * Math.max(.003, yFactor + undulation), f.z + u * Math.sin(rotation) + v * Math.cos(rotation)];
  }
  function tint(a: number, ring: number) {
    // Same sun direction as meadow/trees, with baked strata for tangent
    // readability on low-spec GPUs. The further rings are cooler/paler.
    const lit = clamp(.54 - .35 * Math.cos(a + rotation) + .22 * Math.sin(a + rotation));
    const shade = mix(f.palette.shade, f.palette.cliff, lit);
    const grain = .06 * Math.sin(a * 13 + phase);
    if (ring < 2) return mix(shade, f.palette.shore, clamp((ring === 0 ? .8 : .56) + lit * .19));
    if (ring < 5) return mix(shade, f.palette.seam, clamp((ring === 3 ? .15 : .47) + grain));
    return mix(f.palette.moss, f.palette.sun, clamp(lit * .64 + .14 + ring * .025 + grain));
  }
  let previous: Point[] = [], colors: number[] = [];
  for (let k = 0; k < levels.length; k++) {
    const [rad, elev] = levels[k], row: Point[] = [], next: number[] = [];
    for (let i = 0; i <= n; i++) {
      const a = i * TAU / n;
      row.push(point(a, rad, elev, k)); next.push(tint(a, k));
      if (i && k) {
        m.tri(previous[i - 1], previous[i], row[i], colors[i - 1], colors[i], next[i]);
        m.tri(row[i], row[i - 1], previous[i - 1], next[i], next[i - 1], colors[i - 1]);
      }
    }
    previous = row; colors = next;
  }
  const crown = point(q, 0, 1, levels.length);
  for (let i = 1; i <= n; i++) m.tri(previous[i - 1], previous[i], crown, colors[i - 1], colors[i], f.palette.sun);
  if (f.altitude) {
    // The hanging mass has a weathered irregular root, not an inverted
    // geometric cone. Its anchored upper rim is the same shoreline.
    let last = Array.from({ length: n + 1 }, (_, i) => point(i * TAU / n, levels[0][0], levels[0][1], 0));
    const depth = f.height * .8 + Math.max(f.width, f.length) * .36;
    for (const [radius, down] of [[.85, .24], [.64, .62], [.22, .94]] as const) {
      const row: Point[] = [];
      for (let i = 0; i <= n; i++) {
        const a = i * TAU / n, p = point(a, radius, 0, 0);
        p[1] = base - depth * down * (1 + .09 * Math.sin(a * 5 + q));
        p[0] += .14 * f.width * down; row.push(p);
        if (i) {
          const light = clamp(.42 + .24 * Math.sin(a + rotation));
          const top = mix(f.palette.shade, f.palette.cliff, light * (1 - down));
          m.tri(last[i - 1], last[i], row[i], top, top, f.palette.shade);
          m.tri(row[i], row[i - 1], last[i - 1], f.palette.shade, f.palette.shade, top);
        }
      }
      last = row;
    }
    const bottom: Point = [f.x + .14 * f.width, base - depth, f.z];
    for (let i = 1; i <= n; i++) m.tri(last[i - 1], last[i], bottom, f.palette.shade);
  }
  if (f.teeth) {
    // Small low-poly stands of cypress-like silhouettes on the green top;
    // far islands are left as broad simple shapes. Nothing is interactable.
    for (let i = 0; i < (f.altitude ? 3 : 7); i++) {
      const a = i * 2.4 + phase, r = .22 + random() * .28;
      const p = point(a, r, .84, 7), h = 2.5 + random() * 3.2;
      m.tube(p, [p[0] + .32, p[1] + h, p[2]], h * .37, .08,
        mix(f.palette.moss, f.palette.sun, .22), 6, f.palette.shade);
    }
  }
}

export function archipelago() {
  const m = new Mesh(), random = stream(24019);
  const add = (a: number, r: number, width: number, length: number, height: number, palette: Palette,
    style: Island['style'], altitude?: number, teeth = false) => {
    island(m, { x: Math.sin(a) * r, z: Math.cos(a) * r, width, length, height, palette, style,
      yaw: a + .25 + random() * 1.8, seed: Math.floor(random() * 0x1000000), altitude, teeth });
  };
  // Widely spaced near silhouettes. The gaps show actual open ocean and
  // the more muted archipelago behind them. No decorative cliffs enter the
  // 50-unit playable shore (nearest possible radius > 60).
  for (let i = 0; i < 9; i++) {
    const a = i * TAU / 9 + .09 * Math.sin(i * 5.2) + .18;
    add(a, 95 + random() * 12, 14 + random() * 10, 11 + random() * 9,
      13 + random() * 15, near, i % 3 === 0 ? 'mesa' : i % 3 === 1 ? 'ridge' : 'hill', undefined, true);
    if (i % 3 !== 2) add(a + .235, 117 + random() * 8, 8 + random() * 4, 5 + random() * 5, 6 + random() * 6, near, 'hill');
  }
  for (let i = 0; i < 13; i++) {
    const a = i * TAU / 13 + .36 + .11 * Math.sin(i * 7);
    add(a, 145 + random() * 26, 18 + random() * 14, 14 + random() * 13,
      15 + random() * 23, middle, i % 3 === 0 ? 'mesa' : 'ridge');
  }
  // Keep the entire back layer past the existing 174-unit cloud/fog
  // threshold. Its blue, pale baked palette provides aerial perspective.
  for (let i = 0; i < 15; i++) {
    const a = i * TAU / 15 + .09 + .075 * Math.sin(i * 2.4);
    add(a, 218 + random() * 16, 23 + random() * 10, 16 + random() * 8,
      20 + random() * 23, far, i % 3 === 1 ? 'mesa' : 'ridge');
  }
  // Sparse hanging islands, separated by open sky. Each is a destination
  // silhouette rather than a chain of stepping stones toward the player.
  for (const [a, r, y, w, h] of [[.61, 139, 43, 13, 9], [2.28, 155, 41, 15, 11], [3.51, 142, 49, 12, 8], [5.15, 160, 43, 16, 10]]) {
    add(a, r, w, w * .78, h, middle, 'mesa', y, true);
    add(a + .16, r + 14, w * .38, w * .30, h * .55, middle, 'hill', y + 7);
  }
  // Horizontally layered cloud banks (not a continuous white wall). Fewer
  // slower-faceted spheres leave room for both hazy peaks and floating land.
  for (let i = 0; i < 12; i++) {
    const a = i * TAU / 12 + .20 + .10 * Math.sin(i * 3.7), r = 227 + random() * 18;
    const x = Math.sin(a) * r, z = Math.cos(a) * r, y = 22 + random() * 27;
    for (let j = -3; j <= 3; j++) {
      const h = (1 - Math.abs(j) * .12) * (8 + random() * 10);
      m.ball(x + j * 8.6 * Math.cos(a), y + h * .36, z - j * 8.6 * Math.sin(a),
        13 + random() * 4, h, 11 + random() * 4, 0xfffff9, 0xb5d8e8, 9, 6);
    }
  }
  return m;
}
