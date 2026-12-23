import { Mesh, Point, TAU, mix, clamp } from './mesh';
import { height, trees, houses, mills, obstacles, pathX } from './island';

function randomStream() {
  let seed = 672;
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function terrain() {
  const m = new Mesh(),
    random = randomStream();
  // Bake broad cast shadows and warm patches of sun into the ground.
  const shade = new Float32Array(177 * 177);
  for (const [x, z, r] of obstacles) {
    const tree = r < 1,
      w = tree ? r * 8 : r * 1.6;
    for (let i = 0; i < 177; i++) {
      const dx = i * 0.625 - 55 - x - w * 0.42;
      if (Math.abs(dx) > w * 1.4) continue;
      for (let j = 0; j < 177; j++) {
        const dz = j * 0.625 - 55 - z + w * 0.27;
        const k = j * 177 + i;
        shade[k] = Math.max(
          shade[k],
          clamp(2.2 - (2 * (dx * dx * 0.69 + dz * dz)) / (w * w) + random() * 0.42),
        );
      }
    }
  }
  let last: Point[] = [],
    colors: number[] = [];
  for (let j = 0; j <= 176; j++) {
    const z = j * 0.625 - 55,
      row: Point[] = [],
      c: number[] = [];
    for (let i = 0; i <= 176; i++) {
      const x = i * 0.625 - 55,
        y = height(x, z);
      row.push([x, y, z]);
      const light = clamp(
        0.5 +
          0.18 * Math.sin(x * 0.65 + z * 0.5) +
          0.19 * Math.sin(z * 0.7 - x * 0.17) +
          0.09 * Math.cos(x * 2 + z) +
          0.14 * random() +
          0.66 * (height(x + 1, z) - y),
      );
      const trail = clamp(
        (1.53 + 0.35 * Math.cos(z * 0.32) - Math.abs(x - pathX(z))) * 2 + random() * 0.45,
      );
      const green = mix(0x43ac77, 0xc0df55, light);
      let col = mix(green, mix(0xe4b877, 0xffe6a8, 0.65 * light + random() * 0.3), trail);
      col = mix(0xffe299, col, clamp(y - 0.6));
      c.push(mix(col, 0x19597a, shade[j * 177 + i] * 0.52));
      if (i && j && y > -0.55) {
        m.tri(last[i - 1], last[i], row[i], colors[i - 1], colors[i], c[i]);
        m.tri(row[i], row[i - 1], last[i - 1], c[i], c[i - 1], colors[i - 1]);
      }
    }
    last = row;
    colors = c;
  }
  return m;
}

export function meadow() {
  // Cull distant patches without rebuilding the field when the camera moves.
  const tiles = Array.from({ length: 36 }, (_, i) => ({
    x: (i % 6) * 16 - 40,
    z: Math.floor(i / 6) * 16 - 40,
    mesh: new Mesh(),
  }));
  const random = randomStream();
  for (let i = 0; i < 27000; i++) {
    const x = random() * 96 - 48,
      z = random() * 96 - 48,
      y = height(x, z) - 0.028;
    if (y < 1.1) continue;
    const m = tiles[Math.floor((x + 48) / 16) + 6 * Math.floor((z + 48) / 16)].mesh;
    const edge = Math.abs(x - pathX(z)) - 1.35 - 0.35 * Math.cos(z * 0.32);
    if (edge < 0) {
      if (random() < 0.18)
        m.ball(x, y + 0.028, z, 0.06 + random() * 0.12, 0.02, 0.08, 0xffedb5, 0xc89562, 5, 2);
      continue;
    }
    const patch = Math.sin(0.91 * x + 0.4 * z) + Math.sin(1.43 * z - 0.7 * x);
    const h = (0.13 + random() * 0.26) * clamp(edge + 0.23),
      w = 0.028 + random() * 0.048;
    const top = mix(0x83d944, 0xe3f469, random());
    for (let k = -1; k <= 1; k++) {
      const u = x + k * 0.11;
      m.tri(
        [u - w, y, z],
        [u + w, y, z + 0.04],
        [u + 0.035 + k * 0.088, y + h * (1 - 0.23 * Math.abs(k)), z + 0.053],
        0x57b958,
        0x78bd4b,
        top,
        0.09,
      );
    }
    if (edge < 0.4 || (patch < 0.58 && random() > 0.034)) continue;
    const a = random(),
      col = a < 0.46 ? 0xfffef0 : a < 0.72 ? 0xffc326 : a < 0.84 ? 0xff88a2 : 0xb8a1ff;
    const v = y + h + 0.075;
    m.tri([x - 0.018, y, z], [x + 0.018, y, z], [x, v, z], 0x35864c);
    for (let k = 0; k < 5; k++) {
      const t = (k * TAU) / 5,
        dx = 0.128 * Math.cos(t),
        dz = 0.128 * Math.sin(t);
      m.tri(
        [x, v, z],
        [x + dx - 0.44 * dz, v + 0.052 - 0.36 * dz, z + dz + 0.44 * dx],
        [x + dx + 0.44 * dz, v + 0.052 - 0.36 * dz, z + dz - 0.44 * dx],
        0xffb52b,
        col,
        col,
      );
    }
  }
  return tiles;
}

export function village() {
  const m = new Mesh(),
    random = randomStream();
  const crowns:{x:number;y:number;z:number;s:number;mesh:Mesh}[]=[];
  for (const [index, [x, z, s]] of trees.entries()) {
    const y = height(x, z), crown=new Mesh();
    crowns.push({x,y:y+5.1*s,z,s,mesh:crown});
    m.tube([x, y - 0.45, z], [x - 0.2, y + 4.4 * s, z], 0.41 * s, 0.17 * s, 0x905637);
    const pink = index % 4 === 0;
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4,
        r = i === 0 ? 0 : 1.75 * s * random() ** 0.34;
      const X = x + r * Math.sin(a),
        Z = z + r * Math.cos(a),
        Y = y + (5.8 - r / s + random() * 0.92) * s;
      if (i < 6) m.tube([x, y + 2 * s, z], [X, Y, Z], 0.19 * s, 0.07, 0x88503a, 6);
      const color = pink ? mix(0xff9fbb, 0xffe3d8, random()) : mix(0x70c740, 0xe2ed57, random());
      crown.ball(X, Y, Z, 1.94 * s, 1.52 * s, 1.78 * s, color, pink ? 0xc9588b : 0x197564, 9, 6, true);
      for (let j = 0; j < 4; j++) {
        const b = random() * TAU;
        crown.ball(
          X + Math.cos(b) * 1.6 * s,
          Y + random() * s - 0.4,
          Z + Math.sin(b) * 1.5 * s,
          0.62 * s,
          0.56 * s,
          0.7 * s,
          color,
          pink ? 0xe373a4 : 0x3e9e56,
          6,
          4,
          true,
        );
      }
    }
  }
  for (const [x, z, s] of [...mills, ...houses.map(([x, z]) => [x, z, 0])]) {
    const y = height(x, z),
      h = s ? 7 * s : 3.4,
      w = s ? 2 * s : 2.26,
      r = s ? w * 0.7 : w;
    const pillar = (base: number, top: number, a: number, b: number, color: number) =>
      m.tube([x, y + base, z], [x, y + top, z], a, b, color, 12);
    pillar(-1.6, h, w, r, 0xfff4d8);
    pillar(-1.55, 0.55, w + 0.06, w, 0x8e8290);
    pillar(h - 0.45, h, r + 0.1, r + 0.1, 0x824138);
    pillar(h, h + 2.35, r + 0.49, 0.08, s ? 0x357598 : 0xe65737);
    pillar(h + 0.18, h + 0.25, r + 0.44, r + 0.39, s ? 0x54a5ae : 0xff9f58);
    pillar(h + 2.27, h + 2.72, 0.1, 0.036, 0xe9953c);
    for (let k = 0; k < 8; k++) {
      const a = (k * TAU) / 8,
        sn = Math.sin(a),
        cs = Math.cos(a);
      const window = (Y: number, R: number, W: number, H: number, c: number) => {
        const x0 = x + R * sn,
          z0 = z + R * cs;
        m.quad(
          [x0 - cs * W, Y, z0 + sn * W],
          [x0 + cs * W, Y, z0 - sn * W],
          [x0 + cs * W, Y + H, z0 - sn * W],
          [x0 - cs * W, Y + H, z0 + sn * W],
          c,
        );
      };
      const door = k === 0;
      window(y + (door ? -0.45 : 1), w + 0.024, door ? 0.61 : 0.36, door ? 2.63 : 1.1, 0x784034);
      window(
        y + (door ? -0.44 : 1.1),
        w + 0.045,
        door ? 0.44 : 0.26,
        door ? 2.5 : 0.85,
        door ? 0x325779 : 0x417399,
      );
      if (s) window(y + h - 2.25, r + 0.25, 0.22, 0.85, 0x294965);
    }
  }
  for (let i = 0; i < 95; i++) {
    const a = random() * TAU,
      r = 31 + random() * 19,
      x = r * Math.cos(a),
      z = r * Math.sin(a),
      w = 0.28 + random() * 0.83;
    m.ball(x, height(x, z) - 0.22, z, w, w * 0.73, w * 0.9, 0xc5c9b9, 0x616d86, 7, 5, true);
  }
  return {mesh:m,crowns};
}

export function sails() {
  const m = new Mesh();
  for (let i = 0; i < 4; i++) {
    const c = Math.cos((i * TAU) / 4),
      s = Math.sin((i * TAU) / 4);
    const p = (u: number, v: number, z = 0): Point => [c * u - s * v, s * u + c * v, z];
    m.tube(p(0, 0), p(4.5, 0), 0.12, 0.07, 0x804437);
    m.quad(p(1, 0), p(4.36, 0), p(4.36, 0.98), p(1, 0.42), 0xffda92, 0xfffdef);
    for (const a of [1, 3.8, 4.2])
      m.quad(
        p(a, 0, 0.02),
        p(a + 0.11, 0, 0.02),
        p(a + 0.11, 0.29 + 0.16 * a, 0.02),
        p(a, 0.29 + 0.16 * a, 0.02),
        0xdf5937,
      );
  }
  m.ball(0, 0, 0, 0.39, 0.39, 0.4, 0xffbd4a);
  return m;
}

// Layers of distant crags and luminous cloud banks surround the island.
export function horizon() {
  const m = new Mesh(),
    random = randomStream();
  for (let i = 0; i < 58; i++) {
    const a = i * 2.4,
      r = 83 + random() * 80,
      x = Math.sin(a) * r,
      z = Math.cos(a) * r,
      h = 8 + random() * 30;
    const w = 10 + random() * 15;
    m.tube([x, -7, z], [x + 4, h, z], w, w * 0.1, 0x6485ad, 7, 0x444b91);
    m.tube([x, -6, z], [x, h * 0.61, z], w * 1.14, w * 0.23, 0x3c939a, 8, 0x2d5876);
    if (h > 26)
      m.tube([x + 3, h * 0.75, z], [x + 4, h + 1, z], w * 0.33, w * 0.067, 0xf6fdff, 7, 0x9cadcf);
  }
  for (let i = 0; i < 23; i++) {
    const a = i * 2.4,
      r = 194 + random() * 28,
      x = Math.sin(a) * r,
      z = Math.cos(a) * r,
      y = 12 + random() * 32;
    for (let j = -5; j <= 5; j++) {
      const h = (1 - Math.abs(j) * 0.15) * (9 + random() * 16);
      m.ball(
        x + j * 7 * Math.cos(a),
        y + h * 0.66,
        z - j * 7 * Math.sin(a),
        14,
        h,
        16,
        0xfffff9,
        0xb0defd,
        10,
        8,
      );
    }
  }
  return m;
}
