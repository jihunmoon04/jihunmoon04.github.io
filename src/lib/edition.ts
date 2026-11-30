import { getCollection } from 'astro:content';
import { getProjectAttachments, getStudyCourses } from '@/lib/workspace';

export interface DispatchItem {
  section: string;
  title: string;
  href: string;
  date: Date;
}

/**
 * 모든 페이지의 제호(masthead)·티커에 쓰이는 "이번 호" 정보.
 * 빌드 시점에 한 번 계산되며, 콘텐츠를 추가하면 자동으로 갱신됩니다.
 */
export async function getEdition() {
  const [study, projects, logs] = await Promise.all([
    getCollection('study'),
    getCollection('projects'),
    getCollection('logs'),
  ]);

  const mainProjects = projects.filter((p) => !p.id.includes('/'));
  const courses = getStudyCourses();

  const dispatches: DispatchItem[] = [
    ...study.map((n) => ({ section: '학습', title: n.data.title, href: `/study/${n.id}`, date: n.data.updatedAt })),
    ...projects
      .filter((p) => p.data.updatedAt)
      .map((p) => ({ section: '프로젝트', title: p.data.title, href: `/projects/${p.id}`, date: p.data.updatedAt! })),
    ...logs.map((l) => ({ section: '기록', title: l.data.title, href: `/logs/${l.id}`, date: l.data.publishedAt })),
  ].sort((a, b) => b.date.valueOf() - a.date.valueOf());

  const files =
    courses.reduce((sum, c) => sum + c.attachments.length, 0) +
    mainProjects.reduce((sum, p) => sum + getProjectAttachments(p.id).length, 0);

  return {
    latest: dispatches[0]?.date ?? new Date(),
    issueNo: study.length + projects.length + logs.length,
    counts: {
      projects: mainProjects.length,
      notes: study.length,
      courses: courses.length,
      logs: logs.length,
      files,
    },
    dispatches,
  };
}
