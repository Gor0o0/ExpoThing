import type { ExpoWebGLRenderingContext } from 'expo-gl';
import { mat4 } from 'gl-matrix';
import { Mesh, Point, clamp, TAU } from './mesh';
import { character } from './hero';
import { gems, height, mills } from './island';
import { Game } from './play';
import { terrain, meadow, sails, village, horizon } from './scenery';
import { vertex, fragment } from './shaders';

function backdrop() {
  const m = new Mesh();
  for (const s of [-360, 360]) {
    m.quad([s, -360, -360], [s, 360, -360], [s, 360, 360], [s, -360, 360], 0);
    m.quad([-360, s, -360], [360, s, -360], [360, s, 360], [-360, s, 360], 0);
    m.quad([-360, -360, s], [360, -360, s], [360, 360, s], [-360, 360, s], 0);
  }
  return m;
}
function crystal() {
  const m = new Mesh();
  for (let i = 0; i < 6; i++) {
    const p = (j: number): Point => [
      0.232 * Math.sin((j * TAU) / 6),
      0,
      0.232 * Math.cos((j * TAU) / 6),
    ];
    m.tri(p(i), p(i + 1), [0, 0.34, 0], i % 2 ? 0x4dfaff : 0x15cdee, 0x93ffff, 0xffffff);
    m.tri(p(i), p(i + 1), [0, -0.37, 0], i % 2 ? 0x04cddd : 0x0876fb, 0x226cea, 0xb7ffff);
    m.tube(p(i), p(i + 1), 0.012, 0.012, 0xffef99, 4);
  }
  return m;
}

const identity = mat4.create();
function at(x: number, y: number, z: number, parent = identity) {
  return mat4.translate(mat4.create(), parent, [x, y, z]);
}
function scale(m: mat4, s: number) {
  return mat4.scale(m, m, [s, s, s]);
}

export function renderer(gl: ExpoWebGLRenderingContext) {
  const program = gl.createProgram()!;
  function attach(type: number, source: string) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(shader) || 'Shader error');
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER, vertex);
  attach(gl.FRAGMENT_SHADER, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program) || 'Link error');
  gl.useProgram(program);
  const loc = (name: string) => gl.getUniformLocation(program, name)!;
  const vp = loc('viewProjection'),
    model = loc('model'),
    eye = loc('eye'),
    hero = loc('hero'),
    time = loc('time'),
    mode = loc('mode');
  const attrs = ['position', 'color', 'wind'].map((name) => gl.getAttribLocation(program, name));
  attrs.forEach((a) => gl.enableVertexAttribArray(a));
  const buffers: WebGLBuffer[] = [];
  function upload(mesh: Mesh) {
    const buffer = gl.createBuffer()!;
    buffers.push(buffer);
    const data = mesh.finish(),
      count = data.length / 7;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return (matrix = identity, kind = 0) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.vertexAttribPointer(attrs[0], 3, gl.FLOAT, false, 28, 0);
      gl.vertexAttribPointer(attrs[1], 3, gl.FLOAT, false, 28, 12);
      gl.vertexAttribPointer(attrs[2], 1, gl.FLOAT, false, 28, 24);
      gl.uniformMatrix4fv(model, false, matrix as Float32Array);
      gl.uniform1i(mode, kind);
      gl.drawArrays(gl.TRIANGLES, 0, count);
    };
  }
  const plane = new Mesh(),
    star = new Mesh();
  plane.quad([-280, 0, -280], [280, 0, -280], [280, 0, 280], [-280, 0, 280], 0);
  star.tri([-0.037, 0, 0], [0.037, 0, 0], [0, 0.14, 0], 0xffffce);
  star.tri([-0.037, 0, 0], [0.037, 0, 0], [0, -0.14, 0], 0xffffce);
  star.tri([0, 0.034, 0], [0, -0.034, 0], [0.1, 0, 0], 0xffffff);
  star.tri([0, 0.034, 0], [0, -0.034, 0], [-0.1, 0, 0], 0xffffff);
  const sky = upload(backdrop()),
    sea = upload(plane),
    far = upload(horizon()),
    ground = upload(terrain());
  const grass = meadow().map(({ x, z, mesh }) => ({ x, z, draw: upload(mesh) })),
    town = upload(village()),
    mill = upload(sails()),
    gem = upload(crystal()),
    spark = upload(star);
  const players = [0, 1].map((i) => {
    const c = character(i);
    return {
      body: upload(c.body),
      head: upload(c.head),
      arm: upload(c.arm),
      leg: upload(c.leg),
      ribbon: upload(c.ribbon),
    };
  });
  gl.enable(gl.DEPTH_TEST);
  const view = mat4.create(),
    projection = mat4.create();

  let frame = 0;
  function draw(g: Game) {
    // Limit pending native batches so touch input stays in sync on slower GPUs.
    if (++frame % 2 === 0) gl.flushEXP?.();
    const { x, y, z, pitch, yaw, time: t } = g;
    const w = gl.drawingBufferWidth,
      h = gl.drawingBufferHeight;
    if (!w || !h) return;
    const aspect = w / h,
      dist = (aspect < 1 ? 4.65 : 5.25) + g.pace * 0.045;
    const cx = x - Math.sin(yaw) * Math.cos(pitch) * dist,
      cz = z + Math.cos(yaw) * Math.cos(pitch) * dist;
    const cy = Math.max(y + 1.66 + Math.sin(pitch) * dist, height(cx, cz) + 0.53);
    gl.viewport(0, 0, w, h);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    mat4.perspective(projection, aspect < 1 ? 1.22 : 1.0, aspect, 0.075, 720);
    mat4.lookAt(view, [cx, cy, cz], [x, y + 1.66, z], [0, 1, 0]);
    mat4.multiply(projection, projection, view);
    gl.uniformMatrix4fv(vp, false, projection as Float32Array);
    gl.uniform3f(eye, cx, cy, cz);
    gl.uniform3f(hero, x, y, z);
    gl.uniform1f(time, t);
    ground(identity, 4);
    town(identity, 5);
    for (const [a, b, s] of mills) {
      const m = scale(at(a, height(a, b) + 6.65 * s, b + 1.9 * s), s);
      mill(mat4.rotateZ(m, m, t * 0.54 + a), 5);
    }
    for (const tile of grass) {
      const dx = tile.x - cx,
        dz = tile.z - cz;
      if (dx * dx + dz * dz < 36 * 36 && dx * Math.sin(yaw) - dz * Math.cos(yaw) > -12) tile.draw();
    }
    far(identity, 2);
    sea(identity, 3);
    sky(at(cx, cy, cz), 1);
    gems.forEach(([a, b], i) => {
      if (g.collected & (1 << i)) return;
      const u = height(a, b) + 1.08 + Math.sin(t * 2.7 + i) * 0.13;
      const m = at(a, u, b);
      gem(mat4.rotateY(m, m, t * 1.7));
      if (Math.hypot(x - a, z - b) < 18) {
        const q = t * 2 + i;
        const r = at(a + 0.4 * Math.sin(q), u + 0.29 * Math.cos(q * 2), b + 0.4 * Math.cos(q));
        spark(mat4.rotateY(r, r, -yaw));
      }
    });
    const player = players[g.hero],
      moving = clamp(g.pace / 5);
    const walk = Math.sin(g.stride) * moving;
    const root = at(x, y + Math.abs(walk) * 0.075, z);
    mat4.rotateY(root, root, g.face);
    const torso = at(0, 0.012 * Math.sin(3 * t), 0, root);
    mat4.rotateX(torso, torso, 0.083 * moving);
    player.body(torso);
    const head = at(0, 1.355, 0, torso);
    mat4.rotateZ(head, head, 0.035 * Math.sin(t * 1.9));
    player.head(head);
    for (const s of [-1, 1]) {
      const leg = at(0.115 * s, 0.57, 0, root);
      player.leg(mat4.rotateX(leg, leg, g.air ? s * 0.58 : s * walk * 0.84));
      const arm = at(0.225 * s, 0.94, 0, torso);
      mat4.rotateZ(arm, arm, s * (g.air ? 1.16 : 0.2));
      player.arm(mat4.rotateX(arm, arm, -s * walk * 0.94));
      const ribbon = at(s * 0.116, 0.985, -0.183, torso);
      mat4.rotateY(ribbon, ribbon, -s * 0.44 + 0.19 * Math.sin(t * 4 + s));
      player.ribbon(mat4.rotateX(ribbon, ribbon, -0.71 + 0.72 * moving + 0.136 * Math.sin(t * 7)));
    }
    if (t - g.flash < 0.66) {
      const age = (t - g.flash) / 0.66;
      for (let i = 0; i < 12; i++) {
        const a = (TAU * i) / 12;
        const p = scale(
          at(
            x + Math.sin(a) * age * 1.45,
            y + 1 + age * (1.3 + Math.sin(7 * a)),
            z + Math.cos(a) * age * 1.45,
          ),
          1.6 - age,
        );
        spark(mat4.rotateY(p, p, -yaw));
      }
    }
    gl.endFrameEXP();
  }
  return {
    draw,
    dispose() {
      buffers.forEach((b) => gl.deleteBuffer(b));
      gl.deleteProgram(program);
    },
  };
}
