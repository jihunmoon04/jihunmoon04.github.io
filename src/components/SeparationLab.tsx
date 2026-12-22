import { useState } from 'react';
import styles from './SeparationLab.module.css';

const X = (x: number) => 270 + 50 * x;
const Y = (y: number) => 166 - 35 * y;
const ticks = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
const fmt = (v: number) => String(v).replace('-', '−');

// The slider moves in quarters. Keep the endpoint exact, including ±4/3.
function reciprocal(a: number) {
  const n = Math.abs(a * 4);
  const divisor = n % 4 === 0 ? 4 : n % 2 === 0 ? 2 : 1;
  return (a < 0 ? '−' : '') + (4 / divisor) + (n === divisor ? '' : '/' + n / divisor);
}

function solution(a: number, squared: boolean) {
  if (!a) return '0';
  const c = a === 1 ? '' : a === -1 ? '−' : fmt(a);
  const k = Math.abs(a) === 1 ? '' : Math.abs(a);
  return squared ? fmt(a) + ' / (1 ' + (a > 0 ? '−' : '+') + ' ' + k + 'x)' : c + 'eˣ';
}

// Stop at the frame edge on the branch containing x=0. Never sample across a pole.
function curve(a: number, squared: boolean) {
  if (!a) return 'M20 166H520';
  const edge = squared ? 1 / a - Math.sign(a) / 4 : Math.log(4 / Math.abs(a));
  const left = squared && a < 0 ? Math.max(-5, edge) : -5;
  const right = squared && a < 0 ? 5 : Math.min(5, edge);
  return Array.from({ length: 501 }, (_, i) => {
    const x = left + (right - left) * i / 500;
    const y = squared ? a / (1 - a * x) : a * Math.exp(x);
    return (i ? 'L' : 'M') + X(x).toFixed(2) + ' ' + Y(y).toFixed(2);
  }).join('');
}

export default function SeparationLab() {
  const [squared, setSquared] = useState(true);
  const [a, setA] = useState(1);
  const pole = squared && a !== 0 ? reciprocal(a) : null;
  const interval = !pole ? '(−∞, ∞)' : a > 0 ? '(−∞, ' + pole + ')' : '(' + pole + ', ∞)';
  const explanation = !a
    ? '초기점이 x축 위에 있습니다. 해는 모든 x에서 0입니다.'
    : !squared ? '해는 유한한 x에서 발산하지 않습니다. 양쪽으로 계속 연장할 수 있습니다.'
    : 'x = ' + pole + '에서 분모가 0이 됩니다. 초기점이 있는 ' + (a > 0 ? '왼쪽' : '오른쪽') + ' 가지만 그렸습니다.';

  return (
    <div className={styles.lab} role="group" aria-label="초기값에 따른 해곡선 실험">
      <div className={styles.row}>
        <div className={styles.switcher} role="group" aria-label="미분방정식 선택">
          {[true, false].map(v => (
            <button type="button" key={String(v)} aria-pressed={squared === v} onClick={() => setSquared(v)}>
              {v ? 'y′ = y²' : 'y′ = y'}
            </button>
          ))}
        </div>
        <button className={styles.reset} type="button" onClick={() => { setA(1); setSquared(true); }}>↺ 초기화</button>
      </div>
      <div className={styles.control}>
        <span>y(0) = <b>{fmt(a)}</b></span>
        <input aria-label="초기값 a" type="range" min="-2" max="2" step="0.25"
          value={a} onChange={e => setA(Number(e.target.value))} />
        <div className={styles.presets}>
          {[-1, 0, 1].map(v => (
            <button type="button" key={v} aria-pressed={a === v} onClick={() => setA(v)}>{fmt(v)}</button>
          ))}
        </div>
      </div>
      <svg className={styles.plot} viewBox="-21 -8 582 348" role="img"
        aria-label={'초기점 (0, ' + fmt(a) + ')을 지나는 해 y = ' + solution(a, squared) + ', 최대 정의구간 ' + interval}>
        {pole && <rect x={a > 0 ? X(1/a) : 20} width={250 - 50 / Math.abs(a)} y="26" height="280" fill="var(--sch-amber-bg)" />}
        <g stroke="var(--line)">
          {ticks.map(t => <path key={t} d={'M' + X(t) + ' 26v280 M20 ' + Y(t) + 'h500'} />)}
        </g>
        <path d="M20 166H520 M270 26V306" stroke="var(--sub)" fill="none" />
        <g fill="var(--sub)" fontSize="17" textAnchor="middle">
          {ticks.filter(t => t % 2 === 0).map(t => <text key={t} x={X(t)} y="330">{fmt(t)}</text>)}
          {[-4,-2,0,2,4].map(t => <text key={t} x="17" y={Y(t)+5} textAnchor="end">{fmt(t)}</text>)}
          <text x="537" y="171">x</text><text x="270" y="17" textAnchor={pole && a > 0 ? 'end' : 'start'}>y</text>
        </g>
        {pole && <g>
          <path d={'M' + X(1/a) + ' 26v280'} stroke="var(--sch-amber)" strokeWidth="2" strokeDasharray="6 5"/>
          <text x={X(1/a)} y="17" fontSize="17" fill="var(--sch-amber)" textAnchor={Math.abs(a) === 0.25 ? 'middle' : a > 0 ? 'start' : 'end'}>x = {pole}</text>
        </g>}
        <path d={curve(a, squared)} stroke="var(--sch-blue)" fill="none" strokeWidth="3.5" strokeLinejoin="round"/>
        <circle cx={270} cy={Y(a)} r="6.5" stroke="var(--bg)" strokeWidth="2.5" fill="var(--sch-blue)" />
      </svg>
      <div className={styles.readout} aria-live="polite" aria-atomic="true">
        <div className={styles.row}>
          <div>초기점을 지나는 해<strong>y = {solution(a, squared)}</strong></div>
          <div>최대 정의구간<strong>{interval}</strong></div>
        </div>
        <div>{explanation}</div>
      </div>
    </div>
  );
}
