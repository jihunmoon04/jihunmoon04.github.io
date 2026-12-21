import { useMemo, useState } from 'react';
import type { TreeData } from '../lib/api.ts';
import { buildItems, courseTitles, type DocMeta, type ListItem } from '../lib/model.ts';
import { ROOTS, SECTION_LABEL, relPath, type Section } from '../lib/paths.ts';
import { removeBackup, type Backup } from '../lib/store.ts';
import type { Option } from '../lib/schema.ts';
import { timeLabel } from './ui.tsx';

interface Props {
  section: Section;
  tree: TreeData;
  meta: Map<string, DocMeta>;
  jsonHeads: Map<string, string>;
  series: Option[];
  backups: Backup[];
  siteOrigin: string;
  production: boolean;
  onOpen: (path: string) => void;
  onResume: (b: Backup) => void;
  onNew: () => void;
  onBackupsChanged: () => void;
}

const NEW_LABEL: Record<Section, string> = { posts: '새 글', projects: '새 프로젝트 문서', archive: '새 노트' };

export default function ListView(p: Props) {
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'all' | 'draft' | 'published'>('all');
  const items = useMemo(() => buildItems(p.tree.files, p.meta, p.section), [p.tree, p.meta, p.section]);
  const seriesName = useMemo(() => new Map(p.series.map((s) => [s.value, s.label.replace(/\s*\(.*\)$/, '')])), [p.series]);
  const courses = useMemo(() => courseTitles(p.tree.files, p.jsonHeads), [p.tree, p.jsonHeads]);
  const rootExists = p.tree.roots[p.section];

  const needle = q.trim().toLowerCase();
  const visible = items.filter((it) => {
    if (p.section !== 'archive' && filter === 'draft' && !it.draft) return false;
    if (p.section !== 'archive' && filter === 'published' && (it.draft || it.template)) return false;
    if (!needle) return true;
    return [it.title, it.path, it.summary, it.tags.join(' '), it.series].some((s) => s.toLowerCase().includes(needle));
  });

  const inTree = new Set(p.tree.files.map((f) => f.path));
  const orphanBackups = p.backups.filter((b) => b.isNew && !inTree.has(b.path));
  const editedBackups = p.backups.filter((b) => !b.isNew && inTree.has(b.path));

  return (
    <section className="adm-list" aria-label={`${SECTION_LABEL[p.section]} 목록`}>
      {!rootExists && (
        <div className="adm-alert is-warn">
          이 브랜치에는 <code>{ROOTS[p.section]}</code> 폴더가 없습니다.{' '}
          {p.section !== 'projects' && '사이트 개편(글·아카이브 구조)이 아직 이 브랜치에 병합되지 않았을 수 있어요. '}
          이 상태로 새 파일을 만들어도 사이트에는 나타나지 않으니, 개편이 들어간 브랜치를 고르세요.
        </div>
      )}

      <div className="adm-list-tools">
        <input
          type="search"
          className="adm-input adm-search"
          placeholder="제목·경로·태그 검색"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="검색"
        />
        {p.section !== 'archive' && (
          <select className="adm-input adm-filter" value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} aria-label="상태 필터">
            <option value="all">전체</option>
            <option value="draft">초안만</option>
            <option value="published">발행만</option>
          </select>
        )}
        <button type="button" className="btn" onClick={p.onNew} disabled={!rootExists && p.section !== 'projects'}>
          + {NEW_LABEL[p.section]}
        </button>
      </div>

      {(orphanBackups.length > 0 || editedBackups.length > 0) && (
        <div className="adm-backups">
          <b>이 브라우저에 저장하지 않은 편집이 있습니다</b>
          <ul>
            {[...orphanBackups, ...editedBackups].map((b) => (
              <li key={b.path}>
                <span className="adm-backup-name">
                  {b.isNew ? '새 문서' : '편집 중'} · <code>{relPath(b.path)}</code> · {timeLabel(b.savedAt)}
                </span>
                <span className="adm-row-actions">
                  <button type="button" className="btn ghost adm-btn-sm" onClick={() => p.onResume(b)}>
                    이어서 쓰기
                  </button>
                  <button
                    type="button"
                    className="btn ghost adm-btn-sm adm-danger-text"
                    onClick={() => {
                      if (window.confirm(`'${relPath(b.path)}'의 로컬 백업을 버릴까요? 되돌릴 수 없습니다.`)) {
                        removeBackup(b.branch, b.path);
                        p.onBackupsChanged();
                      }
                    }}
                  >
                    버리기
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {visible.length === 0 ? (
        <p className="empty">{items.length === 0 ? '아직 아무것도 없습니다.' : '검색 결과가 없습니다.'}</p>
      ) : p.section === 'posts' ? (
        <PostList items={visible} seriesName={seriesName} {...p} />
      ) : p.section === 'projects' ? (
        <Grouped items={visible} groupOf={(it) => it.group || '(최상위)'} titleOf={(g) => g} sort={(a, b) => (a.url?.split('/').length ?? 0) - (b.url?.split('/').length ?? 0) || a.order - b.order || a.path.localeCompare(b.path)} {...p} />
      ) : (
        <Grouped items={visible} groupOf={(it) => it.group || '(최상위)'} titleOf={(g) => courses.get(g) ?? g} subOf={(it) => it.sub} sort={(a, b) => a.path.localeCompare(b.path)} {...p} />
      )}
    </section>
  );
}

function Row({ it, extra, onOpen, siteOrigin, production }: { it: ListItem; extra?: string; onOpen: (path: string) => void; siteOrigin: string; production: boolean }) {
  const live = production && !it.draft && !it.template && it.url;
  return (
    <li className="adm-row">
      <button type="button" className="adm-row-main" onClick={() => onOpen(it.path)}>
        <span className="adm-row-title">
          {it.template ? <span className="badge">템플릿</span> : it.section !== 'archive' && (it.draft ? <span className="badge warn">초안</span> : <span className="badge">발행</span>)}
          {it.mdx && <span className="badge adm-badge-mdx">MDX</span>}
          <span className={it.hasMeta ? '' : 'adm-muted'}>{it.title}</span>
        </span>
        <span className="adm-row-meta">
          {it.date && <span>{it.date}</span>}
          {extra && <span>{extra}</span>}
          <code>{relPath(it.path)}</code>
        </span>
      </button>
      {live && (
        <a className="adm-row-link adm-small" href={`${siteOrigin}${it.url}`} target="_blank" rel="noopener noreferrer" title="배포된 페이지 열기">
          보기 ↗
        </a>
      )}
    </li>
  );
}

function PostList({ items, seriesName, onOpen, siteOrigin, production }: { items: ListItem[]; seriesName: Map<string, string> } & Props) {
  const sorted = [...items].sort((a, b) => Number(a.template) - Number(b.template) || b.date.localeCompare(a.date) || a.path.localeCompare(b.path));
  return (
    <ul className="adm-rows">
      {sorted.map((it) => (
        <Row key={it.path} it={it} extra={it.series ? seriesName.get(it.series) ?? it.series : undefined} onOpen={onOpen} siteOrigin={siteOrigin} production={production} />
      ))}
    </ul>
  );
}

function Grouped({
  items,
  groupOf,
  titleOf,
  subOf,
  sort,
  onOpen,
  siteOrigin,
  production,
}: {
  items: ListItem[];
  groupOf: (it: ListItem) => string;
  titleOf: (g: string) => string;
  subOf?: (it: ListItem) => string;
  sort: (a: ListItem, b: ListItem) => number;
} & Props) {
  const groups = new Map<string, ListItem[]>();
  for (const it of items) {
    const g = groupOf(it);
    groups.set(g, [...(groups.get(g) ?? []), it]);
  }
  return (
    <div className="adm-groups">
      {[...groups.keys()].sort().map((g) => {
        const list = groups.get(g)!.sort(sort);
        return (
          <details key={g} className="adm-group" open={groups.size <= 3 || undefined}>
            <summary>
              <b>{titleOf(g)}</b> <span className="adm-muted adm-small">{g !== titleOf(g) && <code>{g}</code>} · {list.length}개</span>
            </summary>
            <ul className="adm-rows">
              {list.map((it) => (
                <Row key={it.path} it={it} extra={subOf?.(it) || undefined} onOpen={onOpen} siteOrigin={siteOrigin} production={production} />
              ))}
            </ul>
          </details>
        );
      })}
    </div>
  );
}
