import { describe, expect, it } from 'vitest';
import { emptyResonance, stepResonance } from '../resonance';
import {
  aggregateTalismansWithSynergies,
  applyEventChoice,
  computeActiveSynergies,
  drawIntermissionEvent,
  emptyEventBonus,
  EXPEDITION_EVENTS,
  generateExpeditionNights,
  TALISMAN_SYNERGIES,
  wouldActivateSynergy,
} from '../expedition/logic';

describe('Universe Resonance', () => {
  it('triggers from streak 2 and awards Lucid charge at streak 3+', () => {
    let s = emptyResonance();
    const r1 = stepResonance(s, 'tp');
    expect(r1.triggered).toBe(false);
    expect(r1.streak).toBe(1);
    expect(r1.bonusScore).toBe(0);

    const r2 = stepResonance(r1.next, 'tp');
    expect(r2.triggered).toBe(true);
    expect(r2.streak).toBe(2);
    expect(r2.bonusScore).toBe(240);
    expect(r2.bonusTime).toBe(1);
    expect(r2.bonusCharge).toBe(0);

    const r3 = stepResonance(r2.next, 'tp');
    expect(r3.triggered).toBe(true);
    expect(r3.streak).toBe(3);
    expect(r3.bonusScore).toBe(360);
    expect(r3.bonusCharge).toBe(1);

    // Switching universe resets streak cleanly
    const r4 = stepResonance(r3.next, 'md');
    expect(r4.triggered).toBe(false);
    expect(r4.streak).toBe(1);
    expect(r4.next.lastUniverse).toBe('md');
  });
});

describe('Expedition 2.0: Dynamic Nights, Synergies & Events', () => {
  it('generates deterministic escalating 4-night runs per seed', () => {
    const a1 = generateExpeditionNights(12345);
    const a2 = generateExpeditionNights(12345);
    expect(a1).toEqual(a2);
    expect(a1).toHaveLength(4);
    expect(a1.map((n) => n.night)).toEqual([1, 2, 3, 4]);
    expect(a1[3].level.blackout).toBeGreaterThan(0);
    expect(a1[3].level.drift).toBeGreaterThan(0);
  });

  it('defines 5 distinct 2-relic synergies and detects completion previews', () => {
    expect(TALISMAN_SYNERGIES).toHaveLength(5);
    expect(wouldActivateSynergy(['thermos'], 'cherry_pie')?.id).toBe('double_r');
    expect(wouldActivateSynergy(['thermos'], 'blue_key')).toBeNull();

    const active = computeActiveSynergies(['thermos', 'cherry_pie', 'blue_rose', 'log_whisper']);
    expect(active.map((s) => s.id)).toEqual(['double_r', 'blue_rose_file']);

    const agg = aggregateTalismansWithSynergies(['thermos', 'cherry_pie']);
    expect(agg.synergies).toHaveLength(1);
    expect(agg.mods.extraTime).toBe(18 + 12);
    expect(agg.mods.comboTimeBonus).toBe(2 + 1);
  });

  it('draws unique intermission events and applies choice effects cleanly', () => {
    expect(EXPEDITION_EVENTS).toHaveLength(6);
    const e1 = drawIntermissionEvent(42, 1, []);
    const e2 = drawIntermissionEvent(42, 2, [e1.id]);
    expect(e2.id).not.toBe(e1.id);

    const applied = applyEventChoice(emptyEventBonus(), 1000, {
      id: 'test',
      labelZh: '测试',
      labelEn: 'Test',
      outcomeZh: 'ok',
      outcomeEn: 'ok',
      effect: { flatScore: 900, bonusTimeNext: -8, scoreMultAdd: 0.18, bonusHints: 1 },
    });
    expect(applied.totalScore).toBe(1900);
    expect(applied.bonus.timeNext).toBe(-8);
    expect(applied.bonus.scoreMultAdd).toBeCloseTo(0.18);
    expect(applied.bonus.hints).toBe(1);
  });
});
