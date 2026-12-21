import { useEffect, useMemo, useState } from 'react';
import { BranchBadge, Modal, formatBytes } from './ui.tsx';
import type { Conflict } from '../lib/api.ts';
import { relPath } from '../lib/paths.ts';

export type Action = 'draft' | 'publish' | 'save' | 'unpublish';

export const ACTION_LABEL: Record<Action, string> = {
  draft: '임시저장',
  publish: '발행',
  save: '저장',
  unpublish: '초안으로 내리기',
};

export interface CommitPlan {
  action: Action;
  message: string;
  confirmProduction: boolean;
  setToday: boolean;
  touchUpdatedAt: boolean;
}

/* ------------------------------------------------------------ 커밋 확인 */
export function CommitDialog({
  action,
  branch,
  production,
  productionBranch,
  path,
  title,
  section,
  images,
  extras,
  warnings,
  dateIsToday,
  hasUpdatedAt,
  defaultMessage,
  busy,
  onCancel,
  onConfirm,
}: {
  action: Action;
  branch: string;
  production: boolean;
  productionBranch: string;
  path: string;
  title: string;
  section: string;
  images: { path: string; size: number }[];
  extras: string[];
  warnings: string[];
  dateIsToday: boolean;
  hasUpdatedAt: boolean;
  defaultMessage: string;
  busy: boolean;
  onCancel: () => void;
  onConfirm: (plan: CommitPlan) => void;
}) {
  const [message, setMessage] = useState(defaultMessage);
  const [confirmProd, setConfirmProd] = useState(false);
  const [setToday, setSetToday] = useState(false);
  const [touch, setTouch] = useState(false);
  const draftLike = action === 'draft' || action === 'unpublish';
  const live = !draftLike;
  const canGo = !busy && message.trim().length > 0 && (!production || confirmProd);

  return (
    <Modal
      title={`${ACTION_LABEL[action]} — 커밋 확인`}
      tone={production ? 'prod' : undefined}
      onClose={onCancel}
      footer={
        <>
          <button type="button" className="btn ghost" onClick={onCancel} disabled={busy}>
            취소
          </button>
          <button
            type="button"
            className={`btn${production ? ' adm-btn-prod' : ''}`}
            disabled={!canGo}
            onClick={() => onConfirm({ action, message: message.trim(), confirmProduction: production && confirmProd, setToday, touchUpdatedAt: touch })}
          >
            {busy ? '커밋 중…' : `${ACTION_LABEL[action]} 커밋`}
          </button>
        </>
      }
    >
      <dl className="adm-summary">
        <dt>대상</dt>
        <dd>
          <BranchBadge name={branch} production={production} />
        </dd>
        <dt>파일</dt>
        <dd>
          <code>{path}</code>
          {extras.map((e) => (
            <div key={e}>
              + <code>{e}</code> <span className="adm-muted adm-small">(새 폴더 정보)</span>
            </div>
          ))}
          {images.map((i) => (
            <div key={i.path}>
              + <code>{relPath(i.path)}</code> <span className="adm-muted adm-small">({formatBytes(i.size)})</span>
            </div>
          ))}
        </dd>
        <dt>제목</dt>
        <dd>{title || '(제목 없음)'}</dd>
      </dl>

      <div className={`adm-alert${production ? ' is-prod' : ''}`}>
        {production ? (
          live ? (
            <>
              <b>운영 브랜치({branch})에 커밋합니다.</b> GitHub Actions가 사이트를 다시 빌드해 보통 1~3분 뒤 공개 사이트에 반영됩니다.
            </>
          ) : (
            <>
              <b>운영 브랜치({branch})에 초안으로 커밋합니다.</b> 초안은 배포된 사이트에는 보이지 않지만 사이트는 다시 빌드됩니다.
            </>
          )
        ) : (
          <>
            작업 브랜치 <code>{branch}</code>에 커밋합니다. <b>사이트에는 반영되지 않으며</b>, {productionBranch}에 병합해야 배포됩니다.
          </>
        )}
        {section === 'archive' && <div className="adm-small">아카이브는 저장한 브랜치가 배포되면 바로 공개됩니다.</div>}
        {section === 'projects' && draftLike && <div className="adm-small">프로젝트 개요를 초안으로 바꾸면 해당 프로젝트의 세부 문서도 사이트에서 숨겨집니다.</div>}
        {draftLike && <div className="adm-small">공개 저장소라면 초안도 GitHub에서 누구나 읽을 수 있고, 나중에 지워도 커밋 기록에 남습니다.</div>}
      </div>

      {warnings.length > 0 && (
        <ul className="adm-warnings">
          {warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      )}

      <label className="adm-label" htmlFor="adm-commit-msg">
        커밋 메시지
      </label>
      <input id="adm-commit-msg" className="adm-input" value={message} maxLength={200} onChange={(e) => setMessage(e.target.value)} />

      {section === 'posts' && action === 'publish' && !dateIsToday && (
        <label className="adm-check">
          <input type="checkbox" checked={setToday} onChange={(e) => setSetToday(e.target.checked)} />
          날짜를 오늘로 바꿔서 발행
        </label>
      )}
      {hasUpdatedAt && (
        <label className="adm-check">
          <input type="checkbox" checked={touch} onChange={(e) => setTouch(e.target.checked)} />
          수정일(updatedAt)을 오늘로
        </label>
      )}
      {production && (
        <label className="adm-check adm-check-prod">
          <input type="checkbox" checked={confirmProd} onChange={(e) => setConfirmProd(e.target.checked)} />
          운영 브랜치 <code>{branch}</code>에 커밋하는 것을 확인했습니다
        </label>
      )}
    </Modal>
  );
}

/* ------------------------------------------------------------ 삭제 */
export function DeleteDialog({
  path,
  branch,
  production,
  images,
  others,
  busy,
  onCancel,
  onConfirm,
}: {
  path: string;
  branch: string;
  production: boolean;
  images: { path: string; sha: string }[];
  others: string[];
  busy: boolean;
  onCancel: () => void;
  onConfirm: (o: { withImages: boolean; message: string }) => void;
}) {
  const name = path.split('/').pop()!.replace(/\.mdx?$/i, '') === 'index' ? path.split('/').slice(-2)[0] : path.split('/').pop()!.replace(/\.mdx?$/i, '');
  const [typed, setTyped] = useState('');
  const [withImages, setWithImages] = useState(false);
  const [confirmProd, setConfirmProd] = useState(false);
  const ok = typed.trim() === name && (!production || confirmProd) && !busy;
  return (
    <Modal
      title="삭제 확인"
      tone="danger"
      onClose={onCancel}
      footer={
        <>
          <button type="button" className="btn ghost" onClick={onCancel} disabled={busy}>
            취소
          </button>
          <button type="button" className="btn adm-btn-danger" disabled={!ok} onClick={() => onConfirm({ withImages, message: `삭제: ${relPath(path)}` })}>
            {busy ? '삭제 중…' : '삭제 커밋'}
          </button>
        </>
      }
    >
      <p>
        <code>{path}</code>를 <BranchBadge name={branch} production={production} />에서 지우는 커밋을 만듭니다.
      </p>
      <p className="adm-small adm-muted">GitHub 커밋 기록에는 남아 있어서 나중에 되살릴 수 있지만, 이 화면에서 바로 되돌리지는 못합니다.</p>
      {images.length > 0 && (
        <label className="adm-check">
          <input type="checkbox" checked={withImages} onChange={(e) => setWithImages(e.target.checked)} />
          같은 폴더의 그림 {images.length}개도 함께 지우기
        </label>
      )}
      {others.length > 0 && (
        <p className="adm-small adm-muted">
          관리자 화면에서 지울 수 없는 첨부 {others.length}개({others.map((o) => o.split('/').pop()).join(', ')})는 그대로 남습니다.
        </p>
      )}
      <label className="adm-label" htmlFor="adm-del-name">
        지우려면 <code>{name}</code>을(를) 입력하세요
      </label>
      <input id="adm-del-name" className="adm-input" value={typed} autoComplete="off" onChange={(e) => setTyped(e.target.value)} />
      {production && (
        <label className="adm-check adm-check-prod">
          <input type="checkbox" checked={confirmProd} onChange={(e) => setConfirmProd(e.target.checked)} />
          운영 브랜치에서 지우면 다음 배포부터 공개 페이지도 사라지는 것을 확인했습니다
        </label>
      )}
    </Modal>
  );
}

/* ------------------------------------------------------------ 충돌 */
export function ConflictDialog({
  conflicts,
  mainPath,
  mine,
  theirs,
  loadingTheirs,
  busy,
  onOverwrite,
  onRecreate,
  onTakeTheirs,
  onOpenExisting,
  onCancel,
}: {
  conflicts: Conflict[];
  mainPath: string;
  mine: string;
  theirs: string | null;
  loadingTheirs: boolean;
  busy: boolean;
  onOverwrite: () => void;
  onRecreate: () => void;
  onTakeTheirs: () => void;
  onOpenExisting: () => void;
  onCancel: () => void;
}) {
  const main = conflicts.find((c) => c.path === mainPath);
  const others = conflicts.filter((c) => c.path !== mainPath);
  const reasonText: Record<Conflict['reason'], string> = {
    modified: '불러온 뒤 GitHub에서 내용이 바뀌었습니다',
    deleted: 'GitHub에서 지워졌습니다',
    exists: '같은 경로에 이미 파일이 있습니다',
    parent_is_file: '상위 경로가 파일입니다',
    is_folder: '같은 이름의 폴더가 있습니다',
  };
  return (
    <Modal title="저장 충돌" wide onClose={onCancel} footer={
      <>
        <button type="button" className="btn ghost" onClick={onCancel} disabled={busy}>
          닫고 계속 편집
        </button>
        {main?.reason === 'modified' && (
          <>
            <button type="button" className="btn ghost" onClick={onTakeTheirs} disabled={busy || theirs === null}>
              GitHub 최신본으로 바꾸기 (내 편집은 파일로 내려받기)
            </button>
            <button type="button" className="btn adm-btn-danger" onClick={onOverwrite} disabled={busy}>
              내 내용으로 덮어쓰기
            </button>
          </>
        )}
        {main?.reason === 'deleted' && (
          <button type="button" className="btn" onClick={onRecreate} disabled={busy}>
            새 파일로 다시 만들기
          </button>
        )}
        {main?.reason === 'exists' && (
          <button type="button" className="btn" onClick={onOpenExisting} disabled={busy}>
            있는 파일 열기 (지금 편집은 백업에 남음)
          </button>
        )}
      </>
    }>
      <ul className="adm-warnings">
        {conflicts.map((c) => (
          <li key={c.path + c.reason}>
            <code>{relPath(c.path)}</code>: {reasonText[c.reason] ?? c.reason}
          </li>
        ))}
      </ul>
      {others.length > 0 && !main && <p className="adm-small">그림·폴더 정보 파일이 겹쳤습니다. 그림을 다른 이름으로 다시 올리거나 잠시 뒤 다시 저장하세요.</p>}
      {main?.reason === 'modified' && (
        <>
          <p className="adm-small adm-muted">
            다른 기기·탭이나 GitHub에서 직접 고친 내용이 있습니다. 아래에서 차이를 확인하고 고르세요. 덮어쓰면 GitHub 쪽 변경은 이 커밋에서 사라집니다(기록에는 남음).
          </p>
          {loadingTheirs ? (
            <p className="adm-small">GitHub 최신본을 불러오는 중…</p>
          ) : theirs === null ? (
            <p className="adm-small">GitHub 최신본을 불러오지 못했습니다.</p>
          ) : (
            <DiffView theirs={theirs} mine={mine} />
          )}
          <details className="adm-small">
            <summary>전체 내용 나란히 보기</summary>
            <div className="adm-compare">
              <div>
                <b>내 편집</b>
                <textarea className="adm-input adm-mono" readOnly value={mine} />
              </div>
              <div>
                <b>GitHub 최신본</b>
                <textarea className="adm-input adm-mono" readOnly value={theirs ?? ''} />
              </div>
            </div>
          </details>
        </>
      )}
    </Modal>
  );
}

type DiffOp = { t: ' ' | '-' | '+'; s: string };

/** 줄 단위 차이 (앞뒤 같은 부분을 잘라 낸 뒤 LCS). 아주 큰 문서는 통째로 바뀐 것으로 본다 */
export function diffLines(a: string[], b: string[]): DiffOp[] {
  let pre = 0;
  while (pre < a.length && pre < b.length && a[pre] === b[pre]) pre++;
  let suf = 0;
  while (suf < a.length - pre && suf < b.length - pre && a[a.length - 1 - suf] === b[b.length - 1 - suf]) suf++;
  const A = a.slice(pre, a.length - suf);
  const B = b.slice(pre, b.length - suf);
  const mid: DiffOp[] = [];
  if (A.length * B.length > 4_000_000) {
    for (const s of A) mid.push({ t: '-', s });
    for (const s of B) mid.push({ t: '+', s });
  } else {
    const n = A.length;
    const m = B.length;
    const w = m + 1;
    const L = new Uint32Array((n + 1) * w);
    for (let i = n - 1; i >= 0; i--) {
      for (let j = m - 1; j >= 0; j--) {
        L[i * w + j] = A[i] === B[j] ? L[(i + 1) * w + j + 1] + 1 : Math.max(L[(i + 1) * w + j], L[i * w + j + 1]);
      }
    }
    let i = 0;
    let j = 0;
    while (i < n || j < m) {
      if (i < n && j < m && A[i] === B[j]) {
        mid.push({ t: ' ', s: A[i] });
        i++;
        j++;
      } else if (j < m && (i === n || L[i * w + j + 1] >= L[(i + 1) * w + j])) {
        mid.push({ t: '+', s: B[j++] });
      } else {
        mid.push({ t: '-', s: A[i++] });
      }
    }
  }
  return [...a.slice(0, pre).map((s): DiffOp => ({ t: ' ', s })), ...mid, ...a.slice(a.length - suf).map((s): DiffOp => ({ t: ' ', s }))];
}

function DiffView({ theirs, mine }: { theirs: string; mine: string }) {
  const ops = useMemo(() => diffLines(theirs.split(/\r?\n/), mine.split(/\r?\n/)), [theirs, mine]);
  const changed = ops.filter((o) => o.t !== ' ').length;
  // 바뀐 줄 앞뒤 2줄만 보이고 나머지는 접는다
  const keep = ops.map((o, i) => o.t !== ' ' || ops.slice(Math.max(0, i - 2), i + 3).some((x) => x.t !== ' '));
  const rows: ({ kind: 'line'; op: DiffOp } | { kind: 'gap'; n: number })[] = [];
  for (let i = 0; i < ops.length; i++) {
    if (keep[i]) rows.push({ kind: 'line', op: ops[i] });
    else {
      let n = 0;
      while (i < ops.length && !keep[i]) {
        n++;
        i++;
      }
      i--;
      rows.push({ kind: 'gap', n });
    }
  }
  if (!changed) return <p className="adm-small">내용 차이가 없습니다.</p>;
  return (
    <div className="adm-diff" role="region" aria-label="차이">
      <div className="adm-diff-legend adm-small">
        <span className="adm-diff-del">− GitHub 최신본에만 있음</span>
        <span className="adm-diff-add">+ 내 편집에만 있음</span>
        <span className="adm-muted">바뀐 줄 {changed}개</span>
      </div>
      <pre className="adm-diff-body">
        {rows.map((r, k) =>
          r.kind === 'gap' ? (
            <span key={k} className="adm-diff-gap">
              {`… 같은 줄 ${r.n}개 …`}
            </span>
          ) : (
            <span key={k} className={r.op.t === '+' ? 'adm-diff-add' : r.op.t === '-' ? 'adm-diff-del' : ''}>
              {`${r.op.t === ' ' ? ' ' : r.op.t} ${r.op.s}`}
            </span>
          )
        )}
      </pre>
    </div>
  );
}

/* ------------------------------------------------------------ 그림 업로드 */
export function ImageDialog({
  file,
  purpose,
  suggestName,
  maxBytes,
  busy,
  onCancel,
  onConfirm,
}: {
  file: File;
  purpose: 'body' | 'cover';
  suggestName: (base: string) => { path: string; name: string };
  maxBytes: number;
  busy: boolean;
  onCancel: () => void;
  onConfirm: (o: { name: string; alt: string }) => void;
}) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  const initial = useMemo(() => suggestName(file.name), [file, suggestName]);
  const [base, setBase] = useState(initial.name);
  const [alt, setAlt] = useState('');
  const target = suggestName(base || initial.name);
  const okType = /^image\/(png|jpeg|gif|webp|avif)$/.test(file.type);
  const tooBig = file.size > maxBytes;
  return (
    <Modal
      title={purpose === 'cover' ? '썸네일 그림 올리기' : '그림 넣기'}
      onClose={onCancel}
      footer={
        <>
          <button type="button" className="btn ghost" onClick={onCancel} disabled={busy}>
            취소
          </button>
          <button type="button" className="btn" disabled={busy || !okType || tooBig || !/^[a-z0-9][a-z0-9-]*$/.test(base)} onClick={() => onConfirm({ name: base, alt })}>
            {busy ? '올리는 중…' : '올리기'}
          </button>
        </>
      }
    >
      <div className="adm-image-pick">
        {url && <img src={url} alt="" />}
        <div>
          <p className="adm-small">
            {file.name || '붙여넣은 그림'} · {formatBytes(file.size)} · {file.type || '형식 모름'}
          </p>
          {!okType && <p className="adm-alert is-warn adm-small">PNG·JPEG·GIF·WebP·AVIF만 올릴 수 있습니다 (SVG는 스크립트를 품을 수 있어 막아 둠).</p>}
          {tooBig && <p className="adm-alert is-warn adm-small">{formatBytes(maxBytes)} 이하만 올릴 수 있습니다. 크기를 줄여 WebP로 저장해 보세요.</p>}
          {!tooBig && file.size > 800 * 1024 && <p className="adm-small adm-muted">800KB가 넘습니다. 저장소와 페이지가 무거워지니 가능하면 줄여서 올리세요.</p>}
        </div>
      </div>
      <label className="adm-label" htmlFor="adm-img-name">
        파일 이름 (영문 소문자·숫자·-)
      </label>
      <input id="adm-img-name" className="adm-input" value={base} onChange={(e) => setBase(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))} />
      <p className="adm-small adm-muted">
        저장 위치: <code>{relPath(target.path)}</code> — 글을 저장(커밋)할 때 함께 올라갑니다.
      </p>
      {purpose === 'body' && (
        <>
          <label className="adm-label" htmlFor="adm-img-alt">
            그림 설명 (대체 텍스트)
          </label>
          <input id="adm-img-alt" className="adm-input" value={alt} placeholder="무엇을 보여 주는 그림인지" onChange={(e) => setAlt(e.target.value)} />
        </>
      )}
    </Modal>
  );
}
