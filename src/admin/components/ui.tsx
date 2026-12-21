import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';

/* ------------------------------------------------------------ 알림 */
export interface Toast {
  id: number;
  kind: 'ok' | 'error' | 'info';
  text: ReactNode;
  sticky?: boolean;
}

let toastSeq = 0;

export function useToasts() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const push = useCallback(
    (kind: Toast['kind'], text: ReactNode, sticky = kind === 'error') => {
      const id = ++toastSeq;
      setToasts((t) => [...t.slice(-2), { id, kind, text, sticky }]);
      if (!sticky) setTimeout(() => dismiss(id), 7000);
      return id;
    },
    [dismiss]
  );
  return { toasts, push, dismiss };
}

export function Toasts({ toasts, dismiss }: { toasts: Toast[]; dismiss: (id: number) => void }) {
  return (
    <div className="adm-toasts" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`adm-toast is-${t.kind}`}>
          <div className="adm-toast-text">{t.text}</div>
          <button type="button" className="adm-icon-btn" aria-label="알림 닫기" onClick={() => dismiss(t.id)}>
            ×
          </button>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------ 대화상자 */
export function Modal({
  title,
  children,
  onClose,
  footer,
  wide = false,
  tone,
}: {
  title: ReactNode;
  children: ReactNode;
  onClose: () => void;
  footer?: ReactNode;
  wide?: boolean;
  tone?: 'danger' | 'prod';
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (!d.open) d.showModal();
    const onCancel = (e: Event) => {
      e.preventDefault();
      onClose();
    };
    d.addEventListener('cancel', onCancel);
    return () => d.removeEventListener('cancel', onCancel);
  }, [onClose]);
  return (
    <dialog ref={ref} className={`adm-modal${wide ? ' is-wide' : ''}${tone ? ` is-${tone}` : ''}`} aria-labelledby={titleId}>
      <div className="adm-modal-head">
        <h2 id={titleId}>{title}</h2>
        <button type="button" className="adm-icon-btn" aria-label="닫기" onClick={onClose}>
          ×
        </button>
      </div>
      <div className="adm-modal-body">{children}</div>
      {footer && <div className="adm-modal-foot">{footer}</div>}
    </dialog>
  );
}

export function Spinner({ label = '불러오는 중' }: { label?: string }) {
  return (
    <span className="adm-spinner" role="status">
      <span className="adm-spinner-dot" aria-hidden="true" />
      {label}
    </span>
  );
}

export function BranchBadge({ name, production }: { name: string; production: boolean }) {
  return (
    <span className={`adm-branch${production ? ' is-prod' : ''}`} title={production ? '운영 브랜치 — 커밋하면 사이트가 다시 배포됩니다' : '작업 브랜치 — 배포되지 않습니다'}>
      <span className="adm-branch-kind">{production ? '운영' : '작업'}</span>
      <code>{name}</code>
    </span>
  );
}

export const shortSha = (s?: string | null) => (s ? s.slice(0, 7) : '');

export function formatBytes(n: number) {
  if (n >= 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)}MB`;
  if (n >= 1024) return `${Math.round(n / 1024)}KB`;
  return `${n}B`;
}

export function timeLabel(ms: number) {
  return new Date(ms).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}
