import { describe, expect, it } from 'vitest';
import { LEVELS } from '../levels';
import { applyMove, findPath, type Grid, type Tile } from '../game';
import {
  applyBossSeals,
  availablePacts,
  calcMistakePenalty,
  canBreakSeal,
  computeCausalUnlocked,
  createStrategicRun,
  effectiveGravity,
  getBossConfig,
  hasAnySealed,
  hasUnsealedMove,
  invertGravity,
  movePairKeys,
  pactScoreMultiplier,
  pactTicketMultiplier,
  pairKey,
  previewTileImpact,
  reinforcementPlan,
  sanitizePacts,
  shatterAllSeals,
  spawnReinforcementWave,
} from '../strategy';
import { applyResult, dailyAttemptedOn, emptyProgress, markDailyAttempted, normalizeProgress } from '../progress';
import { sanitizeRun } from '../storage';

const mk = (id: number, t: string, veil = false, sealed = false): Tile => ({
  id,
  t,
  veil,
  ...(sealed ? { sealed: true } : {}),
});

describe('V1 Strategic Overhaul — Dream Pacts', () => {
  it('filters reverseGravity out on non-gravity levels and includes it on gravity levels', () => {
    const lv1 = LEVELS[0]; // gravity: none
    const lv3 = LEVELS[2]; // gravity: down
    expect(availablePacts(lv1).some((p) => p.id === 'reverseGravity')).toBe(false);
    expect(availablePacts(lv3).some((p) => p.id === 'reverseGravity')).toBe(true);
  });

  it('inverts gravity directions symmetrically', () => {
    expect(invertGravity('down')).toBe('up');
    expect(invertGravity('up')).toBe('down');
    expect(invertGravity('left')).toBe('right');
    expect(invertGravity('right')).toBe('left');
    expect(invertGravity('centerH')).toBe('centerV');
    expect(invertGravity('centerV')).toBe('centerH');
    expect(invertGravity('none')).toBe('none');
    expect(effectiveGravity('down', ['reverseGravity'])).toBe('up');
    expect(effectiveGravity('down', ['noHint'])).toBe('down');
  });

  it('computes stacked score and ticket multipliers cleanly', () => {
    expect(pactScoreMultiplier([])).toBe(1);
    expect(pactScoreMultiplier(['noHint'])).toBe(1.35);
    expect(pactScoreMultiplier(['noHint', 'noShuffle'])).toBe(1.82);
    expect(pactTicketMultiplier(['noHint', 'timeRift'])).toBe(1.45);
  });

  it('sanitizes invalid or duplicate pacts and strips reverseGravity on none-gravity levels', () => {
    expect(sanitizePacts(['noHint', 'noHint', 'bogus', 'reverseGravity'], LEVELS[0])).toEqual(['noHint']);
    expect(sanitizePacts(['reverseGravity', 'silent'], LEVELS[2])).toEqual(['reverseGravity', 'silent']);
  });

  it('createStrategicRun applies noHint, noShuffle, timeRift, and Boss seals', () => {
    const lv10 = LEVELS[9]; // Boss level 10 (sealPairs: 2, gravity: down)
    const run = createStrategicRun(lv10, { hints: 2, shuffles: 2, coffee: 1 }, ['noHint', 'noShuffle', 'timeRift', 'reverseGravity']);
    expect(run.hints).toBe(0);
    expect(run.shuffles).toBe(0);
    expect(run.coffee).toBe(lv10.coffee + 1);
    expect(run.pacts).toEqual(['noHint', 'noShuffle', 'timeRift', 'reverseGravity']);
    expect(hasAnySealed(run.grid)).toBe(true);
    // 2 sealed pairs = 4 sealed tiles
    const sealedCount = run.grid.flat().filter((c) => c?.sealed).length;
    expect(sealedCount).toBe(4);
  });
});

describe('V1 Strategic Overhaul — Causal Chain & Lucid Moment (3-turn path)', () => {
  it('findPath allows 3-turn connections during Lucid Moment while rejecting them at 2 turns', () => {
    // 构造一个必须拐 3 个弯才能连通的 Z-围墙棋盘：
    // 顶部与底部被墙封死，中间形成蛇形通道，(1,0) 到 (1,4) 无法 2 弯直达，但 3 弯可通
    const w = (id: number): Tile => ({ id, t: '#', veil: false, wall: true });
    const g: Grid = [
      [w(1), w(2), w(3), w(4), w(5)],
      [w(6), mk(10, 'cooper'), w(7), mk(11, 'cooper'), w(8)],
      [w(9), null, w(12), null, w(13)],
      [w(14), null, null, null, w(15)],
      [w(16), w(17), w(18), w(19), w(20)],
    ];
    // (1,1) -> down (3,1) [turn 1] -> right (3,3) [turn 2] -> up (1,3): 2 turns!
    expect(findPath(g, [1, 1], [1, 3], 2)).not.toBeNull();

    // 精确 3 拐弯通道：(1,1) -> 下 (2,1) -> 右 (2,2)[弯1] -> 下 (3,2)[弯2] -> 右 (3,4)[弯3]
    const g3: Grid = [
      [w(1), w(2), w(3), w(4), w(5), w(6)],
      [w(7), mk(10, 'cooper'), w(8), w(9), w(11), w(12)],
      [w(13), null, null, w(14), w(15), w(16)],
      [w(17), w(18), null, null, mk(25, 'cooper'), w(19)],
      [w(20), w(21), w(22), w(23), w(24), w(26)],
    ];
    expect(findPath(g3, [1, 1], [3, 4], 2)).toBeNull();
    expect(findPath(g3, [1, 1], [3, 4], 3)).not.toBeNull();
  });

  it('computeCausalUnlocked detects pairs newly opened after clearing a blocker', () => {
    const grid: Grid = [
      [mk(1, 'bob'), mk(2, 'laura'), mk(3, 'bob')],
      [mk(4, 'laura'), mk(5, 'cooper', true), mk(6, 'laura')],
      [mk(7, 'bob'), mk(8, 'cooper'), mk(9, 'bob')],
    ];
    const prev = movePairKeys(grid, 2);
    // cooper(5) is veiled, so (5, 8) is NOT in prev
    expect(prev.has(pairKey(5, 8))).toBe(false);
    // Clear laura (0,1) and (1,0) -> reveals cooper(5) -> now (5,8) is newly connectable!
    const next = applyMove(grid, [0, 1], [1, 0], 'none');
    const unlocked = computeCausalUnlocked(prev, next);
    expect(unlocked).toContain(pairKey(5, 8));
  });
});

describe('V1 Strategic Overhaul — Déjà Vu Preview', () => {
  it('predicts both veil reveals and gravity shifts when selecting a tile', () => {
    const grid: Grid = [
      [mk(1, 'cooper'), mk(2, 'laura')],
      [mk(3, 'bob'), mk(4, 'audrey', true)],
      [mk(5, 'gordon'), mk(6, 'diane')],
    ];
    // Selecting (2, 0) with gravity 'down' will cause (0,0) and (1,0) to fall down!
    const impGrav = previewTileImpact(grid, [2, 0], 'down');
    expect(impGrav.shiftIds.sort()).toEqual([1, 3]);

    // Selecting (1, 0) with gravity 'none' will lift veil on adjacent (1, 1)!
    const impVeil = previewTileImpact(grid, [1, 0], 'none');
    expect(impVeil.revealIds).toEqual([4]);
  });
});

describe('V1 Strategic Overhaul — Boss Rules & Persistence', () => {
  it('defines Boss configs on milestone levels 10, 20, 30, 40, 50 only', () => {
    expect(getBossConfig(10)?.kind).toBe('seal');
    expect(getBossConfig(20)?.kind).toBe('mask');
    expect(getBossConfig(30)?.kind).toBe('seal');
    expect(getBossConfig(40)?.kind).toBe('mask');
    expect(getBossConfig(50)?.kind).toBe('both');
    expect(getBossConfig(1)).toBeNull();
    expect(getBossConfig(25)).toBeNull();
  });

  it('enforces seal break rules and anti-softlock shattering', () => {
    expect(canBreakSeal({ combo: 0, causalChain: 0, lucidLeft: 0, isCausalPair: false })).toBe(false);
    expect(canBreakSeal({ combo: 2, causalChain: 0, lucidLeft: 0, isCausalPair: false })).toBe(true);
    expect(canBreakSeal({ combo: 0, causalChain: 1, lucidLeft: 0, isCausalPair: false })).toBe(true);
    expect(canBreakSeal({ combo: 0, causalChain: 0, lucidLeft: 2, isCausalPair: false })).toBe(true);

    const onlySealed: Grid = [[mk(1, 'cooper', false, true), mk(2, 'cooper', false, true)]];
    expect(hasUnsealedMove(onlySealed)).toBe(false);
    const shattered = shatterAllSeals(onlySealed);
    expect(hasAnySealed(shattered)).toBe(false);
    expect(hasUnsealedMove(shattered)).toBe(true);
  });

  it('applyBossSeals seals requested number of pairs', () => {
    const grid: Grid = [
      [mk(1, 'cooper'), mk(2, 'laura')],
      [mk(3, 'laura'), mk(4, 'cooper')],
    ];
    const sealed = applyBossSeals(grid, 1);
    expect(sealed.flat().filter((c) => c?.sealed).length).toBe(2);
  });

  it('preserves bestPactMult and bestCausal in progress and strategy fields in sanitizeRun', () => {
    const p1 = applyResult(emptyProgress(), {
      levelId: 3,
      won: true,
      stars: 3,
      score: 4200,
      maxCombo: 5,
      maxCausal: 4,
      pactMult: 1.82,
      timeLeft: 40,
      date: '2026-12-27',
    });
    expect(p1.levels[3].bestPactMult).toBe(1.82);
    expect(p1.levels[3].bestCausal).toBe(4);
    const norm = normalizeProgress(p1);
    expect(norm.levels[3].bestPactMult).toBe(1.82);
    expect(norm.levels[3].bestCausal).toBe(4);

    const run = createStrategicRun(LEVELS[9], { hints: 0, shuffles: 0, coffee: 0 }, ['noHint']);
    run.lucidCharge = 2;
    run.lucidLeft = 3.5;
    run.causalChain = 2;
    const restored = sanitizeRun(JSON.parse(JSON.stringify(run)));
    expect(restored?.pacts).toEqual(['noHint']);
    expect(restored?.lucidCharge).toBe(2);
    expect(restored?.lucidLeft).toBe(3.5);
    expect(restored?.causalChain).toBe(2);
    expect(restored && hasAnySealed(restored.grid)).toBe(true);
  });

  it('escalating mistake penalty scales cleanly and respects companion reduction', () => {
    expect(calcMistakePenalty(1)).toBe(2);
    expect(calcMistakePenalty(2)).toBe(3);
    expect(calcMistakePenalty(3)).toBe(4);
    expect(calcMistakePenalty(6)).toBe(4);
    expect(calcMistakePenalty(1, 0.5)).toBe(1);
    expect(calcMistakePenalty(2, 0.5)).toBe(1.5);
  });

  it('reinforcementPlan disables waves on Level 1, enables 1 wave on Daily, scales up on later levels', () => {
    expect(reinforcementPlan(1, false).triggers).toEqual([]);
    expect(reinforcementPlan(15, true).triggers).toHaveLength(1);
    expect(reinforcementPlan(2, false).triggers).toHaveLength(1);
    expect(reinforcementPlan(12, false).triggers).toHaveLength(2);
  });

  it('tracks one-shot daily attempts per mode and preserves them across normalization', () => {
    const p = emptyProgress();
    expect(dailyAttemptedOn(p.daily, 'quiz', '2026-12-27')).toBe(false);
    const d1 = markDailyAttempted(p.daily, 'quiz', '2026-12-27');
    const d2 = markDailyAttempted(d1, 'dossier', '2026-12-27');
    expect(dailyAttemptedOn(d2, 'quiz', '2026-12-27')).toBe(true);
    expect(dailyAttemptedOn(d2, 'dossier', '2026-12-27')).toBe(true);
    expect(dailyAttemptedOn(d2, 'quiz', '2026-12-28')).toBe(false);
    const norm = normalizeProgress({ ...p, daily: d2 });
    expect(dailyAttemptedOn(norm.daily, 'quiz', '2026-12-27')).toBe(true);
    expect(dailyAttemptedOn(norm.daily, 'dossier', '2026-12-27')).toBe(true);
  });

  it('spawnReinforcementWave adds connectable fresh pairs without breaking solvability', () => {
    const grid: Grid = [
      [mk(1, 'cooper'), null, null, null],
      [null, null, null, null],
      [null, null, null, mk(2, 'cooper')],
    ];
    const wave = spawnReinforcementWave(grid, LEVELS[1], 3);
    expect(wave.pairsAdded).toBe(3);
    expect(wave.spawnedIds).toHaveLength(6);
    const counts = new Map<string, number>();
    wave.grid.forEach((row) => row.forEach((c) => c && counts.set(c.t, (counts.get(c.t) ?? 0) + 1)));
    for (const n of counts.values()) expect(n % 2).toBe(0);
    // All newly added pairs are immediately connectable or leave valid moves
    expect(movePairKeys(wave.grid, 2).size).toBeGreaterThanOrEqual(1);
  });
});
