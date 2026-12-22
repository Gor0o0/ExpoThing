import { Mesh, TAU } from './mesh';

export const heroes = [
  { name: 'Лисса', hair: 0xffae56, dark: 0xb53734, coat: 0x168a9d, trim: 0x064465, scarf: 0xf33942 },
  { name: 'Юки', hair: 0xe9f9ff, dark: 0x7890d9, coat: 0x8756df, trim: 0x332466, scarf: 0x23dbda },
];

const gold = 0xffcf61,
  leather = 0x5c3241,
  sock = 0x252044,
  ivory = 0xfff2d8,
  skin = 0xffdbbb;
export function character(index: number) {
  const { hair, dark, coat, trim, scarf } = heroes[index];
  const head = new Mesh(),
    body = new Mesh(),
    arm = new Mesh(),
    leg = new Mesh(),
    ribbon = new Mesh();
  // Face, bob, tapered locks and animal ears.
  head.ball(0, 0, 0, 0.392, 0.375, 0.36, skin, 0xffac89, 22, 14, true);
  head.ball(0, 0.1, -0.078, 0.454, 0.434, 0.414, hair, dark, 24, 16, true);
  for (let i = 0; i < 15; i++) {
    const t = (i / 14 - 0.5) * 4.65,
      x = Math.sin(t),
      z = -Math.cos(t);
    head.tube(
      [x * 0.318, 0.087, z * 0.296 - 0.06],
      [x * 0.45, -0.328 + 0.055 * Math.sin(i * 4), z * 0.399 - 0.057],
      0.133,
      0.008,
      hair,
      9,
      dark,
    );
  }
  for (const s of [-1, 1]) {
    const X = 0.15 * s;
    head.ball(X, -0.027, 0.325, 0.061, 0.092, 0.032, 0x391f3d, sock, 12, 8);
    head.ball(X, -0.045, 0.35, 0.043, 0.062, 0.015, trim, coat);
    head.ball(X - 0.014, 0.014, 0.361, 0.019, 0.022, 0.009, 0xffffff, 0xffffff);
    head.ball(0.246 * s, -0.104, 0.263, 0.043, 0.019, 0.014, 0xff977e);
    head.tube([X, 0.055, 0.335], [X + 0.082 * s, 0.071, 0.32], 0.018, 0.001, sock);
    head.tube([0, -0.141, 0.333], [s * 0.042, -0.13, 0.333], 0.008, 0.005, leather);
    head.tube([0.19 * s, 0.3, 0.2], [0.355 * s, -0.18, 0.24], 0.123, 0.023, hair, 10, dark);
    if (!index) {
      head.tube([0.274 * s, 0.337, -0.05], [0.405 * s, 0.718, -0.064], 0.18, 0.017, dark, 10, leather);
      head.tri(
        [0.17 * s, 0.364, 0.099],
        [0.404 * s, 0.367, 0.082],
        [0.396 * s, 0.665, -0.026],
        ivory,
        0xffb98a,
        0xffc699,
      );
      head.tube([0.38 * s, 0.612, -0.058], [0.405 * s, 0.72, -0.064], 0.068, 0.011, leather);
    } else {
      head.ball(0.24 * s, 0.542, 0, 0.107, 0.345, 0.088, hair, dark, 12, 8, true);
      head.ball(0.24 * s, 0.605, 0.057, 0.063, 0.22, 0.04, 0xffacc7);
    }
    head.ball(0.412 * s, -0.057, 0.029, 0.053, 0.054, 0.053, gold);
    head.tube([0.412 * s, -0.087, 0.029], [0.412 * s, -0.232, 0.029], 0.037, 0.005, scarf);
    // Hair bow on the back.
    head.tube([0, 0.034, -0.48], [0.152 * s, 0.054, -0.51], 0.026, 0.082, scarf);
    head.tube([0.05 * s, 0.024, -0.48], [0.14 * s, -0.181, -0.471], 0.047, 0.018, scarf);
  }
  head.ball(0, 0.046, -0.509, 0.052, 0.052, 0.032, gold);
  for (let i = -2; i <= 2; i++)
    head.tube(
      [i * 0.101, 0.261, 0.203],
      [i * 0.135, 0.069 + 0.058 * Math.cos(i * 3 + 0.4), 0.369 - 0.024 * i * i],
      0.108,
      0.008,
      hair,
      10,
      dark,
    );
  head.tube([0, 0.49, 0], [0.18, 0.644, 0.045], 0.065, 0, hair);

  body.tube([0, 0.48, 0], [0, 0.996, 0], 0.251, 0.186, coat, 16, trim);
  body.tube([0, 0.48, 0], [0, 0.68, 0], 0.296, 0.204, trim, 16);
  body.tube([0, 0.497, 0], [0, 0.524, 0], 0.294, 0.282, gold, 16);
  body.tube([0, 0.665, 0], [0, 0.735, 0], 0.242, 0.234, leather, 16);
  body.ball(0, 0.7, 0.238, 0.063, 0.052, 0.019, gold);
  for (let i = 0; i < 10; i++) {
    const a = (i * TAU) / 10;
    body.ball(0.254 * Math.cos(a), 0.564, 0.254 * Math.sin(a), 0.019, 0.024, 0.019, gold);
  }
  // Rolled collar and a little satchel with a brass clasp.
  body.ball(0, 0.987, 0, 0.275, 0.109, 0.256, scarf);
  body.ball(0, 0.795, -0.204, 0.174, 0.181, 0.115, leather);
  body.ball(0, 0.84, -0.228, 0.162, 0.116, 0.107, 0xca6940);
  body.ball(0, 0.787, -0.332, 0.042, 0.042, 0.017, gold);
  ribbon.tube([0, 0, 0], [-0.045, -0.065, -0.336], 0.084, 0.061, scarf);
  ribbon.tube([-0.045, -0.065, -0.336], [0.069, -0.195, -0.63], 0.069, 0.043, scarf);
  ribbon.tube([0.064, -0.19, -0.617], [0.097, -0.245, -0.71], 0.05, 0.006, gold);
  arm.ball(0, -0.09, 0, 0.104, 0.158, 0.104, ivory);
  arm.tube([0, -0.161, 0], [0, -0.331, 0.055], 0.071, 0.093, coat, 10, trim);
  arm.tube([0, -0.305, 0.047], [0, -0.345, 0.06], 0.098, 0.097, gold);
  arm.ball(0, -0.388, 0.075, 0.069, 0.081, 0.077, leather);
  leg.tube([0, 0, 0], [0, -0.46, 0], 0.098, 0.066, sock, 10);
  leg.tube([0, -0.27, 0], [0, -0.493, 0], 0.099, 0.084, leather, 10);
  leg.tube([0, -0.269, 0], [0, -0.309, 0], 0.109, 0.105, gold, 10);
  leg.ball(0, -0.484, 0.044, 0.094, 0.084, 0.144, leather);
  leg.ball(0, -0.53, 0.042, 0.097, 0.043, 0.147, sock);
  return { body, head, arm, leg, ribbon };
}
