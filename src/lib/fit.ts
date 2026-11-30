/**
 * 표지(1~4면)를 화면 높이에 맞춤 — 종이는 화면 전체, 내용은 화면 크기에 따라 단계적으로.
 *
 *  1) 프로젝트·과목 카드처럼 주요 항목은 절대 빼지 않음
 *  2) 부차 목록([data-trim] 목록 · 자료실 .files)만 가장 긴 것부터 끝 항목을 덜고 '외 N건'을 붙임 (목록마다 하나는 남김)
 *  3) 그래도 넘치면 [data-fit] 이 붙은 보조 문구(영문 부제·소개글)를 숫자가 낮은 것부터 숨김
 *  4) 그래도 넘치면 촘촘하게(.is-compact: 도판을 납작하게, 큰 머리글자·제호 아래 귀퉁이 줄을 줄임)
 *  5) 그래도 넘치면 글자·간격을 최대 15%까지 줄임
 *  6) 그래도 넘치면 그 화면 크기에서만 세로 스크롤을 허용
 * 화면 크기가 바뀌면 처음 상태로 되돌린 뒤 다시 맞춥니다. 좁은 화면(폰)은 처음부터 세로로 이어 읽음.
 */
const MIN_ZOOM = 0.85;

/**
 * force가 아니면, 같은 화면 크기에서 이미 맞춘 면은 그대로 둠 — 넘겨서 도착할 때 넘김 엔진이 먼저 맞추고
 * (종이에 그린 면과 같아야 하므로) page-load에서 또 돌며 레이아웃을 수십 번 다시 하는 일을 막음
 */
export function fitCover(force = false) {
  const sheet = document.querySelector<HTMLElement>('.book .sheet');
  if (!sheet) return;
  const key = `${window.innerWidth}x${window.innerHeight}`;
  if (!force && sheet.dataset.fitKey === key) return;
  sheet.dataset.fitKey = key;

  // 처음 상태로
  sheet.querySelectorAll<HTMLElement>('[data-fitted]').forEach((el) => {
    el.hidden = false;
    el.removeAttribute('data-fitted');
  });
  sheet.querySelectorAll('.fit-more').forEach((el) => el.remove());
  sheet.style.removeProperty('--fit-z');
  sheet.classList.remove('is-scroll', 'is-compact');
  if (!matchMedia('(min-width: 720px)').matches) return;

  const over = () => sheet.scrollHeight > sheet.clientHeight + 1;
  if (!over()) return;
  const dropped: HTMLElement[] = [];
  const drop = (el: HTMLElement) => {
    el.hidden = true;
    el.dataset.fitted = '';
    dropped.push(el);
  };

  // 2) 부차 목록
  const lists = [...sheet.querySelectorAll<HTMLElement>('[data-trim], .files')];
  const shown = (l: HTMLElement) => [...l.children].filter((c): c is HTMLElement => c instanceof HTMLElement && !c.hidden && !c.classList.contains('fit-more'));
  for (let guard = 0; guard < 300 && over(); guard++) {
    let longest: HTMLElement | null = null;
    let most = 1;
    for (const l of lists) {
      const n = shown(l).length;
      if (n > most) [longest, most] = [l, n];
    }
    if (!longest) break;
    const items = shown(longest);
    drop(items[items.length - 1]);
    more(longest);
  }

  // 3) 보조 문구
  const optional = [...sheet.querySelectorAll<HTMLElement>('[data-fit]')].sort((a, b) => Number(a.dataset.fit) - Number(b.dataset.fit));
  for (const o of optional) {
    if (!over()) break;
    drop(o);
  }

  // 4) 촘촘하게
  if (over()) sheet.classList.add('is-compact');

  // 5) 글자·간격 축소
  for (let z = 0.97; over() && z >= MIN_ZOOM - 0.001; z -= 0.03) sheet.style.setProperty('--fit-z', z.toFixed(2));

  // 줄이고 나서 자리가 남았으면 덜어 낸 것을 나중에 덜어 낸 것부터 되살림
  for (const el of [...dropped].reverse()) {
    el.hidden = false;
    if (over()) {
      el.hidden = true;
      continue;
    }
    el.removeAttribute('data-fitted');
    const list = el.parentElement;
    if (list && lists.includes(list)) {
      if (shown(list).length === list.querySelectorAll(':scope > :not(.fit-more)').length) list.querySelector(':scope > .fit-more')?.remove();
      else more(list);
    }
  }

  // 6) 세로 스크롤 — 어차피 스크롤한다면 덜거나 줄인 것은 모두 되돌려 다 보여 줌
  if (over()) {
    dropped.forEach((el) => {
      el.hidden = false;
      el.removeAttribute('data-fitted');
    });
    sheet.querySelectorAll('.fit-more').forEach((el) => el.remove());
    sheet.style.removeProperty('--fit-z');
    sheet.classList.remove('is-compact');
    sheet.classList.add('is-scroll');
  }
}

/** 덜어 낸 목록 끝에 '외 N건' */
function more(list: HTMLElement) {
  const hidden = [...list.children].filter((c) => c instanceof HTMLElement && c.hidden && c.hasAttribute('data-fitted')).length;
  let tag = list.querySelector<HTMLElement>(':scope > .fit-more');
  if (!tag) {
    tag = document.createElement('li');
    tag.className = 'fit-more';
    list.append(tag);
  }
  tag.textContent = `외 ${hidden}${list.dataset.trim || '건'}`;
}
