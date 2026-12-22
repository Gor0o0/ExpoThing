import Svg, { Circle, Path, G, Ellipse } from 'react-native-svg';
import { gems, houses, trees, pathX } from './island';

const route = Array.from(
  { length: 97 },
  (_, i) => (i ? 'L' : 'M') + (52 + pathX(i - 48)) + ' ' + (4 + i),
).join(' ');
export function MapArt({
  x,
  z,
  yaw,
  collected,
}: {
  x: number;
  z: number;
  yaw: number;
  collected: number;
}) {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 104 104">
      <Circle cx="52" cy="52" r="51" fill="#438fb7" stroke="#fff4cc" strokeWidth="2" />
      <Circle cx="52" cy="52" r="48.5" fill="#6ecfd2" />
      <G scale={0.88} origin="52,52">
        <Path
          d="M48 2Q65 -1 74 9Q93 16 93 29Q108 47 99 61L98 72 83 88Q67 105 53 101L28 96Q14 91 8 73Q-1 67 5 45L9 25 24 11Z"
          fill="#aad471"
          stroke="#ffe0a6"
          strokeWidth="4"
        />
        <Path d="M18 45Q14 28 35 23L40 42 32 67 18 63ZM64 20L78 21 87 36 76 48 59 40Z" fill="#7ebf72" />
        <Path d={route} fill="none" stroke="#fff3bc" strokeWidth="2.7" />
        {trees.map(([a, b], i) => (
          <Circle key={i} cx={a + 52} cy={b + 52} r="2.45" fill="#499d67" />
        ))}
        {houses.map(([a, b], i) => (
          <Circle key={i} cx={a + 52} cy={b + 52} r="2.25" fill="#b07546" />
        ))}
        {gems.map(([a, b], i) =>
          collected & (1 << i) ? null : (
            <Path
              key={i}
              d={`M${a + 52} ${b + 49}l2.4 3-2.4 3-2.4-3Z`}
              fill="#13caff"
              stroke="#fff"
              strokeWidth="1.25"
            />
          ),
        )}
        <G transform={`translate(${52 + x} ${52 + z}) rotate(${(yaw * 180) / Math.PI})`}>
          <Path
            d="M0 -10 L7 6 0 3 -7 6Z"
            fill="#223759"
            stroke="white"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </G>
      </G>
      <Path d="M52 0L56 8 52 6 48 8Z" fill="#fff5c9" />
    </Svg>
  );
}
export function Portrait({ index }: { index: number }) {
  const dark = index ? '#7364b4' : '#ae3536',
    hair = index ? '#dceaff' : '#ffa74b';
  return (
    <Svg width="100%" height="100%" viewBox="0 0 60 60">
      <Circle
        cx="30"
        cy="30"
        r="29"
        fill={index ? '#8272c3' : '#ec7852'}
        stroke="#fff4d5"
        strokeWidth="2"
      />
      <Circle cx="30" cy="31" r="21" fill={dark} />
      <Path d="M15 52Q30 34 45 52Q30 63 15 52" fill={index ? '#30c9c4' : '#f84742'} />
      {index ? (
        <G fill={hair} stroke={dark} strokeWidth="1.5">
          <Ellipse cx="21" cy="13" rx="5" ry="12" />
          <Ellipse cx="39" cy="13" rx="5" ry="12" />
        </G>
      ) : (
        <Path d="M11 24L13 5 27 16H33L47 5 49 24" fill="#ffdb9c" stroke="#723249" strokeWidth="3" />
      )}
      <Ellipse cx="30" cy="33" rx="17.5" ry="15" fill="#ffdfc5" />
      <Path
        d="M11 43Q3 14 29 12Q55 13 49 43L42 26 34 31 35 24 23 30 25 24 16 29Z"
        fill={hair}
        stroke={dark}
        strokeWidth="1"
      />
      {[23, 37].map((x) => (
        <G key={x}>
          <Ellipse cx={x} cy="35" rx="2.9" ry="4.3" fill="#392c48" />
          <Circle cx={x - 0.5} cy="33" r="1" fill="#fff" />
        </G>
      ))}
      <Path d="M28 41Q30 43 32 41" stroke="#a64747" fill="none" />
      <Path d="M43 14L45 19 50 21 45 23 43 28 41 23 36 21 41 19Z" fill="#ffef96" />
    </Svg>
  );
}
export function Gem() {
  return (
    <Svg width={23} height={26} viewBox="0 0 24 28">
      <Path d="M12 1L22 12 12 27 2 12Z" stroke="#fffae0" strokeWidth="1.6" fill="#26e3fe" />
      <Path d="M2 12H22L12 26Z" fill="#1584ef" />
      <Path d="M12 2L8 12 12 25 16 12Z" fill="#9cffff" />
    </Svg>
  );
}
export function ButtonIcon({ kind }: { kind: 'pause' | 'jump' | 'sprint' }) {
  return (
    <Svg width="66%" height="66%" viewBox="0 0 40 40">
      {kind === 'pause' ? (
        <Path d="M12 9V31M27 9V31" stroke="#fff" strokeWidth={6} strokeLinecap="round" />
      ) : (
        <G fill="#fff" stroke="#fff" strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round">
          {kind === 'jump' ? (
            <>
              <Circle cx={23} cy={12} r={2.2} />
              <Path
                d="M13 18L18 17 24 18 32 7M22 18L17 26 8 31M17 25L26 25 29 32M6 36L12 35"
                fill="none"
              />
            </>
          ) : (
            <>
              <Circle cx={28} cy={8} r={2.2} />
              <Path
                d="M13 15L19 12 25 15 29 20 35 18M25 15L18 24 26 27 24 35M18 24L13 30 5 30"
                fill="none"
              />
              <Path d="M3 19H13M6 24H11" strokeWidth={2} />
            </>
          )}
        </G>
      )}
    </Svg>
  );
}
