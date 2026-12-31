import type { Pt } from '../game';
import type { Level } from '../levels';
import {
  calcPortraitFillGeo,
  calcSizedBoardGeo,
  FIT_MAX,
  projectPathPoint,
  shouldTransposeBoard,
  type BoardGeo,
  type BoardOrientationPref,
} from '../boardLayout';

/**
 * 新玩法模式：「红房间四夜远征」（Red Room 4-Night Expedition）
 * 肉鸽（Roguelike）四夜连战：
 * - 每一夜都有递增的棋盘尺寸、林奇宇宙机制（重力 / 红幕 / 腐化 / 停电 / 换位）
 * - 每通过一夜，从随机抽取的 3 件林奇遗物（护符）中三选一，构筑你的专属流派
 * - 全程可确定性种子复现，便于测试与每日/自由远征
 */

export type TalismanId =
  | 'thermos'
  | 'owl_ring'
  | 'blue_key'
  | 'cherry_pie'
  | 'gold_shovel'
  | 'locket'
  | 'log_whisper'
  | 'velvet_ribbon'
  | 'blue_rose'
  | 'silencio_disc';

export interface Talisman {
  id: TalismanId;
  mark: string;
  titleZh: string;
  titleEn: string;
  flavorZh: string;
  flavorEn: string;
  effectZh: string;
  effectEn: string;
  /** 开局附加秒数 */
  extraTime?: number;
  /** 每夜附加提示次数 */
  extraHints?: number;
  /** 每夜附加洗牌次数 */
  extraShuffles?: number;
  /** 每夜附加咖啡次数 */
  extraCoffee?: number;
  /** 每次消除附加基础分 */
  matchBonusScore?: number;
  /** 分数倍率加成（例如 0.25 表示 +25%） */
  scoreMultBonus?: number;
  /** 3 连击以上额外回时秒数 */
  comboTimeBonus?: number;
  /** 腐化净化额外加分 */
  purifyBonusScore?: number;
  /** 腐化净化额外回时秒数 */
  purifyBonusTime?: number;
  /** 腐化倒计时窗口延长秒数 */
  corruptWindowBonus?: number;
  /** 每夜免疫前 N 次失误（不扣时不断连击） */
  mistakeShield?: number;
  /** 结算梦境票加成倍率（例如 0.35 表示 +35%） */
  ticketBonusRate?: number;
}

export const TALISMANS: Talisman[] = [
  {
    id: 'thermos',
    mark: '☕',
    titleZh: '黑咖啡保温壶',
    titleEn: 'Black Coffee Thermos',
    flavorZh: '像无月之夜一样黑，滚烫得足以撑过整夜。',
    flavorEn: 'Black as midnight on a moonless night.',
    effectZh: '每夜初始时间 +18 秒',
    effectEn: '+18s starting time every night',
    extraTime: 18,
  },
  {
    id: 'owl_ring',
    mark: '◎',
    titleZh: '猫头鹰洞戒指',
    titleEn: 'Owl Cave Ring',
    flavorZh: '绿玉戒面刻着猫头鹰洞穴的符号，能替你拨开死局。',
    flavorEn: 'Jade ring bearing the Owl Cave symbol.',
    effectZh: '每夜额外获得 +1 提示、+1 洗牌',
    effectEn: '+1 Hint and +1 Shuffle each night',
    extraHints: 1,
    extraShuffles: 1,
  },
  {
    id: 'blue_key',
    mark: '⚷',
    titleZh: '蓝色钥匙',
    titleEn: 'The Blue Key',
    flavorZh: '打开穆赫兰道尽头那只蓝色方盒的钥匙。',
    flavorEn: 'Unlocks the blue box at the end of Mulholland Drive.',
    effectZh: '所有消除得分 +25%',
    effectEn: '+25% score on all matches',
    scoreMultBonus: 0.25,
  },
  {
    id: 'cherry_pie',
    mark: '◔',
    titleZh: '双 R 樱桃派',
    titleEn: 'Double R Cherry Pie',
    flavorZh: '诺玛刚出炉的招牌樱桃派，连续节奏越稳越香。',
    flavorEn: 'Fresh from Norma’s oven at the Double R Diner.',
    effectZh: '连击 ≥ 3 时，每次消除额外回时 +2 秒',
    effectEn: '+2s bonus time on every 3+ combo match',
    comboTimeBonus: 2,
  },
  {
    id: 'gold_shovel',
    mark: '⛏',
    titleZh: '双层镀金铲子',
    titleEn: 'Two-Coat Gold Shovel',
    flavorZh: '雅各比医生的广播圣物：亲手把自己从泥潭里铲出来。',
    flavorEn: 'Dr. Amp’s guaranteed two-coat gold shovel.',
    effectZh: '净化红幕腐化牌额外 +400 分并 +4 秒',
    effectEn: 'Purifying corrupted tiles grants +400 pts & +4s',
    purifyBonusScore: 400,
    purifyBonusTime: 4,
  },
  {
    id: 'locket',
    mark: '♥',
    titleZh: '劳拉的吊坠盒',
    titleEn: 'Laura’s Heart Locket',
    flavorZh: '裂成两半的金色心形吊坠，挡住一次致命失误。',
    flavorEn: 'A divided golden heart that absorbs a mistake.',
    effectZh: '每夜免疫首次配对失误（不断连击、不扣时）',
    effectEn: 'First mistake each night keeps combo & time',
    mistakeShield: 1,
  },
  {
    id: 'log_whisper',
    mark: '❖',
    titleZh: '圆木低语',
    titleEn: 'Log Whisper',
    flavorZh: '「我的圆木今晚有话要告诉你。」',
    flavorEn: '“My log has a message for you tonight.”',
    effectZh: '每夜额外获得 +2 提示',
    effectEn: '+2 extra Hints every night',
    extraHints: 2,
  },
  {
    id: 'velvet_ribbon',
    mark: '〰',
    titleZh: '红幕绸带',
    titleEn: 'Red Curtain Ribbon',
    flavorZh: '从黑屋帷幔撕下的一缕深红天鹅绒，拖慢腐化蔓延。',
    flavorEn: 'A crimson ribbon that slows Black Lodge corruption.',
    effectZh: '红幕腐化救援窗口延长 +5 秒，并每夜 +10 秒',
    effectEn: '+5s corruption rescue window & +10s base time',
    corruptWindowBonus: 5,
    extraTime: 10,
  },
  {
    id: 'blue_rose',
    mark: '✦',
    titleZh: '蓝玫瑰别针',
    titleEn: 'Blue Rose Lapel Pin',
    flavorZh: '只有最机密的蓝玫瑰专案组探员才认得这枚徽章。',
    flavorEn: 'Insignia of the classified Blue Rose Task Force.',
    effectZh: '远征结算梦境票奖励 +35%，且每次消除 +80 分',
    effectEn: '+35% Dream Tickets at run end & +80 pts/match',
    ticketBonusRate: 0.35,
    matchBonusScore: 80,
  },
  {
    id: 'silencio_disc',
    mark: '◉',
    titleZh: '沉默俱乐部唱片',
    titleEn: 'Club Silencio Record',
    flavorZh: '没有乐队，但唱片转动时时间会为你停顿片刻。',
    flavorEn: 'No hay banda—yet the vinyl holds time still.',
    effectZh: '每夜额外 +1 咖啡（冰冻时间），每次消除 +120 分',
    effectEn: '+1 Coffee each night & +120 pts per match',
    extraCoffee: 1,
    matchBonusScore: 120,
  },
];

export const TALISMAN_MAP: Record<TalismanId, Talisman> = Object.fromEntries(
  TALISMANS.map((t) => [t.id, t]),
) as Record<TalismanId, Talisman>;

export interface ExpeditionNight {
  night: 1 | 2 | 3 | 4;
  titleZh: string;
  titleEn: string;
  subtitleZh: string;
  subtitleEn: string;
  level: Level;
}

export const EXPEDITION_NIGHTS: ExpeditionNight[] = [
  {
    night: 1,
    titleZh: '第一夜 · 松林外围',
    titleEn: 'Night I · Outer Pines',
    subtitleZh: '紧凑侦察：常规棋盘，建立连击节奏。',
    subtitleEn: 'Tight warm-up board—build your combo tempo early.',
    level: {
      id: 901,
      zh: '第一夜 · 松林外围',
      en: 'Night I · Outer Pines',
      blurb: '常规布局但节奏更紧，快速清理并进入首次遗物三选一。',
      cols: 6,
      rows: 4,
      types: 7,
      pool: ['tp', 'bv'],
      theme: 'tp',
      spp: 4.4,
      gravity: 'none',
      shape: 'rect',
      walls: false,
      veil: false,
      drift: 0,
      blackout: 0,
      corrupt: 0,
      hints: 2,
      shuffles: 2,
      coffee: 1,
    },
  },
  {
    night: 2,
    titleZh: '第二夜 · 双 R 午夜',
    titleEn: 'Night II · Double R Midnight',
    subtitleZh: '重力向下 + 高压红幕腐化：限时救下红边牌可获加分与回时。',
    subtitleEn: 'Downward gravity + faster Red Curtain corruption rescues.',
    level: {
      id: 902,
      zh: '第二夜 · 双 R 午夜',
      en: 'Night II · Double R Midnight',
      blurb: '重力下落与更急促的腐化侵蚀同时出现。',
      cols: 8,
      rows: 5,
      types: 11,
      pool: ['tp', 'md', 'wh'],
      theme: 'md',
      spp: 4.0,
      gravity: 'down',
      shape: 'rect',
      walls: false,
      veil: false,
      drift: 0,
      blackout: 0,
      corrupt: 11,
      hints: 2,
      shuffles: 2,
      coffee: 1,
    },
  },
  {
    night: 3,
    titleZh: '第三夜 · 红幕夹缝',
    titleEn: 'Night III · Between the Curtains',
    subtitleZh: '菱形舞台 + 红幕迷雾 + 紧迫腐化：记住揭开的面孔。',
    subtitleEn: 'Diamond stage + Red Curtain veil + tighter corruption.',
    level: {
      id: 903,
      zh: '第三夜 · 红幕夹缝',
      en: 'Night III · Between the Curtains',
      blurb: '红幕迷雾与高密度腐化轮番试探你的记忆。',
      cols: 9,
      rows: 7,
      types: 14,
      pool: ['tp', 'md', 'lh', 'ie'],
      theme: 'lh',
      spp: 3.9,
      gravity: 'centerH',
      shape: 'diamond',
      walls: false,
      veil: true,
      drift: 0,
      blackout: 0,
      corrupt: 10,
      hints: 2,
      shuffles: 1,
      coffee: 1,
    },
  },
  {
    night: 4,
    titleZh: '第四夜 · 黑屋深处',
    titleEn: 'Night IV · Floor of the Black Lodge',
    subtitleZh: '终极试炼：全宇宙角色 + 高频停电 + 换位 + 极速腐化！',
    subtitleEn: 'Final gauntlet: All universes + rapid blackout + drift + corruption.',
    level: {
      id: 904,
      zh: '第四夜 · 黑屋深处',
      en: 'Night IV · Floor of the Black Lodge',
      blurb: '四夜远征终章：利用全部遗物与羁绊冲出黑屋。',
      cols: 10,
      rows: 6,
      types: 16,
      pool: 'all',
      theme: 'tp',
      spp: 3.6,
      gravity: 'down',
      shape: 'rect',
      walls: false,
      veil: false,
      drift: 16,
      blackout: 18,
      corrupt: 9,
      hints: 1,
      shuffles: 1,
      coffee: 1,
    },
  },
];

/** 简单确定性 PRNG（mulberry32），用于远征遗物抽签 */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 根据种子与已持有遗物，抽出 count 件不重复的候选遗物（默认 3 件） */
export function draftTalismans(owned: TalismanId[], seed: number, count = 3): Talisman[] {
  const ownedSet = new Set(owned);
  const pool = TALISMANS.filter((t) => !ownedSet.has(t.id));
  const rng = mulberry32(seed);
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.min(count, copy.length));
}

export interface ExpeditionModifiers {
  extraTime: number;
  extraHints: number;
  extraShuffles: number;
  extraCoffee: number;
  matchBonusScore: number;
  scoreMult: number;
  comboTimeBonus: number;
  purifyBonusScore: number;
  purifyBonusTime: number;
  corruptWindowBonus: number;
  mistakeShield: number;
  ticketBonusRate: number;
}

/** 汇总所有已持有的遗物加成 */
export function aggregateTalismans(owned: TalismanId[]): ExpeditionModifiers {
  const m: ExpeditionModifiers = {
    extraTime: 0,
    extraHints: 0,
    extraShuffles: 0,
    extraCoffee: 0,
    matchBonusScore: 0,
    scoreMult: 1,
    comboTimeBonus: 0,
    purifyBonusScore: 0,
    purifyBonusTime: 0,
    corruptWindowBonus: 0,
    mistakeShield: 0,
    ticketBonusRate: 0,
  };
  for (const id of owned) {
    const t = TALISMAN_MAP[id];
    if (!t) continue;
    m.extraTime += t.extraTime ?? 0;
    m.extraHints += t.extraHints ?? 0;
    m.extraShuffles += t.extraShuffles ?? 0;
    m.extraCoffee += t.extraCoffee ?? 0;
    m.matchBonusScore += t.matchBonusScore ?? 0;
    m.scoreMult += t.scoreMultBonus ?? 0;
    m.comboTimeBonus += t.comboTimeBonus ?? 0;
    m.purifyBonusScore += t.purifyBonusScore ?? 0;
    m.purifyBonusTime += t.purifyBonusTime ?? 0;
    m.corruptWindowBonus += t.corruptWindowBonus ?? 0;
    m.mistakeShield += t.mistakeShield ?? 0;
    m.ticketBonusRate += t.ticketBonusRate ?? 0;
  }
  return m;
}

/** 计算远征结算梦境票奖励 */
export function calcExpeditionTickets(nightsCleared: number, totalScore: number, mods: ExpeditionModifiers): number {
  const base = nightsCleared * 16 + (nightsCleared >= 4 ? 32 : 0) + Math.floor(totalScore / 1500);
  return Math.max(4, Math.round(base * (1 + mods.ticketBonusRate)));
}

export interface BoardMetrics {
  w: number;
  h: number;
  padLeft: number;
  padRight: number;
  padTop: number;
  padBottom: number;
  gapX: number;
  gapY: number;
}

/**
 * 为「红房间四夜远征」计算自适应棋盘几何尺寸（适配超宽屏桌面、笔记本、平板与竖屏手机）。
 * - 竖屏窄屏自动转置行列（如 10×6 → 6×10），复用 calcPortraitFillGeo 确保卡片可点且不滚动。
 * - 横屏 / 桌面端按可用舞台宽高独立求解最大卡片尺寸（支持最大 110px 宽），告别 680px 写死上限。
 * - 若用户关闭自动适配并手动调节了卡片大小，则尊重其设定。
 */
export function calcExpeditionBoardGeo(opts: {
  cols: number;
  rows: number;
  areaW: number;
  areaH: number;
  orientPref?: BoardOrientationPref;
  autoFit?: boolean;
  cardSize?: number;
}): BoardGeo {
  const { cols, rows, areaW, areaH, orientPref = 'auto', autoFit = true, cardSize = 68 } = opts;
  const safeCols = Math.max(1, cols);
  const safeRows = Math.max(1, rows);
  const transposed = shouldTransposeBoard(areaW, areaH, safeCols, safeRows, orientPref);
  const isCompact = areaW < 640;

  if (transposed) {
    return calcPortraitFillGeo(safeCols, safeRows, areaW, areaH, true);
  }

  if (!autoFit) {
    return calcSizedBoardGeo(safeCols, safeRows, cardSize, isCompact, false);
  }

  const availW = Math.max(200, areaW - (isCompact ? 8 : 24));
  const availH = Math.max(180, areaH - (isCompact ? 8 : 18));
  const gap = isCompact ? 5 : safeCols >= 9 ? 6 : 7;
  const padX = isCompact ? 10 : 16;
  const padY = isCompact ? 10 : 16;

  const maxW = Math.floor((availW - padX * 2 - gap * (safeCols - 1)) / safeCols);
  const maxH = Math.floor((availH - padY * 2 - gap * (safeRows - 1)) / safeRows);

  const ratio = 1.06;
  let w = Math.min(FIT_MAX, maxW, Math.floor(maxH / ratio));
  w = Math.max(isCompact ? 34 : 44, w);
  const h = Math.max(isCompact ? 36 : 46, Math.min(maxH, Math.round(w * ratio)));

  const pw = w + gap;
  const ph = h + gap;
  return {
    vCols: safeCols,
    vRows: safeRows,
    transposed: false,
    w,
    h,
    gap,
    pw,
    ph,
    padX,
    padY,
    W: safeCols * pw - gap + padX * 2,
    H: safeRows * ph - gap + padY * 2,
  };
}

/**
 * 将 findPath 返回的 1-based 带外框坐标 [pr, pc]（其中 1..rows / 1..cols 对应棋盘格，
 * 0 与 rows+1 / cols+1 对应棋盘外围通道）精确投影到 .exp-board 的 SVG 像素坐标系中。
 * 支持竖屏转置（transposed=true 时将路径点与行列同步映射），
 * 连线严格从两张卡片中心出发，外圈拐弯严格走在外边距通道里，绝不遮挡或偏移到错误卡片上。
 */
export function projectExpeditionPath(
  path: Pt[],
  rows: number,
  cols: number,
  m: BoardMetrics,
  transposed = false,
): Array<{ x: number; y: number }> {
  if (!path.length || rows <= 0 || cols <= 0 || m.w <= 0 || m.h <= 0) return [];
  const vRows = transposed ? cols : rows;
  const vCols = transposed ? rows : cols;
  const innerW = Math.max(1, m.w - m.padLeft - m.padRight);
  const innerH = Math.max(1, m.h - m.padTop - m.padBottom);
  const cellW = (innerW - Math.max(0, vCols - 1) * m.gapX) / vCols;
  const cellH = (innerH - Math.max(0, vRows - 1) * m.gapY) / vRows;

  return path.map(([rawR, rawC]) => {
    const [pr, pc] = projectPathPoint(rawR, rawC, transposed);
    let x: number;
    if (pc <= 0) {
      x = Math.max(3, m.padLeft * 0.45);
    } else if (pc >= vCols + 1) {
      x = Math.min(m.w - 3, m.w - m.padRight * 0.45);
    } else {
      x = m.padLeft + (pc - 1) * (cellW + m.gapX) + cellW / 2;
    }

    let y: number;
    if (pr <= 0) {
      y = Math.max(3, m.padTop * 0.45);
    } else if (pr >= vRows + 1) {
      y = Math.min(m.h - 3, m.h - m.padBottom * 0.45);
    } else {
      y = m.padTop + (pr - 1) * (cellH + m.gapY) + cellH / 2;
    }

    return { x: Number(x.toFixed(2)), y: Number(y.toFixed(2)) };
  });
}

/* ════════════════════════════════════════════════════════════════
   远征 2.0：5 组遗物羁绊 · 动态种子四夜编排 · 6 个夜幕抉择事件
   ════════════════════════════════════════════════════════════════ */

export type SynergyId =
  | 'double_r'
  | 'blue_rose_file'
  | 'silencio_box'
  | 'lodge_ward'
  | 'owl_gospel';

export interface TalismanSynergy {
  id: SynergyId;
  mark: string;
  requires: [TalismanId, TalismanId];
  titleZh: string;
  titleEn: string;
  effectZh: string;
  effectEn: string;
  extraTime?: number;
  extraHints?: number;
  extraShuffles?: number;
  extraCoffee?: number;
  matchBonusScore?: number;
  scoreMultBonus?: number;
  comboTimeBonus?: number;
  purifyBonusScore?: number;
  purifyBonusTime?: number;
  corruptWindowBonus?: number;
  mistakeShield?: number;
}

export const TALISMAN_SYNERGIES: TalismanSynergy[] = [
  {
    id: 'double_r',
    mark: '☕◔',
    requires: ['thermos', 'cherry_pie'],
    titleZh: '双 R 午夜',
    titleEn: 'Double R Midnight',
    effectZh: '每夜额外 +12 秒，且 3 连击回时再 +1 秒',
    effectEn: '+12s/night & +1s extra on 3+ combo matches',
    extraTime: 12,
    comboTimeBonus: 1,
  },
  {
    id: 'blue_rose_file',
    mark: '✦❖',
    requires: ['blue_rose', 'log_whisper'],
    titleZh: '蓝玫瑰档案',
    titleEn: 'Blue Rose File',
    effectZh: '每次消除再 +100 分，每夜 +1 提示',
    effectEn: '+100 pts/match & +1 Hint every night',
    matchBonusScore: 100,
    extraHints: 1,
  },
  {
    id: 'silencio_box',
    mark: '⚷◉',
    requires: ['blue_key', 'silencio_disc'],
    titleZh: '沉默魔盒',
    titleEn: 'Silencio Box',
    effectZh: '总得分倍率再 +20%，每夜 +1 咖啡',
    effectEn: '+20% score multiplier & +1 Coffee/night',
    scoreMultBonus: 0.2,
    extraCoffee: 1,
  },
  {
    id: 'lodge_ward',
    mark: '♥〰',
    requires: ['locket', 'velvet_ribbon'],
    titleZh: '黑屋护符',
    titleEn: 'Black Lodge Ward',
    effectZh: '每夜额外免疫 1 次失误，腐化窗口 +4 秒',
    effectEn: '+1 mistake shield & +4s corruption window',
    mistakeShield: 1,
    corruptWindowBonus: 4,
  },
  {
    id: 'owl_gospel',
    mark: '◎⛏',
    requires: ['owl_ring', 'gold_shovel'],
    titleZh: '猫头鹰福音',
    titleEn: 'Owl Cave Gospel',
    effectZh: '净化腐化再 +350 分并 +3 秒，每夜 +1 洗牌',
    effectEn: '+350 pts/+3s on purification & +1 Shuffle/night',
    purifyBonusScore: 350,
    purifyBonusTime: 3,
    extraShuffles: 1,
  },
];

/** 返回当前已激活的遗物羁绊列表 */
export function computeActiveSynergies(owned: TalismanId[]): TalismanSynergy[] {
  const set = new Set(owned);
  return TALISMAN_SYNERGIES.filter((syn) => set.has(syn.requires[0]) && set.has(syn.requires[1]));
}

/** 预判如果拾取候选遗物，会立即激活哪条羁绊（用于三选一卡片高亮提示） */
export function wouldActivateSynergy(owned: TalismanId[], candidate: TalismanId): TalismanSynergy | null {
  const set = new Set(owned);
  for (const syn of TALISMAN_SYNERGIES) {
    const [a, b] = syn.requires;
    if (a === candidate && set.has(b) && !set.has(a)) return syn;
    if (b === candidate && set.has(a) && !set.has(b)) return syn;
  }
  return null;
}

/** 汇总所有已持有的遗物 + 已激活羁绊加成 */
export function aggregateTalismansWithSynergies(owned: TalismanId[]): {
  mods: ExpeditionModifiers;
  synergies: TalismanSynergy[];
} {
  const mods = aggregateTalismans(owned);
  const synergies = computeActiveSynergies(owned);
  for (const syn of synergies) {
    mods.extraTime += syn.extraTime ?? 0;
    mods.extraHints += syn.extraHints ?? 0;
    mods.extraShuffles += syn.extraShuffles ?? 0;
    mods.extraCoffee += syn.extraCoffee ?? 0;
    mods.matchBonusScore += syn.matchBonusScore ?? 0;
    mods.scoreMult += syn.scoreMultBonus ?? 0;
    mods.comboTimeBonus += syn.comboTimeBonus ?? 0;
    mods.purifyBonusScore += syn.purifyBonusScore ?? 0;
    mods.purifyBonusTime += syn.purifyBonusTime ?? 0;
    mods.corruptWindowBonus += syn.corruptWindowBonus ?? 0;
    mods.mistakeShield += syn.mistakeShield ?? 0;
  }
  return { mods, synergies };
}

/** 动态种子生成 4 夜远征路线（保留 1→4 夜递增骨架，变换形状、宇宙池与异常机制） */
export function generateExpeditionNights(seed: number): ExpeditionNight[] {
  const rng = mulberry32(seed ^ 0x9e3779b9);
  const pickOne = <T,>(arr: T[]): T => arr[Math.floor(rng() * arr.length)];

  const n1Shapes: Array<Level['shape']> = ['rect', 'rect', 'ring'];
  const n2Pools: Array<Level['pool']> = [['tp', 'md', 'wh'], ['tp', 'bv', 'md'], ['tp', 'lh', 'eh']];
  const n2Grav: Array<Level['gravity']> = ['down', 'left', 'centerH'];
  const n3Shapes: Array<Level['shape']> = ['diamond', 'cross', 'ring'];
  const n3Pools: Array<Level['pool']> = [['tp', 'md', 'lh', 'ie'], ['tp', 'bv', 'wh', 'md'], 'all'];
  const n4Shapes: Array<Level['shape']> = ['rect', 'diamond', 'cross'];

  const n1Title = pickOne([
    { zh: '第一夜 · 松林外围', en: 'Night I · Outer Pines' },
    { zh: '第一夜 · 大北方前厅', en: 'Night I · Great Northern Lobby' },
  ]);
  const n2Title = pickOne([
    { zh: '第二夜 · 双 R 午夜', en: 'Night II · Double R Midnight' },
    { zh: '第二夜 · 公路汽车旅馆', en: 'Night II · Lost Highway Motel' },
  ]);
  const n3Title = pickOne([
    { zh: '第三夜 · 红幕夹缝', en: 'Night III · Between the Curtains' },
    { zh: '第三夜 · 沉默剧场包厢', en: 'Night III · Club Silencio Balcony' },
  ]);
  const n4Title = pickOne([
    { zh: '第四夜 · 黑屋深处', en: 'Night IV · Floor of the Black Lodge' },
    { zh: '第四夜 · 人字纹终章', en: 'Night IV · Chevron Finale' },
  ]);

  const n2G = pickOne(n2Grav);
  const n3S = pickOne(n3Shapes);
  const n3Veil = rng() < 0.7;
  const n4S = pickOne(n4Shapes);

  return [
    {
      night: 1,
      titleZh: n1Title.zh,
      titleEn: n1Title.en,
      subtitleZh: '热身侦察：常规棋盘，积累同宇宙共鸣。',
      subtitleEn: 'Scout the board and build Universe Resonance.',
      level: {
        ...EXPEDITION_NIGHTS[0].level,
        zh: n1Title.zh,
        en: n1Title.en,
        shape: pickOne(n1Shapes),
        pool: pickOne([['tp', 'bv'], ['tp', 'md'], ['tp', 'eh']]),
      },
    },
    {
      night: 2,
      titleZh: n2Title.zh,
      titleEn: n2Title.en,
      subtitleZh: '重力偏移 + 红幕腐化：限时净化可获额外加分回时。',
      subtitleEn: 'Gravity shift + Red Curtain corruption rescues.',
      level: {
        ...EXPEDITION_NIGHTS[1].level,
        zh: n2Title.zh,
        en: n2Title.en,
        pool: pickOne(n2Pools),
        gravity: n2G,
        corrupt: 11,
      },
    },
    {
      night: 3,
      titleZh: n3Title.zh,
      titleEn: n3Title.en,
      subtitleZh: n3Veil ? '异形舞台 + 红幕迷雾 + 紧迫腐化。' : '异形舞台 + 换位扰动 + 紧迫腐化。',
      subtitleEn: n3Veil ? 'Shaped stage + Red Curtain veil + tighter corruption.' : 'Shaped stage + tile swaps + tighter corruption.',
      level: {
        ...EXPEDITION_NIGHTS[2].level,
        zh: n3Title.zh,
        en: n3Title.en,
        shape: n3S,
        pool: pickOne(n3Pools),
        veil: n3Veil,
        drift: n3Veil ? 0 : 18,
        corrupt: 10,
      },
    },
    {
      night: 4,
      titleZh: n4Title.zh,
      titleEn: n4Title.en,
      subtitleZh: '终极试炼：全宇宙 + 高频停电 + 换位 + 极速腐化！',
      subtitleEn: 'Final gauntlet: All universes + rapid blackout + drift + corruption!',
      level: {
        ...EXPEDITION_NIGHTS[3].level,
        zh: n4Title.zh,
        en: n4Title.en,
        shape: n4S,
        drift: 16,
        blackout: 18,
        corrupt: 9,
      },
    },
  ];
}

export interface EventChoiceEffect {
  bonusTimeNext?: number;
  bonusHints?: number;
  bonusShuffles?: number;
  bonusCoffee?: number;
  scoreMultAdd?: number;
  flatScore?: number;
  shieldAdd?: number;
}

export interface ExpeditionEventChoice {
  id: string;
  labelZh: string;
  labelEn: string;
  outcomeZh: string;
  outcomeEn: string;
  effect: EventChoiceEffect;
  risk?: boolean;
}

export interface ExpeditionEvent {
  id: string;
  mark: string;
  titleZh: string;
  titleEn: string;
  promptZh: string;
  promptEn: string;
  choices: [ExpeditionEventChoice, ExpeditionEventChoice];
}

export const EXPEDITION_EVENTS: ExpeditionEvent[] = [
  {
    id: 'double_r_counter',
    mark: '☕',
    titleZh: '双 R 午夜柜台',
    titleEn: 'Double R Midnight Counter',
    promptZh: '霓虹雨夜里，诺玛为你留了最后一杯黑咖啡和一角樱桃派。',
    promptEn: 'Rain taps the neon window. Norma holds a final mug of coffee and a slice of pie.',
    choices: [
      {
        id: 'sip_coffee',
        labelZh: '端走保温壶',
        labelEn: 'Take the thermos',
        outcomeZh: '下夜时间 +15 秒 · 咖啡 +1',
        outcomeEn: '+15s next night · +1 Coffee',
        effect: { bonusTimeNext: 15, bonusCoffee: 1 },
      },
      {
        id: 'cherry_bet',
        labelZh: '留张字条加注',
        labelEn: 'Leave a tip & wager',
        outcomeZh: '全局得分倍率 +15% · 提示 +1（不增加时间）',
        outcomeEn: '+15% score mult · +1 Hint',
        effect: { scoreMultAdd: 0.15, bonusHints: 1 },
        risk: true,
      },
    ],
  },
  {
    id: 'silencio_box_event',
    mark: '⚷',
    titleZh: '沉默俱乐部的蓝盒子',
    titleEn: 'Blue Box at Club Silencio',
    promptZh: '舞台上没有乐队，但丝绒手袋里的蓝色魔盒微微发烫。',
    promptEn: 'There is no band, yet the blue box inside your purse hums warmly.',
    choices: [
      {
        id: 'peek_key',
        labelZh: '谨慎窥视钥匙孔',
        labelEn: 'Peek inside carefully',
        outcomeZh: '提示 +2 · 洗牌 +1',
        outcomeEn: '+2 Hints · +1 Shuffle',
        effect: { bonusHints: 2, bonusShuffles: 1 },
      },
      {
        id: 'turn_key',
        labelZh: '彻底拧开魔盒',
        labelEn: 'Turn the key all the way',
        outcomeZh: '立即获得 +900 分，全局倍率 +18% · 下夜 -8 秒',
        outcomeEn: '+900 pts & +18% mult · -8s next night',
        effect: { flatScore: 900, scoreMultAdd: 0.18, bonusTimeNext: -8 },
        risk: true,
      },
    ],
  },
  {
    id: 'roadhouse_chip',
    mark: '◆',
    titleZh: '路边酒吧的红筹码',
    titleEn: 'Red Chip at the Roadhouse',
    promptZh: '老赌徒把一枚磨亮的红筹码推到你的玻璃杯旁。',
    promptEn: 'An old gambler slides a worn crimson chip beside your glass.',
    choices: [
      {
        id: 'bank_chip',
        labelZh: '收起筹码求稳',
        labelEn: 'Pocket the chip',
        outcomeZh: '立即 +600 分 · 下夜护盾 +1',
        outcomeEn: '+600 pts · +1 Mistake shield next night',
        effect: { flatScore: 600, shieldAdd: 1 },
      },
      {
        id: 'double_down',
        labelZh: '推回台面双倍下注',
        labelEn: 'Double down',
        outcomeZh: '立即 +1400 分 · 下夜 -10 秒',
        outcomeEn: '+1400 pts · -10s next night',
        effect: { flatScore: 1400, bonusTimeNext: -10 },
        risk: true,
      },
    ],
  },
  {
    id: 'lodge_tray',
    mark: '〰',
    titleZh: '黑屋侍者的托盘',
    titleEn: 'The Waiter’s Silver Tray',
    promptZh: '「你今晚需要冷静，还是需要速度？」他端着两杯不同的牛奶。',
    promptEn: '“Do you seek stillness, or speed?” he asks beside the silver tray.',
    choices: [
      {
        id: 'calm_glass',
        labelZh: '喝下温牛奶',
        labelEn: 'Drink the warm milk',
        outcomeZh: '下夜护盾 +1 · 下夜时间 +12 秒',
        outcomeEn: '+1 Shield · +12s next night',
        effect: { shieldAdd: 1, bonusTimeNext: 12 },
      },
      {
        id: 'black_coffee_tray',
        labelZh: '索要浓缩黑咖啡',
        labelEn: 'Ask for espresso',
        outcomeZh: '咖啡 +2 · 全局得分倍率 +10%',
        outcomeEn: '+2 Coffee · +10% score mult',
        effect: { bonusCoffee: 2, scoreMultAdd: 0.1 },
      },
    ],
  },
  {
    id: 'woodsman_match',
    mark: '✦',
    titleZh: '加油站木工的火柴',
    titleEn: 'The Woodsman’s Matchbook',
    promptZh: '电流噼啪作响，他低声问你：「借个火吗？」',
    promptEn: 'Static crackles softly. He leans close: “Got a light?”',
    choices: [
      {
        id: 'decline_walk',
        labelZh: '转身离开雾中',
        labelEn: 'Step back into the fog',
        outcomeZh: '下夜时间 +10 秒 · 洗牌 +2',
        outcomeEn: '+10s next night · +2 Shuffles',
        effect: { bonusTimeNext: 10, bonusShuffles: 2 },
      },
      {
        id: 'strike_match',
        labelZh: '划亮一根火柴',
        labelEn: 'Strike the match',
        outcomeZh: '全局得分倍率 +22% · 下夜 -6 秒',
        outcomeEn: '+22% score mult · -6s next night',
        effect: { scoreMultAdd: 0.22, bonusTimeNext: -6 },
        risk: true,
      },
    ],
  },
  {
    id: 'great_northern_key',
    mark: '▣',
    titleZh: '大北方酒店 315 房钥匙',
    titleEn: 'Great Northern Room 315 Key',
    promptZh: '黄铜钥匙吊牌轻晃，房间里似乎藏着上一夜漏掉的线索。',
    promptEn: 'The brass fob sways gently—someone left a note inside Room 315.',
    choices: [
      {
        id: 'inspect_note',
        labelZh: '抄录留言后锁门',
        labelEn: 'Copy the note & lock up',
        outcomeZh: '提示 +2 · 下夜时间 +8 秒',
        outcomeEn: '+2 Hints · +8s next night',
        effect: { bonusHints: 2, bonusTimeNext: 8 },
      },
      {
        id: 'search_deep',
        labelZh: '彻夜翻找暗格',
        labelEn: 'Search the hidden panel',
        outcomeZh: '立即 +1000 分 · 咖啡 +1 · 洗牌 +1',
        outcomeEn: '+1000 pts · +1 Coffee · +1 Shuffle',
        effect: { flatScore: 1000, bonusCoffee: 1, bonusShuffles: 1 },
      },
    ],
  },
];

export interface ExpeditionEventBonus {
  timeNext: number;
  hints: number;
  shuffles: number;
  coffee: number;
  scoreMultAdd: number;
  shieldAdd: number;
}

export function emptyEventBonus(): ExpeditionEventBonus {
  return { timeNext: 0, hints: 0, shuffles: 0, coffee: 0, scoreMultAdd: 0, shieldAdd: 0 };
}

/** 按种子无重复抽取夜幕抉择事件 */
export function drawIntermissionEvent(
  seed: number,
  nightJustCleared: number,
  usedIds: string[],
): ExpeditionEvent {
  const used = new Set(usedIds);
  const avail = EXPEDITION_EVENTS.filter((e) => !used.has(e.id));
  const pool = avail.length > 0 ? avail : EXPEDITION_EVENTS;
  const rng = mulberry32((seed ^ (nightJustCleared * 2654435761)) >>> 0);
  return pool[Math.floor(rng() * pool.length)];
}

/** 应用事件选项效果（纯函数） */
export function applyEventChoice(
  prevBonus: ExpeditionEventBonus,
  prevTotalScore: number,
  choice: ExpeditionEventChoice,
): { bonus: ExpeditionEventBonus; totalScore: number } {
  const ef = choice.effect;
  return {
    bonus: {
      timeNext: prevBonus.timeNext + (ef.bonusTimeNext ?? 0),
      hints: prevBonus.hints + (ef.bonusHints ?? 0),
      shuffles: prevBonus.shuffles + (ef.bonusShuffles ?? 0),
      coffee: prevBonus.coffee + (ef.bonusCoffee ?? 0),
      scoreMultAdd: prevBonus.scoreMultAdd + (ef.scoreMultAdd ?? 0),
      shieldAdd: prevBonus.shieldAdd + (ef.shieldAdd ?? 0),
    },
    totalScore: Math.max(0, prevTotalScore + (ef.flatScore ?? 0)),
  };
}
