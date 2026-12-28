import { describe, expect, it } from 'vitest';
import { CHARACTERS } from '../data/characters';
import { CHAR_LINE_EN, charLine, charWork, WORK_TITLE_EN } from '../data/lines.en';
import { DOSSIER_CLUES_EN } from '../dossier/clues.en';
import { buildRound, workTitles } from '../dossier/logic';
import { seededRand } from '../rng';

const HAS_CJK = /[\u4e00-\u9fff]/;

describe('bilingual character lines & dossier clues', () => {
  it('covers every character with non-empty English line and dossier clue', () => {
    for (const c of CHARACTERS) {
      expect(CHAR_LINE_EN[c.id], `missing CHAR_LINE_EN for ${c.id}`).toBeTruthy();
      expect(DOSSIER_CLUES_EN[c.id], `missing DOSSIER_CLUES_EN for ${c.id}`).toBeTruthy();
      expect(HAS_CJK.test(charLine(c, 'en')), `CJK left in English line for ${c.id}`).toBe(false);
      expect(HAS_CJK.test(DOSSIER_CLUES_EN[c.id]), `CJK left in English clue for ${c.id}`).toBe(false);
    }
  });

  it('translates every work title token used in CHARACTERS', () => {
    const tokens = new Set(CHARACTERS.flatMap((c) => workTitles(c)));
    for (const t of tokens) {
      expect(WORK_TITLE_EN[t], `missing WORK_TITLE_EN for ${t}`).toBeTruthy();
    }
    for (const c of CHARACTERS) {
      expect(HAS_CJK.test(charWork(c, 'en')), `CJK left in English work for ${c.id}`).toBe(false);
    }
  });

  it('buildRound(..., "en") emits English prompts and hints with no Chinese characters', () => {
    const rand = seededRand(42);
    const used = new Set<string>();
    for (let i = 0; i < 40; i++) {
      const r = buildRound(rand, used, 'en');
      expect(r).not.toBeNull();
      expect(HAS_CJK.test(r!.prompt), `CJK in prompt: ${r!.prompt}`).toBe(false);
      expect(HAS_CJK.test(r!.hint), `CJK in hint: ${r!.hint}`).toBe(false);
    }
  });
});
