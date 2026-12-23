import Svg, { Circle, Path, G, Ellipse } from 'react-native-svg';
import { crystalPositions, platforms, houses, trees, pathX } from './island';
import type { EnemyMarker } from './minimap';

const route = Array.from(
  { length: 97 },
  (_, i) => (i ? 'L' : 'M') + (52 + pathX(i - 48)) + ' ' + (4 + i),
).join(' ');
export function MapArt({
  x,
  z,
  yaw,
  collected,
  enemyMarkers,
}: {
  x: number;
  z: number;
  yaw: number;
  collected: number;
  enemyMarkers:readonly EnemyMarker[];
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
        {platforms.map((p,i)=><Circle key={i} cx={p.x+52} cy={p.z+52} r="2.8" fill="#c4fcdf" stroke="#396b85" strokeWidth="1"/>)}
        {crystalPositions.map(({x:a,z:b}, i) =>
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
        {enemyMarkers.map(e=>(
          <G key={'spirit-'+e.id} transform={`translate(${52+e.x} ${52+e.z})`}>
            <Circle r="3.3" fill="#61327b" stroke="#f8e9ff" strokeWidth="1.25"/>
            <Circle r="1.75" fill="#bd72ff"/>
          </G>
        ))}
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
export function ButtonIcon({ kind }: { kind: 'pause' | 'jump' | 'sprint' | 'wind' | 'attack' | 'ultimate' | 'sigil' }) {
  return (
    <Svg width="66%" height="66%" viewBox="0 0 40 40">
      {kind === 'pause' ? (
        <Path d="M12 9V31M27 9V31" stroke="#fff" strokeWidth={6} strokeLinecap="round" />
      ) : kind==='ultimate' ? (
        <G stroke="#fffcef" strokeWidth="2" fill="none"><Path d="M20 2L25 20 20 36 15 20Z" fill="#e1fff5"/><Path d="M4 23Q12 10 36 20M5 30Q22 38 36 24M7 16L10 9M30 7L34 11" strokeLinecap="round"/></G>
      ) : kind==='sigil' ? (
        <G stroke="#fffcef" strokeWidth="2" fill="none" strokeLinejoin="round"><Path d="M20 2L36 20 20 38 4 20Z M20 9L29 20 20 31 11 20Z"/><Path d="M20 7V33M7 20H33" strokeWidth="1.7"/><Path d="M20 15L23 20 20 25 17 20Z" fill="#e1fff5"/></G>
      ) : kind==='wind' ? (
        <Path d="M3 13H28Q39 13 34 5Q30 1 25 6M2 21H34Q41 21 36 29Q32 33 28 28M5 29H20" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" fill="none"/>
      ) : kind==='attack' ? (
        <G fill="#fff" stroke="#fff" strokeWidth="2" strokeLinejoin="round"><Path d="M7 32L29 3 35 5 33 13 13 33Z"/><Path d="M8 24L19 34M8 32L4 36" strokeWidth="4" strokeLinecap="round"/></G>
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


// Match the permanent world-space sword signs: triangle, square,
// hexagon. The state remains recognizable without color perception.
export function ShadowSigil({variant,active,reachable}:{variant:number;active:boolean;reachable:boolean}){
  const n=[3,4,6][variant],color=['#c2a6ff','#80cfff','#9affca'][variant];
  const points=Array.from({length:n},(_,i)=>{const a=i*Math.PI*2/n-Math.PI/2;return [11+8.5*Math.cos(a),11+8.5*Math.sin(a)];});
  const outline=points.map(([x,y],i)=>(i?'L':'M')+x+' '+y).join(' ')+'Z';
  return <Svg width="22" height="22" viewBox="0 0 22 22">
    <Path d={outline} fill={active?color+'44':'#26384c'} stroke={active?color:'#8b9cad'} strokeWidth={active?1.6:1} strokeDasharray={active&&!reachable?'2 2':undefined}/>
    {active?<Path d="M11 4L13 12 11 15 9 12ZM8 15H14M11 15V18" fill={color} stroke={reachable?'#f2ffff':color} strokeWidth=".8" strokeLinejoin="round"/>:null}
  </Svg>;
}
