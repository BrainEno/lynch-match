import { describe, expect, it } from 'vitest';
import { findNearestCandidate, findNextFocusTarget, findWrapFocusTarget, type Rect, type SpatialCandidate } from '../tvNav';
// @ts-expect-error -- 纯 Node ESM 构建脚本，无独立 .d.ts 声明文件
import { generateTvBannerPng, patchAndroidManifestXml } from '../../scripts/patch-android-tv.mjs';

function makeRect(x: number, y: number, w = 80, h = 100): Rect {
  return { left: x, top: y, right: x + w, bottom: y + h, width: w, height: h };
}

describe('tvNav 空间导航几何算法', () => {
  // 3x3 网格（步长 100x120）
  const grid: SpatialCandidate<string>[] = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      grid.push({ item: `r${r}c${c}`, rect: makeRect(c * 100, r * 120) });
    }
  }
  const byId = (id: string) => grid.find((g) => g.item === id)!;

  it('在完整网格中沿四个方向精准移动到相邻单元格', () => {
    const center = byId('r1c1');
    expect(findNextFocusTarget(center.rect, grid, 'up', 'r1c1')).toBe('r0c1');
    expect(findNextFocusTarget(center.rect, grid, 'down', 'r1c1')).toBe('r2c1');
    expect(findNextFocusTarget(center.rect, grid, 'left', 'r1c1')).toBe('r1c0');
    expect(findNextFocusTarget(center.rect, grid, 'right', 'r1c1')).toBe('r1c2');
  });

  it('棋盘中段卡片被消除出现空洞时，可平滑跨空位跳到同列/同行下一张卡', () => {
    const sparse = grid.filter((g) => g.item !== 'r1c1');
    const left = byId('r1c0');
    expect(findNextFocusTarget(left.rect, sparse, 'right', 'r1c0')).toBe('r1c2');

    const top = byId('r0c1');
    expect(findNextFocusTarget(top.rect, sparse, 'down', 'r0c1')).toBe('r2c1');
  });

  it('残局仅剩斜下方卡片时，按方向键仍可顺利选中，不会返回 null 卡死', () => {
    const diagonalOnly = [byId('r0c0'), byId('r1c1')];
    const start = byId('r0c0');
    expect(findNextFocusTarget(start.rect, diagonalOnly, 'down', 'r0c0')).toBe('r1c1');
    expect(findNextFocusTarget(start.rect, diagonalOnly, 'right', 'r0c0')).toBe('r1c1');
  });

  it('棋盘边缘按方向键时，findWrapFocusTarget 可环绕到同行/同列对侧边缘', () => {
    expect(findWrapFocusTarget(byId('r1c2').rect, grid, 'right', 'r1c2')).toBe('r1c0');
    expect(findWrapFocusTarget(byId('r1c0').rect, grid, 'left', 'r1c0')).toBe('r1c2');
    expect(findWrapFocusTarget(byId('r2c1').rect, grid, 'down', 'r2c1')).toBe('r0c1');
    expect(findWrapFocusTarget(byId('r0c1').rect, grid, 'up', 'r0c1')).toBe('r2c1');
  });

  it('到达边界且该方向无候选元素时返回 null', () => {
    const topLeft = byId('r0c0');
    expect(findNextFocusTarget(topLeft.rect, grid, 'up', 'r0c0')).toBeNull();
    expect(findNextFocusTarget(topLeft.rect, grid, 'left', 'r0c0')).toBeNull();
  });

  it('原聚焦卡片消失后，findNearestCandidate 能吸附到几何最近的剩余卡片', () => {
    const removedRect = byId('r1c1').rect;
    const remaining = grid.filter((g) => g.item !== 'r1c1' && g.item !== 'r1c0' && g.item !== 'r1c2');
    // r0c1 与 r2c1 距离均为 120，比对角 r0c0 (hypot(100,120)≈156) 更近
    const nearest = findNearestCandidate(removedRect, remaining);
    expect(['r0c1', 'r2c1']).toContain(nearest);
  });
});

describe('patch-android-tv Android TV 清单与 Banner 生成', () => {
  const sampleManifest = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <application
        android:icon="@mipmap/ic_launcher"
        android:label="@string/app_name">
        <activity android:name=".MainActivity" android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>`;

  it('自动注入 touchscreen=false、leanback=false、LEANBACK_LAUNCHER 与 banner，且支持幂等重复执行', () => {
    const once = patchAndroidManifestXml(sampleManifest);
    expect(once).toContain('android.hardware.touchscreen');
    expect(once).toContain('android.software.leanback');
    expect(once).toContain('android.intent.category.LEANBACK_LAUNCHER');
    expect(once).toContain('android:banner="@drawable/tv_banner"');

    const twice = patchAndroidManifestXml(once);
    expect(twice).toBe(once);
  });

  it('生成合法的 320x180 PNG Banner 字节流', () => {
    const png = generateTvBannerPng(320, 180);
    // PNG magic header
    expect(png.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    // IHDR width & height
    expect(png.readUInt32BE(16)).toBe(320);
    expect(png.readUInt32BE(20)).toBe(180);
  });
});
