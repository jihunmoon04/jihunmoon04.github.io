/** 그림과 함께 바뀌는 색만 지정한다. 본문과 코드의 전경색은 읽기 테마가 관리한다. */
export const BACKDROPS = {
  city: {
    name: '한밤의 책상', src: '/backdrop/midnight.webp', position: '56% 70%',
    paper: '#f4f5fa', ink: '#414e81', night: '#1b2030', glow: '#f1bc90', shade: 0.23,
  },
  blossom: {
    name: '벚꽃 핀 창가', src: '/backdrop/blossom.webp', position: '42% 56%',
    paper: '#fff8f7', ink: '#8a445b', night: '#2b222c', glow: '#f2b3c3', shade: 0.10,
  },
  sunset: {
    name: '노을 진 호수', src: '/backdrop/sunset.webp', position: '68% 54%',
    paper: '#fcf6ef', ink: '#914730', night: '#27242c', glow: '#f8b18c', shade: 0.16,
  },
  plain: {
    name: '배경 끄기', src: '', position: 'center',
    paper: '#fcfbf8', ink: '#864b2d', night: '#191b21', glow: '#edaf7c', shade: 0,
  },
} as const;

export type Backdrop = keyof typeof BACKDROPS;
export const backdropIds = Object.keys(BACKDROPS) as [Backdrop, ...Backdrop[]];

// CSS에서 선택된 배경만 요청한다. 그림은 꺼져도 머리글과 바닥글의 대비는 유지한다.
export const backdropStyles = backdropIds.map((id) => {
  const b = BACKDROPS[id];
  return `html[data-backdrop="${id}"] {
    --scene: ${b.src ? `url("${b.src}")` : 'none'};
    --position: ${b.position};
    --page-light: ${b.paper};
    --page-dark: ${b.night};
    --accent-light: ${b.ink};
    --accent-dark: ${b.glow};
    --shade: ${b.shade};
  }`;
}).join('\n');
