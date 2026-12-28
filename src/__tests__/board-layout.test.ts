import { describe, expect, it } from 'vitest';
import { LEVELS } from '../levels';
import {
  calcPortraitFillGeo,
  calcSizedBoardGeo,
  projectCell,
  projectPathPoint,
  projectedGravityLabel,
  shouldTransposeBoard,
} from '../boardLayout';

describe('移动端竖屏棋盘布局与坐标投影', () => {
  it('所有 50 关在手机竖屏自动转置为竖版（vCols <= vRows），桌面横屏保持原样', () => {
    for (const lv of LEVELS) {
      expect(shouldTransposeBoard(390, 720, lv.cols, lv.rows, 'auto')).toBe(true);
      expect(shouldTransposeBoard(1280, 720, lv.cols, lv.rows, 'auto')).toBe(false);
      expect(shouldTransposeBoard(390, 720, lv.cols, lv.rows, 'landscape')).toBe(false);
      expect(shouldTransposeBoard(1280, 720, lv.cols, lv.rows, 'portrait')).toBe(true);
    }
  });

  it('常规手机竖屏（390×720 棋盘区）：全部 50 关（含 14×8 终章）整屏铺满无滚动，单张卡片 >= 44px 且具防误触间距', () => {
    for (const lv of LEVELS) {
      const geo = calcPortraitFillGeo(lv.cols, lv.rows, 390, 720, true);
      expect(geo.vCols).toBe(lv.rows);
      expect(geo.vRows).toBe(lv.cols);
      expect(geo.W, `Level ${lv.id} width`).toBeLessThanOrEqual(390);
      expect(geo.H, `Level ${lv.id} height`).toBeLessThanOrEqual(720);
      expect(geo.w, `Level ${lv.id} tile width`).toBeGreaterThanOrEqual(44);
      expect(geo.h, `Level ${lv.id} tile height`).toBeGreaterThanOrEqual(44);
      expect(geo.gap, `Level ${lv.id} gap`).toBeGreaterThanOrEqual(4);
      if (geo.vCols <= 6 && geo.vRows <= 10) {
        expect(geo.gap, `Level ${lv.id} sparse gap`).toBeGreaterThanOrEqual(6);
      }
    }
  });

  it('移动端大牌模式（手动放大）保持 6px 防误触间距', () => {
    const large = calcSizedBoardGeo(14, 8, 58, true, true);
    expect(large.w).toBe(58);
    expect(large.gap).toBe(6);
  });

  it('小屏手机（iPhone SE 375×560 棋盘区）：14×8 终章同样整屏无滚动且远大于横版旧尺寸', () => {
    const geo = calcPortraitFillGeo(14, 8, 375, 560, true);
    expect(geo.W).toBeLessThanOrEqual(375);
    expect(geo.H).toBeLessThanOrEqual(560);
    expect(geo.w).toBeGreaterThanOrEqual(36);
    expect(geo.h).toBeGreaterThanOrEqual(36);
  });

  it('逻辑坐标与路径点在转置下保持严格一一对应与正交性', () => {
    expect(projectCell(2, 5, false)).toEqual([2, 5]);
    expect(projectCell(2, 5, true)).toEqual([5, 2]);
    expect(projectPathPoint(0, 15, true)).toEqual([15, 0]);
    expect(projectPathPoint(9, 0, true)).toEqual([0, 9]);
  });

  it('重力方向在转置后准确映射到屏幕视觉方向', () => {
    expect(projectedGravityLabel('down', false)).toBe('重力 ↓');
    expect(projectedGravityLabel('down', true)).toBe('重力 →');
    expect(projectedGravityLabel('up', true)).toBe('重力 ←');
    expect(projectedGravityLabel('left', true)).toBe('重力 ↑');
    expect(projectedGravityLabel('right', true)).toBe('重力 ↓');
    expect(projectedGravityLabel('centerH', true)).toBe('上下合拢');
    expect(projectedGravityLabel('centerV', true)).toBe('左右合拢');
  });

  it('手动缩放与桌面横版计算保持有效正值', () => {
    const g = calcSizedBoardGeo(14, 8, 52, false, false);
    expect(g.vCols).toBe(14);
    expect(g.vRows).toBe(8);
    expect(g.w).toBe(52);
    expect(g.h).toBe(Math.round(52 * 1.2));
  });
});
