import { useCallback, useEffect, useMemo, useRef, useState, type ClipboardEvent, type DragEvent, type KeyboardEvent, type ReactNode } from 'react';
import { ApiError, type AdminApi, type BranchInfo, type Change, type Conflict, type SessionInfo, type TreeData } from '../lib/api.ts';
import { joinDoc, newDoc, parseFm, setFields, splitDoc, type SplitDoc } from '../lib/frontmatter.ts';
import type { MdxNotes } from '../lib/markdown.ts';
import { IMAGE_EXT, SECTION_LABEL, baseName, figuresDir, imageBaseName, isMdx, pageUrl, relPath, sectionOf, todaySeoul, uniquePath, type Section } from '../lib/paths.ts';
import { fieldsFor, knownKeys, validate, type Option } from '../lib/schema.ts';
import { folderAttachments } from '../lib/model.ts';
import { loadBackup, removeBackup, saveBackup, type Backup, type PendingImage } from '../lib/store.ts';
import MetaForm from './MetaForm.tsx';
import PreviewFrame from './PreviewFrame.tsx';
import { ACTION_LABEL, CommitDialog, ConflictDialog, DeleteDialog, ImageDialog, type Action, type CommitPlan } from './Dialogs.tsx';
import { BranchBadge, Spinner, shortSha, timeLabel } from './ui.tsx';

export interface EditTarget {
  path: string;
  isNew: boolean;
  section?: Section;
  initial?: { fm: string; body: string };
  extra?: { path: string; content: string }[];
  resume?: boolean;
}

type ToastFn = (kind: 'ok' | 'error' | 'info', text: ReactNode, sticky?: boolean) => number;

interface Props {
  api: AdminApi;
  session: SessionInfo;
  branch: BranchInfo;
  tree: TreeData;
  series: Option[];
  target: EditTarget;
  siteOrigin: string;
  toast: ToastFn;
  onDirty: (dirty: boolean) => void;
  onClose: () => void;
  onCommitted: () => void;
  onReopen: (t: EditTarget) => void;
}

type Dialog =
  | { kind: 'commit'; action: Action }
  | { kind: 'delete' }
  | { kind: 'conflict'; conflicts: Conflict[]; action: Action; plan: CommitPlan; theirs: string | null; theirsSha: string | null; loading: boolean }
  | { kind: 'image'; file: File; purpose: 'body' | 'cover' };

const ACCEPT = 'image/png,image/jpeg,image/gif,image/webp,image/avif';

export default function Editor(p: Props) {
  const { api, branch, target, toast } = p;
  const path = target.path;
  const section = (target.section ?? sectionOf(path)) as Section;
  const mdx = isMdx(path);

  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [loadError, setLoadError] = useState('');
  const [base, setBase] = useState<{ sha: string | null; split: SplitDoc }>({ sha: null, split: newDoc('', '') });
  const [exists, setExists] = useState(!target.isNew);
  const [fm, setFm] = useState('');
  const [body, setBody] = useState('');
  const [pending, setPending] = useState<PendingImage[]>([]);
  const [extra, setExtra] = useState(target.extra ?? []);
  const [offer, setOffer] = useState<Backup | null>(null);
  const [staleBase, setStaleBase] = useState(false);
  const [lastBackup, setLastBackup] = useState<number | null>(null);
  const [tab, setTab] = useState<'meta' | 'body' | 'preview'>('body');
  const [metaOpen, setMetaOpen] = useState(true);
  const [rawFm, setRawFm] = useState(false);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<{ html: string; mdx: MdxNotes | null; ms: number }>({ html: '', mdx: null, ms: 0 });
  const [renderError, setRenderError] = useState('');
  const textarea = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const uploadPurpose = useRef<'body' | 'cover'>('body');
  const imageUrls = useRef(new Map<string, string>());

  /* ---------------------------------------------------------- 불러오기 */
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        let sha: string | null = null;
        let split: SplitDoc;
        const backup = loadBackup(branch.name, path);
        if (target.isNew) {
          split = target.initial ? newDoc(target.initial.fm, target.initial.body) : backup ? newDoc(backup.fm, backup.body) : newDoc('', '\n');
        } else {
          const f = await api.file(branch.name, path);
          sha = f.sha;
          split = splitDoc(f.text);
        }
        if (!alive) return;
        setBase({ sha, split });
        setFm(split.fm);
        setBody(split.body);
        const differs = backup && (backup.fm !== split.fm || backup.body !== split.body || backup.pending.length > 0 || target.isNew);
        if (backup && differs) {
          if (target.resume) restore(backup, sha);
          else setOffer(backup);
        } else if (backup && !differs) removeBackup(branch.name, path);
        setStatus('ready');
      } catch (e) {
        if (!alive) return;
        setLoadError((e as ApiError).message);
        setStatus('error');
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function restore(b: Backup, currentSha: string | null) {
    setFm(b.fm);
    setBody(b.body);
    setPending(b.pending ?? []);
    if (b.extra) setExtra(b.extra);
    if (!b.isNew) {
      // 편집을 시작했던 버전 기준으로 저장해야, 그 사이 바뀐 GitHub 내용을 덮어쓰지 않고 충돌로 알려 준다
      setBase((prev) => ({ ...prev, sha: b.baseSha }));
      setStaleBase(b.baseSha !== currentSha);
    }
    setOffer(null);
  }

  /* ---------------------------------------------------------- 파생 상태 */
  const parsed = useMemo(() => parseFm(fm), [fm]);
  const ctx = useMemo(() => ({ series: p.series }), [p.series]);
  const fields = useMemo(() => fieldsFor(section, ctx), [section, ctx]);
  const known = useMemo(() => knownKeys(section), [section]);
  const check = useMemo(() => (parsed.ok ? validate(section, parsed.data, ctx) : { errors: parsed.errors, warnings: [] }), [parsed, section, ctx]);
  const supportsDraft = section !== 'archive';
  const isDraft = supportsDraft && parsed.data.draft === true;
  const dirty = !exists || fm !== base.split.fm || body !== base.split.body || pending.length > 0;
  const title = typeof parsed.data.title === 'string' ? parsed.data.title : '';
  const url = pageUrl(path, parsed.data);

  useEffect(() => {
    p.onDirty(status === 'ready' && dirty);
  }, [dirty, status, p]);

  /* ---------------------------------------------------------- 로컬 백업 (복원 제안을 고르는 동안은 덮어쓰지 않음) */
  useEffect(() => {
    if (status !== 'ready' || offer) return;
    if (!dirty) return;
    const t = setTimeout(() => {
      const ok = saveBackup({ branch: branch.name, path, section, isNew: !exists, baseSha: base.sha, fm, body, pending, extra, savedAt: Date.now() });
      if (ok) setLastBackup(Date.now());
    }, 700);
    return () => clearTimeout(t);
  }, [fm, body, pending, extra, dirty, status, offer, branch.name, path, section, exists, base.sha]);

  /* ---------------------------------------------------------- 미리보기 */
  useEffect(() => {
    if (status !== 'ready') return;
    let alive = true;
    const t = setTimeout(() => {
      // 미리보기 엔진(마크다운·KaTeX·구문 강조)은 편집기를 열 때만 불러온다
      import('../lib/markdown.ts')
        .then(({ renderMarkdown }) => renderMarkdown(body, path, mdx))
        .then((r) => {
          if (!alive) return;
          setPreview(r);
          setRenderError('');
        })
        .catch((e) => alive && setRenderError(String((e as Error).message ?? e)));
    }, 220);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [body, path, mdx, status]);

  useEffect(
    () => () => {
      for (const u of imageUrls.current.values()) URL.revokeObjectURL(u);
    },
    []
  );

  const resolveImage = useCallback(
    async (repoPath: string) => {
      const cached = imageUrls.current.get(repoPath);
      if (cached) return cached;
      if (pending.some((x) => x.path === repoPath)) return null;
      try {
        const blob = await api.raw(branch.name, repoPath);
        const u = URL.createObjectURL(blob);
        imageUrls.current.set(repoPath, u);
        return u;
      } catch {
        return null;
      }
    },
    [api, branch.name, pending]
  );

  /* ---------------------------------------------------------- 편집 도구 */
  const updateFields = (values: Record<string, unknown>) => {
    try {
      setFm((cur) => setFields(cur, values));
    } catch (e) {
      toast('error', `메타데이터를 바꾸지 못했습니다: ${(e as Error).message}`);
    }
  };

  const insert = (before: string, after = '', placeholder = '') => {
    const ta = textarea.current;
    if (!ta) {
      setBody((b) => b + before + placeholder + after);
      return;
    }
    const { selectionStart: s, selectionEnd: e, value } = ta;
    const sel = value.slice(s, e) || placeholder;
    const next = value.slice(0, s) + before + sel + after + value.slice(e);
    setBody(next);
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(s + before.length, s + before.length + sel.length);
    });
  };

  const taken = useMemo(() => new Set([...p.tree.files.map((f) => f.path), ...pending.map((x) => x.path)]), [p.tree, pending]);
  const dialogExt = dialog?.kind === 'image' ? IMAGE_EXT[dialog.file.type] ?? 'png' : 'png';
  const suggestName = useCallback(
    (raw: string) => {
      const name = imageBaseName(raw);
      return { name, path: uniquePath(figuresDir(path), name, dialogExt, taken) };
    },
    [path, taken, dialogExt]
  );

  const pickImage = (purpose: 'body' | 'cover') => {
    uploadPurpose.current = purpose;
    fileInput.current?.click();
  };

  const onFiles = (files: FileList | File[] | null, purpose: 'body' | 'cover' = 'body') => {
    const file = files && Array.from(files).find((f) => f.type.startsWith('image/'));
    if (file) setDialog({ kind: 'image', file, purpose });
  };

  const doUpload = async (file: File, purpose: 'body' | 'cover', name: string, alt: string) => {
    const ext = IMAGE_EXT[file.type];
    if (!ext) return;
    setBusy(true);
    try {
      const res = await api.upload(file);
      const realExt = IMAGE_EXT[res.mime] ?? ext;
      const target = uniquePath(figuresDir(path), name, realExt, taken);
      const rel = `./figures/${baseName(target)}`;
      imageUrls.current.set(target, URL.createObjectURL(file));
      setPending((list) => [...list, { path: target, sha: res.sha, receipt: res.receipt, mime: res.mime, size: res.size }]);
      if (purpose === 'cover') updateFields({ cover: rel });
      else {
        // 그림은 문단 하나로: 앞뒤를 빈 줄로 띄워 HTML 블록이나 앞 문단에 붙지 않게
        const ta = textarea.current;
        const before = ta ? ta.value.slice(0, ta.selectionStart) : body;
        const lead = before === '' || before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
        insert(`${lead}![${alt.replace(/[[\]]/g, '')}](${rel})\n\n`);
      }
      setDialog(null);
      toast('info', '그림을 올렸습니다. 글을 저장할 때 함께 커밋됩니다.');
    } catch (e) {
      toast('error', `그림을 올리지 못했습니다: ${(e as ApiError).message}`);
    } finally {
      setBusy(false);
    }
  };

  /* ---------------------------------------------------------- 커밋 */
  const today = todaySeoul();

  function buildChanges(plan: CommitPlan, overwriteSha?: string | null) {
    let nextFm = fm;
    if (supportsDraft) {
      if (plan.action === 'draft' || plan.action === 'unpublish') nextFm = setFields(nextFm, { draft: true });
      if (plan.action === 'publish') nextFm = setFields(nextFm, { draft: false, ...(section === 'posts' && plan.setToday ? { date: today } : {}) });
    }
    if (plan.touchUpdatedAt) nextFm = setFields(nextFm, { updatedAt: today });
    const pf = parseFm(nextFm);
    if (!pf.ok) throw new Error(`frontmatter 오류: ${pf.errors[0]}`);
    const v = validate(section, pf.data, ctx, plan.action === 'publish');
    if (v.errors.length) throw new Error(v.errors.join(' '));
    const content = joinDoc({ ...base.split, fm: nextFm, body });
    const used = pending.filter((img) => content.includes(`figures/${baseName(img.path)}`));
    const expected = overwriteSha !== undefined ? overwriteSha : base.sha;
    const changes: Change[] = [
      { path, op: 'put', content, expectedSha: expected },
      ...used.map((img): Change => ({ path: img.path, op: 'put', receipt: img.receipt, expectedSha: null })),
      ...(!exists ? extra.map((e): Change => ({ path: e.path, op: 'put', content: e.content, expectedSha: null })) : []),
    ];
    return { content, changes, used };
  }

  async function runCommit(plan: CommitPlan, overwriteSha?: string | null) {
    let built;
    try {
      built = buildChanges(plan, overwriteSha);
    } catch (e) {
      toast('error', (e as Error).message);
      return;
    }
    setBusy(true);
    try {
      const r = await api.commit({ branch: branch.name, message: plan.message, confirmProduction: plan.confirmProduction, changes: built.changes });
      const split = splitDoc(built.content);
      setBase({ sha: r.files[path] ?? base.sha, split });
      setFm(split.fm);
      setBody(split.body);
      setPending([]);
      setExtra([]);
      setExists(true);
      setStaleBase(false);
      removeBackup(branch.name, path);
      setDialog(null);
      if (r.noop) toast('info', '바뀐 내용이 없어 커밋하지 않았습니다.');
      else {
        const live = branch.production && url && !(supportsDraft && parseFm(split.fm).data.draft === true);
        toast(
          'ok',
          <>
            {ACTION_LABEL[plan.action]} 완료 —{' '}
            {r.commit && (
              <a href={r.commit.url} target="_blank" rel="noopener noreferrer">
                커밋 {shortSha(r.commit.sha)} ↗
              </a>
            )}
            {branch.production ? (
              <>
                {' '}
                · <a href={`https://github.com/${p.session.repo}/actions`} target="_blank" rel="noopener noreferrer">배포 진행 ↗</a>
                {live && (
                  <>
                    {' '}
                    · 몇 분 뒤 <a href={`${p.siteOrigin}${url}`} target="_blank" rel="noopener noreferrer">공개 페이지 ↗</a>
                  </>
                )}
              </>
            ) : (
              <> · 작업 브랜치라 배포되지 않음</>
            )}
          </>
        );
      }
      p.onCommitted();
    } catch (e) {
      const err = e as ApiError;
      if (err.status === 409 && err.code === 'conflict') {
        const conflicts = (err.details.conflicts as Conflict[]) ?? [];
        const main = conflicts.find((c) => c.path === path);
        setDialog({ kind: 'conflict', conflicts, action: plan.action, plan, theirs: null, theirsSha: main?.currentSha ?? null, loading: main?.reason === 'modified' });
        if (main?.reason === 'modified') {
          api
            .file(branch.name, path)
            .then((f) => setDialog((d) => (d && d.kind === 'conflict' ? { ...d, theirs: f.text, theirsSha: f.sha, loading: false } : d)))
            .catch(() => setDialog((d) => (d && d.kind === 'conflict' ? { ...d, loading: false } : d)));
        }
      } else if (err.status === 401) {
        toast('error', '세션이 만료되었습니다. 편집 내용은 이 브라우저에 백업되어 있으니 다시 로그인한 뒤 이어서 저장하세요.');
      } else {
        toast('error', `저장하지 못했습니다: ${err.message}`);
      }
    } finally {
      setBusy(false);
    }
  }

  /** 버튼 → 커밋. 작업 브랜치의 임시저장만 확인 창 없이 바로 */
  const startAction = (action: Action) => {
    if (!parsed.ok) {
      toast('error', 'frontmatter(YAML)에 오류가 있어 저장할 수 없습니다. 원문 편집에서 고쳐 주세요.');
      setMetaOpen(true);
      return;
    }
    if (check.errors.length) {
      toast('error', check.errors.join(' '));
      setMetaOpen(true);
      setTab('meta');
      return;
    }
    if (action === 'draft' && !branch.production) {
      runCommit({ action, message: `초안 저장: ${title || relPath(path)}`, confirmProduction: false, setToday: false, touchUpdatedAt: false });
      return;
    }
    setDialog({ kind: 'commit', action });
  };

  const primary: Action[] = !supportsDraft ? ['save'] : isDraft || !exists ? ['draft', 'publish'] : ['save', 'unpublish'];

  const onKeyDown = (e: KeyboardEvent) => {
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 's') {
      e.preventDefault();
      if (!busy && !dialog) startAction(primary[0]);
    } else if (mod && e.key.toLowerCase() === 'b' && e.target === textarea.current) {
      e.preventDefault();
      insert('**', '**', '굵게');
    }
  };

  const discard = () => {
    if (!window.confirm('저장하지 않은 편집을 모두 버리고 GitHub에 있는 내용으로 되돌릴까요?')) return;
    setFm(base.split.fm);
    setBody(base.split.body);
    setPending([]);
    setStaleBase(false);
    removeBackup(branch.name, path);
    p.onDirty(false);
    if (!exists) p.onClose();
  };

  const downloadMine = () => {
    const blob = new Blob([joinDoc({ ...base.split, fm, body })], { type: 'text/markdown;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${baseName(path).replace(/\.mdx?$/i, '')}-내편집-${Date.now()}.${mdx ? 'mdx' : 'md'}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  /* ---------------------------------------------------------- 화면 */
  if (status === 'loading') {
    return (
      <div className="adm-center">
        <Spinner label="파일을 불러오는 중" />
      </div>
    );
  }
  if (status === 'error') {
    return (
      <div className="adm-alert is-warn">
        파일을 열지 못했습니다: {loadError}{' '}
        <button type="button" className="btn ghost adm-btn-sm" onClick={p.onClose}>
          목록으로
        </button>
      </div>
    );
  }

  const attachments = exists ? folderAttachments(p.tree.files, path) : null;
  const metaLine = [
    section === 'posts' ? String(parsed.data.date ?? '') : String(parsed.data.updatedAt ?? ''),
    Array.isArray(parsed.data.tags) ? parsed.data.tags.join(' · ') : '',
  ]
    .filter(Boolean)
    .join('   ');

  return (
    <div className="adm-editor" data-tab={tab} onKeyDown={onKeyDown}>
      <div className="adm-ed-head">
        <button type="button" className="btn ghost adm-btn-sm" onClick={p.onClose}>
          ← 목록
        </button>
        <div className="adm-ed-title">
          <span className="adm-small adm-muted">
            {SECTION_LABEL[section]} · <code>{relPath(path)}</code>
          </span>
          <span className="adm-ed-badges">
            {!exists && <span className="badge warn">새 파일 (아직 커밋 안 됨)</span>}
            {supportsDraft && exists && (isDraft ? <span className="badge warn">초안</span> : <span className="badge">발행됨</span>)}
            {mdx && <span className="badge adm-badge-mdx">MDX</span>}
            <BranchBadge name={branch.name} production={branch.production} />
            {exists && base.sha && <span className="adm-small adm-muted">blob {shortSha(base.sha)}</span>}
          </span>
        </div>
        <div className="adm-ed-actions">
          {primary.map((a, i) => (
            <button key={a} type="button" className={`btn${i === 0 && primary.length > 1 ? ' ghost' : ''}`} disabled={busy} onClick={() => startAction(a)}>
              {ACTION_LABEL[a]}
              {a !== 'draft' || branch.production ? '…' : ''}
            </button>
          ))}
          <details className="adm-more">
            <summary className="btn ghost adm-btn-sm" aria-label="더보기">
              ⋯
            </summary>
            <div className="adm-more-menu">
              {url && exists && !isDraft && (
                <a href={`${p.siteOrigin}${url}`} target="_blank" rel="noopener noreferrer">
                  공개 페이지 열기 ↗
                </a>
              )}
              <a href={`https://github.com/${p.session.repo}/blob/${encodeURIComponent(branch.name)}/${path}`} target="_blank" rel="noopener noreferrer">
                GitHub에서 보기 ↗
              </a>
              <button type="button" onClick={downloadMine}>
                지금 내용 내려받기
              </button>
              {dirty && (
                <button type="button" onClick={discard}>
                  편집 버리기
                </button>
              )}
              {exists && (
                <button type="button" className="adm-danger-text" onClick={() => setDialog({ kind: 'delete' })}>
                  삭제…
                </button>
              )}
            </div>
          </details>
        </div>
      </div>

      {offer && (
        <div className="adm-alert is-warn">
          이 브라우저에 저장하지 않은 편집이 있습니다 ({timeLabel(offer.savedAt)}).
          {!offer.isNew && offer.baseSha !== base.sha && ' 그 뒤로 GitHub 파일이 바뀌었으니, 복원 후 저장하면 충돌 확인 창이 뜹니다.'}{' '}
          <button type="button" className="btn adm-btn-sm" onClick={() => restore(offer, base.sha)}>
            복원
          </button>{' '}
          <button
            type="button"
            className="btn ghost adm-btn-sm"
            onClick={() => {
              removeBackup(branch.name, path);
              setOffer(null);
            }}
          >
            버리기
          </button>
        </div>
      )}
      {staleBase && <div className="adm-alert is-warn">복원한 편집 이후 GitHub 파일이 바뀌었습니다. 저장하면 두 내용을 비교해 고를 수 있습니다.</div>}
      {!parsed.ok && (
        <div className="adm-alert is-warn" role="alert">
          frontmatter(YAML)를 읽을 수 없습니다: {parsed.errors[0]}
        </div>
      )}
      {check.errors.length > 0 && parsed.ok && (
        <ul className="adm-warnings" role="alert">
          {check.errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}

      <nav className="adm-ed-tabs" aria-label="편집 화면">
        {(['meta', 'body', 'preview'] as const).map((t) => (
          <button key={t} type="button" className="adm-tab" aria-pressed={tab === t} onClick={() => setTab(t)}>
            {{ meta: '정보', body: '본문', preview: '미리보기' }[t]}
          </button>
        ))}
      </nav>

      <section className={`adm-pane adm-pane-meta${metaOpen ? '' : ' is-closed'}`} aria-label="메타데이터">
        <div className="adm-pane-head">
          <button type="button" className="adm-link-btn adm-meta-toggle" aria-expanded={metaOpen} onClick={() => setMetaOpen(!metaOpen)}>
            {metaOpen ? '▾' : '▸'} 정보(frontmatter)
          </button>
          <label className="adm-check adm-small">
            <input type="checkbox" checked={rawFm} onChange={(e) => setRawFm(e.target.checked)} /> 원문(YAML) 편집
          </label>
        </div>
        {metaOpen &&
          (rawFm ? (
            <textarea className="adm-input adm-mono adm-raw-fm" value={fm} spellCheck={false} onChange={(e) => setFm(e.target.value)} aria-label="frontmatter 원문" />
          ) : parsed.ok ? (
            <MetaForm fields={fields} data={parsed.data} keys={parsed.keys} known={known} onChange={updateFields} onUploadCover={() => pickImage('cover')} disabled={busy} />
          ) : (
            <p className="adm-small">원문 편집에서 YAML 오류를 먼저 고쳐 주세요.</p>
          ))}
      </section>

      <div className="adm-split">
        <section className="adm-pane adm-pane-body" aria-label="본문 편집">
          <div className="adm-toolbar" role="toolbar" aria-label="본문 도구">
            <button type="button" onClick={() => pickImage('body')} disabled={busy}>
              그림
            </button>
            <button type="button" onClick={() => insert('[', '](https://)', '링크 글자')}>
              링크
            </button>
            <button type="button" onClick={() => insert('**', '**', '굵게')}>
              굵게
            </button>
            <button type="button" onClick={() => insert('\n## ', '\n', '소제목')}>
              소제목
            </button>
            <button type="button" onClick={() => insert('\n```verilog\n', '\n```\n', '코드')}>
              코드
            </button>
            <button type="button" onClick={() => insert('$', '$', 'x^2')}>
              수식
            </button>
            <span className="adm-toolbar-hint adm-small adm-muted">Ctrl+S {ACTION_LABEL[primary[0]]} · 그림은 끌어다 놓거나 붙여넣기</span>
          </div>
          <textarea
            ref={textarea}
            className="adm-input adm-mono adm-body"
            value={body}
            spellCheck={false}
            aria-label="본문 (마크다운)"
            onChange={(e) => setBody(e.target.value)}
            onPaste={(e: ClipboardEvent<HTMLTextAreaElement>) => {
              const files = Array.from(e.clipboardData.files).filter((f) => f.type.startsWith('image/'));
              if (files.length) {
                e.preventDefault();
                onFiles(files);
              }
            }}
            onDragOver={(e: DragEvent) => e.dataTransfer.types.includes('Files') && e.preventDefault()}
            onDrop={(e: DragEvent<HTMLTextAreaElement>) => {
              if (e.dataTransfer.files.length) {
                e.preventDefault();
                onFiles(e.dataTransfer.files);
              }
            }}
          />
          <input
            ref={fileInput}
            type="file"
            accept={ACCEPT}
            hidden
            onChange={(e) => {
              onFiles(e.target.files, uploadPurpose.current);
              e.target.value = '';
            }}
          />
        </section>

        <section className="adm-pane adm-pane-preview" aria-label="미리보기">
          <div className="adm-preview-note adm-small">
            미리보기 — 스크립트는 실행하지 않습니다.
            {mdx && ' MDX 컴포넌트·import는 자리 표시로만 보입니다.'}
            {' '}HTML 그림(시뮬레이터)은 사이트에서 확인하세요.
            {preview.mdx && preview.mdx.components.length > 0 && <> (컴포넌트 {preview.mdx.components.length}개 생략)</>}
            {renderError && <span className="adm-danger-text"> 렌더링 오류: {renderError}</span>}
          </div>
          <PreviewFrame
            html={preview.html}
            title={title}
            metaLine={metaLine}
            backdrop={typeof parsed.data.backdrop === 'string' ? parsed.data.backdrop : undefined}
            resolveImage={resolveImage}
          />
        </section>
      </div>

      <footer className="adm-status adm-small">
        <span className={dirty ? 'adm-dirty' : 'adm-muted'}>{dirty ? '● 저장하지 않은 변경' : '저장됨'}</span>
        {lastBackup && dirty && <span className="adm-muted">로컬 백업 {timeLabel(lastBackup)}</span>}
        {pending.length > 0 && <span>업로드 대기 그림 {pending.length}개</span>}
        {busy && <Spinner label="처리 중" />}
        <span className="adm-muted">미리보기 {preview.ms}ms</span>
      </footer>

      <div className="adm-mobile-bar">
        {primary.map((a, i) => (
          <button key={a} type="button" className={`btn${i === 0 && primary.length > 1 ? ' ghost' : ''}`} disabled={busy} onClick={() => startAction(a)}>
            {ACTION_LABEL[a]}
          </button>
        ))}
      </div>

      {dialog?.kind === 'commit' && (
        <CommitDialog
          action={dialog.action}
          branch={branch.name}
          production={branch.production}
          productionBranch={p.session.productionBranch}
          path={path}
          title={title}
          section={section}
          images={pending.filter((img) => `${fm}\n${body}`.includes(`figures/${baseName(img.path)}`))}
          extras={!exists ? extra.map((e) => e.path) : []}
          warnings={[
            ...(parsed.ok ? validate(section, parsed.data, ctx, dialog.action === 'publish').warnings : []),
            ...(/<script\b|<iframe\b|\son[a-z]+\s*=|javascript:/i.test(body)
              ? ['본문에 스크립트·iframe·이벤트 속성이 있습니다. 미리보기에서는 막았지만 실제 사이트에서는 그대로 실행됩니다.']
              : []),
          ]}
          dateIsToday={String(parsed.data.date ?? '') === today}
          hasUpdatedAt={section !== 'posts' && fields.some((f) => f.key === 'updatedAt') && String(parsed.data.updatedAt ?? '') !== today}
          defaultMessage={`${{ draft: '초안 저장', publish: '글 발행', save: section === 'posts' ? '글 수정' : section === 'projects' ? '프로젝트 수정' : '노트 수정', unpublish: '발행 취소(초안으로)' }[dialog.action]}: ${title || relPath(path)}`}
          busy={busy}
          onCancel={() => setDialog(null)}
          onConfirm={(plan) => runCommit(plan)}
        />
      )}
      {dialog?.kind === 'delete' && (
        <DeleteDialog
          path={path}
          branch={branch.name}
          production={branch.production}
          images={attachments?.images ?? []}
          others={attachments?.others.map((f) => f.path) ?? []}
          busy={busy}
          onCancel={() => setDialog(null)}
          onConfirm={async ({ withImages, message }) => {
            if (!base.sha) return;
            setBusy(true);
            try {
              const changes: Change[] = [
                { path, op: 'delete', expectedSha: base.sha },
                ...(withImages ? (attachments?.images ?? []).map((f): Change => ({ path: f.path, op: 'delete', expectedSha: f.sha })) : []),
              ];
              await api.commit({ branch: branch.name, message, confirmProduction: branch.production, changes });
              removeBackup(branch.name, path);
              p.onDirty(false);
              toast('ok', `삭제했습니다: ${relPath(path)}`);
              p.onCommitted();
              p.onClose();
            } catch (e) {
              const err = e as ApiError;
              toast('error', err.status === 409 ? '그 사이 GitHub에서 파일이 바뀌었거나 이미 지워졌습니다. 목록을 새로고침한 뒤 다시 확인하세요.' : `삭제하지 못했습니다: ${err.message}`);
              setDialog(null);
            } finally {
              setBusy(false);
            }
          }}
        />
      )}
      {dialog?.kind === 'conflict' && (
        <ConflictDialog
          conflicts={dialog.conflicts}
          mainPath={path}
          mine={joinDoc({ ...base.split, fm, body })}
          theirs={dialog.theirs}
          loadingTheirs={dialog.loading}
          busy={busy}
          onCancel={() => setDialog(null)}
          onOverwrite={() => runCommit(dialog.plan, dialog.theirsSha)}
          onRecreate={() => runCommit(dialog.plan, null)}
          onTakeTheirs={() => {
            if (dialog.theirs === null) return;
            downloadMine();
            const split = splitDoc(dialog.theirs);
            setBase({ sha: dialog.theirsSha, split });
            setFm(split.fm);
            setBody(split.body);
            setStaleBase(false);
            removeBackup(branch.name, path);
            setDialog(null);
            toast('info', 'GitHub 최신본을 불러왔습니다. 내 편집은 파일로 내려받았습니다.');
          }}
          onOpenExisting={() => p.onReopen({ path, isNew: false })}
        />
      )}
      {dialog?.kind === 'image' && (
        <ImageDialog
          file={dialog.file}
          purpose={dialog.purpose}
          suggestName={suggestName}
          maxBytes={p.session.limits.maxImageBytes}
          busy={busy}
          onCancel={() => setDialog(null)}
          onConfirm={({ name, alt }) => doUpload(dialog.file, dialog.purpose, name, alt)}
        />
      )}
    </div>
  );
}
