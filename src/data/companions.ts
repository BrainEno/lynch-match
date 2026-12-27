import { CHAR_MAP, type UniverseId } from './characters';

export interface CompanionPerk {
  universe: UniverseId;
  titleZh: string;
  descZh: string;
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
    descZh: '开局 +1 好咖啡，且每杯咖啡回时提升至 +25s',
    extraCoffee: 1,
    coffeeSeconds: 25,
  },
  md: {
    universe: 'md',
    titleZh: '蓝色钥匙',
    descZh: '清醒梦充能仅需 2 次因果连锁即可触发（原 3 次）',
    lucidTarget: 2,
  },
  bv: {
    universe: 'bv',
    titleZh: '丝绒暗窥',
    descZh: '错误连接扣时减半（−0.5s）且不损失清醒梦充能',
    mistakePenalty: 0.5,
    keepLucidOnMistake: true,
  },
  lh: {
    universe: 'lh',
    titleZh: '逆行公路',
    descZh: '连击保持时间延长至 8 秒（原 6 秒），更易维持高倍率',
    comboWindowMs: 8000,
  },
  eh: {
    universe: 'eh',
    titleZh: '蒸汽回响',
    descZh: '每次触发因果连锁额外回补 +1 秒',
    extraCausalTime: 1,
  },
  em: {
    universe: 'em',
    titleZh: '剧场掌声',
    descZh: '每消除 10 对牌自动回复 +1 次提示（每局上限 +2）',
    hintEveryPairs: 10,
  },
  wh: {
    universe: 'wh',
    titleZh: '蛇皮夹克',
    descZh: '配对得分 +15%，连击倍率上限提升至 ×10',
    scoreMult: 1.15,
    comboCap: 10,
  },
  du: {
    universe: 'du',
    titleZh: '香料预知',
    descZh: '开局自带 +1 次洗牌，逆境破局更从容',
    extraShuffles: 1,
  },
  ie: {
    universe: 'ie',
    titleZh: '红灯走廊',
    descZh: '每关初始倒计时延长 +10%',
    timeBonusPct: 0.1,
  },
  ss: {
    universe: 'ss',
    titleZh: '慢车远行',
    descZh: '初始倒计时 +10%，且错误连接不会打断连击',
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
