import fs from 'node:fs';
import path from 'node:path';

const CONTENT_ROOT = path.resolve(process.cwd(), 'src', 'content');
const CONTENT_EXTS = new Set(['.md', '.mdx']);
const IGNORED_FILES = new Set(['series.json', '_course.json', '_project.json', '_unit.json', '_part.json', '.DS_Store', 'Thumbs.db']);

export interface AttachmentItem {
  name: string;
  ext: string;
  url: string;
  sizeLabel: string;
  kind: 'pdf' | 'slide' | 'image' | 'file';
}

export interface CourseInfo {
  slug: string;
  title: string;
  code: string;
  desc: string;
  order: number;
  attachments: AttachmentItem[];
}

export interface ProjectFolderInfo {
  slug: string;
  attachments: AttachmentItem[];
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function classifyKind(ext: string): AttachmentItem['kind'] {
  if (ext === '.pdf') return 'pdf';
  if (ext === '.html' || ext === '.htm') return 'slide';
  if (['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg'].includes(ext)) return 'image';
  return 'file';
}

function listFolderAttachments(absDir: string, urlPrefix: string): AttachmentItem[] {
  if (!fs.existsSync(absDir)) return [];
  const items: AttachmentItem[] = [];

  for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const ext = path.extname(entry.name).toLowerCase();
    if (CONTENT_EXTS.has(ext) || IGNORED_FILES.has(entry.name) || entry.name.startsWith('.')) {
      continue;
    }
    const stat = fs.statSync(path.join(absDir, entry.name));
    items.push({
      name: entry.name,
      ext: ext.replace('.', '').toUpperCase() || 'FILE',
      url: `${urlPrefix}/${encodeURIComponent(entry.name)}`,
      sizeLabel: formatSize(stat.size),
      kind: classifyKind(ext),
    });
  }

  return items.sort((a, b) => a.name.localeCompare(b.name));
}

function readJsonIfExists<T>(filePath: string): Partial<T> {
  if (!fs.existsSync(filePath)) return {};
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as Partial<T>;
  } catch {
    return {};
  }
}

export function getArchiveCourses(): CourseInfo[] {
  const archiveDir = path.join(CONTENT_ROOT, 'archive');
  if (!fs.existsSync(archiveDir)) return [];

  const courses: CourseInfo[] = [];
  for (const entry of fs.readdirSync(archiveDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const folderPath = path.join(archiveDir, entry.name);
    const meta = readJsonIfExists<{ title: string; code: string; desc: string; order: number }>(
      path.join(folderPath, '_course.json')
    );

    courses.push({
      slug: entry.name,
      title: meta.title ?? entry.name,
      code: meta.code ?? `STUDY // ${entry.name.toUpperCase()}`,
      desc: meta.desc ?? `${entry.name} 과목의 강의 노트와 첨부 자료 모음입니다.`,
      order: meta.order ?? 99,
      attachments: listFolderAttachments(folderPath, `/archive/${entry.name}`),
    });
  }

  return courses.sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));
}

export interface UnitInfo {
  /** 폴더 이름 ('01-combinational') */
  folder: string;
  title: string;
  order: number;
}

/**
 * 단원 폴더 정보 — 프로젝트·과목 폴더 안의 하위 폴더 하나가 단원(= 지면 하나).
 * 이름·순서는 `_unit.json`({ "title", "order" })에서, 없으면 폴더 이름에서 ('01-조합회로' → 1번째, '조합회로').
 */
export function getUnitInfo(collection: 'projects' | 'archive', root: string, folder: string): UnitInfo {
  const meta = readJsonIfExists<{ title: string; order: number }>(path.join(CONTENT_ROOT, collection, root, folder, '_unit.json'));
  return { folder, ...nameFromFolder(folder, meta) };
}

/** 폴더 이름에서 이름·순서 ('01-조합회로' → 1번째, '조합회로'). 장 폴더 안의 단원은 마지막 폴더 이름으로 */
function nameFromFolder(folder: string, meta: Partial<{ title: string; order: number }>) {
  const last = folder.split('/').pop() ?? folder;
  const m = last.match(/^(\d+)[-_.\s]*(.*)$/);
  const bare = (m ? m[2] : last) || last;
  return { title: meta.title ?? bare.replace(/[-_]+/g, ' '), order: meta.order ?? (m ? Number(m[1]) : 999) };
}

export interface PartInfo {
  /** 폴더 이름 ('04-dp') */
  folder: string;
  /** '4장 · 다이내믹 프로그래밍' */
  title: string;
  /** 단원 이름 앞에 붙는 짧은 이름 ('4장') — 없으면 title */
  label: string;
  order: number;
}

/**
 * 장 폴더 — 단원 폴더 여러 개를 묶는 한 단계 위 폴더. `_part.json`이 있어야 장 폴더로 봄
 * ({ "title", "label", "order" }). 장 폴더는 지면이 아니라 묶음일 뿐이고, 그 안의 단원 폴더가 각각 지면 하나.
 */
export function getPartInfo(collection: 'projects' | 'archive', root: string, folder: string): PartInfo | null {
  const file = path.join(CONTENT_ROOT, collection, root, folder, '_part.json');
  if (!fs.existsSync(file)) return null;
  const meta = readJsonIfExists<{ title: string; label: string; order: number }>(file);
  const { title, order } = nameFromFolder(folder, meta);
  return { folder, title, label: meta.label ?? title, order };
}

export function getProjectAttachments(projectSlug: string): AttachmentItem[] {
  const projDir = path.join(CONTENT_ROOT, 'projects', projectSlug);
  return listFolderAttachments(projDir, `/projects/${projectSlug}`);
}
