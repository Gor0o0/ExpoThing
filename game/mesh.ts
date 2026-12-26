export type Point = [number, number, number];
export const TAU = Math.PI * 2;
export const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n));
export function mix(a: number, b: number, t: number) {
  const s = 1 - t;
  return (
    ((s * (a >> 16) + t * (b >> 16)) << 16) |
    ((s * ((a >> 8) & 255) + t * ((b >> 8) & 255)) << 8) |
    (s * (a & 255) + t * (b & 255))
  );
}

// Interleave position, baked colour and wind weight in one buffer.
export class Mesh {
  private data = new Float32Array(4096);
  private size = 0;
  clear() { this.size = 0; }
  finish() {
    return this.data.subarray(0, this.size);
  }
  vertex([x, y, z]: Point, c: number, wind = 0) {
    if (this.size + 7 > this.data.length) {
      const next = new Float32Array(this.data.length * 2);
      next.set(this.data);
      this.data = next;
    }
    const a = this.data;
    let i = this.size;
    a[i++] = x;
    a[i++] = y;
    a[i++] = z;
    a[i++] = (c >> 16) / 255;
    a[i++] = ((c >> 8) & 255) / 255;
    a[i++] = (c & 255) / 255;
    a[i++] = wind;
    this.size = i;
  }
  tri(a: Point, b: Point, c: Point, color: number, cb = color, cc = color, wind = 0) {
    this.vertex(a, color);
    this.vertex(b, cb);
    this.vertex(c, cc, wind);
  }
  quad(a: Point, b: Point, c: Point, d: Point, color: number, top = color) {
    this.tri(a, b, c, color, color, top);
    this.tri(c, d, a, top, top, color);
  }
  tube(
    a: Point,
    b: Point,
    r: number,
    R: number,
    color: number,
    n = 8,
    shade = mix(color, 0x303668, 0.31),
  ) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2];
    const len = Math.hypot(dx, dy, dz) || 1,
      h = Math.hypot(dx, dy);
    const ux = h ? dy / h : 1,
      uy = h ? -dx / h : 0;
    const vx = (-uy * dz) / len,
      vy = (ux * dz) / len,
      vz = (uy * dx - ux * dy) / len;
    let prevA = a,
      prevB = b;
    for (let i = 0; i <= n; i++) {
      const u = Math.cos((TAU * i) / n),
        v = Math.sin((TAU * i) / n);
      const x = u * ux + v * vx,
        y = u * uy + v * vy,
        z = v * vz;
      const p: Point = [a[0] + x * r, a[1] + y * r, a[2] + z * r];
      const q: Point = [b[0] + x * R, b[1] + y * R, b[2] + z * R];
      if (i) {
        const c = mix(shade, color, clamp(0.69 + 0.57 * y - 0.53 * x + 0.26 * z));
        if (r) {
          this.tri(prevA, p, q, c);
          this.tri(a, p, prevA, shade);
        }
        if (R) {
          this.tri(prevA, q, prevB, c);
          this.tri(b, prevB, q, color);
        }
      }
      prevA = p;
      prevB = q;
    }
  }
  ball(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    shadow = mix(color, 0x383261, 0.34),
    n = 10,
    rings = 6,
    toon = false,
  ) {
    let last: Point[] = [],
      shades: number[] = [];
    for (let j = 0; j <= rings; j++) {
      const v = Math.PI * (j / rings - 0.5),
        ny = Math.sin(v),
        rad = Math.cos(v);
      const row: Point[] = [],
        colors: number[] = [];
      for (let i = 0; i <= n; i++) {
        const angle = ((i + (j % 2) * 0.5) * TAU) / n;
        const nx = Math.cos(angle) * rad,
          nz = Math.sin(angle) * rad;
        row.push([x + w * nx, y + h * ny, z + d * nz]);
        const l = ny * 0.78 - nx * 0.56 + nz * 0.28;
        colors.push(
          mix(shadow, color, toon ? (l < -0.24 ? 0.04 : l < 0.14 ? 0.5 : 1) : clamp(0.49 + 0.66 * l)),
        );
        if (j && i) {
          const a = i - 1;
          if (j > 1) this.tri(last[a], last[i], row[i], shades[a], shades[i], colors[i]);
          if (j < rings) this.tri(row[i], row[a], last[a], colors[i], colors[a], shades[a]);
        }
      }
      last = row;
      shades = colors;
    }
  }
}
