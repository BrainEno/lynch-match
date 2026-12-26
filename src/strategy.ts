/**
 * 核心玩法策略系统（V1 Strategic Overhaul）：
 * 1. 梦境契约（Dream Pacts）：开局可选风险/收益规则，换取分数与梦境票倍率。
 * 2. 因果连锁（Causal Chain）与清醒梦时刻（Lucid Moment）：
 *    识别因上一步清障/重力/揭幕而「新打通」的通路；连续触发 3 次进入 6 秒时间静止 + 3 拐弯破局。
 * 3. 既视感预览（Déjà Vu Preview）：选中一张牌时即时标出即将揭开的红幕与即将滑落的牌。
 * 4. 里程碑 Boss 规则（第 10 / 20 / 30 / 40 / 50 关）：红幕封印与分身伪装。
 *
 * 全部为纯函数，便于单测与回放校验。
 */
import type { Gravity, Level } from './levels';
import type { Bank, Grid, Pt, Run, Tile } from './game';
import { EMPTY_BANK, allMoves, applyGravity, buildGrid, countTiles, levelTime, reveal } from './game';

/* ============================== 1. 梦境契约 ============================== */
export type PactId = 'noHint' | 'noShuffle' | 'timeRift' | 'silent' | 'reverseGravity';

export interface PactDef {
  id: PactId;
  zh: string;
  en: string;
  descZh: string;
  descEn: string;
  scoreMult: number;
  ticketBonus: number;
  /** 仅在有重力的关卡才显示 */
  needsGravity?: boolean;
}

export const PACT_DEFS: PactDef[] = [
  {
    id: 'noHint',
    zh: '无人指引',
    en: 'No Guidance',
    descZh: '禁用提示道具',
    descEn: 'Hints disabled',
    scoreMult: 1.35,
    ticketBonus: 0.25,
  },
  {
    id: 'noShuffle',
    zh: '不可回头',
    en: 'No Turning Back',
    descZh: '禁用手动洗牌',
    descEn: 'Manual shuffle disabled',
    scoreMult: 1.35,
    ticketBonus: 0.25,
  },
  {
    id: 'timeRift',
    zh: '时间裂缝',
    en: 'Time Rift',
    descZh: '初始时间 −20%，因果回补翻倍',
    descEn: '−20% time, 2× causal time bonus',
    scoreMult: 1.3,
    ticketBonus: 0.2,
  },
  {
    id: 'silent',
    zh: '静默俱乐部',
    en: 'Silencio',
    descZh: '隐藏角色名称提示',
    descEn: 'Character names hidden',
    scoreMult: 1.25,
    ticketBonus: 0.15,
  },
  {
    id: 'reverseGravity',
    zh: '逆向梦境',
    en: 'Inverted Dream',
    descZh: '本关重力方向反转',
    descEn: 'Gravity direction inverted',
    scoreMult: 1.35,
    ticketBonus: 0.25,
    needsGravity: true,
  },
];

const VALID_PACT_IDS = new Set<string>(PACT_DEFS.map((p) => p.id));

export function availablePacts(level: Level): PactDef[] {
  return PACT_DEFS.filter((p) => !p.needsGravity || level.gravity !== 'none');
}

export function invertGravity(g: Gravity): Gravity {
  switch (g) {
    case 'down':
      return 'up';
    case 'up':
      return 'down';
    case 'left':
      return 'right';
    case 'right':
      return 'left';
    case 'centerH':
      return 'centerV';
    case 'centerV':
      return 'centerH';
    case 'none':
    default:
      return 'none';
  }
}

export function effectiveGravity(gravity: Gravity, pacts?: PactId[]): Gravity {
  if (!pacts || !pacts.includes('reverseGravity')) return gravity;
  return invertGravity(gravity);
}

/** 分数倍率（叠加相乘，保留 2 位小数） */
export function pactScoreMultiplier(pacts?: PactId[]): number {
  if (!pacts || pacts.length === 0) return 1;
  let mult = 1;
  const seen = new Set<PactId>();
  for (const id of pacts) {
    if (seen.has(id)) continue;
    seen.add(id);
    const def = PACT_DEFS.find((p) => p.id === id);
    if (def) mult *= def.scoreMult;
  }
  return Math.round(mult * 100) / 100;
}

/** 梦境票倍率（1 + 各项加成之和） */
export function pactTicketMultiplier(pacts?: PactId[]): number {
  if (!pacts || pacts.length === 0) return 1;
  let bonus = 0;
  const seen = new Set<PactId>();
  for (const id of pacts) {
    if (seen.has(id)) continue;
    seen.add(id);
    const def = PACT_DEFS.find((p) => p.id === id);
    if (def) bonus += def.ticketBonus;
  }
  return Math.round((1 + bonus) * 100) / 100;
}

export function sanitizePacts(raw: unknown, level?: Level): PactId[] {
  if (!Array.isArray(raw)) return [];
  const out: PactId[] = [];
  for (const x of raw) {
    if (typeof x !== 'string' || !VALID_PACT_IDS.has(x)) continue;
    const id = x as PactId;
    if (id === 'reverseGravity' && level && level.gravity === 'none') continue;
    if (!out.includes(id)) out.push(id);
  }
  return out;
}

/* ============================== 2. 因果连锁 & 清醒梦 ============================== */
export const LUCID_CHARGE_TARGET = 3;
export const LUCID_DURATION_SEC = 6;
export const CAUSAL_TIME_BONUS = 1.5;

export function pairKey(idA: number, idB: number): string {
  return idA < idB ? `${idA}:${idB}` : `${idB}:${idA}`;
}

/** 当前棋盘所有可连通配对的稳定键集合（基于 tile.id，不受重力位移影响） */
export function movePairKeys(grid: Grid, maxTurns = 2): Set<string> {
  const keys = new Set<string>();
  for (const [a, b] of allMoves(grid, maxTurns)) {
    const ta = grid[a[0]][a[1]];
    const tb = grid[b[0]][b[1]];
    if (ta && tb) keys.add(pairKey(ta.id, tb.id));
  }
  return keys;
}

/**
 * 计算因本步消除（清障 / 重力 / 红幕揭开）刚刚新打通的配对键列表。
 * 玩家紧接着消除其中任意一对，即构成「因果连锁」。
 */
export function computeCausalUnlocked(prevMoveKeys: Set<string>, nextGrid: Grid): string[] {
  const nextKeys = movePairKeys(nextGrid, 2);
  const unlocked: string[] = [];
  for (const k of nextKeys) {
    if (!prevMoveKeys.has(k)) unlocked.push(k);
  }
  return unlocked;
}

/* ============================== 3. 既视感预览（Déjà Vu） ============================== */
export interface DejaVuImpact {
  /** 移除选中牌后，会立刻揭开红幕的牌 id */
  revealIds: number[];
  /** 移除选中牌后，会因重力而发生位移的牌 id */
  shiftIds: number[];
}

/**
 * 预测移除 pos 处的单张牌对棋盘造成的即时因果变化：
 * - 相邻的红幕牌会立刻揭开
 * - 若关卡有重力，模拟移除该牌并应用重力后，坐标发生变化的牌都会高亮提示
 */
export function previewTileImpact(grid: Grid, pos: Pt, gravity: Gravity): DejaVuImpact {
  const target = grid[pos[0]]?.[pos[1]];
  if (!target || target.wall || target.veil) return { revealIds: [], shiftIds: [] };

  const afterRemove = grid.map((row) => row.slice());
  afterRemove[pos[0]][pos[1]] = null;

  const afterGrav = applyGravity(afterRemove, gravity);
  const afterRev = reveal(afterGrav);

  const origPos = new Map<number, [number, number]>();
  const origVeil = new Set<number>();
  grid.forEach((row, r) =>
    row.forEach((c, cc) => {
      if (c && !c.wall) {
        origPos.set(c.id, [r, cc]);
        if (c.veil) origVeil.add(c.id);
      }
    }),
  );

  const revealIds: number[] = [];
  const shiftIds: number[] = [];
  afterRev.forEach((row, r) =>
    row.forEach((c, cc) => {
      if (!c || c.wall) return;
      if (origVeil.has(c.id) && !c.veil) revealIds.push(c.id);
      const old = origPos.get(c.id);
      if (old && (old[0] !== r || old[1] !== cc)) shiftIds.push(c.id);
    }),
  );

  return { revealIds, shiftIds };
}

/* ============================== 4. 里程碑 Boss 规则 ============================== */
export type BossKind = 'seal' | 'mask' | 'both';

export interface BossConfig {
  kind: BossKind;
  titleZh: string;
  titleEn: string;
  descZh: string;
  descEn: string;
  /** 红幕封印对数（仅 seal / both） */
  sealPairs: number;
  /** 分身伪装触发间隔秒数（仅 mask / both） */
  maskInterval: number;
  /** 分身伪装持续秒数 */
  maskDuration: number;
}

export const BOSS_LEVELS: Record<number, BossConfig> = {
  10: {
    kind: 'seal',
    titleZh: '红幕封印',
    titleEn: 'Red Curtain Seal',
    descZh: '2 对关键证人被红幕封印，需 3 连击、因果连锁或清醒梦才能解封。',
    descEn: '2 Key Witness pairs are sealed: break them with Combo ×3+, Causal Chain, or Lucid Moment.',
    sealPairs: 2,
    maskInterval: 0,
    maskDuration: 0,
  },
  20: {
    kind: 'mask',
    titleZh: '分身伪装',
    titleEn: 'Doppelgänger Mask',
    descZh: '每隔 14 秒有 2 张牌短暂戴上红房间面具，凭记忆仍可直接配对。',
    descEn: 'Every 14s, 2 tiles briefly wear a Red Room mask—match them from memory.',
    sealPairs: 0,
    maskInterval: 14,
    maskDuration: 4.5,
  },
  30: {
    kind: 'seal',
    titleZh: '三重红幕封印',
    titleEn: 'Triple Curtain Seal',
    descZh: '3 对关键证人被红幕封印，需 3 连击、因果连锁或清醒梦才能解封。',
    descEn: '3 Key Witness pairs are sealed: break them with Combo ×3+, Causal Chain, or Lucid Moment.',
    sealPairs: 3,
    maskInterval: 0,
    maskDuration: 0,
  },
  40: {
    kind: 'mask',
    titleZh: '深层分身伪装',
    titleEn: 'Deep Doppelgänger',
    descZh: '每隔 11 秒有 2 张牌戴上红房间面具，考验对棋盘的短时记忆。',
    descEn: 'Every 11s, 2 tiles wear a Red Room mask—rely on your board memory.',
    sealPairs: 0,
    maskInterval: 11,
    maskDuration: 4.5,
  },
  50: {
    kind: 'both',
    titleZh: '黑屋终审',
    titleEn: 'Black Lodge Finale',
    descZh: '3 对红幕封印 + 周期性分身伪装同时生效。',
    descEn: '3 Sealed pairs + periodic Doppelgänger Mask active simultaneously.',
    sealPairs: 3,
    maskInterval: 12,
    maskDuration: 4.5,
  },
};

export function getBossConfig(levelId: number): BossConfig | null {
  return BOSS_LEVELS[levelId] ?? null;
}

/**
 * 为 Boss 关挑选若干对角色加上「红幕封印」。
 * 尽量避开开局就已经能连的牌，确保玩家有足够普通对子起手叠连击/因果。
 */
export function applyBossSeals(grid: Grid, sealPairs: number): Grid {
  if (sealPairs <= 0) return grid;
  const openKeys = movePairKeys(grid, 2);
  const byType = new Map<string, Tile[]>();
  grid.forEach((row) =>
    row.forEach((c) => {
      if (c && !c.wall) {
        const arr = byType.get(c.t) ?? [];
        arr.push(c);
        byType.set(c.t, arr);
      }
    }),
  );

  const candidates: [number, number][] = [];
  const fallback: [number, number][] = [];
  for (const list of byType.values()) {
    for (let i = 0; i + 1 < list.length; i += 2) {
      const a = list[i];
      const b = list[i + 1];
      const k = pairKey(a.id, b.id);
      if (!openKeys.has(k)) candidates.push([a.id, b.id]);
      else fallback.push([a.id, b.id]);
    }
  }
  const chosen = [...candidates, ...fallback].slice(0, sealPairs);
  if (chosen.length === 0) return grid;
  const sealedIds = new Set<number>(chosen.flat());
  return grid.map((row) =>
    row.map((c) => (c && sealedIds.has(c.id) ? { ...c, sealed: true } : c)),
  );
}

/** 当前状态下玩家是否具备解封红幕封印的资格 */
export function canBreakSeal(opts: { combo: number; causalChain: number; lucidLeft: number; isCausalPair: boolean }): boolean {
  return opts.combo >= 2 || opts.causalChain >= 1 || opts.lucidLeft > 0 || opts.isCausalPair;
}

/** 检查棋盘上是否还有非封印的合法走法（防死锁：若全是封印或无普通走法，立即瓦解所有封印） */
export function hasUnsealedMove(grid: Grid, maxTurns = 2): boolean {
  for (const [a, b] of allMoves(grid, maxTurns)) {
    const ta = grid[a[0]][a[1]];
    const tb = grid[b[0]][b[1]];
    if (ta && tb && !ta.sealed && !tb.sealed) return true;
  }
  return false;
}

export function hasAnySealed(grid: Grid): boolean {
  return grid.some((row) => row.some((c) => !!c?.sealed));
}

export function shatterAllSeals(grid: Grid): Grid {
  if (!hasAnySealed(grid)) return grid;
  return grid.map((row) => row.map((c) => (c?.sealed ? { ...c, sealed: false } : c)));
}

/**
 * 基于梦境契约与 Boss 规则构造一局新的 Run：
 * - 若勾选「逆向梦境」，使用反转后的重力重新构造保证可解的棋盘
 * - 若勾选「时间裂缝」，初始时间 −20%
 * - 若勾选「无人指引 / 不可回头」，对应道具归零
 * - 若为里程碑 Boss 关（10/20/30/40/50），自动施加红幕封印（若有）
 */
export function createStrategicRun(
  level: Level,
  bank: Bank = EMPTY_BANK,
  pacts: PactId[] = [],
  dailyGrid?: Grid,
  isDaily = false,
): Run {
  const cleanPacts = isDaily ? [] : sanitizePacts(pacts, level);
  const grav = effectiveGravity(level.gravity, cleanPacts);
  let g = dailyGrid ? dailyGrid.map((row) => row.map((c) => (c ? { ...c } : null))) : buildGrid(level, Math.random, grav);
  const boss = isDaily ? null : getBossConfig(level.id);
  if (boss && boss.sealPairs > 0) {
    g = applyBossSeals(g, boss.sealPairs);
  }
  const baseTime = levelTime(level);
  const total = cleanPacts.includes('timeRift') ? Math.max(15, Math.round(baseTime * 0.8)) : baseTime;
  return {
    levelId: level.id,
    grid: g,
    timeLeft: total,
    totalTime: total,
    score: 0,
    combo: 0,
    maxCombo: 0,
    hints: cleanPacts.includes('noHint') ? 0 : level.hints + bank.hints,
    shuffles: cleanPacts.includes('noShuffle') ? 0 : level.shuffles + bank.shuffles,
    coffee: level.coffee + bank.coffee,
    pairsDone: 0,
    pairsTotal: countTiles(g) / 2,
    mistakes: 0,
    found: [],
    carried: { ...bank },
    pacts: cleanPacts,
    causalChain: 0,
    maxCausal: 0,
    lucidCharge: 0,
    lucidLeft: 0,
    causalUnlocked: [],
  };
}

