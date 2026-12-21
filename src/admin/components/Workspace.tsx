import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ApiError, type AdminApi, type SessionInfo, type TreeData } from '../lib/api.ts';
import { parseHead, type DocMeta } from '../lib/model.ts';
import { SECTION_LABEL, SECTIONS, isContent, type Section } from '../lib/paths.ts';
import { listBackups, loadBranch, loadMetaCache, saveBranch, saveMetaCache, type Backup } from '../lib/store.ts';
import type { Option } from '../lib/schema.ts';
import { BranchBadge, Spinner, shortSha } from './ui.tsx';
import ListView from './ListView.tsx';
import Editor, { type EditTarget } from './Editor.tsx';
import NewDocDialog from './NewDocDialog.tsx';

type ToastFn = (kind: 'ok' | 'error' | 'info', text: ReactNode, sticky?: boolean) => number;

interface Props {
  api: AdminApi;
  session: SessionInfo;
  siteOrigin: string;
  onLogout: () => void;
  toast: ToastFn;
}

export default function Workspace({ api, session, siteOrigin, onLogout, toast }: Props) {
  const [branch, setBranch] = useState(() => {
    const saved = loadBranch();
    return saved && session.branches.some((b) => b.name === saved) ? saved : session.defaultBranch;
  });
  const [tree, setTree] = useState<TreeData | null>(null);
  const [treeError, setTreeError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(false);
  const [meta, setMeta] = useState<Map<string, DocMeta>>(new Map());
  const [jsonHeads, setJsonHeads] = useState<Map<string, string>>(new Map());
  const [metaProgress, setMetaProgress] = useState<{ done: number; total: number } | null>(null);
  const [series, setSeries] = useState<Option[]>([]);
  const [section, setSection] = useState<Section>('posts');
  const [editing, setEditing] = useState<EditTarget | null>(null);
  /** 같은 파일을 다시 열 때도 편집기를 새로 만들기 위한 번호 */
  const [openSeq, setOpenSeq] = useState(0);
  const [newOpen, setNewOpen] = useState(false);
  const [backups, setBackups] = useState<Backup[]>([]);
  const dirtyRef = useRef(false);
  const loadSeq = useRef(0);

  const branchInfo = session.branches.find((b) => b.name === branch) ?? { name: branch, production: false, default: false };

  const loadTree = useCallback(async () => {
    const seq = ++loadSeq.current;
    setLoading(true);
    setTreeError(null);
    try {
      const t = await api.tree(branch);
      if (seq !== loadSeq.current) return;
      setTree(t);
      setBackups(listBackups(branch));
      // 시리즈 목록
      if (t.series) {
        api
          .file(branch, t.series.path)
          .then((f) => {
            const list = JSON.parse(f.text) as { id: string; title?: string }[];
            setSeries(list.map((s) => ({ value: s.id, label: s.title ? `${s.title} (${s.id})` : s.id })));
          })
          .catch(() => setSeries([]));
      } else setSeries([]);
      // frontmatter: 캐시(blob sha 기준)에 없는 것만 40개씩
      const cache = loadMetaCache();
      const wanted = t.files.filter((f) => isContent(f.path) || /\/_(course|unit|part)\.json$/.test(f.path));
      const missing = wanted.filter((f) => cache[f.sha] === undefined);
      const apply = () => {
        const m = new Map<string, DocMeta>();
        const j = new Map<string, string>();
        for (const f of wanted) {
          const head = cache[f.sha];
          if (head === undefined) continue;
          if (f.path.endsWith('.json')) j.set(f.sha, head);
          else m.set(f.sha, parseHead(head));
        }
        setMeta(m);
        setJsonHeads(j);
      };
      apply();
      if (missing.length) {
        setMetaProgress({ done: 0, total: missing.length });
        const batch = session.limits.metaBatch || 40;
        for (let i = 0; i < missing.length; i += batch) {
          const part = missing.slice(i, i + batch);
          const res = await api.meta(branch, t.head, part.map((f) => f.path));
          if (seq !== loadSeq.current) return;
          for (const item of res.items) {
            const f = part.find((x) => x.path === item.path);
            if (f && typeof item.head === 'string') cache[f.sha] = item.head;
          }
          setMetaProgress({ done: Math.min(i + batch, missing.length), total: missing.length });
          apply();
        }
        setMetaProgress(null);
      }
      saveMetaCache(cache, new Set(wanted.map((f) => f.sha)));
    } catch (e) {
      if (seq !== loadSeq.current) return;
      setTreeError(e as ApiError);
      setTree(null);
      setMetaProgress(null);
    } finally {
      if (seq === loadSeq.current) setLoading(false);
    }
  }, [api, branch, session.limits.metaBatch]);

  useEffect(() => {
    loadTree();
  }, [loadTree]);

  // 저장하지 않은 편집이 있으면 창을 닫기 전에 묻는다
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dirtyRef.current) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, []);

  const confirmLeave = () => !dirtyRef.current || window.confirm('저장하지 않은 편집이 있습니다. 이 브라우저에 백업은 남아 있어요. 그래도 나갈까요?');

  const changeBranch = (b: string) => {
    if (b === branch || !confirmLeave()) return;
    dirtyRef.current = false;
    setEditing(null);
    setTree(null);
    setMeta(new Map());
    saveBranch(b);
    setBranch(b);
  };

  const open = (target: EditTarget) => {
    if (!confirmLeave()) return;
    dirtyRef.current = false;
    setEditing(target);
    setOpenSeq((n) => n + 1);
    window.scrollTo({ top: 0 });
  };

  const close = () => {
    if (!confirmLeave()) return;
    dirtyRef.current = false;
    setEditing(null);
    setBackups(listBackups(branch));
  };

  const afterCommit = useCallback(() => {
    loadTree();
  }, [loadTree]);

  const counts = useMemo(() => {
    const c: Record<Section, number> = { posts: 0, projects: 0, archive: 0 };
    for (const f of tree?.files ?? []) {
      for (const s of SECTIONS) if (f.path.startsWith(`src/content/${s}/`) && isContent(f.path)) c[s]++;
    }
    return c;
  }, [tree]);

  return (
    <div className="adm-app">
      <header className="adm-top">
        <div className="adm-top-left">
          <span className="adm-title">관리자</span>
          {session.mock && <span className="adm-mock-badge">모의 서버 — 실제 GitHub에 쓰지 않음</span>}
        </div>
        <div className="adm-top-right">
          <label className="adm-branch-pick">
            <span className="adm-small">대상 브랜치</span>
            <select value={branch} onChange={(e) => changeBranch(e.target.value)} aria-label="대상 브랜치">
              {session.branches.map((b) => (
                <option key={b.name} value={b.name}>
                  {b.production ? '운영 · ' : '작업 · '}
                  {b.name}
                </option>
              ))}
            </select>
          </label>
          <span className="adm-user">
            {session.user.avatar && <img src={session.user.avatar} alt="" width="24" height="24" />}
            <span>{session.user.login}</span>
          </span>
          <button type="button" className="btn ghost adm-btn-sm" onClick={() => confirmLeave() && onLogout()}>
            로그아웃
          </button>
        </div>
      </header>

      <div className={`adm-target${branchInfo.production ? ' is-prod' : ''}`}>
        <BranchBadge name={branch} production={branchInfo.production} />
        <span className="adm-target-text">
          {branchInfo.production
            ? '저장하면 이 브랜치에 커밋되고 GitHub Actions가 사이트를 다시 배포합니다.'
            : `저장해도 배포되지 않습니다. ${session.productionBranch}에 병합해야 사이트에 반영됩니다.`}
        </span>
        {tree && (
          <a className="adm-small" href={`https://github.com/${session.repo}/commit/${tree.head}`} target="_blank" rel="noopener noreferrer">
            최신 커밋 {shortSha(tree.head)} ↗
          </a>
        )}
      </div>

      {treeError && (
        <div className="adm-alert is-warn" role="alert">
          {treeError.code === 'branch_not_found' ? (
            <>
              <b>원격 저장소에 '{branch}' 브랜치가 없습니다.</b> 로컬에서만 작업 중인 브랜치라면 먼저 push해야 관리자 화면에서 다룰 수 있습니다. 다른 브랜치를 고르세요.
            </>
          ) : (
            <>
              목록을 불러오지 못했습니다: {treeError.message}{' '}
              <button type="button" className="btn ghost adm-btn-sm" onClick={loadTree}>
                다시 시도
              </button>
            </>
          )}
        </div>
      )}

      {editing && tree ? (
        <Editor
          key={`${branch}:${editing.path}:${openSeq}`}
          api={api}
          session={session}
          branch={branchInfo}
          tree={tree}
          series={series}
          target={editing}
          siteOrigin={siteOrigin}
          toast={toast}
          onDirty={(d) => (dirtyRef.current = d)}
          onClose={close}
          onCommitted={afterCommit}
          onReopen={(t) => {
            dirtyRef.current = false;
            setEditing(t);
            setOpenSeq((n) => n + 1);
          }}
        />
      ) : (
        <>
          <nav className="adm-tabs" aria-label="콘텐츠 영역">
            {SECTIONS.map((s) => (
              <button key={s} type="button" className="adm-tab" aria-pressed={section === s} onClick={() => setSection(s)}>
                {SECTION_LABEL[s]}
                {tree && <span className="adm-count">{counts[s]}</span>}
              </button>
            ))}
            <span className="adm-tabs-tools">
              {metaProgress && <Spinner label={`제목 불러오는 중 ${metaProgress.done}/${metaProgress.total}`} />}
              <button type="button" className="btn ghost adm-btn-sm" onClick={loadTree} disabled={loading}>
                새로고침
              </button>
            </span>
          </nav>
          {!tree && loading && (
            <div className="adm-center">
              <Spinner label="파일 목록을 불러오는 중" />
            </div>
          )}
          {tree && (
            <ListView
              section={section}
              tree={tree}
              meta={meta}
              jsonHeads={jsonHeads}
              series={series}
              backups={backups.filter((b) => b.section === section)}
              siteOrigin={siteOrigin}
              production={branchInfo.production}
              onOpen={(path) => open({ path, isNew: false })}
              onResume={(b) => open({ path: b.path, isNew: b.isNew, section: b.section, resume: true })}
              onNew={() => setNewOpen(true)}
              onBackupsChanged={() => setBackups(listBackups(branch))}
            />
          )}
        </>
      )}

      {newOpen && tree && (
        <NewDocDialog
          api={api}
          branch={branch}
          section={section}
          tree={tree}
          series={series}
          jsonHeads={jsonHeads}
          onClose={() => setNewOpen(false)}
          onCreate={(t) => {
            setNewOpen(false);
            open(t);
          }}
        />
      )}
    </div>
  );
}
