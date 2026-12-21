import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { AdminApi, TreeData } from '../lib/api.ts';
import { formatScalar, splitDoc } from '../lib/frontmatter.ts';
import { FOLDER_RE, ROOTS, SLUG_RE, SECTION_LABEL, entryId, slugify, todaySeoul, type Section } from '../lib/paths.ts';
import { archiveFolders, courseTitles, existingIds, projectFolders } from '../lib/model.ts';
import { loadBackup } from '../lib/store.ts';
import type { Option } from '../lib/schema.ts';
import type { EditTarget } from './Editor.tsx';
import { Modal } from './ui.tsx';

interface Props {
  api: AdminApi;
  branch: string;
  section: Section;
  tree: TreeData;
  series: Option[];
  jsonHeads: Map<string, string>;
  onClose: () => void;
  onCreate: (t: EditTarget) => void;
}

const q = (s: string) => formatScalar(s, 'QUOTE_SINGLE');
const NEW = '__new__';

const DEFAULT_POST_BODY = `
어떤 문제를 다루는지, 결론이 무엇인지 한두 문장으로 소개합니다.

## 문제 상황

## 원인과 해결 방법

## 결과와 한계
`;

export default function NewDocDialog({ api, branch, section, tree, series, jsonHeads, onClose, onCreate }: Props) {
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  // 글
  const [folderForm, setFolderForm] = useState(true);
  const [seriesId, setSeriesId] = useState('');
  const [template, setTemplate] = useState<string | null>(null);
  // 아카이브
  const folders = useMemo(() => archiveFolders(tree.files), [tree]);
  const titles = useMemo(() => courseTitles(tree.files, jsonHeads), [tree, jsonHeads]);
  const [course, setCourse] = useState(() => [...folders.keys()].sort()[0] ?? NEW);
  const [newCourse, setNewCourse] = useState({ slug: '', title: '' });
  const [unit, setUnit] = useState('');
  const [newUnit, setNewUnit] = useState({ folder: '', title: '' });
  // 프로젝트
  const projects = useMemo(() => projectFolders(tree.files), [tree]);
  const [projectMode, setProjectMode] = useState<'new' | 'doc'>(projects.length ? 'doc' : 'new');
  const [project, setProject] = useState(projects[0] ?? '');

  useEffect(() => {
    if (section !== 'posts') return;
    const t = tree.files.find((f) => f.path === `${ROOTS.posts}_template.md`);
    if (!t) return setTemplate(DEFAULT_POST_BODY);
    api
      .file(branch, t.path)
      .then((f) => setTemplate(splitDoc(f.text).body || DEFAULT_POST_BODY))
      .catch(() => setTemplate(DEFAULT_POST_BODY));
  }, [api, branch, section, tree]);

  const autoSlug = slugTouched ? slug : slugify(title);
  const today = todaySeoul();
  const paths = new Set(tree.files.map((f) => f.path));
  const ids = useMemo(() => existingIds(tree.files, section), [tree, section]);

  // 경로·초기 내용 계산
  let path = '';
  let fm = '';
  let body = '\n';
  const extra: { path: string; content: string }[] = [];
  const problems: string[] = [];
  if (!title.trim()) problems.push('제목을 입력하세요.');
  if (!SLUG_RE.test(autoSlug)) problems.push('주소는 영문 소문자·숫자·하이픈(-)으로 2~60자 (한글 제목이면 직접 입력).');

  if (section === 'posts') {
    path = folderForm ? `${ROOTS.posts}${autoSlug}/index.md` : `${ROOTS.posts}${autoSlug}.md`;
    fm = [`title: ${q(title)}`, `date: ${today}`, `summary: ''`, ...(seriesId ? [`series: ${seriesId}`] : []), 'tags: []', 'draft: true'].join('\n');
    body = template ?? DEFAULT_POST_BODY;
  } else if (section === 'archive') {
    let courseSlug = course;
    let courseTitle = titles.get(course) ?? course;
    if (course === NEW) {
      courseSlug = newCourse.slug;
      courseTitle = newCourse.title;
      if (!FOLDER_RE.test(newCourse.slug)) problems.push('새 과목 폴더 이름은 영문 소문자·숫자·하이픈.');
      else if (folders.has(newCourse.slug)) problems.push('같은 이름의 과목 폴더가 이미 있습니다.');
      if (!newCourse.title.trim()) problems.push('새 과목 이름을 입력하세요.');
      extra.push({ path: `${ROOTS.archive}${newCourse.slug}/_course.json`, content: `${JSON.stringify({ title: newCourse.title.trim(), desc: '', order: 99 }, null, 2)}\n` });
    }
    let dir = `${ROOTS.archive}${courseSlug}`;
    if (unit === NEW) {
      if (!FOLDER_RE.test(newUnit.folder)) problems.push('새 단원 폴더 이름은 영문 소문자·숫자·하이픈 (예: 03-sequential).');
      dir += `/${newUnit.folder}`;
      if (newUnit.title.trim()) {
        const order = Number(/^(\d+)/.exec(newUnit.folder)?.[1] ?? 99);
        extra.push({ path: `${dir}/_unit.json`, content: `${JSON.stringify({ title: newUnit.title.trim(), order }, null, 2)}\n` });
      }
    } else if (unit) dir += `/${unit}`;
    path = `${dir}/${autoSlug}.md`;
    fm = [`title: ${q(title)}`, `course: ${q(courseTitle)}`, `courseSlug: ${q(courseSlug)}`, `summary: ''`, `updatedAt: ${today}`, 'tags: []'].join('\n');
    body = '\n## 핵심\n\n';
  } else {
    const p = projectMode === 'new' ? autoSlug : project;
    if (projectMode === 'new') {
      path = `${ROOTS.projects}${autoSlug}/index.md`;
      if (projects.includes(autoSlug)) problems.push('같은 이름의 프로젝트 폴더가 이미 있습니다.');
      fm = [`title: ${q(title)}`, `tagline: ''`, `status: 'IN PROGRESS'`, `period: '${today.slice(0, 7).replace('-', '.')} — 진행 중'`, 'stack: []', 'featured: false', 'order: 99'].join('\n');
      body = '\n## 프로젝트 소개\n\n## 진행 상황\n\n';
    } else {
      if (!p) problems.push('프로젝트를 고르세요.');
      path = `${ROOTS.projects}${p}/${autoSlug}.md`;
      fm = [`title: ${q(title)}`, `tagline: ''`, `docType: 'DEVLOG'`, 'order: 99', `updatedAt: ${today}`].join('\n');
      body = '\n## 기록 배경\n\n';
    }
  }

  if (path && paths.has(path)) problems.push('같은 경로에 파일이 이미 있습니다.');
  else if (path && SLUG_RE.test(autoSlug) && ids.has(entryId(path))) problems.push(`주소 /${section}/${entryId(path)} 가 다른 파일과 겹칩니다.`);
  const backup = path ? loadBackup(branch, path) : null;

  const create = () => {
    if (problems.length) return;
    onCreate({ path, isNew: true, section, initial: { fm, body }, extra });
  };

  return (
    <Modal
      title={`${SECTION_LABEL[section]} 새로 만들기`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn ghost" onClick={onClose}>
            취소
          </button>
          <button type="button" className="btn" disabled={problems.length > 0 || (section === 'posts' && template === null)} onClick={create}>
            편집 시작
          </button>
        </>
      }
    >
      <p className="adm-small adm-muted">아직 GitHub에는 아무것도 만들지 않습니다. 편집 화면에서 {section === 'posts' ? '임시저장이나 발행' : '저장'}할 때 커밋됩니다.</p>

      {section === 'projects' && (
        <div className="adm-radio-row" role="radiogroup" aria-label="종류">
          <label className="adm-check">
            <input type="radio" checked={projectMode === 'doc'} disabled={!projects.length} onChange={() => setProjectMode('doc')} /> 기존 프로젝트의 세부 문서
          </label>
          <label className="adm-check">
            <input type="radio" checked={projectMode === 'new'} onChange={() => setProjectMode('new')} /> 새 프로젝트
          </label>
        </div>
      )}
      {section === 'projects' && projectMode === 'doc' && (
        <Labeled label="프로젝트">
          <select className="adm-input" value={project} onChange={(e) => setProject(e.target.value)}>
            {projects.map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </select>
        </Labeled>
      )}

      {section === 'archive' && (
        <>
          <Labeled label="과목">
            <select className="adm-input" value={course} onChange={(e) => (setCourse(e.target.value), setUnit(''))}>
              {[...folders.keys()].sort().map((c) => (
                <option key={c} value={c}>
                  {titles.get(c) ?? c} ({c})
                </option>
              ))}
              <option value={NEW}>+ 새 과목…</option>
            </select>
          </Labeled>
          {course === NEW && (
            <div className="adm-fields">
              <Labeled label="과목 폴더 (영문)" half>
                <input className="adm-input" value={newCourse.slug} placeholder="operating-systems" onChange={(e) => setNewCourse({ ...newCourse, slug: e.target.value.toLowerCase() })} />
              </Labeled>
              <Labeled label="과목 이름" half>
                <input className="adm-input" value={newCourse.title} placeholder="운영체제" onChange={(e) => setNewCourse({ ...newCourse, title: e.target.value })} />
              </Labeled>
            </div>
          )}
          <Labeled label="단원 폴더">
            <select className="adm-input" value={unit} onChange={(e) => setUnit(e.target.value)}>
              <option value="">(과목 폴더 바로 아래)</option>
              {[...(folders.get(course) ?? [])].sort().map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
              <option value={NEW}>+ 새 단원 폴더…</option>
            </select>
          </Labeled>
          {unit === NEW && (
            <div className="adm-fields">
              <Labeled label="단원 폴더 (영문)" half>
                <input className="adm-input" value={newUnit.folder} placeholder="03-sequential" onChange={(e) => setNewUnit({ ...newUnit, folder: e.target.value.toLowerCase() })} />
              </Labeled>
              <Labeled label="단원 이름 (선택)" half>
                <input className="adm-input" value={newUnit.title} placeholder="순차 회로" onChange={(e) => setNewUnit({ ...newUnit, title: e.target.value })} />
              </Labeled>
            </div>
          )}
        </>
      )}

      <Labeled label="제목">
        <input className="adm-input" value={title} autoFocus onChange={(e) => setTitle(e.target.value)} />
      </Labeled>
      <Labeled label={section === 'projects' && projectMode === 'new' ? '프로젝트 폴더 (주소)' : '주소 (파일 이름)'}>
        <input
          className="adm-input"
          value={autoSlug}
          placeholder="영문 소문자와 - (예: fsm-state-reduction)"
          onChange={(e) => {
            setSlugTouched(true);
            setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'));
          }}
        />
      </Labeled>

      {section === 'posts' && (
        <div className="adm-fields">
          <Labeled label="형식" half>
            <select className="adm-input" value={folderForm ? 'folder' : 'file'} onChange={(e) => setFolderForm(e.target.value === 'folder')}>
              <option value="folder">폴더 (그림을 함께 두기 좋음)</option>
              <option value="file">파일 하나</option>
            </select>
          </Labeled>
          <Labeled label="시리즈" half>
            <select className="adm-input" value={seriesId} onChange={(e) => setSeriesId(e.target.value)}>
              <option value="">없음</option>
              {series.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </Labeled>
        </div>
      )}

      {path && (
        <p className="adm-small">
          파일: <code>{path}</code>
          <br />
          주소: <code>/{section}/{SLUG_RE.test(autoSlug) ? entryId(path) : '…'}</code>
        </p>
      )}
      {section !== 'posts' && <p className="adm-small adm-muted">프로젝트·아카이브에는 초안 기능이 없어, 저장한 브랜치가 배포되면 바로 공개됩니다.</p>}
      {backup && <p className="adm-alert is-warn adm-small">이 경로로 저장하지 않은 로컬 백업이 있습니다. 편집을 시작하면 복원할지 묻습니다.</p>}
      {problems.length > 0 && (title || slugTouched) && (
        <ul className="adm-warnings">
          {problems.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      )}
    </Modal>
  );
}

function Labeled({ label, children, half }: { label: string; children: ReactNode; half?: boolean }) {
  return (
    <label className={`adm-field${half ? ' is-half' : ''}`}>
      <span className="adm-label">{label}</span>
      {children}
    </label>
  );
}
