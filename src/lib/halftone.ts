/**
 * 빌드 타임 하프톤 "보도사진" 생성기.
 * 표지 이미지가 없는 프로젝트에 슬러그 기반으로 고유한 달 사진(망점)을 만들어 줍니다.
 */

function hashString(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const smooth = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

export interface HalftoneLayer {
  /** 이 층의 망점 지름 */
  size: number;
  /** "Mx yh0" 형태의 0 길이 선분들 — round linecap으로 원이 됩니다 */
  d: string;
}

/**
 * 달 사진 같은 하프톤 그림을 만듭니다.
 * 같은 크기의 망점을 한 path로 묶고, 격자를 성기게(48×30 · 농도 7단계) · 좌표를 소수 한 자리로 두어 SVG 용량을 작게 유지합니다.
 */
export function moonPlate(seed: string, cols = 48, rows = 30, levels = 7) {
  const rand = mulberry32(hashString(seed));
  const cx = cols * (0.36 + rand() * 0.28);
  const cy = rows * (0.45 + rand() * 0.1);
  const R = rows * (0.3 + rand() * 0.06);
  const phase = (rand() < 0.5 ? -1 : 1) * (1.05 + rand() * 0.5); // 그림자 원 위치 → 볼록한 달

  const craters = Array.from({ length: 9 }, () => {
    const ang = rand() * Math.PI * 2;
    const dist = Math.sqrt(rand()) * R * 0.8;
    return { x: cx + Math.cos(ang) * dist, y: cy + Math.sin(ang) * dist, r: R * (0.07 + rand() * 0.15) };
  });

  // 부드러운 값 노이즈 (질감용)
  const gw = 12;
  const grid = Array.from({ length: gw * gw }, () => rand());
  const lattice = (ix: number, iy: number) => grid[(((iy % gw) + gw) % gw) * gw + (((ix % gw) + gw) % gw)];
  const noise = (x: number, y: number) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = smooth(0, 1, x - ix);
    const fy = smooth(0, 1, y - iy);
    const a = lattice(ix, iy) + (lattice(ix + 1, iy) - lattice(ix, iy)) * fx;
    const b = lattice(ix, iy + 1) + (lattice(ix + 1, iy + 1) - lattice(ix, iy + 1)) * fx;
    return a + (b - a) * fy;
  };

  const maxSize = 1.02; // 셀 크기 대비 최대 지름 (짙은 곳은 망점이 살짝 맞닿음)
  const buckets: string[][] = Array.from({ length: levels }, () => []);

  for (let row = 0; row < rows; row++) {
    const offset = row % 2 === 0 ? 0.25 : 0.75; // 45° 스크린 각도 느낌
    for (let col = 0; col < cols; col++) {
      const x = col + offset;
      const y = row + 0.5;
      const d = Math.hypot(x - cx, y - cy);

      // 하늘: 위가 약간 짙은 그라데이션 + 달 주변 옅은 광륜
      let v = 0.6 - (y / rows) * 0.14 + (noise(x / 9, y / 9) - 0.5) * 0.08;
      v -= 0.1 * smooth(R * 1.6, R, d);

      if (d < R + 0.8) {
        const edge = smooth(R + 0.8, R - 0.8, d);
        let lit = 0.01 + 0.16 * (d / R) ** 4 + (noise(x / 3.2, y / 3.2) - 0.5) * 0.12;
        for (const c of craters) {
          const cd = Math.hypot(x - c.x, y - c.y);
          if (cd < c.r) lit += 0.16 * smooth(c.r, c.r * 0.35, cd);
        }
        const sd = Math.hypot(x - (cx + phase * R), y - cy);
        const shade = smooth(R * 1.02, R * 0.84, sd);
        const moon = lit * (1 - shade) + 0.5 * shade;
        v = v * (1 - edge) + moon * edge;
      }

      const t = Math.sqrt(clamp(v)); // 면적이 농도에 비례하도록
      const level = Math.round(t * (levels - 1));
      if (level <= 0) continue;
      buckets[level].push(`M${+x.toFixed(1)} ${+y.toFixed(1)}h0`);
    }
  }

  const layers: HalftoneLayer[] = buckets
    .map((segs, level) => ({ size: +((level / (levels - 1)) * maxSize).toFixed(2), d: segs.join('') }))
    .filter((l) => l.d.length > 0);

  return { cols, rows, layers };
}
