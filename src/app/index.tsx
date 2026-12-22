import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type GestureResponderEvent,
  type ViewProps,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ButtonIcon, Gem, MapArt, Portrait } from '@/game/art';
import { Game } from '@/game/play';
import { clamp } from '@/game/mesh';
import { heroes } from '@/game/hero';
import { gems } from '@/game/island';
import { renderer } from '@/game/render';

type Finger = { kind: 'move' | 'camera' | 'sprint'; x: number; y: number };
const snapshot = (g: Game) => ({
  x: g.x,
  z: g.z,
  yaw: g.yaw,
  collected: g.collected,
  hero: g.hero,
  paused: g.paused,
});
export default function Island() {
  const gameRef = useRef(new Game());
  const [map, setMap] = useState(() => snapshot(new Game()));
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [revision, restart] = useState(0);
  const [stick, setStick] = useState({ x: 0, y: 0 });
  const [sprint, setSprint] = useState(false);
  const fingers = useRef(new Map<number, Finger>());
  const stop = useRef(() => {});
  const { width: w, height: h } = useWindowDimensions();
  const safe = useSafeAreaInsets();
  const left = safe.left + 16,
    right = safe.right + 16,
    top = safe.top + 14,
    bottom = safe.bottom + 20;
  const small = h < 420 || w < 500;
  const mapSize = small ? 85 : 106;
  const cx = left + (small ? 66 : 84),
    cy = h - bottom - (small ? 62 : 78);
  const jx = w - right - 44,
    jy = h - bottom - 45,
    sx = jx - 85,
    sy = jy - 25;
  const count = map.collected.toString(2).split('1').length - 1;

  const clear = useCallback(() => {
    const game = gameRef.current;
    fingers.current.clear();
    game.clear();
    setStick({ x: 0, y: 0 });
    setSprint(false);
  }, []);
  const pause = useCallback(() => {
    const game = gameRef.current;
    clear();
    game.paused = !game.paused;
    setMap(snapshot(game));
  }, [clear]);
  const change = useCallback(() => {
    const game = gameRef.current;
    game.hero = 1 - game.hero;
    setMap(snapshot(game));
  }, []);
  function init(gl: ExpoWebGLRenderingContext) {
    stop.current();
    try {
      const scene = renderer(gl);
      let last = 0,
        hud = 0,
        id = 0;
      function frame(now: number) {
        const game = gameRef.current;
        const dt = Math.min(0.05, (now - last) / 1000);
        if (!game.paused || !last) {
          game.update(dt);
          scene.draw(game);
          if (now - hud > 105) {
            hud = now;
            setMap((prev) =>
              prev.x === game.x &&
              prev.z === game.z &&
              prev.yaw === game.yaw &&
              prev.collected === game.collected
                ? prev
                : snapshot(game),
            );
          }
        }
        last = now;
        id = requestAnimationFrame(frame);
      }
      id = requestAnimationFrame(frame);
      stop.current = () => {
        cancelAnimationFrame(id);
        scene.dispose();
      };
      setReady(true);
    } catch (error) {
      console.warn(error);
      setFailed(true);
    }
  }

  useEffect(() => () => stop.current(), []);
  useEffect(() => {
    const game = gameRef.current;
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active' && !game.paused) pause();
    });
    const key = (e: KeyboardEvent) => {
      if (e.type === 'keyup') game.keys.delete(e.code);
      else if (!e.repeat) {
        if (e.code === 'Escape') pause();
        if (game.paused) return;
        game.keys.add(e.code);
        if (e.code === 'Space') game.jump();
        if (e.code === 'KeyE') change();
      }
    };
    if (Platform.OS === 'web') {
      window.addEventListener('keydown', key);
      window.addEventListener('keyup', key);
      window.addEventListener('blur', clear);
    }
    return () => {
      sub.remove();
      if (Platform.OS === 'web') {
        window.removeEventListener('keydown', key);
        window.removeEventListener('keyup', key);
        window.removeEventListener('blur', clear);
      }
    };
  }, [pause, change, clear]);

  function move(id: number, x: number, y: number) {
    const game = gameRef.current;
    const f = fingers.current.get(id);
    if (!f) return;
    if (f.kind === 'move') {
      const dx = x - cx,
        dy = y - cy,
        r = Math.max(40, Math.hypot(dx, dy));
      game.stickX = dx / r;
      game.stickY = dy / r;
      setStick({ x: (dx * 37) / r, y: (dy * 37) / r });
    } else if (f.kind === 'camera') {
      game.yaw -= (x - f.x) * 0.006;
      game.pitch = clamp(game.pitch - (y - f.y) * 0.005, -0.12, 1.02);
    }
    f.x = x;
    f.y = y;
  }
  function down(id: number, x: number, y: number) {
    const game = gameRef.current;
    if (game.paused) return;
    const near = (a: number, b: number, r: number) => Math.hypot(x - a, y - b) < r;
    if (near(w - right - 81, top + 22, 30)) {
      pause();
      return;
    }
    if (near(w - right - 28, top + 88, 35)) {
      change();
      return;
    }
    if (near(jx, jy, 45)) {
      game.jump();
      return;
    }
    let kind: Finger['kind'] = 'camera';
    if (near(sx, sy, 39)) {
      kind = 'sprint';
      game.run = true;
      setSprint(true);
    } else if (near(cx, cy, 88)) kind = 'move';
    fingers.current.set(id, { kind, x, y });
    move(id, x, y);
  }
  function up(id: number) {
    const game = gameRef.current;
    const kind = fingers.current.get(id)?.kind;
    fingers.current.delete(id);
    if (kind === 'move') {
      game.stickX = game.stickY = 0;
      setStick({ x: 0, y: 0 });
    }
    if (kind === 'sprint') {
      game.run = false;
      setSprint(false);
    }
  }
  const touches = (fn: typeof move) => (e: GestureResponderEvent) => {
    for (const t of e.nativeEvent.changedTouches) fn(t.identifier, t.pageX, t.pageY);
  };
  const input: ViewProps =
    Platform.OS === 'web'
      ? {
          onPointerDown: (e) => {
            (e.currentTarget as unknown as Element).setPointerCapture(e.nativeEvent.pointerId);
            down(e.nativeEvent.pointerId, e.nativeEvent.pageX, e.nativeEvent.pageY);
          },
          onPointerMove: (e) => move(e.nativeEvent.pointerId, e.nativeEvent.pageX, e.nativeEvent.pageY),
          onPointerUp: (e) => up(e.nativeEvent.pointerId),
          onPointerCancel: (e) => up(e.nativeEvent.pointerId),
        }
      : {
          onTouchStart: (e) => touches(down)(e),
          onTouchMove: (e) => touches(move)(e),
          onTouchEnd: (e) => touches(up)(e),
          onTouchCancel: clear,
        };
  return (
    <View style={styles.root}>
      <GLView key={revision} style={StyleSheet.absoluteFill} msaaSamples={2} onContextCreate={init} />
      {ready && (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <View style={{ position: 'absolute', top, left, width: mapSize, height: mapSize }}>
            <MapArt {...map} />
          </View>
          <View style={[styles.gems, { left: left + mapSize + 10, top: top + 4 }]}>
            <Gem />
            <Text style={styles.count}>
              {count} / {gems.length}
            </Text>
          </View>
          <View style={[styles.button, { right: right + 59, top, width: 44, height: 44 }]}>
            <ButtonIcon kind="pause" />
          </View>
          <View style={{ position: 'absolute', right, top: top + 60, width: 56, height: 56 }}>
            <Portrait index={1 - map.hero} />
          </View>
          <View style={[styles.joy, { left: cx - 57, top: cy - 57 }]}>
            {[0, 90, 180, 270].map((deg) => (
              <View
                key={deg}
                style={[
                  styles.direction,
                  { transform: [{ rotate: deg + 'deg' }, { translateY: -45 }] },
                ]}
              />
            ))}
            <View
              style={[styles.knob, { transform: [{ translateX: stick.x }, { translateY: stick.y }] }]}
            />
          </View>
          <View style={[styles.button, { left: jx - 38, top: jy - 38, width: 76, height: 76 }]}>
            <ButtonIcon kind="jump" />
          </View>
          <View
            style={[
              styles.button,
              { left: sx - 30, top: sy - 30, width: 60, height: 60 },
              sprint && styles.active,
            ]}
          >
            <ButtonIcon kind="sprint" />
          </View>
          {count === gems.length && (
            <Text style={[styles.win, { top: top + mapSize + 8, left }]}>Все кристаллы собраны!</Text>
          )}
        </View>
      )}
      <View
        style={[StyleSheet.absoluteFill, Platform.OS === 'web' && { touchAction: 'none' }]}
        {...input}
      />
      {(!ready || failed || map.paused) && (
        <View style={styles.veil}>
          <View style={styles.card}>
            <Gem />
            <Text style={styles.title}>Остров ветров</Text>
            {failed ? (
              <>
                <Text style={styles.text}>Не удалось открыть 3D-сцену</Text>
                <Pressable
                  style={styles.cta}
                  onPress={() => {
                    setFailed(false);
                    restart((v) => v + 1);
                  }}
                >
                  <Text style={styles.label}>Повторить</Text>
                </Pressable>
              </>
            ) : !ready ? (
              <Text style={styles.text}>Загружаем остров…</Text>
            ) : (
              <>
                <Text style={styles.text}>
                  {heroes[map.hero].name} · Кристаллы {count} / {gems.length}
                </Text>
                <Text style={styles.text}>
                  {Platform.OS === 'web'
                    ? 'WASD — движение, мышь — обзор. Пробел — прыжок, Shift — бег, E — смена героя.'
                    : 'Слева — движение, свайп по миру — обзор. Удерживай кнопку бега для ускорения. Нажми на портрет, чтобы сменить героя.'}
                </Text>
                <Pressable style={styles.cta} onPress={pause}>
                  <Text style={styles.label}>Продолжить</Text>
                </Pressable>
                <Pressable
                  hitSlop={8}
                  onPress={() => {
                    Object.assign(gameRef.current, new Game());
                    clear();
                    setMap(snapshot(gameRef.current));
                  }}
                >
                  <Text style={styles.reset}>Начать заново</Text>
                </Pressable>
              </>
            )}
          </View>
        </View>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#75caf2', overflow: 'hidden' },
  gems: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    height: 36,
    borderRadius: 24,
    backgroundColor: '#132f51aa',
    borderWidth: 1,
    borderColor: '#fffad999',
  },
  count: { fontSize: 16, fontWeight: '700', color: 'white' },
  joy: {
    position: 'absolute',
    height: 114,
    width: 114,
    borderRadius: 60,
    borderWidth: 2,
    borderColor: '#ffffff9e',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#15274144',
  },
  direction: {
    position: 'absolute',
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderBottomWidth: 7,
    borderColor: 'transparent',
    borderBottomColor: '#ffffffcf',
  },
  knob: {
    width: 49,
    height: 49,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: '#fff',
    backgroundColor: '#ffffff91',
  },
  button: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 60,
    borderWidth: 2,
    borderColor: '#fff9e2d9',
    backgroundColor: '#13274375',
  },
  active: { backgroundColor: '#ffa624bc' },
  win: {
    position: 'absolute',
    color: 'white',
    fontWeight: '700',
    backgroundColor: '#1a365da1',
    borderRadius: 10,
    padding: 8,
  },
  veil: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#11263c73',
  },
  card: {
    alignItems: 'center',
    gap: 12,
    width: '90%',
    maxWidth: 380,
    padding: 20,
    borderRadius: 25,
    backgroundColor: '#153351f5',
    borderWidth: 1,
    borderColor: '#fff2c9',
  },
  title: { fontSize: 25, fontWeight: '700', color: '#fff6da' },
  text: { textAlign: 'center', color: '#eff9ff', fontSize: 15, lineHeight: 21 },
  cta: { backgroundColor: '#ffe4a8', borderRadius: 30, paddingHorizontal: 32, paddingVertical: 11 },
  label: { color: '#183451', fontSize: 17, fontWeight: '700' },
  reset: { color: '#d2e7fb', fontWeight: '600' },
});
