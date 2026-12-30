export type SkinTier = 'classic' | 'collector' | 'prestige';

export interface SkinTierMeta {
  id: SkinTier;
  short: string;
  zh: string;
  en: string;
  descZh: string;
  descEn: string;
  suggestedCost: number;
}

export const SKIN_TIER_ORDER: SkinTier[] = ['classic', 'collector', 'prestige'];

export const SKIN_TIERS: Record<SkinTier, SkinTierMeta> = {
  classic: {
    id: 'classic',
    short: 'Ⅰ',
    zh: '经典款',
    en: 'Classic',
    descZh: '经典镜头定格',
    descEn: 'Classic Still',
    suggestedCost: 180,
  },
  collector: {
    id: 'collector',
    short: 'Ⅱ',
    zh: '典藏款',
    en: 'Collector',
    descZh: '胶片典藏重构',
    descEn: 'Archival Edition',
    suggestedCost: 240,
  },
  prestige: {
    id: 'prestige',
    short: 'Ⅲ',
    zh: '至臻款',
    en: 'Prestige',
    descZh: '红幕至臻重绘',
    descEn: 'Red Room Prestige',
    suggestedCost: 360,
  },
};

export const MAX_SHOWCASE_SKINS = 4;

export interface CharacterSkin {
  id: string;
  charId: string;
  tier: SkinTier;
  name: string;
  en: string;
  era: string;
  eraEn: string;
  note: string;
  noteEn: string;
  cost: number;
  image: string;
}

export interface PlannedSkinPreview {
  id: string;
  charId: string;
  tier: SkinTier;
  name: string;
  en: string;
  era: string;
  eraEn: string;
  note: string;
  noteEn: string;
  expectedImage: string;
}

export const CHARACTER_SKINS: CharacterSkin[] = [
  {
    id: 'cooper_coffee',
    charId: 'cooper',
    tier: 'classic',
    name: '黑咖啡与录音机',
    en: 'Black Coffee & Tape Recorder',
    era: '双峰 · 经典半身',
    eraEn: 'Twin Peaks · Classic',
    note: '大北方酒店清晨的「该死的好咖啡」与录给戴安娜的微盒式磁带。',
    noteEn: 'Morning "damn fine coffee" at the Great Northern Hotel and microcassette notes for Diane.',
    cost: 180,
    image: 'cards/skins/cooper_coffee.webp',
  },
  {
    id: 'cooper_25yr',
    charId: 'cooper',
    tier: 'prestige',
    name: '25 年后 · 红房间归来',
    en: '25 Years Later · The Return',
    era: '双峰第三季 · 2017',
    eraEn: 'Twin Peaks: The Return · 2017',
    note: '被困黑屋四分之一世纪后，带着沧桑皱纹与深邃目光重返现实。',
    noteEn: 'Returning to reality after a quarter-century trapped in the Black Lodge.',
    cost: 240,
    image: 'cards/skins/cooper_25yr.webp',
  },
  {
    id: 'laura_25yr',
    charId: 'laura',
    tier: 'prestige',
    name: '25 年后 · 白光启示',
    en: '25 Years Later · White Light',
    era: '双峰第三季 · 2017',
    eraEn: 'Twin Peaks: The Return · 2017',
    note: '在黑屋的红幕之间掀开面具，内在绽放出无法直视的纯粹白光。',
    noteEn: 'Peeling back her face between the red curtains to reveal blinding pure light within.',
    cost: 240,
    image: 'cards/skins/laura_25yr.webp',
  },
  {
    id: 'audrey_dance',
    charId: 'audrey',
    tier: 'classic',
    name: '双R咖啡馆 · 爵士独舞',
    en: 'Double R Diner · Jazz Dance',
    era: '双峰 · 经典半身',
    eraEn: 'Twin Peaks · Classic',
    note: '点唱机响起 Angelo Badalamenti 的低音贝斯，在梦境般的节拍中独自摇摆。',
    noteEn: 'Swaying alone in a dreamlike trance as Angelo Badalamenti’s bass fills the diner.',
    cost: 220,
    image: 'cards/skins/audrey_dance.webp',
  },
  {
    id: 'gordon_25yr',
    charId: 'gordon',
    tier: 'collector',
    name: '25 年后 · 蓝玫瑰副局长',
    en: '25 Years Later · Blue Rose',
    era: '双峰第三季 · 2017',
    eraEn: 'Twin Peaks: The Return · 2017',
    note: '满头银发、佩戴更大号助听器的 FBI 副局长，仍在追查「朱迪」的终极谜团。',
    noteEn: 'Silver-haired FBI Deputy Director still pursuing the ultimate Blue Rose mystery of Judy.',
    cost: 220,
    image: 'cards/skins/gordon_25yr.webp',
  },
  {
    id: 'loglady_25yr',
    charId: 'loglady',
    tier: 'collector',
    name: '25 年后 · 深夜来电',
    en: '25 Years Later · Midnight Call',
    era: '双峰第三季 · 2017',
    eraEn: 'Twin Peaks: The Return · 2017',
    note: '「霍克，我的木头有话要说。」在生命尽头怀抱松木打出的最后一通电话。',
    noteEn: '"Hawk, my log has a message for you." Her final midnight calls cradling the pine log.',
    cost: 220,
    image: 'cards/skins/loglady_25yr.webp',
  },
  {
    id: 'betty_silencio',
    charId: 'betty',
    tier: 'collector',
    name: '寂静俱乐部 · 蓝色魔盒',
    en: 'Club Silencio · Blue Box',
    era: '穆赫兰道 · 经典半身',
    eraEn: 'Mulholland Dr. · Classic',
    note: '「No hay banda」——在蓝光笼罩的剧院包厢中，从手袋里取出改变一切的蓝色魔盒。',
    noteEn: '"No hay banda" — pulling the fate-altering blue box from her purse in the blue-lit balcony.',
    cost: 220,
    image: 'cards/skins/betty_silencio.webp',
  },
  {
    id: 'henry_radiator',
    charId: 'henry',
    tier: 'classic',
    name: '暖气片剧场 · 工业梦境',
    en: 'Radiator Theater · Industrial Dream',
    era: '橡皮头 · 经典半身',
    eraEn: 'Eraserhead · Classic',
    note: '高耸直立的发髻、白衬衫与孤寂的工业暖气片：在那里，一切都很美好。',
    noteEn: 'Tall upright hair, crisp shirt, and the solitary radiator theater: in Heaven, everything is fine.',
    cost: 220,
    image: 'cards/skins/henry_radiator.webp',
  },
  {
    id: 'mfap_evolution',
    charId: 'mfap',
    tier: 'prestige',
    name: '进化之树 · 电流之枝',
    en: 'Evolution of the Arm · Electric Tree',
    era: '双峰第三季 · 2017',
    eraEn: 'Twin Peaks: The Return · 2017',
    note: '二十五年后，「手臂」化作在红幕与人字纹地砖之间低语的神经脉络之树，顶端的肉瘤随电流明灭。',
    noteEn: 'Twenty-five years later, the Arm evolves into a trembling nervous-system tree crackling between the red curtains.',
    cost: 360,
    image: 'cards/skins/mfap_evolution.webp',
  },
  {
    id: 'frank_joyride',
    charId: 'frank',
    tier: 'classic',
    name: '蓝丝绒 · 深夜飙车',
    en: 'Blue Velvet · Midnight Joyride',
    era: '蓝丝绒 · 经典半身',
    eraEn: 'Blue Velvet · Classic',
    note: '暗夜霓虹与蓝丝绒布片交错，失控的呼吸面罩在阴影里低鸣。',
    noteEn: 'Neon darkness and blue velvet scraps flashing past the trembling breathing mask.',
    cost: 200,
    image: 'cards/skins/frank_joyride.webp',
  },
  {
    id: 'dorothy_stage',
    charId: 'dorothy',
    tier: 'collector',
    name: '缓慢俱乐部 · 聚光灯下',
    en: 'Slow Club · Under Spotlight',
    era: '蓝丝绒 · 经典半身',
    eraEn: 'Blue Velvet · Classic',
    note: '湛蓝舞台光柱中的丝绒长裙与低沉吟唱。',
    noteEn: 'Deep velvet gown illuminated by a single blue spotlight on the Slow Club stage.',
    cost: 260,
    image: 'cards/skins/dorothy_stage.webp',
  },
  {
    id: 'rita_silencio',
    charId: 'rita',
    tier: 'collector',
    name: '寂静俱乐部 · 蓝钥魅影',
    en: 'Club Silencio · Blue Key',
    era: '穆赫兰道 · 经典半身',
    eraEn: 'Mulholland Dr. · Classic',
    note: '冷蓝舞台光映照暗红唇色，手套指间紧握未知的蓝钥匙。',
    noteEn: 'Dramatic blue stage light across the theater balcony, gripping the mysterious blue key.',
    cost: 260,
    image: 'cards/skins/rita_silencio.webp',
  },
  {
    id: 'mystery_phone',
    charId: 'mystery',
    tier: 'prestige',
    name: '双身来电 · 苍白之影',
    en: 'Mystery Man · The Phone Call',
    era: '妖夜慌踪 · 经典半身',
    eraEn: 'Lost Highway · Classic',
    note: '「现在就在你家里。」无眉苍白面孔与老式手持电话构成的梦魇对称。',
    noteEn: '"I am at your house right now." A pale, unblinking gaze paired with the black handset.',
    cost: 360,
    image: 'cards/skins/mystery_phone.webp',
  },
  {
    id: 'merrick_stage',
    charId: 'merrick',
    tier: 'collector',
    name: '伦敦剧院 · 维多利亚之夜',
    en: 'London Theatre · Victorian Night',
    era: '象人 · 经典半身',
    eraEn: 'The Elephant Man · Classic',
    note: '银盐颗粒感的剧院包厢轮廓，温暖灯火照亮他仰望舞台的侧影。',
    noteEn: 'Silver-gelatin grain inside the Victorian box seat, warmly lit against the London stage.',
    cost: 260,
    image: 'cards/skins/merrick_stage.webp',
  },
  {
    id: 'bob_mirror',
    charId: 'bob',
    tier: 'collector',
    name: '镜中倒影 · 潜伏之影',
    en: 'Mirror Reflection · Lurking Shadow',
    era: '双峰 · 经典半身',
    eraEn: 'Twin Peaks · Classic',
    note: '破碎镜面中的长发与冷冽目光，在黑白人字纹裂隙间若隐若现。',
    noteEn: 'Long dark hair and staring eyes glimpsed behind a fractured mirror frame.',
    cost: 260,
    image: 'cards/skins/bob_mirror.webp',
  },
  {
    id: 'mrc_doppelganger',
    charId: 'mrc',
    tier: 'prestige',
    name: '黑曜分身 · 暗夜公路',
    en: 'Mr. C · Midnight Highway',
    era: '双峰第三季 · 2017',
    eraEn: 'Twin Peaks: The Return · 2017',
    note: '漆黑长发与旧皮夹克，在远光灯切开的荒漠公路尽头沉默前行。',
    noteEn: 'Dark leather jacket and black hair emerging from desert highway headlights.',
    cost: 360,
    image: 'cards/skins/mrc_doppelganger.webp',
  },
];

/**
 * 后续批次皮肤预告清单（资产尚未落盘到 public/cards/skins/ 时用于暗房预告展示）。
 */
export const PLANNED_SKINS: PlannedSkinPreview[] = [];

export const SKIN_MAP: Record<string, CharacterSkin> = Object.fromEntries(
  CHARACTER_SKINS.map(s => [s.id, s]),
);

export function getSkinTierMeta(tier: SkinTier): SkinTierMeta {
  return SKIN_TIERS[tier];
}

export function skinTierLabel(tier: SkinTier, lang: 'zh' | 'en'): string {
  const m = SKIN_TIERS[tier];
  return lang === 'en' ? `${m.short} · ${m.en}` : `${m.short} · ${m.zh}`;
}

export function getSkinsForChar(charId: string): CharacterSkin[] {
  return CHARACTER_SKINS.filter(s => s.charId === charId);
}

export function getHighestSkinTier(charId: string): SkinTier | null {
  const list = getSkinsForChar(charId);
  if (list.length === 0) return null;
  if (list.some(s => s.tier === 'prestige')) return 'prestige';
  if (list.some(s => s.tier === 'collector')) return 'collector';
  return 'classic';
}

export function getSkinById(skinId: string | null | undefined): CharacterSkin | undefined {
  if (!skinId) return undefined;
  return SKIN_MAP[skinId];
}

export function getEquippedSkin(
  charId: string,
  equippedSkins?: Record<string, string>,
): CharacterSkin | undefined {
  const skinId = equippedSkins?.[charId];
  if (!skinId) return undefined;
  const skin = SKIN_MAP[skinId];
  return skin && skin.charId === charId ? skin : undefined;
}
