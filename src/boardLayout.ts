import type { Gravity } from './levels';

export type BoardOrientationPref = 'auto' | 'portrait' | 'landscape';

export interface BoardGeo {
  vCols: number;
  vRows: number;
  transposed: boolean;
  w: number;
  h: number;
  gap: number;
  pw: number;
  ph: number;
  padX: number;
  padY: number;
  W: number;
  H: number;
}

/** 触屏/桌面尺寸边界（像素） */
export const FIT_MIN_TOUCH = 44;
export const FIT_MIN_TOUCH_WIDE = 48;
export const FIT_MIN_MOUSE = 24;
export const FIT_MAX = 110;

/**
 * 竖屏手机（或窄高窗口）自动将横版棋盘转置为竖版（行列互换）。
 * 所有 50 关均为 cols > rows，转置后 14×8 变成 8×14，
 * 既保持 100% 原始牌数、形状与连线难度不变，又把单张卡片的可点击面积放大 2–3 倍。
 */
export function shouldTransposeBoard(
  areaW: number,
  areaH: number,
  cols: number,
  rows: number,
  pref: BoardOrientationPref = 'auto',
): boolean {
  if (cols <= rows) return false;
  if (pref === 'portrait') return true;
  if (pref === 'landscape') return false;
  return areaH > areaW * 1.04;
}

/** 逻辑格 (r, c) → 屏幕显示格 (vr, vc) */
export function projectCell(r: number, c: number, transposed: boolean): [number, number] {
  return transposed ? [c, r] : [r, c];
}

/** 逻辑外扩路径点 (pr, pc)（范围 0..rows+1, 0..cols+1）→ 屏幕外扩路径点 (vpr, vpc) */
export function projectPathPoint(pr: number, pc: number, transposed: boolean): [number, number] {
  return transposed ? [pc, pr] : [pr, pc];
}

/** 转置后对应的视觉重力方向文案，确保玩家看到的滑动方向与提示一致 */
export function projectedGravityLabel(gravity: Gravity, transposed: boolean): string {
  if (!transposed) {
    switch (gravity) {
      case 'down': return '重力 ↓';
      case 'up': return '重力 ↑';
      case 'left': return '重力 ←';
      case 'right': return '重力 →';
      case 'centerH': return '左右合拢';
      case 'centerV': return '上下合拢';
      default: return '';
    }
  }
  // 转置 (r, c) → (vr = c, vc = r)：
  // 逻辑 down (r+) → 视觉 right (vc+)
  // 逻辑 up (r-) → 视觉 left (vc-)
  // 逻辑 left (c-) → 视觉 up (vr-)
  // 逻辑 right (c+) → 视觉 down (vr+)
  // 逻辑 centerH (列向中拢) → 视觉上下合拢
  // 逻辑 centerV (行向中拢) → 视觉左右合拢
  switch (gravity) {
    case 'down': return '重力 →';
    case 'up': return '重力 ←';
    case 'left': return '重力 ↑';
    case 'right': return '重力 ↓';
    case 'centerH': return '上下合拢';
    case 'centerV': return '左右合拢';
    default: return '';
  }
}

/**
 * 竖屏全屏铺满计算：在保持肖像自然比例 [0.88, 1.24] 的前提下，
 * 独立求解最大卡片宽高 (w, h)，最大化利用手机竖屏的每一像素，
 * 让 8×14 终极棋盘也能整屏无滚动显示且每张牌 >= 44px（常规手机屏）。
 */
export function calcPortraitFillGeo(
  cols: number,
  rows: number,
  areaW: number,
  areaH: number,
  transposed: boolean,
): BoardGeo {
  const vCols = transposed ? rows : cols;
  const vRows = transposed ? cols : rows;
  const insetX = 2;
  const insetY = 2;
  const availW = Math.max(120, areaW - insetX);
  const availH = Math.max(160, areaH - insetY);

  // 防误触间距：中低密度棋盘拉开至 6px，高密度 7~8 列棋盘在主流竖屏拉开至 4px（小屏保底 3px），
  // 明显降低移动端手指点按相邻牌的误触率，同时保持 390×720 常规屏全 50 关无滚动且单张 >= 44px。
  const isDense = vCols >= 7 || vRows >= 11;
  const gap = isDense ? (availW >= 380 && availH >= 600 ? 4 : 3) : 6;
  // 外圈留白只需容纳连线闪电穿过边缘，把更多空间留给卡片与牌间距
  const padX = vCols >= 7 ? 4 : 6;
  const padY = vRows >= 11 ? 4 : 6;

  let w = Math.floor((availW - padX * 2 - gap * (vCols - 1)) / vCols);
  let h = Math.floor((availH - padY * 2 - gap * (vRows - 1)) / vRows);

  // 约束卡片高宽比在 [0.88, 1.24]，既不把人脸压扁也不过度拉长
  const minRatio = 0.88;
  const maxRatio = 1.24;
  if (w > 0 && h > 0) {
    if (h > Math.round(w * maxRatio)) {
      h = Math.round(w * maxRatio);
    } else if (h < Math.round(w * minRatio)) {
      w = Math.floor(h / minRatio);
    }
  }

  // 上限 110px，下限保证最窄小屏也能完整点击（不小于 28px）
  w = Math.max(28, Math.min(FIT_MAX, w));
  h = Math.max(28, Math.min(Math.round(FIT_MAX * maxRatio), h));

  const pw = w + gap;
  const ph = h + gap;
  return {
    vCols,
    vRows,
    transposed,
    w,
    h,
    gap,
    pw,
    ph,
    padX,
    padY,
    W: vCols * pw - gap + padX * 2,
    H: vRows * ph - gap + padY * 2,
  };
}

/** 通用单边卡片宽度计算（桌面横版 & 用户手动调卡片大小时使用） */
export function calcSizedBoardGeo(
  cols: number,
  rows: number,
  s: number,
  isCompact: boolean,
  transposed: boolean,
): BoardGeo {
  const vCols = transposed ? rows : cols;
  const vRows = transposed ? cols : rows;
  const w = s;
  const ratio = isCompact ? (vCols >= 8 ? 1.05 : 1.12) : 1.2;
  const h = Math.round(s * ratio);
  const gap = isCompact ? (s >= 52 ? 6 : 5) : (s <= 34 ? 2 : Math.max(3, Math.round(s * 0.07)));
  const pw = w + gap;
  const ph = h + gap;
  const padX = isCompact ? Math.max(5, Math.round(pw * 0.16)) : Math.max(10, Math.round(pw * (s <= 40 ? 0.42 : 0.5)));
  const padY = isCompact ? Math.max(5, Math.round(ph * 0.16)) : Math.max(10, Math.round(ph * (s <= 40 ? 0.42 : 0.5)));
  return {
    vCols,
    vRows,
    transposed,
    w,
    h,
    gap,
    pw,
    ph,
    padX,
    padY,
    W: vCols * pw - gap + padX * 2,
    H: vRows * ph - gap + padY * 2,
  };
}
