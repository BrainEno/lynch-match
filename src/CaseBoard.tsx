import { useMemo } from 'react';
import { CHARACTERS, UNI } from './data/characters';
import { TALISMANS } from './expedition/logic';
import { CHAPTERS, CHAPTER_MASTERY_STARS, LEVELS } from './levels';
import { collectionByUniverse, currentStreak, dailyDoneOn, dailyQuizDoneOn, dailyMemoryDoneOn, dailyDossierDoneOn, emptyDossier, longestPerfectRun, quizBest } from './progress';
import { dateKey } from './daily';
import { getLang } from './i18n';
import type { Save } from './storage';

interface Props {
  profile: Save;
  onBack: () => void;
}

/** 翻牌牌桌的固定顺序：用于统计与排序（与 Memory.tsx 的 SIZES 保持一致） */
const MEMORY_SIZE_IDS = ['4x3', '4x4', '4x5', '4x6', '6x4', '6x5', '6x6'];

interface Ach {
  id: string;
  name: string;
  desc: string;
  ok: boolean;
}

export function CaseBoard({ profile, onBack }: Props) {
  const lang = getLang(profile.settings.lang);
  const en = lang === 'en';
  const today = dateKey();
  const seenN = CHARACTERS.filter((c) => (profile.seen[c.id] ?? 0) > 0).length;
  const totalStars = Object.values(profile.stars).reduce((a, b) => a + b, 0);
  const clearedLevels = LEVELS.filter((l) => (profile.stars[l.id] || 0) > 0).length;
  const streak = currentStreak(profile.progress.daily, today);
  const byUni = useMemo(() => collectionByUniverse(profile.seen), [profile.seen]);
  const quiz = profile.progress.quiz;
  const mem = profile.progress.memory;
  const memWins = mem?.wins ?? 0;
  const memSizes = Object.keys(mem?.best ?? {}).length;
  const dossier = profile.progress.dossier ?? emptyDossier();
  const exp = profile.expeditionBest;

  const achievements: Ach[] = [
    { id: 'l1', name: en ? 'First Cup of Coffee' : '第一杯咖啡', desc: en ? 'Clear Level 1' : '通关第 1 关', ok: (profile.stars[1] || 0) > 0 },
    { id: 'l10', name: en ? 'Red Room Regular' : '红房间常客', desc: en ? 'Clear 10 levels' : '通关 10 个关卡', ok: clearedLevels >= 10 },
    { id: 'l30', name: en ? 'End of the Dream' : '梦境尽头', desc: en ? `Clear all ${LEVELS.length} levels` : `通关全部 ${LEVELS.length} 关`, ok: clearedLevels >= LEVELS.length },
    ...CHAPTERS.map((chapter) => {
      const chapterStars = LEVELS
        .filter((level) => level.id >= chapter.firstLevel && level.id <= chapter.lastLevel)
        .reduce((sum, level) => sum + (profile.stars[level.id] ?? 0), 0);
      return {
        id: `chapter-${chapter.id}`,
        name: en ? `${chapter.subtitle} Master` : `${chapter.id} 幕精通`,
        desc: en ? `Earn ${CHAPTER_MASTERY_STARS} stars in ${chapter.subtitle}` : `${chapter.title}累计 ${CHAPTER_MASTERY_STARS} 星`,
        ok: chapterStars >= CHAPTER_MASTERY_STARS,
      };
    }),
    { id: 's45', name: en ? 'Star Collector' : '三星收藏家', desc: en ? 'Collect 60 total stars' : '累计获得 60 颗星', ok: totalStars >= 60 },
    { id: 's90', name: en ? 'Perfect Dream' : '完美梦境', desc: en ? '3 stars on every level' : '全部关卡三星', ok: clearedLevels > 0 && totalStars >= LEVELS.length * 3 },
    { id: 'c20', name: en ? 'Familiar Faces' : '面孔初识', desc: en ? 'Unlock 20 characters' : '收录 20 位角色', ok: seenN >= 20 },
    { id: 'c70', name: en ? 'Complete Archive' : '全员档案', desc: en ? `Unlock all ${CHARACTERS.length} characters` : `收录全部 ${CHARACTERS.length} 位角色`, ok: seenN >= CHARACTERS.length },
    { id: 'd1', name: en ? 'Dreamer Tonight' : '今夜入梦', desc: en ? 'Clear 1 daily challenge' : '完成一次每日挑战', ok: profile.progress.daily.cleared.length >= 1 },
    { id: 'd3', name: en ? 'Three-Night Streak' : '连续入梦', desc: en ? '3-day daily streak' : '每日挑战连续 3 天', ok: profile.progress.daily.longest >= 3 },
    { id: 'd7', name: en ? 'Seven Nights Awake' : '一周不醒', desc: en ? '7-day daily streak' : '每日挑战连续 7 天', ok: profile.progress.daily.longest >= 7 },
    {
      id: 'dall',
      name: en ? 'Fourfold Dream' : '四重梦境',
      desc: en ? 'Clear all 4 daily modes in one day' : '同一天完成四种每日挑战',
      ok: (profile.progress.daily.cleared ?? []).some(
        (d) =>
          (profile.progress.daily.quizCleared ?? []).includes(d) &&
          (profile.progress.daily.memoryCleared ?? []).includes(d) &&
          (profile.progress.daily.dossierCleared ?? []).includes(d),
      ),
    },
    { id: 'q10', name: en ? 'Junior Agent' : '初级探员', desc: en ? 'Answer 10 Quiz questions right' : '档案指认累计答对 10 题', ok: quiz.correct >= 10 },
    { id: 'qscore', name: en ? 'Master Detective' : '神探', desc: en ? 'Score 1,500 in a Quiz run' : '档案指认单局 1500 分', ok: quiz.bestScore >= 1500 },
    { id: 'm1', name: en ? 'Curtain Rises' : '幕布初开', desc: en ? 'Clear 1 Memory game' : '完成一局红房间翻牌', ok: memWins >= 1 },
    { id: 'm3', name: en ? 'Memory Web' : '记忆如网', desc: en ? 'Clear 4 Memory board sizes' : '翻牌通关 4 种难度', ok: memSizes >= 4 },
    { id: 'm4', name: en ? 'Beyond the Curtain' : '红幕尽头', desc: en ? 'Clear all Memory sizes (incl. 6-col)' : '翻牌通关全部难度（含 6 列牌桌）', ok: memSizes >= MEMORY_SIZE_IDS.length },
    { id: 'ds1', name: en ? 'First Case Closed' : '第一位探员', desc: en ? 'Close 1 Dossier case' : '在一桩命案里结案', ok: dossier.wins >= 1 },
    { id: 'ds10', name: en ? 'Archive Regular' : '档案室常客', desc: en ? 'Close 10 Dossier cases' : '累计结案 10 桩', ok: dossier.wins >= 10 },
    { id: 'dsCombo', name: en ? 'Price of Intuition' : '直觉的代价', desc: en ? 'Hit a ×6 streak in Dossier' : '一桩命案里连对 6 次', ok: dossier.bestStreak >= 6 },
    { id: 'ds1000', name: en ? 'Midnight Inspector' : '深夜探长', desc: en ? 'Score 1,000 in Dossier' : '一桩命案单局 1000 分', ok: dossier.bestScore >= 1000 },
    { id: 'qsilent', name: en ? 'Club Silencio' : '静默俱乐部', desc: en ? 'Score 800 in no-face mode' : '在看不见脸的模式下拿到 800 分', ok: quizBest(quiz, 'silent') >= 800 },
    { id: 'qflash', name: en ? 'Quick Draw' : '闪电手', desc: en ? 'Score 1,200 in Flash mode' : '闪电模式单局 1200 分', ok: quizBest(quiz, 'flash') >= 1200 },
    { id: 'qmarathon', name: en ? 'Long Night' : '长夜漫漫', desc: en ? 'Score 3,000 in Marathon mode' : '马拉松模式单局 3000 分', ok: quizBest(quiz, 'marathon') >= 3000 },
    { id: 'd30', name: en ? 'Lost in Time' : '晨昏不分', desc: en ? '30-day daily streak' : '每日挑战连续 30 天', ok: profile.progress.daily.longest >= 30 },
    { id: 'p7', name: en ? 'Fourfold ×7' : '四重梦境 ×7', desc: en ? '7 consecutive Fourfold Dream days' : '连续 7 天完成四种每日挑战', ok: longestPerfectRun(profile.progress.daily) >= 7 },
    { id: 'exp1', name: en ? 'Through the Curtain' : '穿越红幕', desc: en ? 'Clear the Four-Night Expedition once' : '通关一次红房间四夜远征', ok: (exp?.wins ?? 0) >= 1 },
    { id: 'exp3', name: en ? 'Lodge Veteran' : '黑屋常客', desc: en ? 'Clear the Expedition 3 times' : '累计通关 3 次四夜远征', ok: (exp?.wins ?? 0) >= 3 },
    { id: 'expRelics6', name: en ? 'Relic Collector' : '遗物收藏家', desc: en ? 'Discover 6 different Expedition relics' : '在四夜远征中收录 6 件不同遗物', ok: (exp?.relicsSeen?.length ?? 0) >= 6 },
    { id: 'expRelicsAll', name: en ? 'Complete Reliquary' : '红房间圣物全集', desc: en ? `Discover all ${TALISMANS.length} Expedition relics` : `收录全部 ${TALISMANS.length} 件远征遗物`, ok: (exp?.relicsSeen?.length ?? 0) >= TALISMANS.length },
  ];

  const got = achievements.filter((a) => a.ok).length;

  return (
    <div className="screen case-screen" style={{ ['--accent' as string]: '#c8283a', ['--glow' as string]: '#ff5a5a' }}>
      <div className="topbar">
        <button className="btn sm" onClick={onBack}>← {en ? 'Back' : '返回'}</button>
        <h2>{en ? 'Case Overview' : '案件总览'}</h2>
        <div style={{ flex: 1 }} />
        <div className="stat" style={{ letterSpacing: '.15em' }}>
          {en ? 'ACHIEVEMENTS' : '成就'} <b style={{ color: 'var(--vermilion)' }}>{got}</b> / {achievements.length}
        </div>
      </div>

      <div className="case-body">
        <div className="case-grid">
          <section className="case-card">
            <div className="eyebrow">{en ? 'LINK MATCH' : 'LINK MATCH · 连连看'}</div>
            <div className="case-big">{clearedLevels} <span className="case-big-sub">{en ? `/ ${LEVELS.length} levels` : `/ ${LEVELS.length} 关`}</span></div>
            <div className="case-line"><span>{en ? 'Total Stars' : '累计星星'}</span><b>{totalStars} / {LEVELS.length * 3}</b></div>
            <div className="case-bar"><i style={{ width: `${(clearedLevels / LEVELS.length) * 100}%` }} /></div>
          </section>

          <section className="case-card">
            <div className="eyebrow">{en ? 'DAILY CHALLENGES' : 'DAILY · 每日挑战'}</div>
            <div className="case-big">{streak} <span className="case-big-sub">{en ? 'day streak' : '天连连看连续'}</span></div>
            <div className="case-line"><span>{en ? 'Longest Streak' : '历史最长'}</span><b>{en ? `${profile.progress.daily.longest} days` : `${profile.progress.daily.longest} 天`}</b></div>
            <div className="case-line"><span>{en ? 'Daily Link' : '今日连连看'}</span><b>{dailyDoneOn(profile.progress.daily, today) ? (en ? 'Done' : '已完成') : (en ? 'Pending' : '未完成')}</b></div>
            <div className="case-line"><span>{en ? 'Daily Quiz' : '今日指认'}</span><b>{dailyQuizDoneOn(profile.progress.daily, today) ? (en ? 'Done' : '已完成') : (en ? 'Pending' : '未完成')}</b></div>
            <div className="case-line"><span>{en ? 'Daily Memory' : '今日翻牌'}</span><b>{dailyMemoryDoneOn(profile.progress.daily, today) ? (en ? 'Done' : '已完成') : (en ? 'Pending' : '未完成')}</b></div>
            <div className="case-line"><span>{en ? 'Daily Dossier' : '今日案卷'}</span><b>{dailyDossierDoneOn(profile.progress.daily, today) ? (en ? 'Done' : '已完成') : (en ? 'Pending' : '未完成')}</b></div>
          </section>

          <section className="case-card">
            <div className="eyebrow">{en ? 'CASE FILE QUIZ' : 'CASE FILE · 档案指认'}</div>
            <div className="case-big">{quiz.bestScore} <span className="case-big-sub">{en ? 'best score' : '最高分'}</span></div>
            <div className="case-line"><span>{en ? 'Best Streak' : '最长连对'}</span><b>{quiz.bestStreak}</b></div>
            <div className="case-line"><span>{en ? 'Correct' : '累计答对'}</span><b>{quiz.correct} / {quiz.rounds}</b></div>
            <div className="case-line"><span>{en ? 'Accuracy' : '正确率'}</span><b>{quiz.rounds > 0 ? Math.round((quiz.correct / quiz.rounds) * 100) : 0}%</b></div>
          </section>

          <section className="case-card">
            <div className="eyebrow">{en ? 'MEMORY' : 'MEMORY · 红房间翻牌'}</div>
            <div className="case-big">{memWins} <span className="case-big-sub">{en ? 'wins' : '次通关'}</span></div>
            <div className="case-line"><span>{en ? 'Games Played' : '累计局数'}</span><b>{mem?.games ?? 0}</b></div>
            <div className="case-line"><span>{en ? 'Sizes Cleared' : '通关难度'}</span><b>{memSizes} / {MEMORY_SIZE_IDS.length}</b></div>
            {Object.entries(mem?.best ?? {}).length > 0 && (
              <div className="case-mem-best">
                {Object.entries(mem?.best ?? {})
                  .sort((a, b) => MEMORY_SIZE_IDS.indexOf(a[0]) - MEMORY_SIZE_IDS.indexOf(b[0]))
                  .map(([k, v]) => (
                    <span key={k} className="tag">
                      {k} · {en ? `${v.moves} moves` : `${v.moves}步`} · {'★'.repeat(v.stars)}{'☆'.repeat(3 - v.stars)}
                    </span>
                  ))}
              </div>
            )}
          </section>

          <section className="case-card">
            <div className="eyebrow">{en ? 'DOSSIER' : 'DOSSIER · 一桩命案'}</div>
            <div className="case-big">{dossier.bestScore} <span className="case-big-sub">{en ? 'best score' : '最高分'}</span></div>
            <div className="case-line"><span>{en ? 'Cases Closed' : '已结案'}</span><b>{en ? dossier.wins : `${dossier.wins} 桩`}</b></div>
            <div className="case-line"><span>{en ? 'Best Streak' : '最长连击'}</span><b>×{dossier.bestStreak}</b></div>
            <div className="case-line"><span>{en ? 'Accuracy' : '指认正确率'}</span><b>{dossier.rounds > 0 ? Math.round((dossier.correct / dossier.rounds) * 100) : 0}%</b></div>
          </section>

          <section className="case-card">
            <div className="eyebrow">{en ? 'EXPEDITION' : 'EXPEDITION · 红房间四夜远征'}</div>
            <div className="case-big">{exp?.wins ?? 0} <span className="case-big-sub">{en ? 'wins' : '次通关'}</span></div>
            <div className="case-line"><span>{en ? 'Farthest Night' : '最远抵达'}</span><b>{en ? `Night ${exp?.bestNight ?? 0} / 4` : `第 ${exp?.bestNight ?? 0} / 4 夜`}</b></div>
            <div className="case-line"><span>{en ? 'Best Score' : '最高总分'}</span><b>{exp?.bestScore ?? 0}</b></div>
            <div className="case-line"><span>{en ? 'Relics Codex' : '遗物图鉴'}</span><b>{exp?.relicsSeen?.length ?? 0} / {TALISMANS.length}</b></div>
            <div className="case-line"><span>{en ? 'Total Runs' : '累计出征'}</span><b>{en ? (exp?.runs ?? 0) : `${exp?.runs ?? 0} 次`}</b></div>
          </section>
        </div>

        <section className="case-card case-collection">
          <div className="case-card-head">
            <div>
              <div className="eyebrow">{en ? 'COLLECTION' : 'COLLECTION · 角色收录'}</div>
              <div className="case-big">{seenN} <span className="case-big-sub">{en ? `/ ${CHARACTERS.length} faces` : `/ ${CHARACTERS.length} 位`}</span></div>
            </div>
            <div className="case-pct">{Math.round((seenN / CHARACTERS.length) * 100)}%</div>
          </div>
          <div className="case-bar"><i style={{ width: `${(seenN / CHARACTERS.length) * 100}%` }} /></div>
          <div className="case-uni-list">
            {byUni.map((u) => (
              <div key={u.id} className="case-uni-row">
                <span className="case-uni-name" style={{ color: UNI[u.id].color }}>{en ? UNI[u.id].en : u.zh}</span>
                <div className="case-uni-bar"><i style={{ width: `${(u.have / u.total) * 100}%`, background: UNI[u.id].color }} /></div>
                <span className="case-uni-count">{u.have}/{u.total}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="case-card">
          <div className="eyebrow">{en ? 'ACHIEVEMENTS' : 'ACHIEVEMENTS · 成就'}</div>
          <div className="case-ach-grid">
            {achievements.map((a) => (
              <div key={a.id} className={'case-ach' + (a.ok ? ' ok' : '')}>
                <div className="case-ach-mark">{a.ok ? '◆' : '◇'}</div>
                <div>
                  <div className="case-ach-name">{a.name}</div>
                  <div className="case-ach-desc">{a.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
