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
    arm = new Mesh(), forearm=new Mesh(), hand=new Mesh(),
    leg = new Mesh(), shin=new Mesh(), foot=new Mesh(),
    ribbon = new Mesh(), ribbonMid=new Mesh(), ribbonTip=new Mesh(),
    eyes=new Mesh(), ears=[new Mesh(),new Mesh()];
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
    eyes.ball(X, -0.027, 0.325, 0.061, 0.092, 0.032, 0x391f3d, sock, 12, 8);
    eyes.ball(X, -0.045, 0.35, 0.043, 0.062, 0.015, trim, coat);
    eyes.ball(X - 0.014, 0.014, 0.361, 0.019, 0.022, 0.009, 0xffffff, 0xffffff);
    head.ball(0.246 * s, -0.104, 0.263, 0.043, 0.019, 0.014, 0xff977e);
    head.tube([X, 0.055, 0.335], [X + 0.082 * s, 0.071, 0.32], 0.018, 0.001, sock);
    head.tube([0, -0.141, 0.333], [s * 0.042, -0.13, 0.333], 0.008, 0.005, leather);
    head.tube([0.19 * s, 0.3, 0.2], [0.355 * s, -0.18, 0.24], 0.123, 0.023, hair, 10, dark);
    const ear=ears[s===-1?0:1];
    if (!index) {
      ear.tube([0.274 * s, 0.337, -0.05], [0.405 * s, 0.718, -0.064], 0.18, 0.017, dark, 10, leather);
      ear.tri(
        [0.17 * s, 0.364, 0.099],
        [0.404 * s, 0.367, 0.082],
        [0.396 * s, 0.665, -0.026],
        ivory,
        0xffb98a,
        0xffc699,
      );
      ear.tube([0.38 * s, 0.612, -0.058], [0.405 * s, 0.72, -0.064], 0.068, 0.011, leather);
    } else {
      ear.ball(0.24 * s, 0.542, 0, 0.107, 0.345, 0.088, hair, dark, 12, 8, true);
      ear.ball(0.24 * s, 0.605, 0.057, 0.063, 0.22, 0.04, 0xffacc7);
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
  // Segmented, jointed parts instead of one rigid limb.
  ribbon.tube([0,0,0],[-.045,-.065,-.336],.084,.061,scarf);
  ribbonMid.tube([0,0,0],[.114,-.13,-.294],.069,.043,scarf);
  ribbonTip.tube([0,0,0],[.028,-.05,-.08],.05,.006,gold);
  arm.ball(0,-.075,0,.104,.139,.104,ivory);
  arm.tube([0,-.13,0],[0,-.18,.012],.080,.072,coat,10,trim);
  forearm.ball(0,0,0,.071,.074,.071,coat);
  forearm.tube([0,0,0],[0,-.16,.037],.071,.093,coat,10,trim);
  forearm.tube([0,-.13,.028],[0,-.165,.04],.098,.097,gold);
  hand.ball(0,-.038,.012,.069,.081,.077,leather);
  leg.tube([0,0,0],[0,-.25,0],.098,.078,sock,10);
  leg.ball(0,-.25,0,.079,.081,.079,sock);
  shin.tube([0,0,0],[0,-.265,0],.099,.084,leather,10);
  shin.tube([0,-.012,0],[0,-.053,0],.109,.105,gold,10);
  foot.ball(0,-.015,.044,.094,.084,.144,leather);
  foot.ball(0,-.064,.042,.097,.043,.147,sock);
  return {body,head,eyes,ears,arm,forearm,hand,leg,shin,foot,ribbon,ribbonMid,ribbonTip};
}
