import type { UniverseId } from './data/characters';

/**
 * 同宇宙连消共鸣（Universe Resonance）
 * 当玩家连续消除 2 对及以上来自同一作品宇宙的角色时，触发「宇宙共鸣 ×N」：
 * - 第 2 连续起逐级递增加分（+120 × N）与回时（+1s）
 * - 第 3 连续起额外提供 +1 清醒梦充能
 */

export interface ResonanceState {
  lastUniverse: UniverseId | null;
  streak: number;
}

export interface ResonanceResult {
  next: ResonanceState;
  triggered: boolean;
  universe: UniverseId;
  streak: number;
  bonusScore: number;
  bonusTime: number;
  bonusCharge: number;
}

export function emptyResonance(): ResonanceState {
  return { lastUniverse: null, streak: 0 };
}

export function stepResonance(state: ResonanceState, universe: UniverseId): ResonanceResult {
  const streak = state.lastUniverse === universe ? state.streak + 1 : 1;
  const triggered = streak >= 2;
  const bonusScore = triggered ? 120 * streak : 0;
  const bonusTime = triggered ? 1 : 0;
  const bonusCharge = streak >= 3 ? 1 : 0;

  return {
    next: { lastUniverse: universe, streak },
    triggered,
    universe,
    streak,
    bonusScore,
    bonusTime,
    bonusCharge,
  };
}
