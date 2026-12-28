import type { Save } from '../storage';

/**
 * 跨模式叙事主线：「失踪的磁带 · 红房间录音档」
 * 12 卷按玩法进度自然解锁的档案磁带，将连连看、每日挑战、人物指认、翻牌、案卷推理与四夜远征串联成完整合集。
 */
export interface StoryTape {
  id: string;
  code: string;
  titleZh: string;
  titleEn: string;
  recordedAt: string;
  speakerZh: string;
  speakerEn: string;
  unlockHintZh: string;
  unlockHintEn: string;
  relatedCharId: string;
  bodyZh: string[];
  bodyEn: string[];
  isUnlocked: (p: Save) => boolean;
}

const totalDailyClears = (p: Save): number =>
  (p.progress.daily.cleared?.length ?? 0) +
  (p.progress.daily.quizCleared?.length ?? 0) +
  (p.progress.daily.memoryCleared?.length ?? 0) +
  (p.progress.daily.dossierCleared?.length ?? 0);

const clearedLevelCount = (p: Save): number =>
  Object.values(p.stars).filter((s) => s > 0).length;

const seenCharCount = (p: Save): number =>
  Object.values(p.seen).filter((n) => n > 0).length;

export const STORY_TAPES: StoryTape[] = [
  {
    id: 'tape-01',
    code: 'TAPE 01 · SIDE A',
    titleZh: '2 月 24 日，上午 11:30',
    titleEn: 'Feb 24, 11:30 AM',
    recordedAt: 'TWIN PEAKS HIGHWAY · 02:14',
    speakerZh: '记录员：戴尔·库珀',
    speakerEn: 'Recorder: Dale Cooper',
    unlockHintZh: '通关主线第 1 关解锁',
    unlockHintEn: 'Clear Level 1 to unlock',
    relatedCharId: 'cooper',
    bodyZh: [
      '「戴安，我刚驶过双峰镇界牌。路边的花旗松比报告里更高，空气里有一股刚切开的松木味和极淡的焦糖烟气。」',
      '「奇怪的是，镇上每一张面孔看起来都成双成对——好像同一段记忆在不同房间里被冲印了两份。只要把它们重新连回彼此，整张桌面的电流就会安静下来。」',
    ],
    bodyEn: [
      '“Diane, I just crossed the Twin Peaks town line. The Douglas firs are taller than the briefing suggested, and the air smells of fresh cedar and faint burnt sugar.”',
      '“Oddly, every face in this town seems to arrive in pairs—as if the same memory were printed twice in adjacent rooms. When they reconnect, the static settles.”',
    ],
    isUnlocked: (p) => (p.stars[1] ?? 0) > 0 || p.unlocked >= 2,
  },
  {
    id: 'tape-02',
    code: 'TAPE 02 · SIDE A',
    titleZh: '渗入红幕的电流',
    titleEn: 'Current Behind the Velvet',
    recordedAt: 'GREAT NORTHERN · ROOM 315',
    speakerZh: '记录员：戴尔·库珀',
    speakerEn: 'Recorder: Dale Cooper',
    unlockHintZh: '通关主线第 5 关解锁',
    unlockHintEn: 'Clear Level 5 to unlock',
    relatedCharId: 'mfap',
    bodyZh: [
      '「昨晚房间里的台灯熄了三次。每次陷入黑暗，我都听见有人在走廊尽头把两张档案悄悄调换了位置。」',
      '「如果你也被困在停电里，别慌——只要凭记忆连出一对正确的面孔，保险丝就会重新接通。这里的规则从来不是惩罚，而是提醒你记住你刚才看见过谁。」',
    ],
    bodyEn: [
      '“The desk lamp died three times last night. Every time darkness fell, someone at the end of the hall quietly swapped two case files.”',
      '“If you get caught in a blackout, do not panic—connect a single pair from memory and the circuit snaps back. The rules here are not punishment; they ask whether you were truly looking.”',
    ],
    isUnlocked: (p) => (p.stars[5] ?? 0) > 0 || p.unlocked >= 6,
  },
  {
    id: 'tape-03',
    code: 'TAPE 03 · SIDE A',
    titleZh: '第一幕结案备忘',
    titleEn: 'Act I Closing Memo',
    recordedAt: 'SHERIFF STATION · DESK B',
    speakerZh: '记录员：哈里·S·杜鲁门',
    speakerEn: 'Recorder: Sheriff Truman',
    unlockHintZh: '通关主线第 10 关（第一幕终章）解锁',
    unlockHintEn: 'Clear Level 10 (Act I Finale) to unlock',
    relatedCharId: 'truman',
    bodyZh: [
      '「库珀把镇上所有的线索贴满了一整面黑板。他说这不只是一座小镇的案子——从兰伯顿的蓝丝绒，到工业城里不停作响的暖气片，所有通道在地下都是相通的。」',
      '「第一幕结束了，但咖啡壶还热着。如果你准备走进红幕后面，记得把上一关剩下的咖啡和提示留到真正卡住的那一刻。」',
    ],
    bodyEn: [
      '“Cooper covered the entire briefing wall with portraits. He says this goes beyond one logging town—from Lumberton’s velvet curtains to the hissing radiators of an industrial city, every hallway connects underground.”',
      '“Act I is closed, yet the percolator is still hot. Carry your spare coffee into Act II.”',
    ],
    isUnlocked: (p) => (p.stars[10] ?? 0) > 0 || p.unlocked >= 11,
  },
  {
    id: 'tape-04',
    code: 'TAPE 04 · SIDE A',
    titleZh: '蓝玫瑰加密频道',
    titleEn: 'Blue Rose Encrypted Channel',
    recordedAt: 'PHILADELPHIA BUREAU · 1989',
    speakerZh: '记录员：戈登·科尔',
    speakerEn: 'Recorder: Gordon Cole',
    unlockHintZh: '通关主线第 20 关（第二幕终章）解锁',
    unlockHintEn: 'Clear Level 20 (Act II Finale) to unlock',
    relatedCharId: 'gordon',
    bodyZh: [
      '「阿尔伯特，把助听器调大两格！杰弗里斯刚才在走廊里出现了一秒钟，留下一句『我们活在梦境之中』就化成了电流。」',
      '「红幕正在腐化档案桌上的相片。如果在倒计时耗尽前救下它们，整段记忆就能多争取三秒钟的清醒时间。」',
    ],
    bodyEn: [
      '“ALBERT, TURN THE DIAL UP TWO NOTCHES! Jeffries appeared in the corridor for a single second, said we live inside a dream, and dissolved into static.”',
      '“The Red Curtain is corrupting photographs on the desk. Rescue them before the ring closes and you buy yourself precious seconds of lucidity.”',
    ],
    isUnlocked: (p) => (p.stars[20] ?? 0) > 0 || p.unlocked >= 21,
  },
  {
    id: 'tape-05',
    code: 'TAPE 05 · SIDE A',
    titleZh: '现在是什么年份？',
    titleEn: 'What Year Is This?',
    recordedAt: 'ODESSA HIGHWAY · 04:30',
    speakerZh: '记录员：戴安',
    speakerEn: 'Recorder: Diane',
    unlockHintZh: '累计通关 30 关以上解锁',
    unlockHintEn: 'Clear at least 30 main levels to unlock',
    relatedCharId: 'diane',
    bodyZh: [
      '「穿过 430 英里界碑以后，车窗外的旅馆换了名字，连我们自己的名字也开始松动。」',
      '「你已经走完了超过一半的档案。如果你开始在《穆赫兰道》的片场里看见双峰镇的松树，别怀疑你的眼睛——这本合集本来就是同一场长梦的切片。」',
    ],
    bodyEn: [
      '“Past the 430-mile marker, the motel outside the windshield changed its name, and our own names began to loosen.”',
      '“You have crossed more than half the archive. If you start seeing Twin Peaks pines on a Mulholland Drive set, trust your eyes—the whole collection is one continuous dream.”',
    ],
    isUnlocked: (p) => clearedLevelCount(p) >= 30 || (p.stars[30] ?? 0) > 0,
  },
  {
    id: 'tape-06',
    code: 'TAPE 06 · SIDE A',
    titleZh: '最后的螺旋',
    titleEn: 'The Last Spiral',
    recordedAt: 'THE WHITE LODGE · ARCHIVE 50',
    speakerZh: '记录员：巨人 / 消防员',
    speakerEn: 'Recorder: The Fireman',
    unlockHintZh: '通关主线第 50 关终章解锁',
    unlockHintEn: 'Clear Level 50 Finale to unlock',
    relatedCharId: 'giant',
    bodyZh: [
      '「记住 430。理查德与琳达。一石二鸟。全部五十段棋盘都已归位，银幕上的金色光球终于停止了晃动。」',
      '「你已经走完了所有五幕主线。但红房间从不真正关门——真正的旅人会在每日暗房与四夜远征里再次回到这里。」',
    ],
    bodyEn: [
      '“Remember 430. Richard and Linda. Two birds with one stone. All fifty boards have settled into alignment, and the golden orb stops trembling.”',
      '“You have completed all five acts. Yet the Red Room never truly closes—return in the Daily Darkroom and the Four-Night Expedition.”',
    ],
    isUnlocked: (p) => (p.stars[50] ?? 0) > 0,
  },
  {
    id: 'tape-07',
    code: 'TAPE 07 · SIDE B',
    titleZh: '每日暗房的冲印单',
    titleEn: 'Daily Darkroom Contact Sheet',
    recordedAt: 'CLUB SILENCIO · 02:00',
    speakerZh: '记录员：沉默俱乐部报幕人',
    speakerEn: 'Recorder: Club Silencio Emcee',
    unlockHintZh: '完成任意一次每日挑战解锁',
    unlockHintEn: 'Complete any Daily Challenge to unlock',
    relatedCharId: 'emcee',
    bodyZh: [
      '「没有乐队，一切都是录音。每一天零点，暗房都会按当天的日期重新显影出一套全新的棋盘与案卷，而且只给你一次机会。」',
      '「今天你已经签收了第一张暗房冲印单。明天午夜过后，同样的旋律会换一副面孔再度响起。」',
    ],
    bodyEn: [
      '“No hay banda—it is all a tape recording. At midnight each day, the darkroom develops a fresh board and case file keyed to the calendar, with a single shot.”',
      '“You have signed off your first daily contact sheet. Tomorrow after midnight, the same melody returns in a new disguise.”',
    ],
    isUnlocked: (p) => totalDailyClears(p) >= 1,
  },
  {
    id: 'tape-08',
    code: 'TAPE 08 · SIDE B',
    titleZh: '三日不间断的咖啡',
    titleEn: 'Three Consecutive Cups',
    recordedAt: 'DOUBLE R DINER · BOOTH 4',
    speakerZh: '记录员：诺玛·詹宁斯',
    speakerEn: 'Recorder: Norma Jennings',
    unlockHintZh: '每日挑战连续达成 3 天（或累计完成 5 次每日挑战）解锁',
    unlockHintEn: 'Reach a 3-day Daily streak (or 5 total daily clears)',
    relatedCharId: 'norma',
    bodyZh: [
      '「连续三个清晨都准时推开双 R 餐厅的门，樱桃派刚出炉，咖啡壶正冒着白气。镇上真正留得住秘密的人，靠的从来不是一时灵感，而是日复一日的耐心。」',
    ],
    bodyEn: [
      '“Three mornings in a row pushing open the Double R door right as the cherry pie comes out of the oven. In this town, the people who uncover the truth rely on patience, not luck.”',
    ],
    isUnlocked: (p) => p.progress.daily.longest >= 3 || totalDailyClears(p) >= 5,
  },
  {
    id: 'tape-09',
    code: 'TAPE 09 · SIDE B',
    titleZh: '面孔背后的档案编号',
    titleEn: 'Faces Behind the Index',
    recordedAt: 'ARCHIVES · DRAWER 030',
    speakerZh: '记录员：阿尔伯特·罗森菲尔德',
    speakerEn: 'Recorder: Albert Rosenfield',
    unlockHintZh: '在收藏馆收录至少 30 位角色解锁',
    unlockHintEn: 'Unlock at least 30 characters in the Gallery',
    relatedCharId: 'albert',
    bodyZh: [
      '「三十份面孔档案已经归档。老实说，我原本以为你们在认清第十张脸之前就会把《双峰》和《穆赫兰道》混成一锅粥。」',
      '「点开任何一张已收录的肖像，里面现在不仅有真实的台词与出处，还有他们彼此之间隐秘的关联线——沿着关系网点下去，你会发现整座林奇宇宙其实是一张闭环地图。」',
    ],
    bodyEn: [
      '“Thirty character dossiers cataloged. Frankly, I expected you to confuse Twin Peaks with Mulholland Drive before card number ten.”',
      '“Open any unlocked portrait: every dossier now carries verified dialogue, cast credits, and clickable relationship threads linking the entire Lynchian map.”',
    ],
    isUnlocked: (p) => seenCharCount(p) >= 30,
  },
  {
    id: 'tape-10',
    code: 'TAPE 10 · SIDE B',
    titleZh: '全宇宙的档案柜',
    titleEn: 'Cabinet of Ten Universes',
    recordedAt: 'ARCHIVES · DRAWER 080',
    speakerZh: '记录员：木头女士',
    speakerEn: 'Recorder: The Log Lady',
    unlockHintZh: '在收藏馆收录至少 80 位角色解锁',
    unlockHintEn: 'Unlock at least 80 characters in the Gallery',
    relatedCharId: 'loglady',
    bodyZh: [
      '「我的圆木说，你已经认出了八十张穿越银幕的面孔。从 1977 年黑白胶片里的亨利，到 2017 年在紫海尽头沉默的奈朵，他们全都被妥善收进了这座纸面档案柜。」',
      '「当一百二十张面孔全部亮起的那天，森林里的风就会告诉你最后一个名字。」',
    ],
    bodyEn: [
      '“My log says you have recognized eighty faces across the screen—from Henry in 1977 monochrome to Naido at the edge of the Mauve Zone in 2017.”',
      '“When all one hundred and twenty portraits stand illuminated, the wind in the pines will speak the final name.”',
    ],
    isUnlocked: (p) => seenCharCount(p) >= 80,
  },
  {
    id: 'tape-11',
    code: 'TAPE 11 · SIDE B',
    titleZh: '审讯室与翻牌桌的侧写',
    titleEn: 'Interrogation & Memory Notes',
    recordedAt: 'SHERIFF STATION · ROOM 2',
    speakerZh: '记录员：塔米·普雷斯顿',
    speakerEn: 'Recorder: Tammy Preston',
    unlockHintZh: '完成至少 1 局「人物指认 / 翻牌记忆 / 红房间案卷」任意附加玩法解锁',
    unlockHintEn: 'Complete at least 1 Quiz, Memory, or Dossier run',
    relatedCharId: 'tammy',
    bodyZh: [
      '「除了主线连连看之外，蓝玫瑰专案组还保留了三套侧写测试：凭台词与线索辨认面孔的『人物指认』、还原暗房底片的『翻牌记忆』，以及逐条剥离线索的『红房间案卷』。」',
      '「所有模式的战绩都会汇入同一本案件簿，也都能为你赢取兑换红幕演出的梦境票。」',
    ],
    bodyEn: [
      '“Beyond the main link board, the Blue Rose Task Force maintains three profiling drills: Character Quiz, Darkroom Memory, and Case Dossier.”',
      '“Every run feeds the same Case Journal and awards Dream Tickets toward Red Curtain performances.”',
    ],
    isUnlocked: (p) =>
      p.progress.quiz.rounds > 0 ||
      p.progress.memory.wins > 0 ||
      p.progress.dossier.wins > 0 ||
      p.progress.dossier.rounds > 0,
  },
  {
    id: 'tape-12',
    code: 'TAPE 12 · SECRET',
    titleZh: '第四夜之后：带出红房间的遗物',
    titleEn: 'After the Fourth Night',
    recordedAt: 'THE BLACK LODGE · EXIT',
    speakerZh: '记录员：菲利普·杰弗里斯',
    speakerEn: 'Recorder: Phillip Jeffries',
    unlockHintZh: '在「红房间四夜远征」模式中通关全部 4 夜解锁',
    unlockHintEn: 'Clear all 4 Nights in Red Room Expedition to unlock',
    relatedCharId: 'jeffries',
    bodyZh: [
      '「你带着三件遗物活过了整整四夜——黑咖啡保温壶、蓝钥匙、或者那把镀了双层金漆的铲子。很少有人能连续穿过松林外围、午夜餐厅、红幕夹缝与黑屋深处而不迷失方向。」',
      '「磁带转到了尽头。下一次按下倒带键时，棋盘会换一套全新的随机种子，但你已经听懂了这片森林的频率。」',
    ],
    bodyEn: [
      '“You carried three relics through all four nights—from the outer pines to the Black Lodge floor—without losing the thread.”',
      '“The cassette has reached the end of Side B. Press rewind for a fresh seed whenever you are ready to step back behind the curtain.”',
    ],
    isUnlocked: (p) => (p.expeditionBest?.wins ?? 0) >= 1,
  },
];

export interface TapeSummary {
  unlockedIds: string[];
  unreadIds: string[];
  total: number;
}

export function evaluateStoryTapes(profile: Save): TapeSummary {
  const readSet = new Set(profile.readTapes ?? []);
  const unlockedIds: string[] = [];
  const unreadIds: string[] = [];
  for (const tape of STORY_TAPES) {
    if (tape.isUnlocked(profile)) {
      unlockedIds.push(tape.id);
      if (!readSet.has(tape.id)) unreadIds.push(tape.id);
    }
  }
  return { unlockedIds, unreadIds, total: STORY_TAPES.length };
}
