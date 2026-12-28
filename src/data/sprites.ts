export interface SpriteMeta {
  file: string;
  frames: number;
  fps: number;
  motion: 'walk' | 'pose';
  caption: string;
  captionEn: string;
}

/** 透明 RGBA 四帧雪碧图配置（全 20 位典藏 S + 全 23 位精选 A，共 43 位） */
export const SPRITE_MAP: Record<string, SpriteMeta> = {
  // 双峰 Twin Peaks (10)
  cooper: {
    file: 'cooper.webp',
    frames: 4,
    fps: 4,
    motion: 'walk',
    caption: '咖啡与竖拇指',
    captionEn: 'Coffee & thumbs up',
  },
  mfap: {
    file: 'mfap.webp',
    frames: 4,
    fps: 2.8,
    motion: 'walk',
    caption: '红房间爵士舞步',
    captionEn: 'Red Room jazz shuffle',
  },
  loglady: {
    file: 'loglady.webp',
    frames: 4,
    fps: 3.5,
    motion: 'pose',
    caption: '聆听圆木低语',
    captionEn: 'Listening to the log',
  },
  laura: {
    file: 'laura.webp',
    frames: 4,
    fps: 3.5,
    motion: 'pose',
    caption: '与此同时……',
    captionEn: 'Meanwhile...',
  },
  bob: {
    file: 'bob.webp',
    frames: 4,
    fps: 3.8,
    motion: 'walk',
    caption: '火柴气味的潜行',
    captionEn: 'Prowling in match smoke',
  },
  audrey: {
    file: 'audrey.webp',
    frames: 4,
    fps: 3.2,
    motion: 'pose',
    caption: '双峰爵士独舞',
    captionEn: 'Twin Peaks solo dance',
  },
  giant: {
    file: 'giant.webp',
    frames: 4,
    fps: 2.5,
    motion: 'pose',
    caption: '金色光球的启示',
    captionEn: 'Golden orb revelation',
  },
  gordon: {
    file: 'gordon.webp',
    frames: 4,
    fps: 3.8,
    motion: 'pose',
    caption: '最大音量指令',
    captionEn: 'Max volume orders',
  },
  mrc: {
    file: 'mrc.webp',
    frames: 4,
    fps: 3.2,
    motion: 'walk',
    caption: '黑色倒影逼近',
    captionEn: 'Dark doppelgänger approaching',
  },
  dougie: {
    file: 'dougie.webp',
    frames: 4,
    fps: 3.2,
    motion: 'walk',
    caption: '咖啡与头奖欢呼',
    captionEn: 'Coffee & jackpot cheers',
  },
  // 蓝丝绒 Blue Velvet (2)
  frank: {
    file: 'frank.webp',
    frames: 4,
    fps: 4.0,
    motion: 'walk',
    caption: '失控的暴烈步伐',
    captionEn: 'Volatile restless stride',
  },
  dorothy: {
    file: 'dorothy.webp',
    frames: 4,
    fps: 2.8,
    motion: 'pose',
    caption: '红灯下的蓝丝绒',
    captionEn: 'Blue velvet under red light',
  },
  // 妖夜慌踪 Lost Highway (1)
  mystery: {
    file: 'mystery.webp',
    frames: 4,
    fps: 2.8,
    motion: 'pose',
    caption: '我现在就在你家',
    captionEn: "I'm in your house right now",
  },
  // 穆赫兰道 Mulholland Dr. (2)
  betty: {
    file: 'betty.webp',
    frames: 4,
    fps: 3.6,
    motion: 'walk',
    caption: '初抵好莱坞的梦',
    captionEn: 'Fresh Hollywood dream',
  },
  rita: {
    file: 'rita.webp',
    frames: 4,
    fps: 3.0,
    motion: 'pose',
    caption: '蓝钥匙与神秘魔方',
    captionEn: 'Blue key & mystery box',
  },
  // 橡皮头 Eraserhead (1)
  henry: {
    file: 'henry.webp',
    frames: 4,
    fps: 3.0,
    motion: 'walk',
    caption: '工业孤影与包裹',
    captionEn: 'Industrial shadow & bundle',
  },
  // 我心狂野 Wild at Heart (1)
  sailor: {
    file: 'sailor.webp',
    frames: 4,
    fps: 3.8,
    motion: 'walk',
    caption: '蛇皮夹克摇滚步',
    captionEn: 'Snakeskin rockabilly strut',
  },
  // 象人 The Elephant Man (1)
  merrick: {
    file: 'merrick.webp',
    frames: 4,
    fps: 2.6,
    motion: 'pose',
    caption: '手捧纸质教堂',
    captionEn: 'Holding the paper cathedral',
  },
  // 沙丘 Dune (1)
  paul: {
    file: 'paul.webp',
    frames: 4,
    fps: 3.6,
    motion: 'pose',
    caption: '沙漠之刃与蓝眼',
    captionEn: 'Desert blade & blue eyes',
  },
  // 内陆帝国 Inland Empire (1)
  nikki: {
    file: 'nikki.webp',
    frames: 4,
    fps: 3.2,
    motion: 'walk',
    caption: '叠印片场的迷失',
    captionEn: 'Lost on the soundstage',
  },
  // 精选级 A · 双峰 Twin Peaks (9)
  mike: {
    file: 'mike.webp',
    frames: 4,
    fps: 2.8,
    motion: 'pose',
    caption: '指环与赎罪誓言',
    captionEn: 'The ring & vow of penance',
  },
  leland: {
    file: 'leland.webp',
    frames: 4,
    fps: 4.0,
    motion: 'walk',
    caption: '失控的爵士狂舞',
    captionEn: 'Frantic jazz spiral',
  },
  sarah: {
    file: 'sarah.webp',
    frames: 4,
    fps: 2.6,
    motion: 'pose',
    caption: '烟雾里的寒颤',
    captionEn: 'Trembling in cigarette smoke',
  },
  diane: {
    file: 'diane.webp',
    frames: 4,
    fps: 3.0,
    motion: 'pose',
    caption: '烟嘴与冷眼旁观',
    captionEn: 'Cold gaze through smoke',
  },
  jeffries: {
    file: 'jeffries.webp',
    frames: 4,
    fps: 3.6,
    motion: 'walk',
    caption: '蒸汽与静电警示',
    captionEn: 'Steam & static warning',
  },
  woodsman: {
    file: 'woodsman.webp',
    frames: 4,
    fps: 2.8,
    motion: 'walk',
    caption: '借个火吧？',
    captionEn: 'Got a light?',
  },
  experiment: {
    file: 'experiment.webp',
    frames: 4,
    fps: 2.8,
    motion: 'pose',
    caption: '玻璃盒中的黑烟',
    captionEn: 'Black smoke in the glass box',
  },
  truman: {
    file: 'truman.webp',
    frames: 4,
    fps: 3.2,
    motion: 'pose',
    caption: '警长与热咖啡壶',
    captionEn: 'Sheriff & hot coffee pot',
  },
  jacoby: {
    file: 'jacoby.webp',
    frames: 4,
    fps: 3.8,
    motion: 'pose',
    caption: '镀金铲子福音',
    captionEn: 'Golden shovel gospel',
  },
  // 精选级 A · 穆赫兰道 Mulholland Dr. (3)
  dianeS: {
    file: 'dianeS.webp',
    frames: 4,
    fps: 2.6,
    motion: 'walk',
    caption: '疲惫的现实晨光',
    captionEn: 'Weary morning light',
  },
  cowboy: {
    file: 'cowboy.webp',
    frames: 4,
    fps: 2.6,
    motion: 'pose',
    caption: '只说两句话的警告',
    captionEn: 'Two-line warning',
  },
  rebekah: {
    file: 'rebekah.webp',
    frames: 4,
    fps: 3.0,
    motion: 'pose',
    caption: '沉默俱乐部的歌声',
    captionEn: 'Song at Club Silencio',
  },
  // 精选级 A · 蓝丝绒 Blue Velvet (2)
  jeffrey: {
    file: 'jeffrey.webp',
    frames: 4,
    fps: 3.4,
    motion: 'walk',
    caption: '百叶窗后的手电光',
    captionEn: 'Flashlight behind the blinds',
  },
  sandy: {
    file: 'sandy.webp',
    frames: 4,
    fps: 2.8,
    motion: 'pose',
    caption: '知更鸟归来之梦',
    captionEn: 'Dream of the returning robins',
  },
  // 精选级 A · 妖夜慌踪 Lost Highway (2)
  fred: {
    file: 'fred.webp',
    frames: 4,
    fps: 3.6,
    motion: 'pose',
    caption: '狂躁的萨克斯独奏',
    captionEn: 'Feverish sax solo',
  },
  renee: {
    file: 'renee.webp',
    frames: 4,
    fps: 3.0,
    motion: 'pose',
    caption: '黑发与金发的回眸',
    captionEn: 'Brunette & blonde glance',
  },
  // 精选级 A · 橡皮头 Eraserhead (2)
  baby: {
    file: 'baby.webp',
    frames: 4,
    fps: 2.4,
    motion: 'pose',
    caption: '绷带中的夜啼',
    captionEn: 'Night cries in bandages',
  },
  ladyrad: {
    file: 'ladyrad.webp',
    frames: 4,
    fps: 3.0,
    motion: 'pose',
    caption: '天堂里一切都很好',
    captionEn: 'In Heaven everything is fine',
  },
  // 精选级 A · 我心狂野 Wild at Heart (2)
  lula: {
    file: 'lula.webp',
    frames: 4,
    fps: 3.8,
    motion: 'walk',
    caption: '红鞋轻叩公路梦',
    captionEn: 'Red heels on the open road',
  },
  bobbyperu: {
    file: 'bobbyperu.webp',
    frames: 4,
    fps: 3.6,
    motion: 'pose',
    caption: '沙漠恶意的狂笑',
    captionEn: 'Malicious desert grin',
  },
  // 精选级 A · 沙丘 Dune (1)
  baron: {
    file: 'baron.webp',
    frames: 4,
    fps: 3.0,
    motion: 'pose',
    caption: '悬浮的暴虐阴影',
    captionEn: 'Floating shadow of tyranny',
  },
  // 精选级 A · 史崔特先生的故事 The Straight Story (1)
  alvin: {
    file: 'alvin.webp',
    frames: 4,
    fps: 3.0,
    motion: 'walk',
    caption: '割草机穿越中西部',
    captionEn: 'Mower across the Midwest',
  },
  // 精选级 A · 内陆帝国 Inland Empire (1)
  rabbit: {
    file: 'rabbit.webp',
    frames: 4,
    fps: 2.4,
    motion: 'pose',
    caption: '笑声罐头里的凝视',
    captionEn: 'Stare through canned laughter',
  },
};

export function hasSprite(id: string): boolean {
  return id in SPRITE_MAP;
}
