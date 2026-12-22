import { useState } from 'react';
import s from './AppliedLab.module.css';

const coordX = (x: number) => 40 + 17 * x;
const coordY = (y: number) => 275 - 17 * y;
const grid = [0, 3, 6, 9, 12, 15];
const display = (n: number) => String(Number(n.toFixed(3)));

export default function EigenLab({ compare = false }: { compare?: boolean }) {
  const [continuous, setContinuous] = useState(compare);
  const [n, setN] = useState(1);
  const [t, setT] = useState(1);
  const a = (continuous ? Math.exp(3*t) : 3**n) / 2;
  const b = (continuous ? Math.exp(t) : 1) / 2;
  const x = a+b, y = a-b;
  const point = '(' + display(x) + ', ' + display(y) + ')';
  const value = continuous ? 't = ' + t : 'n = ' + n;
  const segment = (u: number, v: number, w: number, z: number) =>
    'M' + coordX(u) + ' ' + coordY(v) + ' L' + coordX(w) + ' ' + coordY(z);

  return (
    <div className={s.lab} role="group" aria-label="고유기저에서 두 성분 비교">
      <div className={s.actions}>
        {compare ? <>
          <button type="button" aria-pressed={!continuous} onClick={()=>setContinuous(false)}>이산 반복</button>
          <button type="button" aria-pressed={continuous} onClick={()=>setContinuous(true)}>연속 변화</button>
        </> : <span>행렬의 반복 곱셈</span>}
        <button type="button" className={s.reset} onClick={()=>{setContinuous(compare);setN(1);setT(1);}}>↺ 초기화</button>
      </div>
      <label>
        <span>{value}</span>
        <input type="range" aria-label={continuous ? '시간 t' : '반복 횟수 n'} min={0}
          step={continuous ? 0.05 : 1} max={continuous ? 1 : 3} value={continuous ? t : n}
          onChange={e=>continuous ? setT(Number(e.target.value)) : setN(Number(e.target.value))} />
      </label>
      <div className={s.legend}>
        <span className={s.blue}>━　p = (1, 1)</span>
        <span className={s.amber}>┅　q = (1, −1)</span>
      </div>
      <div className={s.grid}>
        <svg className={s.plot} viewBox="0 0 320 320" role="img" aria-label={value + '에서 두 성분을 더한 점 ' + point}>
          {grid.map(g=><path key={g} d={'M23 '+coordY(g)+'H295 M'+coordX(g)+' 20V309'} stroke="var(--line)"/>)}
          <path d="M23 275H300 M40 20V309" stroke="var(--sub)"/>
          <g textAnchor="middle">
            {grid.map(g=><text key={g} x={coordX(g)} y="296">{g}</text>)}
            {grid.slice(1).map(g=><text key={g} x="20" y={coordY(g)+4}>{g}</text>)}
            <text x="309" y="279">x</text><text x="40" y="14">y</text>
          </g>
          <g fill="none" strokeDasharray="3 5" strokeWidth="1.5">
            <path d={segment(-1,-1,15,15)} stroke="var(--sch-blue)"/>
            <path d={segment(-1,1,2,-2)} stroke="var(--sch-amber)"/>
          </g>
          <path d={segment(0,0,x,y)} stroke="var(--text)" strokeWidth="1.8"/>
          <path d={segment(0,0,a,a)} stroke="var(--sch-blue)" strokeWidth="3"/>
          <path d={segment(a,a,x,y)} stroke="var(--sch-amber)" strokeWidth="4" strokeDasharray="6 2"/>
          <circle cx={coordX(a)} cy={coordY(a)} r="3" fill="var(--sch-blue)"/>
          <circle cx={coordX(x)} cy={coordY(y)} r="4.5" stroke="var(--bg)" strokeWidth="1.5" fill="var(--text)"/>
          <text x="55" y="47">{value}</text>
          <text x="55" y="68">{point}</text>
        </svg>
        <div className={s.reading} aria-live="polite" aria-atomic="true">
          <div className={s.eq}>X = αp + βq</div>
          <div className={s.measure}>
            <div className={s.blue}>α {continuous && t ? '≈' : '='} {display(a)}</div>
            <div className={s.amber}>β {continuous && t ? '≈' : '='} {display(b)}</div>
          </div>
          <strong>X {continuous && t !== 0 ? '≈' : '='} {point}</strong>
          <div>{continuous ? '두 좌표의 차는 exp(t)로 증가한다.' : '매번 α만 세 배가 되므로 두 좌표의 차는 1이다.'}</div>
          <div>원점에서 αp만큼 간 뒤 βq를 더하면 가장 큰 점에 도착한다.{continuous && ' 값은 소수 셋째 자리까지 표시한다.'}</div>
        </div>
      </div>
    </div>
  );
}
