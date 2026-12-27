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
import { defaultSave, markTapeRead, normalizeSave, recordExpeditionResult } from '../storage';

describe('archive-integrity: 120 角色完整百科与台词考证校验', () => {
  it('全部 120 位角色均有对应的 CHARACTER_PROFILES 与 DOSSIER_CLUES', () => {
    expect(CHARACTERS.length).toBe(120);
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
});
