import { useState } from 'react';

type GateType = 'HALF_ADDER' | 'XOR' | 'NAND';

export default function LogicGateLab() {
  const [a, setA] = useState<0 | 1>(1);
  const [b, setB] = useState<0 | 1>(0);
  const [mode, setMode] = useState<GateType>('HALF_ADDER');

  const sum = a ^ b;
  const carry = a & b;
  const nand = Number(!(a & b));

  return (
    <div className="widget-panel">
      <div className="widget-header">
        <div>
          <span className="kicker" style={{ marginBottom: 2 }}>INTERACTIVE LAB // DIGITAL LOGIC</span>
          <h3 className="widget-title">조합 논리 회로 시뮬레이터</h3>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {(['HALF_ADDER', 'XOR', 'NAND'] as const).map((m) => (
            <button key={m} type="button" className={`btn-ui ${mode === m ? 'active' : ''}`} onClick={() => setMode(m)}>
              {m.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      <div className="gate-io">
        <div className="gate-in">
        <button type="button" className={`btn-ui ${a === 1 ? 'active' : ''}`} onClick={() => setA(a === 1 ? 0 : 1)}>
          INPUT A = {a}
        </button>
        <button type="button" className={`btn-ui ${b === 1 ? 'active' : ''}`} onClick={() => setB(b === 1 ? 0 : 1)}>
          INPUT B = {b}
        </button>
        </div>
        <span className="gate-arrow" aria-hidden="true">→</span>
        <div className="gate-out">

        {mode === 'HALF_ADDER' && (
          <>
            <span className="badge" style={{ padding: '6px 10px', fontSize: 13 }}>
              SUM (A ⊕ B) = {sum}
            </span>
            <span className="badge alt" style={{ padding: '6px 10px', fontSize: 13 }}>
              CARRY (A · B) = {carry}
            </span>
          </>
        )}
        {mode === 'XOR' && (
          <span className="badge" style={{ padding: '6px 10px', fontSize: 13 }}>
            OUT (A ⊕ B) = {sum}
          </span>
        )}
        {mode === 'NAND' && (
          <span className="badge alt" style={{ padding: '6px 10px', fontSize: 13 }}>
            OUT ¬(A · B) = {nand}
          </span>
        )}
        </div>
      </div>
    </div>
  );
}
