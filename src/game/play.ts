import { gems, height, obstacles, radius, startZ } from './island';
import { clamp } from './mesh';

export class Game {
  x = 0;
  z = startZ;
  y = height(0, startZ);
  yaw = 0;
  pitch = 0.128;
  face = Math.PI;
  stickX = 0;
  stickY = 0;
  run = false;
  time = 0;
  stride = 0;
  pace = 0;
  vy = 0;
  air = false;
  hero = 0;
  paused = false;
  collected = 0;
  flash = -5;
  keys = new Set<string>();
  clear() {
    this.keys.clear();
    this.stickX = this.stickY = 0;
    this.run = false;
  }
  jump() {
    if (!this.paused && !this.air) {
      this.air = true;
      this.vy = 7.6;
    }
  }
  update(dt: number) {
    this.time += dt;
    const key = (a: string, b: string) => Number(this.keys.has(a) || this.keys.has(b));
    const dx = this.stickX + key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft');
    const dz = this.stickY + key('KeyS', 'ArrowDown') - key('KeyW', 'ArrowUp');
    const len = Math.hypot(dx, dz);
    const sprint = this.run || key('ShiftLeft', 'ShiftRight');
    const speed = clamp((len - 0.08) / 0.92) * (sprint ? 9 : 5.25);
    this.pace += (speed - this.pace) * (1 - Math.exp(-dt * 14));
    this.stride += dt * (4 + this.pace * 1.35);
    if (speed) {
      const angle = Math.atan2(dx, dz) - this.yaw;
      const difference = angle - this.face;
      this.face += Math.atan2(Math.sin(difference), Math.cos(difference)) * (1 - Math.exp(-dt * 18));
      let x = this.x + Math.sin(angle) * speed * dt,
        z = this.z + Math.cos(angle) * speed * dt;
      for (const [a, b, r] of obstacles) {
        const dist = Math.hypot(x - a, z - b);
        if (dist < r + 0.32 && dist > 0) {
          x = a + ((x - a) * (r + 0.32)) / dist;
          z = b + ((z - b) * (r + 0.32)) / dist;
        }
      }
      if (radius(x, z) < 50.2) {
        this.x = x;
        this.z = z;
      } else if (radius(x, this.z) < 50.2) this.x = x;
      else if (radius(this.x, z) < 50.2) this.z = z;
    }
    const floor = height(this.x, this.z);
    this.vy -= 19 * dt;
    this.y += this.vy * dt;
    if (!this.air || this.y <= floor) {
      this.air = false;
      this.y = floor;
      this.vy = 0;
    }
    gems.forEach(([x, z], i) => {
      if (!(this.collected & (1 << i)) && Math.hypot(this.x - x, this.z - z) < 1.17) {
        this.collected |= 1 << i;
        this.flash = this.time;
      }
    });
  }
}
