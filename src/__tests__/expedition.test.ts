import { describe, expect, it } from 'vitest';
import {
  aggregateTalismans,
  calcExpeditionTickets,
  draftTalismans,
  EXPEDITION_NIGHTS,
  TALISMANS,
} from '../expedition/logic';
import { buildGrid, countTiles, findMove } from '../game';

describe('expedition: 红房间四夜远征核心逻辑与平衡性', () => {
  it('四夜关卡定义完整且每一夜均能生成可解棋盘', () => {
    expect(EXPEDITION_NIGHTS.length).toBe(4);
    for (const n of EXPEDITION_NIGHTS) {
      const board = buildGrid(n.level);
      const total = countTiles(board);
      expect(total).toBeGreaterThan(0);
      expect(total % 2).toBe(0);
      expect(findMove(board)).not.toBeNull();
    }
  });

  it('遗物三选一具有确定性种子且不重复抽取已持有遗物', () => {
    expect(TALISMANS.length).toBe(10);
    const first = draftTalismans([], 43025, 3);
    const repeat = draftTalismans([], 43025, 3);
    expect(first.map((t) => t.id)).toEqual(repeat.map((t) => t.id));
    expect(new Set(first.map((t) => t.id)).size).toBe(3);

    const owned = first.map((t) => t.id);
    const second = draftTalismans(owned, 43025 + 7919, 3);
    expect(second.length).toBe(3);
    for (const item of second) {
      expect(owned).not.toContain(item.id);
    }
  });

  it('aggregateTalismans 正确叠加多项遗物属性与梦境票加成', () => {
    const mods = aggregateTalismans(['thermos', 'blue_key', 'gold_shovel', 'blue_rose']);
    expect(mods.extraTime).toBe(18);
    expect(mods.scoreMult).toBeCloseTo(1.25);
    expect(mods.purifyBonusScore).toBe(400);
    expect(mods.purifyBonusTime).toBe(4);
    expect(mods.ticketBonusRate).toBeCloseTo(0.35);

    const baseTickets = calcExpeditionTickets(4, 9000, aggregateTalismans([]));
    const boostedTickets = calcExpeditionTickets(4, 9000, mods);
    expect(boostedTickets).toBeGreaterThan(baseTickets);
  });
});
