import { useState } from 'react';
import s from './AppliedLab.module.css';

const xs = (x: number) => 160 + 23 * x;
const ys = (y: number) => 160 - 23 * y;
const ticks = [-6, -4, -2, 0, 2, 4, 6];
const presets = [[2, 3, '교차'], [1, 2, '일치'], [1, 3, '평행']] as const;

function fraction(p: number, q: number) {
  if (p % q === 0) return String(p / q);
  const gcd = (m: number, n: number): number => n ? gcd(n, m % n) : m;
  const d = gcd(Math.abs(p), Math.abs(q));
  return (p * q < 0 ? '−' : '') + Math.abs(p / d) + '/' + Math.abs(q / d);
}

export default function RankLab() {
  const [k, setK] = useState(2);
  const [b, setB] = useState(3);
  const same = k === 1 && b === 2;
  const unique = k !== 1;
  const r = unique ? 2 : 1;
  // Scale the reduced equation to integer coefficients for exact fractions.
  const p = 4 * (b - 2), q = 4 * (k - 1);
  const y = unique ? p / q : 0, x = 2 - y;
  const visible = Math.max(Math.abs(x), Math.abs(y)) <= 6;
  const result = unique ? '교점 (' + fraction(2*q-p,q) + ', ' + fraction(p,q) + ')'
    : same ? '일치 · (2 − t, t)' : '평행 · 해 없음';
  const second = 'x ' + (k < 0 ? '−' : '+') + ' ' + (Math.abs(k) === 1 ? '' : Math.abs(k)) + 'y = ' + b;
  const line = (slope: number, rhs: number) =>
    'M' + xs(rhs - 6*slope) + ' 22 L' + xs(rhs + 6*slope) + ' 298';
  return (
    <div className={s.lab} role="group" aria-label="두 직선과 행렬의 계수">
      <div className={s.actions}>
        {presets.map(([a,d,label]) => <button type="button" key={label} aria-pressed={a===k && d===b}
          onClick={()=>{setK(a);setB(d);}}>{label}</button>)}
        <button type="button" className={s.reset} onClick={()=>{setK(2);setB(3);}}>↺ 초기화</button>
      </div>
      <label><span>k = {k}</span><input aria-label="계수 k" type="range" min="-2" max="4" step="0.25" value={k} onChange={e=>setK(Number(e.target.value))}/></label>
      <label><span>b = {b}</span><input aria-label="우변 b" type="range" min="-4" max="6" step="0.25" value={b} onChange={e=>setB(Number(e.target.value))}/></label>
      <div className={s.legend}>
        <span className={s.blue}>━　x + y = 2</span>
        <span className={s.amber}>┅　{k === 0 ? 'x = ' + b : second}</span>
      </div>
      <div className={s.grid}>
        <svg viewBox="0 0 320 320" role="img" aria-label={result} className={s.plot}>
          {ticks.map(t=><path key={t} d={'M22 '+ys(t)+'h276 M'+xs(t)+' 22v276'} stroke="var(--line)"/>)}
          <path d="M22 160H298 M160 22V298" stroke="currentColor"/>
          <g textAnchor="middle">
            {ticks.map(t=><text key={t} x={xs(t)} y="315">{t}</text>)}
            {ticks.map(t=><text key={t} x="10" y={ys(t)+4}>{t}</text>)}
            <text x="309" y="164">x</text><text x="160" y="15">y</text>
          </g>
          <svg x="22" y="22" width="276" height="276" viewBox="22 22 276 276" overflow="hidden">
            <path d={line(1,2)} stroke="var(--sch-blue)" strokeWidth={same ? 5 : 3}/>
            <path d={line(k,b)} stroke="var(--sch-amber)" strokeWidth="3" strokeDasharray="8 5"/>
          </svg>
          {unique && visible && <circle cx={xs(x)} cy={ys(y)} r="5" fill="var(--text)" stroke="var(--bg)" strokeWidth="2"/>}
        </svg>
        <div className={s.reading} aria-live="polite" aria-atomic="true">
          <div>둘째 식에서 첫째 식을 빼면</div>
          <div className={s.eq}>{k === 1 ? '0' : k === 2 ? 'y' : k === 0 ? '−y' : (k-1)+'y'} = {b-2}</div>
          <div className={s.measure}><span>rank A = {r}</span><span>rank [A | d] = {same?1:2}</span></div>
          <strong>{result}</strong>
          {unique ? (visible ? '두 열에 모두 피벗이 있어 두 좌표가 정해진다.' : '교점은 그래프 범위 밖에 있다. 두 직선은 한 점에서 만난다.')
            : same ? '둘째 행이 영행이 된다. y를 자유변수 t로 두면 x = 2 − t이다.' : '마지막 열에서만 새 피벗이 생긴다. 두 조건을 함께 만족할 수 없다.'}
        </div>
      </div>
    </div>
  );
}
