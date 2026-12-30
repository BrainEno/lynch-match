import { describe, expect, it } from 'vitest';
import {
  MAX_MEMORY_HISTORY,
  applyMemoryResult,
  applyMemoryStart,
  emptyProgress,
  normalizeProgress,
  summarizeMemoryBrain,
} from '../progress';

describe('memory brain profile', () => {
  it('returns safe empty summary on a fresh profile', () => {
    const summary = summarizeMemoryBrain(emptyProgress().memory, 7);
    expect(summary.games).toBe(0);
    expect(summary.wins).toBe(0);
    expect(summary.accuracyPct).toBeNull();
    expect(summary.recallPct).toBeNull();
    expect(summary.avgSecPerGroup).toBeNull();
    expect(summary.brainIndex).toBe(0);
    expect(summary.recentTrend).toEqual([]);
    expect(summary.rankEn).not.toMatch(/[\u4e00-\u9fff]/);
  });

  it('tracks accuracy, recall hit rate, best streak, and caps history at MAX_MEMORY_HISTORY', () => {
    let p = emptyProgress();
    for (let i = 0; i < MAX_MEMORY_HISTORY + 3; i++) {
      p = applyMemoryStart(p);
      p = applyMemoryResult(p, {
        size: i % 2 === 0 ? '4x4' : '4x5',
        won: i !== 0,
        moves: 10,
        seconds: 30,
        stars: i === 0 ? 0 : 3,
        variant: i === 0 ? 'rush' : 'classic',
        groups: 8,
        matched: i === 0 ? 5 : 8,
        bestStreak: i === 5 ? 6 : 3,
        recallHits: 4,
        recallOpportunities: 5,
        date: '2026-12-30',
      });
    }

    expect(p.memory.history?.length).toBe(MAX_MEMORY_HISTORY);
    expect(p.memory.bestStreak).toBe(6);
    expect(p.memory.wins).toBe(MAX_MEMORY_HISTORY + 2);
    expect(p.memory.games).toBe(MAX_MEMORY_HISTORY + 3);

    const summary = summarizeMemoryBrain(p.memory, 7);
    expect(summary.accuracyPct).toBeGreaterThanOrEqual(75);
    expect(summary.recallPct).toBe(80);
    expect(summary.avgSecPerGroup).toBeGreaterThan(0);
    expect(summary.bestStreak).toBe(6);
    expect(summary.brainIndex).toBeGreaterThanOrEqual(50);
    expect(summary.brainIndex).toBeLessThanOrEqual(100);
    expect(summary.recentTrend.length).toBe(10);
    expect(summary.rankEn).not.toMatch(/[\u4e00-\u9fff]/);
  });

  it('sanitizes malformed memory brain fields cleanly during normalizeProgress', () => {
    const cleaned = normalizeProgress({
      memory: {
        games: 4,
        wins: 3,
        best: { '4x4': { moves: 12, seconds: 40, stars: 3 } },
        recallHits: 99,
        recallOpportunities: 10,
        history: [
          {
            date: '2026-12-30',
            at: 1000,
            size: '4x4',
            variant: 'classic',
            won: true,
            groups: 8,
            matched: 8,
            moves: 10,
            seconds: 28,
            bestStreak: 4,
            accuracy: 150, // clamped to 100
            recallHits: 8,
            recallOpportunities: 5, // hits clamped to opportunities
          },
          null,
        ],
      },
    });
    expect(cleaned.memory.recallHits).toBe(10);
    expect(cleaned.memory.recallOpportunities).toBe(10);
    expect(cleaned.memory.history?.length).toBe(1);
    expect(cleaned.memory.history?.[0].accuracy).toBe(100);
    expect(cleaned.memory.history?.[0].recallHits).toBe(5);
  });
});
