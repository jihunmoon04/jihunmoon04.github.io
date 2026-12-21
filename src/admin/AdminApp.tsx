/**
 * 관리자 화면 — 로그인 → 브랜치 선택 → 목록 → 편집.
 * 모든 쓰기는 Worker를 거쳐 GitHub 커밋이 되며, 이 화면은 GitHub 토큰을 직접 갖지 않는다.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminApi, ApiError, loginErrorText, type SessionInfo } from './lib/api.ts';
import { Spinner, Toasts, useToasts } from './components/ui.tsx';
import Workspace from './components/Workspace.tsx';

interface Props {
  apiUrl: string;
  siteOrigin: string;
  /** 개발 모드에서 기본 모의 Worker를 쓰는지 */
  devDefault: boolean;
}

type Health = { ok: boolean; configured: boolean; problems: string[]; mock: boolean } | { error: string } | null;

export default function AdminApp({ apiUrl, siteOrigin, devDefault }: Props) {
  const api = useMemo(() => (apiUrl ? new AdminApi(apiUrl) : null), [apiUrl]);
  const [phase, setPhase] = useState<'boot' | 'login' | 'ready'>('boot');
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [health, setHealth] = useState<Health>(null);
  const [busy, setBusy] = useState(false);
  const { toasts, push, dismiss } = useToasts();

  const toLogin = useCallback(
    (message?: string) => {
      if (message) setNotice(message);
      setSession(null);
      setPhase('login');
      api
        ?.health()
        .then((h) => setHealth(h))
        .catch((e: ApiError) => setHealth({ error: e.message }));
    },
    [api]
  );

  useEffect(() => {
    if (!api) {
      setPhase('login');
      return;
    }
    api.onUnauthorized = () => toLogin('세션이 만료되었습니다. 다시 로그인하세요. 저장하지 않은 편집은 이 브라우저에 백업되어 있습니다.');
    (async () => {
      const hash = new URLSearchParams(window.location.hash.slice(1));
      const handoff = hash.get('handoff');
      const error = hash.get('error');
      if (handoff || error) history.replaceState(null, '', window.location.pathname + window.location.search);
      if (error) return toLogin(loginErrorText(error));
      try {
        if (handoff) await api.completeLogin(handoff);
        if (api.token) {
          setSession(await api.session());
          setPhase('ready');
          return;
        }
      } catch (e) {
        const err = e as ApiError;
        return toLogin(err.status === 401 ? '세션이 만료되었습니다. 다시 로그인하세요.' : err.message);
      }
      toLogin();
    })();
  }, [api, toLogin]);

  const logout = useCallback(async () => {
    if (!api) return;
    setBusy(true);
    try {
      await api.logout();
      toLogin('로그아웃했습니다. 이 세션의 GitHub 권한도 폐기했습니다.');
    } catch {
      toLogin('로그아웃했습니다. (GitHub 권한 폐기 요청은 실패했을 수 있습니다 — GitHub 설정에서 확인할 수 있어요)');
    } finally {
      setBusy(false);
    }
  }, [api, toLogin]);

  if (phase === 'boot') {
    return (
      <div className="adm-center">
        <Spinner label="관리자 화면을 여는 중" />
      </div>
    );
  }

  if (phase === 'ready' && api && session) {
    return (
      <>
        <Workspace api={api} session={session} siteOrigin={siteOrigin} onLogout={logout} toast={push} />
        <Toasts toasts={toasts} dismiss={dismiss} />
      </>
    );
  }

  return (
    <div className="adm-login">
      <div className="adm-login-card">
        <p className="adm-eyebrow">관리자</p>
        <h1>콘텐츠 관리</h1>
        <p className="adm-muted">
          글·프로젝트·아카이브를 이 화면에서 쓰고 고치면 GitHub 저장소에 커밋됩니다. 사이트 소유자 GitHub 계정으로만 로그인할 수 있어요.
        </p>
        {notice && (
          <p className="adm-alert" role="alert">
            {notice}
          </p>
        )}
        {!api ? (
          <div className="adm-alert is-warn">
            <b>관리 서버(Worker) 주소가 설정되지 않았습니다.</b>
            <br />
            <code>src/lib/site.ts</code>의 <code>SITE.admin.apiUrl</code>에 배포한 Worker 주소를 넣은 뒤 다시 배포하세요. 안내: <code>docs/admin-setup.md</code>
          </div>
        ) : (
          <>
            <button type="button" className="btn adm-login-btn" disabled={busy} onClick={() => api.startLogin()}>
              <svg viewBox="0 0 16 16" aria-hidden="true" width="18" height="18" fill="currentColor">
                <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
              </svg>
              GitHub로 로그인
            </button>
            <WorkerStatus health={health} apiUrl={apiUrl} devDefault={devDefault} />
          </>
        )}
        <details className="adm-login-more">
          <summary>보안과 저장 방식</summary>
          <ul>
            <li>로그인은 GitHub OAuth로 하고, 관리 서버(Cloudflare Worker)가 소유자 계정인지 숫자 ID로 확인합니다.</li>
            <li>GitHub 토큰은 Worker 안에서만 쓰이고 이 브라우저에는 암호화된 세션만 이 탭에 잠깐 남습니다(쿠키 없음).</li>
            <li>저장하면 지정한 브랜치에 커밋됩니다. 운영 브랜치(main)에 커밋하면 GitHub Actions가 사이트를 다시 배포합니다.</li>
            <li>공개 저장소라면 초안(draft)도 GitHub에서 누구나 볼 수 있고, 지워도 커밋 기록에 남습니다.</li>
          </ul>
        </details>
      </div>
      <Toasts toasts={toasts} dismiss={dismiss} />
    </div>
  );
}

function WorkerStatus({ health, apiUrl, devDefault }: { health: Health; apiUrl: string; devDefault: boolean }) {
  if (!health) return <p className="adm-small adm-muted">관리 서버 확인 중… ({apiUrl})</p>;
  if ('error' in health) {
    return (
      <p className="adm-small adm-alert is-warn">
        관리 서버에 연결하지 못했습니다: <code>{apiUrl}</code>
        {devDefault && (
          <>
            <br />
            로컬 모의 서버를 켜세요: <code>cd admin-worker &amp;&amp; npm run mock</code>
          </>
        )}
      </p>
    );
  }
  if (!health.configured) {
    return (
      <div className="adm-small adm-alert is-warn">
        관리 서버 설정이 끝나지 않았습니다 ({apiUrl}):
        <ul>
          {health.problems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </div>
    );
  }
  return (
    <p className="adm-small adm-muted">
      관리 서버 연결됨 · <code>{apiUrl}</code>
      {health.mock && <b className="adm-mock-badge">모의(로컬) — 실제 GitHub에 쓰지 않음</b>}
    </p>
  );
}
