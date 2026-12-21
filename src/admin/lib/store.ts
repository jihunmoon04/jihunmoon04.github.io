/**
 * 브라우저 안 저장 — 로컬 백업(아직 커밋하지 않은 편집)과 frontmatter 캐시.
 * 둘 다 이 브라우저에만 있고 Worker·GitHub로 가지 않는다. 저장소를 쓸 수 없는 환경이면 조용히 건너뛴다.
 */
import type { Section } from './paths.ts';

export interface PendingImage {
  path: string;
  sha: string;
  receipt: string;
  mime: string;
  size: number;
}

export interface Backup {
  branch: string;
  path: string;
  section: Section;
  isNew: boolean;
  /** 편집을 시작한 시점의 GitHub blob sha (새 파일이면 null) */
  baseSha: string | null;
  fm: string;
  body: string;
  pending: PendingImage[];
  /** 새 문서와 함께 만들 폴더 정보 파일 등 */
  extra?: { path: string; content: string }[];
  savedAt: number;
}

const BACKUP_PREFIX = 'jihun-admin.backup.v1:';
const META_KEY = 'jihun-admin.meta.v1';
const BRANCH_KEY = 'jihun-admin.branch';

function ls(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

const backupKey = (branch: string, path: string) => `${BACKUP_PREFIX}${branch}:${path}`;

export function saveBackup(b: Backup) {
  try {
    ls()?.setItem(backupKey(b.branch, b.path), JSON.stringify(b));
    return true;
  } catch {
    return false;
  }
}

export function loadBackup(branch: string, path: string): Backup | null {
  try {
    const raw = ls()?.getItem(backupKey(branch, path));
    return raw ? (JSON.parse(raw) as Backup) : null;
  } catch {
    return null;
  }
}

export function removeBackup(branch: string, path: string) {
  try {
    ls()?.removeItem(backupKey(branch, path));
  } catch {
    /* 무시 */
  }
}

export function listBackups(branch: string): Backup[] {
  const s = ls();
  if (!s) return [];
  const out: Backup[] = [];
  for (let i = 0; i < s.length; i++) {
    const k = s.key(i);
    if (!k || !k.startsWith(`${BACKUP_PREFIX}${branch}:`)) continue;
    try {
      out.push(JSON.parse(s.getItem(k) ?? '') as Backup);
    } catch {
      /* 무시 */
    }
  }
  return out.sort((a, b) => b.savedAt - a.savedAt);
}

/** blob sha → 파일 앞부분 (내용 주소라서 sha가 같으면 내용도 같다) */
export function loadMetaCache(): Record<string, string> {
  try {
    return JSON.parse(ls()?.getItem(META_KEY) ?? '{}') as Record<string, string>;
  } catch {
    return {};
  }
}

export function saveMetaCache(cache: Record<string, string>, keep: Set<string>) {
  const pruned: Record<string, string> = {};
  for (const [sha, head] of Object.entries(cache)) if (keep.has(sha)) pruned[sha] = head;
  try {
    ls()?.setItem(META_KEY, JSON.stringify(pruned));
  } catch {
    /* 용량 초과 등 — 캐시 없이 계속 */
  }
}

export const loadBranch = () => {
  try {
    return ls()?.getItem(BRANCH_KEY) ?? null;
  } catch {
    return null;
  }
};
export const saveBranch = (b: string) => {
  try {
    ls()?.setItem(BRANCH_KEY, b);
  } catch {
    /* 무시 */
  }
};
