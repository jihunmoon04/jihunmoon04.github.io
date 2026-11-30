import { useState } from 'react';

interface Step {
  label: string;
  array: number[];
  highlight: [number, number];
}

const STEPS: Step[] = [
  { label: '초기 배열: 분할 전 상태', array: [38, 27, 43, 3, 9, 82, 10], highlight: [0, 6] },
  { label: '1단계 분할: 좌측 [0..3], 우측 [4..6]', array: [38, 27, 43, 3, 9, 82, 10], highlight: [0, 3] },
  { label: '좌측 부분 정렬 완료: [3, 27, 38, 43]', array: [3, 27, 38, 43, 9, 82, 10], highlight: [0, 3] },
  { label: '우측 부분 정렬 완료: [9, 10, 82]', array: [3, 27, 38, 43, 9, 10, 82], highlight: [4, 6] },
  { label: '최종 병합(Merge) 완료: O(n log n)', array: [3, 9, 10, 27, 38, 43, 82], highlight: [0, 6] },
];

export default function SortStepper() {
  const [stepIdx, setStepIdx] = useState(0);
  const current = STEPS[stepIdx];

  return (
    <div className="widget-panel">
      <div className="widget-header">
        <div>
          <span className="kicker" style={{ marginBottom: 2 }}>INTERACTIVE LAB // MERGE SORT</span>
          <h3 className="widget-title">{current.label}</h3>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className="btn-ui" disabled={stepIdx === 0} onClick={() => setStepIdx((i) => i - 1)}>
            ◀ 이전
          </button>
          <button
            type="button"
            className="btn-ui"
            disabled={stepIdx === STEPS.length - 1}
            onClick={() => setStepIdx((i) => i + 1)}
          >
            다음 ▶
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 'clamp(3px, 1.2vw, 8px)', alignItems: 'flex-end', minHeight: 96, paddingTop: 10 }}>
        {current.array.map((val, idx) => {
          const active = idx >= current.highlight[0] && idx <= current.highlight[1];
          return (
            <div
              key={`${stepIdx}-${idx}`}
              style={{
                flex: '0 1 44px',
                minWidth: 0,
                height: 28 + val * 0.72,
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'center',
                paddingBottom: 5,
                fontFamily: 'var(--font-mono)',
                fontSize: 12,
                fontWeight: 700,
                border: `1px solid ${active ? 'var(--accent)' : 'var(--border-soft)'}`,
                background: active ? 'var(--accent)' : 'var(--surface-2)',
                color: active ? 'var(--bg)' : 'var(--ink)',
                transition: 'all 0.25s ease',
              }}
            >
              {val}
            </div>
          );
        })}
      </div>
    </div>
  );
}
