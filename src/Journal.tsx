import { useMemo, useState } from 'react';
import { CHARACTERS, UNI } from './data/characters';
import { LEVELS } from './levels';
import { calendarMonth, perfectDays, perfectStreak, type DailyKind, type DailyState } from './progress';
import { dateKey, isReplayableDailyKey, shiftMonth } from './daily';
import { ShareCard } from './ShareCard';
import { getLang } from './i18n';
import type { Save } from './storage';

/**
 * 梦境日志 · JOURNAL
 */

const KIND_META: Record<DailyKind, { zh: string; en: string; color: string }> = {
  link: { zh: '连连看', en: 'LINK', color: '#ff5a5a' },
  quiz: { zh: '指认', en: 'QUIZ', color: '#c08aff' },
  memory: { zh: '翻牌', en: 'MEMORY', color: '#40d8e0' },
  dossier: { zh: '案卷', en: 'DOSSIER', color: '#ffd870' },
};

const WEEK_ZH = ['一', '二', '三', '四', '五', '六', '日'];
const WEEK_EN = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const DAILY_REPLAY_LABEL: Record<DailyKind, { zh: string; en: string }> = {
  link: { zh: '连连看', en: 'Link' },
  quiz: { zh: '每日指认', en: 'Daily Quiz' },
  memory: { zh: '红房间翻牌', en: 'Memory' },
  dossier: { zh: '每日案卷', en: 'Dossier' },
};

export function Journal({ profile, onBack, onReplayDaily }: {
  profile: Save;
  onBack: () => void;
  onReplayDaily: (kind: DailyKind, key: string) => void;
}) {
  const lang = getLang(profile.settings.lang);
  const en = lang === 'en';
  const today = dateKey();
  const [month, setMonth] = useState(today.slice(0, 7));
  const [pick, setPick] = useState<string | null>(null);
  const [sharing, setSharing] = useState<null | { title: string; subtitle?: string; score: number; stars?: number; lines: string[]; date: string; kind: 'link' | 'dossier' | 'quiz' | 'memory' }>(null);

  const d: DailyState = profile.progress.daily;
  const cells = useMemo(() => calendarMonth(d, month, today), [d, month, today]);
  const perfect = perfectDays(d, month);
  const streak = perfectStreak(d, today);
  const doneTotal = cells.filter((c) => c.date && c.done.length > 0).length;
  const monthCap = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate();
  const picked = pick ? cells.find((c) => c.date === pick) : null;
  const seenTotal = CHARACTERS.filter((c) => (profile.seen[c.id] ?? 0) > 0).length;

  const q = profile.progress.quiz;
  const m = profile.progress.memory;
  const ds = profile.progress.dossier;
  const week = en ? WEEK_EN : WEEK_ZH;

  return (
    <div className="screen journal">
      <div className="topbar">
        <button className="btn sm" onClick={onBack}>
          ← {en ? 'Back' : '返回'}
        </button>
        <h2>{en ? 'Dream Journal' : '梦境日志'}</h2>
        <div style={{ flex: 1 }} />
        <div className="stat">
          {en ? 'FULL STREAK' : '全清连续'} <b>{streak}</b> {en ? 'd' : '天'}
        </div>
      </div>

      <div className="scroll journal-body">
        <section className="case-card">
          <div className="journal-month">
            <button className="btn sm" onClick={() => setMonth(shiftMonth(month, -1))} aria-label={en ? 'Previous month' : '上个月'}>
              ‹
            </button>
            <div>
              <div className="journal-month-num">{month.replace('-', ' / ')}</div>
              <div className="journal-month-sub">
                {en
                  ? `Fourfold ${perfect} / ${monthCap} days · ${doneTotal} active`
                  : `本月全清 ${perfect} / ${monthCap} 天 · 有记录 ${doneTotal} 天`}
              </div>
            </div>
            <button
              className="btn sm"
              onClick={() => setMonth(shiftMonth(month, 1))}
              aria-label={en ? 'Next month' : '下个月'}
              disabled={month >= today.slice(0, 7)}
            >
              ›
            </button>
          </div>

          <div className="journal-week">{week.map((w, i) => <span key={i}>{w}</span>)}</div>
          <div className="journal-grid">
            {cells.map((c, i) =>
              c.date ? (
                <button
                  key={c.date}
                  className={
                    'journal-cell' +
                    (c.today ? ' today' : '') +
                    (c.perfect ? ' perfect' : '') +
                    (c.done.length ? ' has' : '') +
                    (pick === c.date ? ' sel' : '')
                  }
                  onClick={() => setPick(pick === c.date ? null : c.date)}
                  aria-label={en ? `${c.date}, ${c.done.length} cleared` : `${c.date}，完成 ${c.done.length} 项`}
                >
                  <span className="journal-day">{Number(c.date.slice(8, 10))}</span>
                  <span className="journal-dots">
                    {(['link', 'quiz', 'memory', 'dossier'] as DailyKind[]).map((k) => (
                      <i key={k} className={c.done.includes(k) ? 'on' : ''} style={{ background: c.done.includes(k) ? KIND_META[k].color : undefined }} />
                    ))}
                  </span>
                </button>
              ) : (
                <span key={`e${i}`} className="journal-cell empty" />
              ),
            )}
          </div>

          {picked && picked.date && (
            <div className="journal-pick">
              <b>{picked.date}</b>
              {picked.done.length === 0 ? (
                <span>{en ? 'No dreams recorded on this date.' : '这天没有做梦。'}</span>
              ) : (
                <span>
                  {picked.done.map((k) => (en ? KIND_META[k].en : KIND_META[k].zh)).join(' · ')}
                  {picked.perfect ? (en ? ' · Fourfold Dream ✓' : ' · 四重梦境 ✓') : ''}
                </span>
              )}
              {isReplayableDailyKey(picked.date, today) && (
                <div className="journal-replay">
                  <span>{en ? 'Replay with that day’s seed:' : '按当日固定种子重玩：'}</span>
                  {(['link', 'quiz', 'memory', 'dossier'] as DailyKind[]).map((kind) => (
                    <button
                      key={kind}
                      className="btn sm"
                      onClick={() => onReplayDaily(kind, picked.date!)}
                    >
                      {en ? DAILY_REPLAY_LABEL[kind].en : DAILY_REPLAY_LABEL[kind].zh}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="journal-legend">
            {(['link', 'quiz', 'memory', 'dossier'] as DailyKind[]).map((k) => (
              <span key={k}>
                <i style={{ background: KIND_META[k].color }} />
                {en ? KIND_META[k].en : KIND_META[k].zh}
              </span>
            ))}
            <span className="journal-legend-perfect">{en ? 'Gold frame = Fourfold' : '金框 = 四种全清'}</span>
          </div>
        </section>

        <section className="case-card">
          <div className="eyebrow">{en ? 'PERSONAL BEST' : 'PERSONAL BEST · 个人记录'}</div>
          <div className="journal-bests">
            <button
              className="journal-best"
              onClick={() =>
                q.bestScore > 0 &&
                setSharing({
                  kind: 'quiz',
                  title: en ? 'Case File Quiz · Best' : '档案指认 · 纪录',
                  subtitle: 'CASE FILE · PERSONAL BEST',
                  score: q.bestScore,
                  lines: [
                    en ? `Best Streak ×${q.bestStreak}` : `最长连对 ×${q.bestStreak}`,
                    en ? `Total ${q.correct} / ${q.rounds}` : `累计答对 ${q.correct} / ${q.rounds}`,
                  ],
                  date: today,
                })
              }
            >
              <span style={{ color: KIND_META.quiz.color }}>{en ? 'Case File Quiz' : '档案指认'}</span>
              <b>{q.bestScore}</b>
              <em>{en ? `Streak ×${q.bestStreak} · ${q.correct}/${q.rounds}` : `最长连对 ×${q.bestStreak} · 累计 ${q.correct}/${q.rounds}`}</em>
            </button>
            <button
              className="journal-best"
              onClick={() =>
                m.wins > 0 &&
                setSharing({
                  kind: 'memory',
                  title: en ? 'Memory · Best' : '红房间翻牌 · 纪录',
                  subtitle: 'RED ROOM · PERSONAL BEST',
                  score: Math.max(0, ...Object.values(m.best).map((b) => b.stars * 1000 - b.moves)),
                  lines: Object.entries(m.best).map(([k, b]) =>
                    en ? `${k} · ${b.moves} moves · ${'★'.repeat(b.stars)}` : `${k} · ${b.moves} 步 · ${'★'.repeat(b.stars)}`,
                  ),
                  date: today,
                })
              }
            >
              <span style={{ color: KIND_META.memory.color }}>{en ? 'Memory' : '红房间翻牌'}</span>
              <b>{m.wins}</b>
              <em>{en ? `Wins · ${Object.keys(m.best).length} sizes` : `次通关 · ${Object.keys(m.best).length} 种牌桌`}</em>
            </button>
            <button
              className="journal-best"
              onClick={() =>
                ds.bestScore > 0 &&
                setSharing({
                  kind: 'dossier',
                  title: en ? 'Dossier · Best' : '一桩命案 · 纪录',
                  subtitle: 'DOSSIER · PERSONAL BEST',
                  score: ds.bestScore,
                  lines: [
                    en ? `Cases Closed: ${ds.wins}` : `已结案 ${ds.wins} 桩`,
                    en ? `Best Streak ×${ds.bestStreak}` : `最长连击 ×${ds.bestStreak}`,
                    en
                      ? `Accuracy ${ds.rounds > 0 ? Math.round((ds.correct / ds.rounds) * 100) : 0}%`
                      : `正确率 ${ds.rounds > 0 ? Math.round((ds.correct / ds.rounds) * 100) : 0}%`,
                  ],
                  date: today,
                })
              }
            >
              <span style={{ color: KIND_META.dossier.color }}>{en ? 'Dossier' : '一桩命案'}</span>
              <b>{ds.bestScore}</b>
              <em>{en ? `Closed ${ds.wins} · Streak ×${ds.bestStreak}` : `结案 ${ds.wins} 桩 · 最长连击 ×${ds.bestStreak}`}</em>
            </button>
            <div className="journal-best static">
              <span style={{ color: KIND_META.link.color }}>{en ? 'Link Match' : '连连看'}</span>
              <b>{Object.values(profile.progress.levels).filter((r) => r.clears > 0).length}</b>
              <em>
                {en
                  ? `Levels · ${Object.values(profile.progress.levels).reduce((a, r) => a + r.bestStars, 0)} / ${LEVELS.length * 3} ★`
                  : `关通关 · ${Object.values(profile.progress.levels).reduce((a, r) => a + r.bestStars, 0)} 颗星 / 共 ${LEVELS.length * 3}`}
              </em>
            </div>
            <button
              className="journal-best"
              onClick={() =>
                (profile.expeditionBest?.runs ?? 0) > 0 &&
                setSharing({
                  kind: 'link',
                  title: en ? 'Four-Night Expedition · Best' : '红房间四夜远征 · 纪录',
                  subtitle: 'RED ROOM EXPEDITION · PERSONAL BEST',
                  score: profile.expeditionBest?.bestScore ?? 0,
                  stars: (profile.expeditionBest?.wins ?? 0) > 0 ? 3 : (profile.expeditionBest?.bestNight ?? 0) >= 2 ? 2 : 1,
                  lines: [
                    en
                      ? `Wins ${profile.expeditionBest?.wins ?? 0} · Night ${profile.expeditionBest?.bestNight ?? 0} / 4`
                      : `通关 ${profile.expeditionBest?.wins ?? 0} 次 · 最远第 ${profile.expeditionBest?.bestNight ?? 0} / 4 夜`,
                    en
                      ? `Total Runs ${profile.expeditionBest?.runs ?? 0}`
                      : `累计出征 ${profile.expeditionBest?.runs ?? 0} 次`,
                  ],
                  date: today,
                })
              }
            >
              <span style={{ color: '#e04858' }}>{en ? 'Expedition' : '四夜远征'}</span>
              <b>{profile.expeditionBest?.bestScore ?? 0}</b>
              <em>
                {en
                  ? `Wins ${profile.expeditionBest?.wins ?? 0} · Night ${profile.expeditionBest?.bestNight ?? 0}`
                  : `通关 ${profile.expeditionBest?.wins ?? 0} 次 · 最远第 ${profile.expeditionBest?.bestNight ?? 0} 夜`}
              </em>
            </button>
          </div>
        </section>

        <section className="case-card">
          <div className="eyebrow">{en ? 'RECENT RUNS' : 'RECENT · 最近战绩'}</div>
          {profile.recent.length === 0 ? (
            <p className="journal-empty">{en ? 'No runs yet. Play a game to start archiving.' : '还没有战绩。玩一局，这里会留下记录。'}</p>
          ) : (
            <div className="journal-recent">
              {profile.recent.map((r, i) => {
                const meta =
                  r.kind === 'expedition'
                    ? { zh: '四夜远征', en: 'EXPEDITION', color: '#c8283a' }
                    : KIND_META[r.kind];
                const shareKind = r.kind === 'expedition' ? 'link' : r.kind;
                return (
                  <button
                    key={`${r.at}-${i}`}
                    className="journal-recent-row"
                    onClick={() =>
                      setSharing({ kind: shareKind, title: r.title, subtitle: r.sub, score: r.score, stars: r.stars, lines: r.lines, date: r.date })
                    }
                  >
                    <span className="journal-recent-kind" style={{ color: meta.color }}>
                      {meta.en}
                    </span>
                    <span className="journal-recent-title">
                      {r.title}
                      <em>{r.date}</em>
                    </span>
                    <span className="journal-recent-score">{r.score}</span>
                  </button>
                );
              })}
            </div>
          )}
          <p className="journal-note">{en ? 'Tap any row to generate a shareable result card.' : '点任意一条，生成一张可以保存 / 分享的战绩卡。'}</p>
        </section>

        <section className="case-card">
          <div className="eyebrow">{en ? 'UNIVERSES' : 'WORKS · 作品线'}</div>
          <div className="journal-works">
            {Object.values(UNI).map((u) => (
              <span key={u.id} style={{ borderColor: u.color + '66', color: u.color }}>
                {en ? u.en : u.zh}
              </span>
            ))}
            <em>{en ? `${seenTotal} faces archived` : `共 ${seenTotal} 张面孔入档`}</em>
          </div>
        </section>
      </div>

      {sharing && <ShareCard lang={lang} info={sharing} onClose={() => setSharing(null)} />}
    </div>
  );
}
