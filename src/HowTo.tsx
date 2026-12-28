import { useState } from 'react';
import { LEVELS } from './levels';
import { CHARACTERS } from './data/characters';
import type { Lang } from './i18n';

/**
 * 玩法说明 · HOW TO PLAY
 *
 * 一页把全部玩法讲清楚：目标、操作、计分、每日。支持中英双语。
 */

interface Page {
  id: 'link' | 'expedition' | 'quiz' | 'memory' | 'dossier' | 'daily';
  mark: string;
  zh: string;
  en: string;
  color: string;
  goalZh: string;
  goalEn: string;
  stepsZh: string[];
  stepsEn: string[];
  tipZh: string;
  tipEn: string;
}

const UNI_COUNT = new Set(CHARACTERS.map((c) => c.u)).size;

const PAGES: Page[] = [
  {
    id: 'link',
    mark: 'LINK',
    zh: '红房间连连看',
    en: 'LINK MATCH',
    color: '#ff5a5a',
    goalZh: '把两张同一位角色的卡片连起来，清空棋盘。',
    goalEn: 'Connect pairs of identical character cards to clear the board.',
    stepsZh: [
      '连线最多拐两个弯，路线不能被别的牌挡住。',
      '点「提示」会指出一对可以连的牌；「洗牌」重排剩余卡片；「咖啡」回补时间。',
      '连对越快，连击越高，时间回补越多；青色 ⇄ 框预示换位，猩红 ⏳ 框为限时腐化牌（抢先消除加分回时）。',
      '可在开局前携同行者与皮肤出战；随时暂停或打开设置都会自动冻结计时。',
    ],
    stepsEn: [
      'Paths may make at most two 90° turns and cannot pass through other cards.',
      'Use Hint to spotlight a safe pair, Shuffle to rearrange remaining tiles, and Coffee to restore time.',
      'Faster matches build higher combos and bonus time. Cyan ⇄ frames warn of upcoming swaps; crimson ⏳ frames mark urgent corrupted tiles (rescue them for bonus points and time).',
      'Bring a companion and equipped skins into battle; pausing or opening Settings freezes the timer.',
    ],
    tipZh: `共 ${LEVELS.length} 关，后期会出现重力、红幕、停电、换位与腐化。`,
    tipEn: `${LEVELS.length} levels featuring gravity, velvet curtains, blackouts, swaps, and corruption.`,
  },
  {
    id: 'expedition',
    mark: 'ROGUELIKE',
    zh: '红房间四夜远征',
    en: 'FOUR-NIGHT EXPEDITION',
    color: '#e04858',
    goalZh: '一命连续闯过四夜逐步升级的林奇棋盘，构筑你的遗物流派。',
    goalEn: 'Survive four escalating Lynchian boards in a single run and build your relic synergy.',
    stepsZh: [
      '每通过一夜，从随机 3 件林奇遗物中三选一强化属性（加时、加道具、护盾、分数倍率或腐化加成）。',
      '四夜依次叠加重力、腐化、红幕菱形与黑屋停电换位，可随时暂停或撤离结算。',
      '通关可获高额梦境票，并解锁「失踪的磁带」隐藏录音档。',
    ],
    stepsEn: [
      'After each night, draft 1 of 3 random Lynchian relics (extra time, items, mistake shield, score multiplier, or corruption bonuses).',
      'Each night escalates with gravity, corruption, diamond curtains, blackouts, and swaps. Pause or retreat anytime.',
      'Clearing all four nights awards bonus Dream Tickets and unlocks hidden reels in The Missing Tapes.',
    ],
    tipZh: '劳拉的吊坠盒能挡下每夜首次失误，双层镀金铲子配合腐化关卡收益极高。',
    tipEn: 'Laura’s Heart Locket absorbs your first mistake each night; the Gold Shovel shines on corruption boards.',
  },
  {
    id: 'quiz',
    mark: 'QUIZ',
    zh: '档案指认',
    en: 'CASE FILE',
    color: '#c08aff',
    goalZh: '看脸、看台词、看出处，从四个选项里认出梦中人。',
    goalEn: 'Identify dreamers by face, profile quote, or film from four options.',
    stepsZh: [
      '题型有四种：这是谁 / 这句台词属于谁 / 出自哪部作品 / 哪句是 TA 的台词。',
      '连对加成，失误扣命；不同模式的时间与命数不同。',
      '「静默俱乐部」全程看不见脸，只凭台词与出处指认。',
    ],
    stepsEn: [
      'Four prompt types: Who is this / Whose quote / Which work / Which line fits.',
      'Streaks boost score while misses cost lives. Each mode sets its own clock and lives.',
      'Club Silencio hides every portrait — identify purely from text clues.',
    ],
    tipZh: `答完之后会给答案与作品出处，顺手就把 ${CHARACTERS.length} 位角色记下来了。`,
    tipEn: `Every answer reveals the character and work — a quick way to learn all ${CHARACTERS.length} dossiers.`,
  },
  {
    id: 'memory',
    mark: 'MEMORY',
    zh: '红房间翻牌',
    en: 'MEMORY',
    color: '#40d8e0',
    goalZh: '翻开红幕，找出同一张面孔的两张牌。',
    goalEn: 'Part the red curtain and match pairs of identical faces.',
    stepsZh: [
      '开局会先亮一遍所有牌，点任意处跳过。',
      '步数越少、用时越短，星级越高。',
      '牌桌从 4×3 一直到 6×6（最多 18 对）。',
    ],
    stepsEn: [
      'All cards flash face-up at the start — tap anywhere to skip the preview.',
      'Fewer moves and faster clears earn higher star ratings.',
      'Board sizes range from 4×3 up to 6×6 (18 pairs).',
    ],
    tipZh: '先记边角与同作品的面孔，通常更容易凑成对。',
    tipEn: 'Memorize corners and same-film faces first for faster clears.',
  },
  {
    id: 'dossier',
    mark: 'DOSSIER',
    zh: '一桩命案',
    en: 'DOSSIER',
    color: '#ffd870',
    goalZh: '每轮三张同作品的档案卡 + 一句线索，把对的卡推给库珀。',
    goalEn: 'Each round shows three suspects from the same universe plus one clue — slide the right file to Cooper.',
    stepsZh: [
      '线索分三种：档案摘录、出处、排除证词。',
      '点错扣时间并断连击；「直觉」可以看提示，但会扣分。',
      '「一桩命案」8 轮共用 60 秒；「长夜马拉松」每轮 12 秒、3 次失误收工。',
    ],
    stepsEn: [
      'Three clue types: File Excerpt, Film Check, and Elimination Testimony.',
      'Wrong picks cost time and reset your streak; Intuition reveals a hint for a small score penalty.',
      'Single Case gives 60s for 8 rounds; Long Night Marathon gives 12s per round with 3 strikes.',
    ],
    tipZh: '先按作品线排除，再看谁的档案里出现过那句话。',
    tipEn: 'Eliminate by film title first, then match the exact detail in the clue.',
  },
  {
    id: 'daily',
    mark: 'DAILY',
    zh: '每日梦境',
    en: 'DAILY',
    color: '#ff9a1a',
    goalZh: '每天的棋盘、题目与牌桌都由日期决定：同一天，所有人一样。',
    goalEn: 'Every daily board, quiz, and memory deck is seeded by date — identical for all players.',
    stepsZh: [
      '四种玩法各有一份每日挑战，完成会记进日历（每日指认答对 3 题以上才算完成）。',
      '同一天四种全清 =「四重梦境」，日历上会亮金框。',
      '日历与最近战绩都在「梦境日志」里，可以生成分享卡。',
    ],
    stepsEn: [
      'All four modes feature a daily challenge logged to your calendar (Daily Quiz requires 3+ correct).',
      'Clearing all four on the same day earns a golden Fourfold Dream border.',
      'Review past dates and export share cards anytime in Dream Journal.',
    ],
    tipZh: '每天来一次，连续天数会一直累加。',
    tipEn: 'Check in each day to keep your streak alive.',
  },
];

export function HowTo({
  onClose,
  initial,
  lang = 'zh',
}: {
  onClose: () => void;
  initial?: Page['id'];
  lang?: Lang;
}) {
  const en = lang === 'en';
  const [i, setI] = useState(() => Math.max(0, PAGES.findIndex((p) => p.id === (initial ?? 'link'))));
  const page = PAGES[i];
  return (
    <div className="overlay" onClick={onClose}>
      <div className="panel howto-panel" onClick={(e) => e.stopPropagation()} style={{ ['--accent' as string]: page.color, ['--glow' as string]: page.color }}>
        <button className="close" onClick={onClose} aria-label={en ? 'Close' : '关闭'}>
          ✕
        </button>
        <div className="eyebrow">{en ? 'HOW TO PLAY' : 'HOW TO PLAY · 玩法说明'}</div>
        <div className="howto-tabs">
          {PAGES.map((p, idx) => (
            <button
              key={p.id}
              className={'howto-tab' + (idx === i ? ' on' : '')}
              onClick={() => setI(idx)}
              style={idx === i ? { borderColor: p.color, boxShadow: `0 0 18px -6px ${p.color}` } : undefined}
            >
              {p.mark}
            </button>
          ))}
        </div>
        <div className="howto-head">
          <div className="howto-mark" style={{ color: page.color }}>
            {page.mark}
          </div>
          <h2>{en ? page.en : page.zh}</h2>
          <div className="sub">{en ? page.zh : page.en}</div>
        </div>
        <p className="howto-goal">{en ? page.goalEn : page.goalZh}</p>
        <ol className="howto-steps">
          {(en ? page.stepsEn : page.stepsZh).map((s, k) => (
            <li key={k}>{s}</li>
          ))}
        </ol>
        <div className="howto-tip">
          <b>{en ? 'Tip' : '提示'}</b>
          {en ? page.tipEn : page.tipZh}
        </div>
        <div className="howto-foot">
          <span>
            {i + 1} / {PAGES.length}
          </span>
          <div className="row" style={{ margin: 0 }}>
            <button className="btn sm" onClick={() => setI((v) => Math.max(0, v - 1))} disabled={i === 0}>
              {en ? '‹ Prev' : '‹ 上一页'}
            </button>
            {i < PAGES.length - 1 ? (
              <button className="btn sm primary" onClick={() => setI((v) => Math.min(PAGES.length - 1, v + 1))}>
                {en ? 'Next ›' : '下一页 ›'}
              </button>
            ) : (
              <button className="btn sm primary" onClick={onClose}>
                {en ? 'Start Dreaming' : '开始做梦'}
              </button>
            )}
          </div>
        </div>
        <p className="howto-count">
          {en
            ? `${CHARACTERS.length} faces across ${UNI_COUNT} universes · 100% playable offline`
            : `${CHARACTERS.length} 张面孔来自 ${UNI_COUNT} 条作品线 · 全部离线可玩`}
        </p>
      </div>
    </div>
  );
}
