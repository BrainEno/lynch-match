import { describe, expect, it } from 'vitest';
import { CHARACTERS, CHAR_MAP } from '../data/characters';
import {
  ARCHETYPES,
  CHARACTER_PROFILES,
  countCharactersByArchetype,
  getConnectedCharacters,
} from '../data/characterProfiles';
import { CHARACTER_QUOTES } from '../data/quotes';
import { evaluateStoryTapes, STORY_TAPES } from '../data/storyTapes';
import { DOSSIER_CLUES } from '../dossier/clues';
import { buildMemoryDeck, calcMemoryPeekMs, calcMemoryStars, cardsMatch, memoryPar, nextMemoryCharge, rushSecondsFor, targetGroupsFor } from '../Memory';
import { applyMemoryResult, emptyProgress, normalizeProgress } from '../progress';
import { defaultSave, markTapeRead, normalizeSave, recordExpeditionRelic, recordExpeditionResult } from '../storage';

describe('archive-integrity: 136 角色完整百科与台词考证校验', () => {
  it('全部 136 位角色均有对应的 CHARACTER_PROFILES 与 DOSSIER_CLUES', () => {
    expect(CHARACTERS.length).toBe(136);
    for (const c of CHARACTERS) {
      const p = CHARACTER_PROFILES[c.id];
      expect(p, `Missing profile for ${c.id}`).toBeDefined();
      expect(p.actor.trim().length).toBeGreaterThan(0);
      expect(/^\d{4}$/.test(p.year)).toBe(true);
      expect(p.roleZh.trim().length).toBeGreaterThan(0);
      expect(p.roleEn.trim().length).toBeGreaterThan(0);
      expect(ARCHETYPES[p.archetype]).toBeDefined();
      expect(DOSSIER_CLUES[c.id]?.trim().length).toBeGreaterThan(0);
    }
  });

  it('所有角色关系网 connections 均指向合法角色且无自引用或重复', () => {
    for (const c of CHARACTERS) {
      const p = CHARACTER_PROFILES[c.id];
      expect(p.connections.length).toBeGreaterThanOrEqual(2);
      const unique = new Set(p.connections);
      expect(unique.size).toBe(p.connections.length);
      for (const relId of p.connections) {
        expect(relId).not.toBe(c.id);
        expect(CHAR_MAP[relId], `Invalid connection ${relId} on ${c.id}`).toBeDefined();
      }
      expect(getConnectedCharacters(c.id).length).toBe(p.connections.length);
    }
  });

  it('六大林奇原型统计总和等于 120', () => {
    const counts = countCharactersByArchetype();
    const sum = Object.values(counts).reduce((a, b) => a + b, 0);
    expect(sum).toBe(CHARACTERS.length);
  });

  it('已考证台词不少于 88 条且每条均含英文原文、中文译文与合法来源链接', () => {
    const entries = Object.entries(CHARACTER_QUOTES);
    expect(entries.length).toBeGreaterThanOrEqual(88);
    for (const [id, q] of entries) {
      expect(CHAR_MAP[id], `Orphan quote for ${id}`).toBeDefined();
      expect(q.quoteEn.trim().length).toBeGreaterThan(3);
      expect(q.quoteZh.trim().length).toBeGreaterThan(2);
      expect(q.sourceUrl.startsWith('http://') || q.sourceUrl.startsWith('https://')).toBe(true);
      expect(q.sourceLabel.trim().length).toBeGreaterThan(0);
    }
  });

  it('12 卷「失踪的磁带」均绑定合法角色且随进度正确解锁与标为已读', () => {
    expect(STORY_TAPES.length).toBe(12);
    for (const tape of STORY_TAPES) {
      expect(CHAR_MAP[tape.relatedCharId]).toBeDefined();
      expect(tape.bodyZh.length).toBeGreaterThan(0);
      expect(tape.bodyEn.length).toBeGreaterThan(0);
    }

    const fresh = defaultSave();
    expect(evaluateStoryTapes(fresh).unlockedIds.length).toBe(0);

    let progressed: ReturnType<typeof defaultSave> = { ...fresh, stars: { 1: 3, 5: 3, 10: 3, 20: 3, 50: 3 }, unlocked: 50 };
    progressed = recordExpeditionResult(progressed, { nightReached: 4, won: true, score: 12000 });
    const summary = evaluateStoryTapes(progressed);
    expect(summary.unlockedIds).toContain('tape-01');
    expect(summary.unlockedIds).toContain('tape-06');
    expect(summary.unlockedIds).toContain('tape-12');
    expect(summary.unreadIds).toContain('tape-01');

    const afterRead = markTapeRead(progressed, 'tape-01');
    expect(evaluateStoryTapes(afterRead).unreadIds).not.toContain('tape-01');
  });

  it('normalizeSave 保留 darkRoom 深色主题、readTapes 与 expeditionBest', () => {
    const base = defaultSave();
    const raw = {
      ...base,
      settings: { ...base.settings, darkRoom: true },
      readTapes: ['tape-01', 'tape-02', 'tape-01'],
      expeditionBest: { bestNight: 4, wins: 2, bestScore: 18500, runs: 5 },
    };
    const norm = normalizeSave(raw);
    expect(norm.settings.darkRoom).toBe(true);
    expect(norm.readTapes).toEqual(['tape-01', 'tape-02']);
    expect(norm.expeditionBest).toEqual({ bestNight: 4, wins: 2, bestScore: 18500, runs: 5 });
  });

  it('recordExpeditionRelic 与 recordExpeditionResult 正确维护遗物图鉴、拾取次数与历史战绩', () => {
    let s = defaultSave();
    s = recordExpeditionRelic(s, 'thermos');
    s = recordExpeditionRelic(s, 'blue_key');
    s = recordExpeditionRelic(s, 'thermos');
    s = recordExpeditionResult(s, {
      nightReached: 4,
      won: true,
      score: 14200,
      relics: ['thermos', 'blue_key'],
      date: '2026-12-28',
    });

    expect(s.expeditionBest?.relicsSeen).toEqual(['thermos', 'blue_key']);
    expect(s.expeditionBest?.relicCounts).toEqual({ thermos: 2, blue_key: 1 });
    expect(s.expeditionBest?.history).toHaveLength(1);
    expect(s.expeditionBest?.history?.[0]).toMatchObject({
      date: '2026-12-28',
      nightReached: 4,
      won: true,
      score: 14200,
      relics: ['thermos', 'blue_key'],
    });

    const roundtrip = normalizeSave(JSON.parse(JSON.stringify(s)));
    expect(roundtrip.expeditionBest?.relicsSeen).toEqual(['thermos', 'blue_key']);
    expect(roundtrip.expeditionBest?.relicCounts).toEqual({ thermos: 2, blue_key: 1 });
    expect(roundtrip.expeditionBest?.history).toHaveLength(1);
  });

  it('翻牌扩展玩法：作品羁绊保证每宇宙偶数张可解，三连重影保证每种角色严格 3 张', () => {
    const size = { cols: 4, rows: 4, pairs: 8 };
    const bondsDeck = buildMemoryDeck(size, 'bonds');
    expect(bondsDeck).toHaveLength(16);
    const byUni: Record<string, number> = {};
    for (const c of bondsDeck) {
      const u = CHAR_MAP[c.char]?.u;
      expect(u).toBeTruthy();
      byUni[u!] = (byUni[u!] ?? 0) + 1;
    }
    for (const count of Object.values(byUni)) {
      expect(count % 2).toBe(0);
    }
    // 同宇宙任意两位不同角色在 bonds 模式下可配对
    const first = bondsDeck[0];
    const partner = bondsDeck.find((c) => c.id !== first.id && CHAR_MAP[c.char]?.u === CHAR_MAP[first.char]?.u);
    expect(partner).toBeTruthy();
    expect(cardsMatch(first, partner!, 'bonds')).toBe(true);

    // 三连重影模式
    const trioGroups = targetGroupsFor(size, 'trio');
    expect(trioGroups).toBe(5); // floor(16/3) = 5
    const trioDeck = buildMemoryDeck(size, 'trio');
    expect(trioDeck).toHaveLength(15);
    const byChar: Record<string, number> = {};
    for (const c of trioDeck) byChar[c.char] = (byChar[c.char] ?? 0) + 1;
    for (const count of Object.values(byChar)) {
      expect(count).toBe(3);
    }

    // 限时黑咖啡初始秒数随牌桌规模递增
    expect(rushSecondsFor(12)).toBeGreaterThan(rushSecondsFor(6));

    // 预览时长：三连重影 > 普通模式 > 每日模式
    expect(calcMemoryPeekMs(8, 'trio', false)).toBeGreaterThan(calcMemoryPeekMs(8, 'classic', false));
    expect(calcMemoryPeekMs(8, 'classic', false)).toBeGreaterThan(calcMemoryPeekMs(8, 'unreliable', true));

    // 连对充能槽：0 -> 0, 1 -> 1, 2 -> 2, 3 -> 3(满格充能), 4 -> 1
    expect(nextMemoryCharge(0)).toEqual({ pips: 0, earned: false });
    expect(nextMemoryCharge(1)).toEqual({ pips: 1, earned: false });
    expect(nextMemoryCharge(2)).toEqual({ pips: 2, earned: false });
    expect(nextMemoryCharge(3)).toEqual({ pips: 3, earned: true });
    expect(nextMemoryCharge(4)).toEqual({ pips: 1, earned: false });
  });

  it('翻牌双评判体系：步数版按步数评星，竞速版按用时评星，双榜独立存储不串台', () => {
    const par4x4 = memoryPar(8, 'classic');
    expect(par4x4.steps3).toBe(13);
    expect(par4x4.steps2).toBe(18);
    expect(par4x4.speed3).toBe(23);
    expect(par4x4.speed2).toBe(38);
    // 三连重影给予额外竞速时间系数
    expect(memoryPar(8, 'trio').speed3).toBeGreaterThan(par4x4.speed3);

    // 同一局：步数很多（25 步）但速度飞快（15 秒）
    expect(calcMemoryStars({ scoring: 'steps', moves: 25, seconds: 15, groups: 8, variant: 'classic' })).toBe(1);
    expect(calcMemoryStars({ scoring: 'speed', moves: 25, seconds: 15, groups: 8, variant: 'classic' })).toBe(3);

    // 同一局：步数极准（10 步）但慢悠悠思考（60 秒）
    expect(calcMemoryStars({ scoring: 'steps', moves: 10, seconds: 60, groups: 8, variant: 'classic' })).toBe(3);
    expect(calcMemoryStars({ scoring: 'speed', moves: 10, seconds: 60, groups: 8, variant: 'classic' })).toBe(1);

    // 独立双榜记录：步数榜优胜比较 moves，竞速榜优胜比较 seconds，互不覆盖
    let p = emptyProgress();
    p = applyMemoryResult(p, { size: '4x4', won: true, moves: 12, seconds: 50, stars: 3, scoring: 'steps' });
    p = applyMemoryResult(p, { size: '4x4', won: true, moves: 22, seconds: 18, stars: 3, scoring: 'speed' });
    p = applyMemoryResult(p, { size: '4x4', won: true, moves: 24, seconds: 14, stars: 3, scoring: 'speed' });
    expect(p.memory.best['4x4']).toEqual({ moves: 12, seconds: 50, stars: 3 });
    expect(p.memory.speedBest?.['4x4']).toEqual({ moves: 24, seconds: 14, stars: 3 });

    // normalizeProgress 完整保留 speedBest
    const restored = normalizeProgress(JSON.parse(JSON.stringify(p)));
    expect(restored.memory.best['4x4']).toEqual({ moves: 12, seconds: 50, stars: 3 });
    expect(restored.memory.speedBest?.['4x4']).toEqual({ moves: 24, seconds: 14, stars: 3 });
  });
});
