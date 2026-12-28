import { describe, expect, it } from 'vitest';
import { calcExpeditionBoardGeo, projectExpeditionPath, type BoardMetrics } from '../expedition/logic';
import { findPath, type Grid, type Tile } from '../game';

const METRICS: BoardMetrics = {
  w: 600,
  h: 400,
  padLeft: 14,
  padRight: 14,
  padTop: 14,
  padBottom: 14,
  gapX: 5,
  gapY: 5,
};

let nextTileId = 1;
const tile = (t: string): Tile => ({ id: nextTileId++, t, veil: false });

describe('Expedition SVG 连线坐标投影 projectExpeditionPath', () => {
  it('将 1-based 棋盘格坐标精确映射到对应卡片正中心（无 +1 偏移）', () => {
    const rows = 4;
    const cols = 6;
    const innerW = 600 - 28;
    const innerH = 400 - 28;
    const cellW = (innerW - 5 * 5) / 6;
    const cellH = (innerH - 3 * 5) / 4;

    // 卡片 (0, 0) 在 findPath 中为 (1, 1)；卡片 (3, 5) 在 findPath 中为 (4, 6)
    const pts = projectExpeditionPath(
      [
        [1, 1],
        [4, 6],
      ],
      rows,
      cols,
      METRICS,
    );

    expect(pts).toHaveLength(2);
    expect(pts[0].x).toBeCloseTo(14 + cellW / 2, 1);
    expect(pts[0].y).toBeCloseTo(14 + cellH / 2, 1);
    expect(pts[1].x).toBeCloseTo(14 + 5 * (cellW + 5) + cellW / 2, 1);
    expect(pts[1].y).toBeCloseTo(14 + 3 * (cellH + 5) + cellH / 2, 1);
  });

  it('外圈边界通道（0 / rows+1 / cols+1）严格落于外边距内，绝不覆盖任何卡片', () => {
    const rows = 4;
    const cols = 6;
    const grid: Grid = [
      [tile('cooper'), tile('laura'), tile('bob'), tile('diane'), tile('audrey'), tile('cooper')],
      [tile('laura'), tile('bob'), tile('diane'), tile('audrey'), tile('gordon'), tile('gordon')],
      [null, null, null, null, null, null],
      [null, null, null, null, null, null],
    ];

    // 顶行两端 (0,0) 与 (0,5) 只能走顶部外圈 pr=0 连通
    const path = findPath(grid, [0, 0], [0, 5]);
    expect(path).not.toBeNull();
    expect(path!.some(([pr]) => pr === 0)).toBe(true);

    const pts = projectExpeditionPath(path!, rows, cols, METRICS);
    const outerPts = pts.filter((_, i) => path![i][0] === 0);
    expect(outerPts.length).toBeGreaterThanOrEqual(2);
    // 顶部外圈 y 必须严格小于 padTop（14px），即完全位于第 0 行卡片上方外边距内
    for (const p of outerPts) {
      expect(p.y).toBeGreaterThan(0);
      expect(p.y).toBeLessThan(METRICS.padTop);
    }

    // 起点与终点必须严格与 (0,0) 和 (0,5) 的卡片中心一致
    const cellW = (600 - 28 - 25) / 6;
    const cellH = (400 - 28 - 15) / 4;
    expect(pts[0].x).toBeCloseTo(14 + cellW / 2, 1);
    expect(pts[0].y).toBeCloseTo(14 + cellH / 2, 1);
    expect(pts[pts.length - 1].x).toBeCloseTo(14 + 5 * (cellW + 5) + cellW / 2, 1);
    expect(pts[pts.length - 1].y).toBeCloseTo(14 + cellH / 2, 1);
  });

  it('底部和右侧外圈通道落于右下外边距且不越界', () => {
    const pts = projectExpeditionPath(
      [
        [5, 3],
        [2, 7],
      ],
      4,
      6,
      METRICS,
    );
    expect(pts[0].y).toBeGreaterThan(METRICS.h - METRICS.padBottom);
    expect(pts[0].y).toBeLessThan(METRICS.h);
    expect(pts[1].x).toBeGreaterThan(METRICS.w - METRICS.padRight);
    expect(pts[1].x).toBeLessThan(METRICS.w);
  });

  it('竖屏转置模式下将逻辑 (r, c) 交换为视觉 (c, r) 并准确落在对应卡片中心', () => {
    // 逻辑 6 行 × 10 列转置为视觉 10 行 × 6 列
    const m: BoardMetrics = {
      w: 360,
      h: 600,
      padLeft: 10,
      padRight: 10,
      padTop: 10,
      padBottom: 10,
      gapX: 4,
      gapY: 4,
    };
    const pts = projectExpeditionPath(
      [
        [1, 1],
        [2, 5],
      ],
      6,
      10,
      m,
      true,
    );
    const cellW = (360 - 20 - 5 * 4) / 6;
    const cellH = (600 - 20 - 9 * 4) / 10;
    expect(pts[0].x).toBeCloseTo(10 + cellW / 2, 1);
    expect(pts[0].y).toBeCloseTo(10 + cellH / 2, 1);
    // 逻辑 (r=2, c=5) → 视觉 (vr=5, vc=2) → 0-based (vr=4, vc=1)
    expect(pts[1].x).toBeCloseTo(10 + 1 * (cellW + 4) + cellW / 2, 1);
    expect(pts[1].y).toBeCloseTo(10 + 4 * (cellH + 4) + cellH / 2, 1);
  });
});

describe('Expedition 多屏幕自适应布局 calcExpeditionBoardGeo', () => {
  it('桌面宽屏（1920×1080 舞台）不再受 680px 限制，卡片放大至饱满尺寸', () => {
    const geo = calcExpeditionBoardGeo({
      cols: 10,
      rows: 6,
      areaW: 1800,
      areaH: 760,
      orientPref: 'auto',
      autoFit: true,
      cardSize: 64,
    });
    expect(geo.transposed).toBe(false);
    expect(geo.vCols).toBe(10);
    expect(geo.vRows).toBe(6);
    expect(geo.w).toBeGreaterThanOrEqual(80);
    expect(geo.W).toBeGreaterThan(800);
    expect(geo.W).toBeLessThanOrEqual(1800);
    expect(geo.H).toBeLessThanOrEqual(760);
  });

  it('笔记本屏（1280×720 舞台）在可视区域内完整呈现且不溢出', () => {
    const geo = calcExpeditionBoardGeo({
      cols: 10,
      rows: 6,
      areaW: 1180,
      areaH: 480,
      orientPref: 'auto',
      autoFit: true,
      cardSize: 64,
    });
    expect(geo.transposed).toBe(false);
    expect(geo.W).toBeLessThanOrEqual(1180);
    expect(geo.H).toBeLessThanOrEqual(480);
    expect(geo.w).toBeGreaterThanOrEqual(56);
  });

  it('手机竖屏（390×720 舞台）自动将 10×6 横盘转置为 6×10 竖盘以放大可点击面积', () => {
    const geo = calcExpeditionBoardGeo({
      cols: 10,
      rows: 6,
      areaW: 366,
      areaH: 520,
      orientPref: 'auto',
      autoFit: true,
      cardSize: 64,
    });
    expect(geo.transposed).toBe(true);
    expect(geo.vCols).toBe(6);
    expect(geo.vRows).toBe(10);
    expect(geo.w).toBeGreaterThanOrEqual(44);
    expect(geo.W).toBeLessThanOrEqual(366);
  });
});
