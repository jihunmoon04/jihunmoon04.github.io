import { bundledThemes } from 'shiki';
import { DARK_FIXES, LIGHT_FIXES, patchThemeColors } from './shiki-theme-fixes.mjs';

let cachedThemes = null;

/**
 * 주간판(--paper-2: #e9e5dc)과 야간판(--paper-2: #212120) 위에서
 * 모든 구문 강조 토큰이 WCAG AA(4.5:1 이상) 명도 대비를 확보하도록 보정한 테마를 반환합니다.
 * 보정값은 관리자 미리보기와 함께 쓰도록 shiki-theme-fixes.mjs에 있습니다.
 */
export async function getShikiThemes() {
  if (cachedThemes) return cachedThemes;

  const [lightMod, darkMod] = await Promise.all([
    bundledThemes['min-light'](),
    bundledThemes['min-dark'](),
  ]);

  cachedThemes = {
    light: patchThemeColors(lightMod.default, LIGHT_FIXES),
    dark: patchThemeColors(darkMod.default, DARK_FIXES),
  };
  return cachedThemes;
}
