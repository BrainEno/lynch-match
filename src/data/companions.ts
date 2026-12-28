import { CHAR_MAP, type UniverseId } from './characters';

export interface CompanionPerk {
  universe: UniverseId;
  titleZh: string;
  titleEn: string;
  descZh: string;
  descEn: string;
  /** 开局额外咖啡 */
  extraCoffee?: number;
  /** 好咖啡回时秒数（默认 20） */
  coffeeSeconds?: number;
  /** 开局额外洗牌 */
  extraShuffles?: number;
  /** 清醒梦所需因果充能（默认 3） */
  lucidTarget?: number;
  /** 错误连接扣时（默认 1） */
  mistakePenalty?: number;
  /** 错误连接不扣清醒梦充能 */
  keepLucidOnMistake?: boolean;
  /** 错误连接不断连击 */
  keepComboOnMistake?: boolean;
  /** 连击维持窗口毫秒（默认 6000） */
  comboWindowMs?: number;
  /** 连击倍率上限（默认 8） */
  comboCap?: number;
  /** 配对得分倍率（默认 1） */
  scoreMult?: number;
  /** 触发因果连锁时额外时间回补（秒） */
  extraCausalTime?: number;
  /** 每消除 N 对自动回复 +1 提示（每局最多 +2） */
  hintEveryPairs?: number;
  /** 关卡初始限时加成比例（如 0.1 = +10%） */
  timeBonusPct?: number;
}

export const COMPANION_PERKS: Record<UniverseId, CompanionPerk> = {
  tp: {
    universe: 'tp',
    titleZh: '库珀的录音机',
    titleEn: "Cooper's Tape Recorder",
    descZh: '开局 +1 好咖啡，且每杯咖啡回时提升至 +25s',
    descEn: 'Start with +1 Coffee, and each cup restores +25s.',
    extraCoffee: 1,
    coffeeSeconds: 25,
  },
  md: {
    universe: 'md',
    titleZh: '蓝色钥匙',
    titleEn: 'The Blue Key',
    descZh: '清醒梦充能仅需 2 次因果连锁即可触发（原 3 次）',
    descEn: 'Lucid Moment triggers after just 2 Causal Chains (instead of 3).',
    lucidTarget: 2,
  },
  bv: {
    universe: 'bv',
    titleZh: '丝绒暗窥',
    titleEn: 'Velvet Peephole',
    descZh: '错误连接扣时减半（−0.5s）且不损失清醒梦充能',
    descEn: 'Mistake penalty halved (−0.5s) and Lucid charge is kept.',
    mistakePenalty: 0.5,
    keepLucidOnMistake: true,
  },
  lh: {
    universe: 'lh',
    titleZh: '逆行公路',
    titleEn: 'Reverse Highway',
    descZh: '连击保持时间延长至 8 秒（原 6 秒），更易维持高倍率',
    descEn: 'Combo window extended to 8s (instead of 6s).',
    comboWindowMs: 8000,
  },
  eh: {
    universe: 'eh',
    titleZh: '蒸汽回响',
    titleEn: 'Radiator Echo',
    descZh: '每次触发因果连锁额外回补 +1 秒',
    descEn: 'Each Causal Chain grants an extra +1s.',
    extraCausalTime: 1,
  },
  em: {
    universe: 'em',
    titleZh: '剧场掌声',
    titleEn: 'Theater Applause',
    descZh: '每消除 10 对牌自动回复 +1 次提示（每局上限 +2）',
    descEn: 'Auto-recover +1 Hint every 10 pairs cleared (max +2/level).',
    hintEveryPairs: 10,
  },
  wh: {
    universe: 'wh',
    titleZh: '蛇皮夹克',
    titleEn: 'Snakeskin Jacket',
    descZh: '配对得分 +15%，连击倍率上限提升至 ×10',
    descEn: '+15% pair score, and max Combo raised to ×10.',
    scoreMult: 1.15,
    comboCap: 10,
  },
  du: {
    universe: 'du',
    titleZh: '香料预知',
    titleEn: 'Spice Prescience',
    descZh: '开局自带 +1 次洗牌，逆境破局更从容',
    descEn: 'Start with +1 Shuffle for tricky boards.',
    extraShuffles: 1,
  },
  ie: {
    universe: 'ie',
    titleZh: '红灯走廊',
    titleEn: 'Red Lamp Corridor',
    descZh: '每关初始倒计时延长 +10%',
    descEn: '+10% starting time on every level.',
    timeBonusPct: 0.1,
  },
  ss: {
    universe: 'ss',
    titleZh: '慢车远行',
    titleEn: 'The Straight Journey',
    descZh: '初始倒计时 +10%，且错误连接不会打断连击',
    descEn: '+10% starting time, and mistakes do not break your Combo.',
    timeBonusPct: 0.1,
    keepComboOnMistake: true,
  },
};

export function getCompanionPerk(charId: string | null | undefined): CompanionPerk | null {
  if (!charId) return null;
  const ch = CHAR_MAP[charId];
  if (!ch) return null;
  return COMPANION_PERKS[ch.u] ?? null;
}
