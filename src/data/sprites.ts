export interface SpriteMeta {
  file: string;
  frames: number;
  fps: number;
  motion: 'walk' | 'pose';
  caption: string;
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
  },
  mfap: {
    file: 'mfap.webp',
    frames: 4,
    fps: 2.8,
    motion: 'walk',
    caption: '红房间爵士舞步',
  },
  loglady: {
    file: 'loglady.webp',
    frames: 4,
    fps: 3.5,
    motion: 'pose',
    caption: '聆听圆木低语',
  },
  laura: {
    file: 'laura.webp',
    frames: 4,
    fps: 3.5,
    motion: 'pose',
    caption: '与此同时……',
  },
  bob: {
    file: 'bob.webp',
    frames: 4,
    fps: 3.8,
    motion: 'walk',
    caption: '火柴气味的潜行',
  },
  audrey: {
    file: 'audrey.webp',
    frames: 4,
    fps: 3.2,
    motion: 'pose',
    caption: '双峰爵士独舞',
  },
  giant: {
    file: 'giant.webp',
    frames: 4,
    fps: 2.5,
    motion: 'pose',
    caption: '金色光球的启示',
  },
  gordon: {
    file: 'gordon.webp',
    frames: 4,
    fps: 3.8,
    motion: 'pose',
    caption: '最大音量指令',
  },
  mrc: {
    file: 'mrc.webp',
    frames: 4,
    fps: 3.2,
    motion: 'walk',
    caption: '黑色倒影逼近',
  },
  dougie: {
    file: 'dougie.webp',
    frames: 4,
    fps: 3.2,
    motion: 'walk',
    caption: '咖啡与头奖欢呼',
  },
  // 蓝丝绒 Blue Velvet (2)
  frank: {
    file: 'frank.webp',
    frames: 4,
    fps: 4.0,
    motion: 'walk',
    caption: '失控的暴烈步伐',
  },
  dorothy: {
    file: 'dorothy.webp',
    frames: 4,
    fps: 2.8,
    motion: 'pose',
    caption: '红灯下的蓝丝绒',
  },
  // 妖夜慌踪 Lost Highway (1)
  mystery: {
    file: 'mystery.webp',
    frames: 4,
    fps: 2.8,
    motion: 'pose',
    caption: '我现在就在你家',
  },
  // 穆赫兰道 Mulholland Dr. (2)
  betty: {
    file: 'betty.webp',
    frames: 4,
    fps: 3.6,
    motion: 'walk',
    caption: '初抵好莱坞的梦',
  },
  rita: {
    file: 'rita.webp',
    frames: 4,
    fps: 3.0,
    motion: 'pose',
    caption: '蓝钥匙与神秘魔方',
  },
  // 橡皮头 Eraserhead (1)
  henry: {
    file: 'henry.webp',
    frames: 4,
    fps: 3.0,
    motion: 'walk',
    caption: '工业孤影与包裹',
  },
  // 我心狂野 Wild at Heart (1)
  sailor: {
    file: 'sailor.webp',
    frames: 4,
    fps: 3.8,
    motion: 'walk',
    caption: '蛇皮夹克摇滚步',
  },
  // 象人 The Elephant Man (1)
  merrick: {
    file: 'merrick.webp',
    frames: 4,
    fps: 2.6,
    motion: 'pose',
    caption: '手捧纸质教堂',
  },
  // 沙丘 Dune (1)
  paul: {
    file: 'paul.webp',
    frames: 4,
    fps: 3.6,
    motion: 'pose',
    caption: '沙漠之刃与蓝眼',
  },
  // 内陆帝国 Inland Empire (1)
  nikki: {
    file: 'nikki.webp',
    frames: 4,
    fps: 3.2,
    motion: 'walk',
    caption: '叠印片场的迷失',
  },
  // 精选级 A · 双峰 Twin Peaks (9)
  mike: {
    file: 'mike.webp',
    frames: 4,
    fps: 2.8,
    motion: 'pose',
    caption: '指环与赎罪誓言',
  },
  leland: {
    file: 'leland.webp',
    frames: 4,
    fps: 4.0,
    motion: 'walk',
    caption: '失控的爵士狂舞',
  },
  sarah: {
    file: 'sarah.webp',
    frames: 4,
    fps: 2.6,
    motion: 'pose',
    caption: '烟雾里的寒颤',
  },
  diane: {
    file: 'diane.webp',
    frames: 4,
    fps: 3.0,
    motion: 'pose',
    caption: '烟嘴与冷眼旁观',
  },
  jeffries: {
    file: 'jeffries.webp',
    frames: 4,
    fps: 3.6,
    motion: 'walk',
    caption: '蒸汽与静电警示',
  },
  woodsman: {
    file: 'woodsman.webp',
    frames: 4,
    fps: 2.8,
    motion: 'walk',
    caption: '借个火吧？',
  },
  experiment: {
    file: 'experiment.webp',
    frames: 4,
    fps: 2.8,
    motion: 'pose',
    caption: '玻璃盒中的黑烟',
  },
  truman: {
    file: 'truman.webp',
    frames: 4,
    fps: 3.2,
    motion: 'pose',
    caption: '警长与热咖啡壶',
  },
  jacoby: {
    file: 'jacoby.webp',
    frames: 4,
    fps: 3.8,
    motion: 'pose',
    caption: '镀金铲子福音',
  },
  // 精选级 A · 穆赫兰道 Mulholland Dr. (3)
  dianeS: {
    file: 'dianeS.webp',
    frames: 4,
    fps: 2.6,
    motion: 'walk',
    caption: '疲惫的现实晨光',
  },
  cowboy: {
    file: 'cowboy.webp',
    frames: 4,
    fps: 2.6,
    motion: 'pose',
    caption: '只说两句话的警告',
  },
  rebekah: {
    file: 'rebekah.webp',
    frames: 4,
    fps: 3.0,
    motion: 'pose',
    caption: '沉默俱乐部的歌声',
  },
  // 精选级 A · 蓝丝绒 Blue Velvet (2)
  jeffrey: {
    file: 'jeffrey.webp',
    frames: 4,
    fps: 3.4,
    motion: 'walk',
    caption: '百叶窗后的手电光',
  },
  sandy: {
    file: 'sandy.webp',
    frames: 4,
    fps: 2.8,
    motion: 'pose',
    caption: '知更鸟归来之梦',
  },
  // 精选级 A · 妖夜慌踪 Lost Highway (2)
  fred: {
    file: 'fred.webp',
    frames: 4,
    fps: 3.6,
    motion: 'pose',
    caption: '狂躁的萨克斯独奏',
  },
  renee: {
    file: 'renee.webp',
    frames: 4,
    fps: 3.0,
    motion: 'pose',
    caption: '黑发与金发的回眸',
  },
  // 精选级 A · 橡皮头 Eraserhead (2)
  baby: {
    file: 'baby.webp',
    frames: 4,
    fps: 2.4,
    motion: 'pose',
    caption: '绷带中的夜啼',
  },
  ladyrad: {
    file: 'ladyrad.webp',
    frames: 4,
    fps: 3.0,
    motion: 'pose',
    caption: '天堂里一切都很好',
  },
  // 精选级 A · 我心狂野 Wild at Heart (2)
  lula: {
    file: 'lula.webp',
    frames: 4,
    fps: 3.8,
    motion: 'walk',
    caption: '红鞋轻叩公路梦',
  },
  bobbyperu: {
    file: 'bobbyperu.webp',
    frames: 4,
    fps: 3.6,
    motion: 'pose',
    caption: '沙漠恶意的狂笑',
  },
  // 精选级 A · 沙丘 Dune (1)
  baron: {
    file: 'baron.webp',
    frames: 4,
    fps: 3.0,
    motion: 'pose',
    caption: '悬浮的暴虐阴影',
  },
  // 精选级 A · 史崔特先生的故事 The Straight Story (1)
  alvin: {
    file: 'alvin.webp',
    frames: 4,
    fps: 3.0,
    motion: 'walk',
    caption: '割草机穿越中西部',
  },
  // 精选级 A · 内陆帝国 Inland Empire (1)
  rabbit: {
    file: 'rabbit.webp',
    frames: 4,
    fps: 2.4,
    motion: 'pose',
    caption: '笑声罐头里的凝视',
  },
};

export function hasSprite(id: string): boolean {
  return id in SPRITE_MAP;
}
