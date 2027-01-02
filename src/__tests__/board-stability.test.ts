import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve(__dirname, '../index.css'), 'utf8');
const tvCss = readFileSync(resolve(__dirname, '../tv.css'), 'utf8');
const expeditionTsx = readFileSync(resolve(__dirname, '../Expedition.tsx'), 'utf8');
const gameTsx = readFileSync(resolve(__dirname, '../Game.tsx'), 'utf8');

function extractRule(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(?:^|\\n)\\s*${escaped}\\s*\\{([^}]*)\\}`, 'gm');
  return Array.from(css.matchAll(re), (m) => m[1]).join('\n');
}

describe('board layout stability: zero resize jitter across gameplay modes', () => {
  it('Expedition: .exp-notice floats out of flex flow and stage locks height via offsetWidth/offsetHeight', () => {
    const noticeRule = extractRule('.exp-notice');
    expect(noticeRule).toContain('position: absolute');
    expect(noticeRule).toContain('pointer-events: none');

    const playingRule = extractRule('.expedition-screen.is-playing');
    expect(playingRule).toContain('overflow: hidden');

    const stageRule = extractRule('.exp-stage');
    expect(stageRule).toContain('position: relative');
    expect(stageRule).toContain('min-height: 0');
    expect(stageRule).toContain('overflow: hidden');

    const captionRule = extractRule('.exp-caption');
    expect(captionRule).toContain('height: 22px');
    expect(captionRule).toContain('white-space: nowrap');

    const toolsRule = extractRule('.exp-tools');
    expect(toolsRule).toContain('flex-wrap: nowrap');

    expect(expeditionTsx).toContain('useLayoutEffect');
    expect(expeditionTsx).toContain('el.offsetWidth');
    expect(expeditionTsx).toContain('el.offsetHeight');
    expect(expeditionTsx).not.toContain('el.clientWidth');
    expect(expeditionTsx).not.toContain('el.clientHeight');
    expect(expeditionTsx).not.toContain('new ResizeObserver');
  });

  it('Main Link-Match (Game): .hud never wraps, fitted boards hide scrollbars, and VFX cannot trigger reflow', () => {
    const hudRule = extractRule('.hud');
    expect(hudRule).toContain('flex-wrap: nowrap');

    const fittedAreaRule = extractRule('.board-area.is-fitted');
    expect(fittedAreaRule).toContain('overflow: hidden');

    const vfxLayerRule = extractRule('.vfx-layer');
    expect(vfxLayerRule).toContain('overflow: hidden');

    const dockSelRule = extractRule('.dock-sel-pill');
    expect(dockSelRule).toContain('position: absolute');

    const whisperSlotRule = extractRule('.whisper-slot');
    expect(whisperSlotRule).toContain('flex: none');
    expect(whisperSlotRule).toContain('height: 28px');
    expect(whisperSlotRule).toContain('overflow: hidden');

    const coachRule = extractRule('.l1-coach');
    expect(coachRule).toContain('position: absolute');

    const guideTargetRule = extractRule('.tile.guide-target');
    expect(guideTargetRule).not.toContain('scale');
    expect(guideTargetRule).not.toContain('transform');

    const streakRule = extractRule('.mobile-streak-ribbon');
    expect(streakRule).toContain('position: absolute');

    expect(gameTsx).toContain('el.offsetWidth');
    expect(gameTsx).toContain('el.offsetHeight');
    expect(gameTsx).not.toContain('new ResizeObserver');
  });

  it('Android TV mode: disables CSS scale transforms and board shake animations across Link-Match & Expedition', () => {
    expect(tvCss).toContain('scale: none !important');
    expect(tvCss).toContain('transform: none !important');
    expect(tvCss).toContain('html.tv-mode .board.is-bump');
    expect(tvCss).toContain('html.tv-mode .exp-tile.sel');
  });

  it('Memory: .memory-peek-banner floats over .memory-stage so board never shifts on peek end', () => {
    const memStageRule = extractRule('.memory-stage');
    expect(memStageRule).toContain('position: relative');

    const peekRule = extractRule('.memory-peek-banner');
    expect(peekRule).toContain('position: absolute');
  });
});
