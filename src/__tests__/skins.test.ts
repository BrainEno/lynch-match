import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { CHAR_MAP } from '../data/characters';
import {
  CHARACTER_SKINS,
  MAX_SHOWCASE_SKINS,
  PLANNED_SKINS,
  SKIN_MAP,
  SKIN_TIERS,
  getEquippedSkin,
  getHighestSkinTier,
  getSkinsForChar,
  skinTierLabel,
} from '../data/skins';
import { getCharacterTier } from '../data/tiers';
import { defaultSave, equipSkin, normalizeSave, toggleShowcaseSkin, unlockSkin } from '../storage';

describe('rare character skins', () => {
  it('defines valid iconic character skins with unique IDs and existing WebP assets', () => {
    expect(CHARACTER_SKINS.length).toBeGreaterThanOrEqual(16);
    const seenIds = new Set<string>();
    const publicDir = path.resolve(process.cwd(), 'public');

    for (const skin of CHARACTER_SKINS) {
      expect(seenIds.has(skin.id)).toBe(false);
      seenIds.add(skin.id);
      expect(SKIN_MAP[skin.id]).toBe(skin);
      expect(SKIN_TIERS[skin.tier]).toBeDefined();
      expect(skinTierLabel(skin.tier, 'en')).not.toMatch(/[\u4e00-\u9fff]/);
      expect(CHAR_MAP[skin.charId]).toBeDefined();
      expect(getCharacterTier(skin.charId)).toBe('iconic');
      expect(skin.cost).toBeGreaterThan(0);

      const filePath = path.join(publicDir, skin.image);
      expect(fs.existsSync(filePath)).toBe(true);
      expect(fs.statSync(filePath).size).toBeGreaterThan(1000);
    }
  });

  it('unlocks, auto-equips, switches, and unequips skins cleanly', () => {
    let save = { ...defaultSave(), credits: 500 };
    const cooperSkins = getSkinsForChar('cooper');
    expect(cooperSkins.length).toBeGreaterThanOrEqual(2);

    // Insufficient credits should no-op
    const broke = unlockSkin({ ...defaultSave(), credits: 10 }, 'cooper_25yr');
    expect(broke.unlockedSkins).toEqual([]);
    expect(broke.equippedSkins).toEqual({});

    // Unlock deducts credits and equips immediately
    save = unlockSkin(save, 'cooper_25yr');
    expect(save.credits).toBe(500 - SKIN_MAP.cooper_25yr.cost);
    expect(save.unlockedSkins).toContain('cooper_25yr');
    expect(getEquippedSkin('cooper', save.equippedSkins)?.id).toBe('cooper_25yr');

    // Idempotent unlock does not double-charge
    const again = unlockSkin(save, 'cooper_25yr');
    expect(again.credits).toBe(save.credits);

    // Cannot equip an unowned skin
    const badEquip = equipSkin(save, 'cooper', 'cooper_coffee');
    expect(badEquip.equippedSkins.cooper).toBe('cooper_25yr');

    // Unequip restores original portrait
    save = equipSkin(save, 'cooper', null);
    expect(getEquippedSkin('cooper', save.equippedSkins)).toBeUndefined();

    // Re-equip owned skin works
    save = equipSkin(save, 'cooper', 'cooper_25yr');
    expect(getEquippedSkin('cooper', save.equippedSkins)?.id).toBe('cooper_25yr');
  });

  it('sanitizes invalid or unowned skins during normalizeSave', () => {
    const cleaned = normalizeSave({
      unlockedSkins: ['cooper_25yr', 'nonexistent_skin', 123],
      equippedSkins: {
        cooper: 'cooper_25yr',
        laura: 'laura_25yr', // not unlocked -> must be stripped
        audrey: 'cooper_25yr', // wrong charId -> must be stripped
      },
      showcaseSkins: ['cooper_25yr', 'cooper_25yr', 'laura_25yr', 'bad_id'],
    });
    expect(cleaned.unlockedSkins).toEqual(['cooper_25yr']);
    expect(cleaned.equippedSkins).toEqual({ cooper: 'cooper_25yr' });
    expect(cleaned.showcaseSkins).toEqual(['cooper_25yr']);
  });

  it('supports 3-tier classification, Batch 2 skins including mfap Evolution of the Arm, and showcase pin limit', () => {
    expect(getHighestSkinTier('cooper')).toBe('prestige');
    expect(getHighestSkinTier('audrey')).toBe('classic');
    expect(getHighestSkinTier('gordon')).toBe('collector');
    expect(getHighestSkinTier('mfap')).toBe('prestige');

    const mfapSkin = SKIN_MAP.mfap_evolution;
    expect(mfapSkin).toBeDefined();
    expect(mfapSkin.charId).toBe('mfap');
    expect(mfapSkin.tier).toBe('prestige');
    expect(mfapSkin.name).toContain('进化之树');
    expect(mfapSkin.en).toContain('Evolution of the Arm');

    for (const ps of PLANNED_SKINS) {
      expect(CHAR_MAP[ps.charId]).toBeDefined();
      expect(getCharacterTier(ps.charId)).toBe('iconic');
      expect(SKIN_TIERS[ps.tier]).toBeDefined();
    }

    let save = {
      ...defaultSave(),
      credits: 2000,
    };
    const ids = ['cooper_coffee', 'cooper_25yr', 'laura_25yr', 'audrey_dance', 'gordon_25yr'];
    for (const id of ids) {
      save = unlockSkin(save, id);
    }
    // Cannot pin unowned skin
    expect(toggleShowcaseSkin(save, 'henry_radiator').showcaseSkins).toEqual([]);
    // Pin up to MAX_SHOWCASE_SKINS (4)
    for (const id of ids.slice(0, MAX_SHOWCASE_SKINS)) {
      save = toggleShowcaseSkin(save, id);
    }
    expect(save.showcaseSkins.length).toBe(MAX_SHOWCASE_SKINS);
    // 5th pin is rejected when full
    expect(toggleShowcaseSkin(save, ids[4]).showcaseSkins.length).toBe(MAX_SHOWCASE_SKINS);
    // Unpinning frees a slot
    save = toggleShowcaseSkin(save, ids[0]);
    expect(save.showcaseSkins).not.toContain(ids[0]);
    save = toggleShowcaseSkin(save, ids[4]);
    expect(save.showcaseSkins).toContain(ids[4]);
    expect(save.showcaseSkins.length).toBe(MAX_SHOWCASE_SKINS);
  });
});
