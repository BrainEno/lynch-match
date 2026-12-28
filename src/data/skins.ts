export interface CharacterSkin {
  id: string;
  charId: string;
  name: string;
  en: string;
  era: string;
  eraEn: string;
  note: string;
  noteEn: string;
  cost: number;
  image: string;
}

export const CHARACTER_SKINS: CharacterSkin[] = [
  {
    id: 'cooper_coffee',
    charId: 'cooper',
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
    name: '暖气片剧场 · 工业梦境',
    en: 'Radiator Theater · Industrial Dream',
    era: '橡皮头 · 经典半身',
    eraEn: 'Eraserhead · Classic',
    note: '高耸直立的发髻、白衬衫与孤寂的工业暖气片：在那里，一切都很美好。',
    noteEn: 'Tall upright hair, crisp shirt, and the solitary radiator theater: in Heaven, everything is fine.',
    cost: 220,
    image: 'cards/skins/henry_radiator.webp',
  },
];

export const SKIN_MAP: Record<string, CharacterSkin> = Object.fromEntries(
  CHARACTER_SKINS.map(s => [s.id, s]),
);

export function getSkinsForChar(charId: string): CharacterSkin[] {
  return CHARACTER_SKINS.filter(s => s.charId === charId);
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
