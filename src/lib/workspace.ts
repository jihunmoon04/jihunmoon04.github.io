import fs from 'node:fs';
import path from 'node:path';

const CONTENT_ROOT = path.resolve(process.cwd(), 'src', 'content');
const CONTENT_EXTS = new Set(['.md', '.mdx']);
const IGNORED_FILES = new Set(['_course.json', '_project.json', '.DS_Store', 'Thumbs.db']);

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

export function getStudyCourses(): CourseInfo[] {
  const studyDir = path.join(CONTENT_ROOT, 'study');
  if (!fs.existsSync(studyDir)) return [];

  const courses: CourseInfo[] = [];
  for (const entry of fs.readdirSync(studyDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const folderPath = path.join(studyDir, entry.name);
    const meta = readJsonIfExists<{ title: string; code: string; desc: string; order: number }>(
      path.join(folderPath, '_course.json')
    );

    courses.push({
      slug: entry.name,
      title: meta.title ?? entry.name,
      code: meta.code ?? `STUDY // ${entry.name.toUpperCase()}`,
      desc: meta.desc ?? `${entry.name} 과목의 강의 노트와 첨부 자료 모음입니다.`,
      order: meta.order ?? 99,
      attachments: listFolderAttachments(folderPath, `/study/${entry.name}`),
    });
  }

  return courses.sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));
}

export function getProjectAttachments(projectSlug: string): AttachmentItem[] {
  const projDir = path.join(CONTENT_ROOT, 'projects', projectSlug);
  return listFolderAttachments(projDir, `/projects/${projectSlug}`);
}
