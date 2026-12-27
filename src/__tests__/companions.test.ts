import { describe, expect, it } from 'vitest';
import { CHARACTERS, UNI, type UniverseId } from '../data/characters';
import { COMPANION_PERKS, getCompanionPerk } from '../data/companions';

describe('红房间同行者天赋系统', () => {
  it('每个林奇宇宙都定义了独立且非空的同行者天赋', () => {
    for (const u of Object.keys(UNI) as UniverseId[]) {
      const perk = COMPANION_PERKS[u];
      expect(perk).toBeDefined();
      expect(perk.titleZh.length).toBeGreaterThan(0);
      expect(perk.descZh.length).toBeGreaterThan(0);
    }
  });

  it('所有角色都能解析到对应的同行者天赋，非法/空 ID 返回 null', () => {
    for (const c of CHARACTERS) {
      const perk = getCompanionPerk(c.id);
      expect(perk).not.toBeNull();
      expect(perk?.universe).toBe(c.u);
    }
    expect(getCompanionPerk(null)).toBeNull();
    expect(getCompanionPerk(undefined)).toBeNull();
    expect(getCompanionPerk('nonexistent')).toBeNull();
  });
});
