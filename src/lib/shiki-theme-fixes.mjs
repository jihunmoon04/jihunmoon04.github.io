/**
 * 구문 강조 테마의 명도 대비 보정값 — 빌드(shiki-themes.mjs)와 관리자 미리보기(src/admin)가 함께 쓴다.
 * shiki 전체 번들을 불러오지 않도록 이 파일은 의존성이 없다.
 */
export function patchThemeColors(theme, replacements) {
  const cloned = structuredClone(theme);
  if (typeof cloned.fg === 'string') {
    const r = replacements[cloned.fg.toLowerCase()];
    if (r) cloned.fg = r;
  }
  if (cloned.colors && typeof cloned.colors['editor.foreground'] === 'string') {
    const r = replacements[cloned.colors['editor.foreground'].toLowerCase()];
    if (r) cloned.colors['editor.foreground'] = r;
  }
  for (const entry of cloned.tokenColors ?? []) {
    const fg = entry?.settings?.foreground;
    if (typeof fg !== 'string') continue;
    const replacement = replacements[fg.toLowerCase()];
    if (replacement) entry.settings.foreground = replacement;
  }
  return cloned;
}

/** min-light 위에서 WCAG AA(4.5:1 이상) */
export const LIGHT_FIXES = {
  '#c2c3c5': '#5a626a', // 4.93:1
  '#ff9800': '#9a4400', // 5.22:1
  '#1976d2': '#13589e', // 5.73:1
  '#22863a': '#1a6b2e', // 5.24:1
  '#d32f2f': '#b72020', // 5.15:1
  '#316bcd': '#1f54aa', // 5.75:1
  '#cd9731': '#8a5d10', // 4.57:1
  '#cd3131': '#b32424', // 5.23:1
};

/** min-dark 위에서 WCAG AA */
export const DARK_FIXES = {
  '#6b737c': '#9aa2ad', // 6.25:1
  '#1976d2': '#68b0ff', // 7.09:1
  '#316bcd': '#79b2ff', // 7.39:1
  '#800080': '#cc8ef5', // 6.72:1
  '#cd3131': '#f27979', // 5.98:1
};
