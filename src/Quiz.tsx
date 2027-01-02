import { useCallback, useEffect, useRef, useState } from 'react';
import { CHARACTERS, UNI, type Character } from './data/characters';
import { charLine, charWork, workTitleEn } from './data/lines.en';
import { preloadCharacterIds } from './art/preload';
import { Portrait } from './art/Sprite';
import { audio } from './audio';
import { applyQuizResult, dailyAttemptedOn, dailyQuizDoneOn, markDailyAttempted, markDailyQuiz, quizBest, quizBestStreak } from './progress';
import { addCredits, addRecent } from './storage';
import { calcModeReward } from './data/economy';
import { dateKey } from './daily';
import { ShareCard } from './ShareCard';
import { seededRand } from './rng';
import { dailyResultShareText } from './dailyShare';
import { getLang } from './i18n';
import type { Save } from './storage';

export type Kind = 'who' | 'quote' | 'work' | 'pick-line';
export type ModeId = 'classic' | 'abyss' | 'flash' | 'silent' | 'marathon';

interface ModeDef {
  id: ModeId;
  label: string;
  sub: string;
  desc: string;
  total: number;        // questions (Infinity-like handled by big number for flash)
  roundTime: number;    // per-question seconds (0 = no per-question timer)
  globalTime: number;   // total seconds (0 = no global timer)
  lives: number;
  /** 静默俱乐部：全程不给面孔，只凭文字线索 */
  noFace?: boolean;
}

export const QUIZ_MODES: ModeDef[] = [
  { id: 'classic', label: '经典', sub: '10 题 · 12 秒', desc: '10 道题，3 条命，稳稳指认。', total: 10, roundTime: 12, globalTime: 0, lives: 3 },
  { id: 'flash',   label: '闪电', sub: '60 秒快答',   desc: '60 秒内答尽可能多，3 条命，手要快。', total: 999, roundTime: 0, globalTime: 60, lives: 3 },
  { id: 'abyss',   label: '深渊', sub: '20 题 · 10 秒', desc: '20 道题，只有 2 条命，没有余裕。', total: 20, roundTime: 10, globalTime: 0, lives: 2 },
  { id: 'silent',  label: '静默俱乐部', sub: '12 题 · 看不见脸', desc: '幕布遮住面孔：只凭档案侧写与出处指认，12 道题、3 条命。', total: 12, roundTime: 15, globalTime: 0, lives: 3, noFace: true },
  { id: 'marathon', label: '马拉松', sub: '30 题 · 8 秒', desc: '30 道题，每题 8 秒，2 条命——看你能撑到第几题。', total: 30, roundTime: 8, globalTime: 0, lives: 2 },
];

const MODE_MAP: Record<ModeId, ModeDef> = Object.fromEntries(QUIZ_MODES.map((m) => [m.id, m])) as Record<ModeId, ModeDef>;

export interface Question {
  kind: Kind;
  character: Character;
  options: string[];
  answer: string;
  // For display
  prompt: string;       // the main prompt text (quote or work name) when applicable
}

interface QuizProps {
  profile: Save;
  onProfile: (f: (p: Save) => Save) => void;
  onBack: () => void;
  dailyKey?: string;
  dailySeed?: number;
}

interface Answer {
  q: Question;
  picked: string | null;
  ok: boolean;
}

/** 每日指认的通过线：5 题里至少答对 3 题 */
const DAILY_QUIZ_PASS = 3;

export interface QuizGainBreakdown {
  base: number;
  timeBonus: number;
  streakBonus: number;
  modeBonus: number;
  multiplier: 1 | 2;
  total: number;
  flashTimeBonus: number;
}

/** 计算单题得分拆解与闪电模式连击加时，供 UI 展示与单元测试复用 */
export function calcQuizGain(params: {
  ok: boolean;
  roundTime: number;
  timeLeft: number;
  elapsedSec: number;
  prevStreak: number;
  modeId: ModeId;
  isWager: boolean;
  isDaily?: boolean;
}): QuizGainBreakdown {
  if (!params.ok) {
    return { base: 0, timeBonus: 0, streakBonus: 0, modeBonus: 0, multiplier: 1, total: 0, flashTimeBonus: 0 };
  }
  const base = 100;
  const timeBonus = params.roundTime > 0
    ? Math.max(0, Math.ceil(params.timeLeft)) * 5
    : (!params.isDaily && params.modeId === 'flash' && params.elapsedSec <= 3 ? 25 : 0);
  const streakBonus = Math.min(Math.max(0, params.prevStreak), 5) * 20;
  const modeBonus = !params.isDaily && params.modeId === 'silent' ? 30 : 0;
  const multiplier: 1 | 2 = params.isWager ? 2 : 1;
  const total = (base + timeBonus + streakBonus + modeBonus) * multiplier;
  const nextStreak = params.prevStreak + 1;
  const flashTimeBonus = !params.isDaily && params.modeId === 'flash' && nextStreak > 0 && nextStreak % 5 === 0 ? 3 : 0;
  return { base, timeBonus, streakBonus, modeBonus, multiplier, total, flashTimeBonus };
}

const buzz = (ms: number | number[]) => {
  try { navigator.vibrate?.(ms); } catch { /* unsupported */ }
};

function shuffle<T>(arr: T[], rand: () => number = Math.random): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function sample<T>(arr: T[], n: number, rand: () => number = Math.random): T[] {
  return shuffle(arr, rand).slice(0, n);
}

function pickKind(i: number, mode: ModeId, rand: () => number): Kind {
  // 静默俱乐部：只出文字类题目
  if (mode === 'silent') {
    const bag: Kind[] = ['quote', 'work', 'pick-line', 'quote', 'work', 'pick-line'];
    return bag[i % bag.length];
  }
  // A balanced, deterministic-ish mix per index.
  const bag: Kind[] = mode === 'abyss'
    ? ['quote', 'pick-line', 'who', 'work', 'quote', 'pick-line', 'who', 'quote', 'work', 'pick-line']
    : ['who', 'quote', 'work', 'pick-line', 'who', 'quote', 'who', 'pick-line', 'work', 'who'];
  // add a little randomness so it doesn't feel patterned
  const base = bag[i % bag.length];
  if (rand() < 0.18) {
    const alt: Kind[] = ['who', 'quote', 'work', 'pick-line'];
    return alt[Math.floor(rand() * alt.length)];
  }
  return base;
}

function makeQuestion(ch: Character, kind: Kind, rand: () => number): Question {
  if (kind === 'work') {
    const answer = ch.work;
    const allWorks = [...new Set(CHARACTERS.map((c) => c.work))].filter((w) => w !== answer);
    const options = shuffle([answer, ...sample(allWorks, 3, rand)], rand);
    return { kind, character: ch, options, answer, prompt: ch.zh };
  }
  if (kind === 'pick-line') {
    const answer = ch.line;
    const others = CHARACTERS.filter((c) => c.id !== ch.id).map((c) => c.line);
    const options = shuffle([answer, ...sample(others, 3, rand)], rand);
    return { kind, character: ch, options, answer, prompt: ch.zh };
  }
  // who / quote: answer is character name
  const answer = ch.zh;
  const sameU = CHARACTERS.filter((c) => c.u === ch.u && c.id !== ch.id).map((c) => c.zh);
  const others = CHARACTERS.filter((c) => c.u !== ch.u).map((c) => c.zh);
  const distractors = shuffle([...shuffle(sameU, rand), ...shuffle(others, rand)], rand).filter((n) => n !== answer).slice(0, 3);
  const options = shuffle([answer, ...distractors], rand);
  return { kind, character: ch, options, answer, prompt: kind === 'quote' ? ch.line : ch.zh };
}

export function makeQuestions(count: number, rand: () => number, mode: ModeId): Question[] {
  // For large counts (flash), cycle through shuffled pools.
  const out: Question[] = [];
  let pool = shuffle(CHARACTERS, rand);
  let pi = 0;
  for (let i = 0; i < count; i++) {
    if (pi >= pool.length) { pool = shuffle(CHARACTERS, rand); pi = 0; }
    const ch = pool[pi++];
    const kind = pickKind(i, mode, rand);
    out.push(makeQuestion(ch, kind, rand));
  }
  return out;
}

const NAME_TO_EN = new Map(CHARACTERS.map((c) => [c.zh, c.en]));
const LINE_TO_EN = new Map(CHARACTERS.map((c) => [c.line, charLine(c, 'en')]));

function displayQuizOpt(kind: Kind, opt: string, en: boolean): string {
  if (!en) return opt;
  if (kind === 'work') {
    return opt
      .split('/')
      .map((part) => workTitleEn(part.trim()))
      .join(' / ');
  }
  if (kind === 'pick-line') return LINE_TO_EN.get(opt) ?? opt;
  return NAME_TO_EN.get(opt) ?? opt;
}

export function Quiz({ profile, onProfile, onBack, dailyKey, dailySeed }: QuizProps) {
  const lang = getLang(profile.settings.lang);
  const en = lang === 'en';
  const modeLabelOf = (m: ModeDef) => {
    if (!en) return m.label;
    const map: Record<string, string> = {
      classic: 'Classic',
      flash: 'Flash',
      abyss: 'Abyss',
      silent: 'Club Silencio',
      marathon: 'Marathon',
      daily: 'Daily',
      review: 'Review',
    };
    return map[m.id] ?? m.label;
  };
  const modeSubOf = (m: ModeDef) => {
    if (!en) return m.sub;
    const map: Record<string, string> = {
      classic: '10 Qs · 12s',
      flash: '60s Blitz',
      abyss: '20 Qs · 10s',
      silent: '12 Qs · No Face',
      marathon: '30 Qs · 8s',
    };
    return map[m.id] ?? m.sub;
  };
  const modeDescOf = (m: ModeDef) => {
    if (!en) return m.desc;
    const map: Record<string, string> = {
      classic: '10 questions, 3 lives, steady identification.',
      flash: 'Answer as many as you can in 60 seconds with 3 lives.',
      abyss: '20 questions, only 2 lives, zero margin.',
      silent: 'The curtain hides every face: identify purely from text clues. 12 questions, 3 lives.',
      marathon: '30 questions, 8 seconds each, 2 lives — how far can you go?',
    };
    return map[m.id] ?? m.desc;
  };
  const isDaily = !!dailyKey;
  const isTodayDaily = isDaily && dailyKey === dateKey();
  const dailyLocked = isTodayDaily && dailyAttemptedOn(profile.progress.daily, 'quiz', dailyKey!);
  const [mode, setMode] = useState<ModeId>('classic');
  const [isReview, setIsReview] = useState(false);
  const [reviewTotal, setReviewTotal] = useState(0);
  const activeMode: ModeDef = isReview
    ? { id: 'classic', label: '错题复盘', sub: `${reviewTotal} 题`, desc: '专攻刚才认错的档案', total: Math.max(1, reviewTotal), roundTime: 15, globalTime: 0, lives: Math.max(3, reviewTotal) }
    : isDaily
      ? { id: 'classic', label: '每日', sub: '5 题 · 限时 8 秒', desc: '今日精英档案（限定 1 次 · 2 次失误出局）', total: 5, roundTime: 8, globalTime: 0, lives: 2 }
      : MODE_MAP[mode];

  const [phase, setPhase] = useState<'intro' | 'play' | 'result'>('intro');
  const [questions, setQuestions] = useState<Question[]>(() => makeQuestions(5, isDaily && dailySeed != null ? seededRand(dailySeed) : Math.random, 'classic'));
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [lives, setLives] = useState(3);
  const [correctCount, setCorrectCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState(12);
  const [globalLeft, setGlobalLeft] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [sharing, setSharing] = useState(false);
  const [visibilityPaused, setVisibilityPaused] = useState(false);
  // 战术深化：孤注一掷 ×2 + 排查 1 项 + 单题得分拆解
  const [wager, setWager] = useState(false);
  const [wagerStreak, setWagerStreak] = useState(0);
  const [elimLeft, setElimLeft] = useState(2);
  const [eliminated, setEliminated] = useState<string[]>([]);
  const [wagerNote, setWagerNote] = useState<string | null>(null);
  const [lastGain, setLastGain] = useState<QuizGainBreakdown | null>(null);
  const [prevModeBest, setPrevModeBest] = useState(0);

  const q = questions[index];
  const timerRef = useRef<number | null>(null);
  const globalRef = useRef<number | null>(null);
  const nextRef = useRef<number | null>(null);
  const nextDueRef = useRef(0);
  const pausedAdvanceRemainingRef = useRef(0);
  const visibilityPausedRef = useRef(false);
  const qStartAtRef = useRef(Date.now());
  const lastTickSecRef = useRef(-1);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const pickedRef = useRef(picked);
  pickedRef.current = picked;
  const wagerRef = useRef(wager);
  wagerRef.current = wager;
  const eliminatedRef = useRef(eliminated);
  eliminatedRef.current = eliminated;
  const isReviewRef = useRef(isReview);
  isReviewRef.current = isReview;
  const timeRef = useRef(timeLeft);
  timeRef.current = timeLeft;
  const globalTimeRef = useRef(globalLeft);
  globalTimeRef.current = globalLeft;
  const indexRef = useRef(index);
  indexRef.current = index;
  const questionsRef = useRef(questions);
  questionsRef.current = questions;
  const modeRef = useRef(activeMode);
  modeRef.current = activeMode;
  const S = useRef({ score: 0, streak: 0, bestStreak: 0, lives: 3, correctCount: 0, wagerStreak: 0, totalElapsedMs: 0, answers: [] as Answer[] });

  const clearTimers = useCallback(() => {
    if (timerRef.current) { window.clearInterval(timerRef.current); timerRef.current = null; }
    if (globalRef.current) { window.clearInterval(globalRef.current); globalRef.current = null; }
    if (nextRef.current) { window.clearTimeout(nextRef.current); nextRef.current = null; }
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);


  const finish = useCallback((finalScore: number, finalBestStreak: number, rounds: number, correct: number) => {
    if (phaseRef.current === 'result') return;
    phaseRef.current = 'result';
    clearTimers();
    setPhase('result');
    // 错题复盘不覆盖正式模式的最高分或每日打卡
    if (isReviewRef.current) return;
    onProfile((p) => {
      const today = dailyKey ?? dateKey();
      const modeKey = isDaily ? 'daily' : modeRef.current.id;
      const isNewBest = finalScore > quizBest(p.progress.quiz, modeKey);
      const alreadyDoneDaily = isDaily && dailyQuizDoneOn(p.progress.daily, today);
      const reward = calcModeReward({ isNewBest, isDaily, alreadyDoneDaily });
      const progress = (() => {
        const next = applyQuizResult(p.progress, {
          score: finalScore,
          streak: finalBestStreak,
          rounds,
          correct,
          mode: isDaily ? 'daily' : modeRef.current.id,
        });
        // 每日指认：答对 3 题以上才算完成（避免 0 分也把「今日指认」点亮）
        if (isDaily && dailyKey && correct >= DAILY_QUIZ_PASS) {
          return { ...next, daily: markDailyQuiz(next.daily, dailyKey) };
        }
        return next;
      })();
      const modeLabel = isDaily ? '每日指认' : MODE_MAP[modeRef.current.id]?.label ?? '档案指认';
      return addRecent(
        addCredits({ ...p, progress }, reward),
        {
          kind: 'quiz',
          title: `${modeLabel} · ${correct} / ${rounds} 题`,
          sub: `KIND OF FILE · ${isDaily ? 'DAILY' : modeRef.current.id.toUpperCase()}`,
          score: finalScore,
          lines: [`答对 ${correct} / ${rounds}`, `最长连对 ×${finalBestStreak}`],
          date: today,
        },
      );
    });
  }, [clearTimers, onProfile, isDaily, dailyKey]);

  const advance = useCallback((nextIndex: number) => {
    const s = S.current;
    const m = modeRef.current;
    if (nextIndex >= m.total || s.lives <= 0 || nextIndex >= questionsRef.current.length) {
      finish(s.score, s.bestStreak, s.answers.length, s.correctCount);
      return;
    }
    setIndex(nextIndex);
    indexRef.current = nextIndex;
    setPicked(null);
    pickedRef.current = null;
    setWager(false);
    wagerRef.current = false;
    setEliminated([]);
    eliminatedRef.current = [];
    setWagerNote(null);
    setLastGain(null);
    qStartAtRef.current = Date.now();
    lastTickSecRef.current = -1;
    if (m.roundTime > 0) {
      setTimeLeft(m.roundTime);
      timeRef.current = m.roundTime;
    }
  }, [finish]);

  /**
   * Answer feedback is intentionally visible briefly, then the next prompt advances
   * automatically. Also expose this action to the player: the old UI disabled every
   * option after an answer but gave no indication that the game was waiting to advance.
   * Keep the ref guard so a manual click and the queued timeout can never advance twice.
   */
  const advanceAnswered = useCallback(() => {
    if (phaseRef.current !== 'play' || pickedRef.current === null) return;
    if (nextRef.current !== null) {
      window.clearTimeout(nextRef.current);
      nextRef.current = null;
    }
    if (S.current.lives <= 0) {
      finish(S.current.score, S.current.bestStreak, S.current.answers.length, S.current.correctCount);
      return;
    }
    advance(indexRef.current + 1);
  }, [advance, finish]);

  const queueAdvance = useCallback((delay: number) => {
    if (nextRef.current !== null) window.clearTimeout(nextRef.current);
    nextDueRef.current = Date.now() + delay;
    nextRef.current = window.setTimeout(() => {
      nextRef.current = null;
      nextDueRef.current = 0;
      advanceAnswered();
    }, delay);
  }, [advanceAnswered]);

  // Freeze clocks and feedback transitions while the app is backgrounded.
  useEffect(() => {
    const onVisibility = () => {
      const hidden = document.visibilityState === 'hidden';
      if (hidden && !visibilityPausedRef.current) {
        visibilityPausedRef.current = true;
        setVisibilityPaused(true);
        pausedAdvanceRemainingRef.current = nextRef.current !== null
          ? Math.max(0, nextDueRef.current - Date.now()) : 0;
        clearTimers();
      } else if (!hidden && visibilityPausedRef.current) {
        visibilityPausedRef.current = false;
        setVisibilityPaused(false);
        if (phaseRef.current === 'play' && pickedRef.current !== null) {
          queueAdvance(pausedAdvanceRemainingRef.current || 1);
          pausedAdvanceRemainingRef.current = 0;
        }
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [clearTimers, queueAdvance]);

  const commitAnswer = useCallback((option: string | null) => {
    if (phaseRef.current !== 'play' || visibilityPausedRef.current || pickedRef.current !== null) return;
    const curQ = questionsRef.current[indexRef.current];
    if (!curQ) return;
    // stop per-question timer (global keeps running in flash)
    if (timerRef.current) { window.clearInterval(timerRef.current); timerRef.current = null; }
    if (nextRef.current) { window.clearTimeout(nextRef.current); nextRef.current = null; }

    const ok = option === curQ.answer;
    const shownPick = option ?? '__timeout__';
    setPicked(shownPick);
    pickedRef.current = shownPick;

    // mark character as seen
    onProfile((p) => {
      if (p.seen[curQ.character.id]) return p;
      return { ...p, seen: { ...p.seen, [curQ.character.id]: 1 } };
    });

    if (ok) {
      audio.match(Math.min(S.current.streak + 1, 8));
      buzz(S.current.streak >= 3 ? [10, 20, 18] : 12);
    } else {
      audio.fail();
      buzz([15, 40, 15]);
    }

    const m = modeRef.current;
    const isWager = wagerRef.current;
    const elapsedMs = Math.max(0, Date.now() - qStartAtRef.current);
    S.current.totalElapsedMs += elapsedMs;
    const gain = calcQuizGain({
      ok,
      roundTime: m.roundTime,
      timeLeft: timeRef.current,
      elapsedSec: elapsedMs / 1000,
      prevStreak: S.current.streak,
      modeId: m.id,
      isWager,
      isDaily,
    });
    S.current.score += gain.total;
    S.current.streak = ok ? S.current.streak + 1 : 0;
    S.current.bestStreak = Math.max(S.current.bestStreak, S.current.streak);
    let note: string | null = null;
    if (ok) {
      if (gain.flashTimeBonus > 0) {
        const boosted = Math.min(m.globalTime + 15, +(globalTimeRef.current + gain.flashTimeBonus).toFixed(2));
        globalTimeRef.current = boosted;
        setGlobalLeft(boosted);
        audio.coffee?.();
      }
      if (isWager) {
        S.current.wagerStreak += 1;
        if (S.current.wagerStreak >= 2) {
          S.current.wagerStreak = 0;
          if (S.current.lives < m.lives) {
            S.current.lives += 1;
            audio.coffee?.();
            note = en ? '✦ Wager ×2 streak! Restored +1 life!' : '✦ 孤注一掷连中 ×2 · 恢复 1 条命！';
          } else {
            note = en ? '✦ Wager ×2 streak! Double score!' : '✦ 孤注一掷连中 ×2 · 得分翻倍！';
          }
        } else {
          note = en ? '✦ Wager hit! (1/2 toward +1 life)' : '✦ 孤注一掷成功（1/2 · 再押中恢复 1 条命）';
        }
      }
    } else {
      S.current.wagerStreak = 0;
      const loss = isWager ? 2 : 1;
      S.current.lives = Math.max(0, S.current.lives - loss);
      if (isWager) note = en ? '⚡ Wager missed · −2 lives' : '⚡ 孤注一掷失手 · 扣除 2 条命';
    }
    S.current.correctCount += ok ? 1 : 0;
    S.current.answers = [...S.current.answers, { q: curQ, picked: option, ok }];

    setScore(S.current.score);
    setStreak(S.current.streak);
    setBestStreak(S.current.bestStreak);
    setLives(S.current.lives);
    setWagerStreak(S.current.wagerStreak);
    setCorrectCount(S.current.correctCount);
    setAnswers(S.current.answers);
    setWagerNote(note);
    setLastGain(ok ? gain : null);

    const delay = ok ? 1100 : 1500;
    queueAdvance(delay);
  }, [queueAdvance, clearTimers, finish, onProfile, isDaily, en]);

  // per-question countdown (classic/abyss/daily/silent/marathon)
  useEffect(() => {
    if (phase !== 'play' || picked !== null || visibilityPaused) return;
    const m = modeRef.current;
    if (m.roundTime <= 0) return;
    timerRef.current = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 0.25) {
          if (timerRef.current) { window.clearInterval(timerRef.current); timerRef.current = null; }
          window.setTimeout(() => commitAnswer(null), 0);
          return 0;
        }
        const nt = +(t - 0.25).toFixed(2);
        timeRef.current = nt;
        const sec = Math.ceil(nt);
        if (sec <= 3 && sec > 0 && sec !== lastTickSecRef.current) {
          lastTickSecRef.current = sec;
          audio.countdownTick?.(sec);
        }
        return nt;
      });
    }, 250);
    return () => {
      if (timerRef.current) { window.clearInterval(timerRef.current); timerRef.current = null; }
    };
  }, [phase, picked, index, commitAnswer, visibilityPaused]);

  // global countdown (flash)
  useEffect(() => {
    if (phase !== 'play' || visibilityPaused) return;
    const m = modeRef.current;
    if (m.globalTime <= 0) return;
    globalRef.current = window.setInterval(() => {
      setGlobalLeft((t) => {
        if (t <= 0.25) {
          if (globalRef.current) { window.clearInterval(globalRef.current); globalRef.current = null; }
          window.setTimeout(() => {
            if (phaseRef.current === 'play') {
              finish(S.current.score, S.current.bestStreak, S.current.answers.length, S.current.correctCount);
            }
          }, 0);
          return 0;
        }
        const nt = +(t - 0.25).toFixed(2);
        globalTimeRef.current = nt;
        const sec = Math.ceil(nt);
        if ((sec === 10 || sec === 5 || (sec <= 3 && sec > 0)) && sec !== lastTickSecRef.current) {
          lastTickSecRef.current = sec;
          audio.countdownTick?.(sec);
        }
        return nt;
      });
    }, 250);
    return () => {
      if (globalRef.current) { window.clearInterval(globalRef.current); globalRef.current = null; }
    };
  }, [phase, finish, visibilityPaused]);

  const start = (m: ModeDef = isDaily ? { id: 'classic', label: '每日', sub: '5 题 · 限时 8 秒', desc: '今日精英档案（限定 1 次 · 2 次失误出局）', total: 5, roundTime: 8, globalTime: 0, lives: 2 } : MODE_MAP[mode]) => {
    clearTimers();
    isReviewRef.current = false;
    setIsReview(false);
    setReviewTotal(0);
    modeRef.current = m;
    const rand = isDaily && dailySeed != null ? seededRand(dailySeed) : Math.random;
    // 闪电模式每题最少约 0.75 秒（答对后的停顿），60 秒内最多答 80 题；备 120 题避免题库提前用完
    const count = isDaily ? 5 : (m.id === 'flash' ? 120 : m.total);
    const qs = makeQuestions(count, rand, isDaily ? 'classic' : m.id);
    // 提前预加载前 12 道题的立绘，避免切题时闪烁空白
    void preloadCharacterIds(qs.slice(0, 12).map((item) => item.character.id), profile.equippedSkins);
    S.current = { score: 0, streak: 0, bestStreak: 0, lives: m.lives, correctCount: 0, wagerStreak: 0, totalElapsedMs: 0, answers: [] };
    questionsRef.current = qs;
    indexRef.current = 0;
    pickedRef.current = null;
    wagerRef.current = false;
    eliminatedRef.current = [];
    timeRef.current = m.roundTime;
    globalTimeRef.current = m.globalTime;
    qStartAtRef.current = Date.now();
    lastTickSecRef.current = -1;
    setPrevModeBest(quizBest(profile.progress.quiz, isDaily ? 'daily' : m.id));
    setQuestions(qs);
    setIndex(0);
    setPicked(null);
    setWager(false);
    setWagerStreak(0);
    setElimLeft(isDaily ? 1 : 2);
    setEliminated([]);
    setWagerNote(null);
    setLastGain(null);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setLives(m.lives);
    setCorrectCount(0);
    setAnswers([]);
    setTimeLeft(m.roundTime);
    setGlobalLeft(m.globalTime);
    phaseRef.current = 'play';
    setPhase('play');
    if (isTodayDaily && dailyKey) {
      onProfile((p) => ({
        ...p,
        progress: { ...p.progress, daily: markDailyAttempted(p.progress.daily, 'quiz', dailyKey) },
      }));
    }
    audio.unlock();
  };

  const startReview = () => {
    const seenIds = new Set<string>();
    const wrongChars: Character[] = [];
    for (const a of answers) {
      if (!a.ok && !seenIds.has(a.q.character.id)) {
        seenIds.add(a.q.character.id);
        wrongChars.push(a.q.character);
      }
    }
    if (wrongChars.length === 0) return;
    clearTimers();
    const qs = wrongChars.map((ch, i) => makeQuestion(ch, pickKind(i, isDaily ? 'classic' : mode, Math.random), Math.random));
    const revMode: ModeDef = {
      id: 'classic',
      label: '错题复盘',
      sub: `${qs.length} 题`,
      desc: '专攻刚才认错的档案',
      total: qs.length,
      roundTime: 15,
      globalTime: 0,
      lives: Math.max(3, qs.length),
    };
    isReviewRef.current = true;
    setIsReview(true);
    setReviewTotal(qs.length);
    modeRef.current = revMode;
    S.current = { score: 0, streak: 0, bestStreak: 0, lives: revMode.lives, correctCount: 0, wagerStreak: 0, totalElapsedMs: 0, answers: [] };
    questionsRef.current = qs;
    indexRef.current = 0;
    pickedRef.current = null;
    wagerRef.current = false;
    eliminatedRef.current = [];
    timeRef.current = revMode.roundTime;
    globalTimeRef.current = 0;
    qStartAtRef.current = Date.now();
    lastTickSecRef.current = -1;
    setQuestions(qs);
    setIndex(0);
    setPicked(null);
    setWager(false);
    setWagerStreak(0);
    setElimLeft(1);
    setEliminated([]);
    setWagerNote(null);
    setLastGain(null);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setLives(revMode.lives);
    setCorrectCount(0);
    setAnswers([]);
    setTimeLeft(revMode.roundTime);
    setGlobalLeft(0);
    phaseRef.current = 'play';
    setPhase('play');
    audio.uiClick?.();
  };

  const useEliminate = useCallback(() => {
    if (phaseRef.current !== 'play' || pickedRef.current !== null) return;
    const curQ = questionsRef.current[indexRef.current];
    if (!curQ) return;
    setElimLeft((c) => {
      if (c <= 0) return 0;
      const wrongs = curQ.options.filter((o) => o !== curQ.answer && !eliminatedRef.current.includes(o));
      if (wrongs.length === 0) return c;
      const drop = wrongs[Math.floor(Math.random() * wrongs.length)];
      const nextElim = [...eliminatedRef.current, drop];
      eliminatedRef.current = nextElim;
      setEliminated(nextElim);
      audio.hint?.();
      return Math.max(0, c - 1);
    });
  }, []);

  // 全键盘快捷键：1-4 选答案、W 孤注一掷、E 排查 1 项、Enter/Space 立即下一题、Esc 返回
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.key === 'Escape') {
        if (sharing) {
          e.preventDefault();
          setSharing(false);
        } else if (phaseRef.current !== 'play') {
          e.preventDefault();
          onBack();
        }
        return;
      }

      if (phaseRef.current !== 'play' || visibilityPausedRef.current || sharing) return;

      if (pickedRef.current !== null) {
        if (e.key === 'Enter' || e.key === ' ') {
          // 避免 autoFocus 按钮同时响应 click 与 keydown 造成重复操作
          e.preventDefault();
          advanceAnswered();
        }
        return;
      }

      if (e.key >= '1' && e.key <= '4') {
        const curQ = questionsRef.current[indexRef.current];
        const opt = curQ?.options[Number(e.key) - 1];
        if (opt && !eliminatedRef.current.includes(opt)) {
          e.preventDefault();
          commitAnswer(opt);
        }
        return;
      }

      const lower = e.key.toLowerCase();
      if (lower === 'w') {
        e.preventDefault();
        const next = !wagerRef.current;
        wagerRef.current = next;
        setWager(next);
        audio.uiClick?.();
      } else if (lower === 'e') {
        e.preventDefault();
        useEliminate();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sharing, onBack, advanceAnswered, commitAnswer, useEliminate]);

  const m = activeMode;
  const perQ = m.roundTime > 0;
  const isFlash = !isDaily && m.id === 'flash';
  const isSilent = !isDaily && m.id === 'silent';
  const timePct = perQ ? Math.max(0, Math.min(1, timeLeft / m.roundTime)) : (m.globalTime > 0 ? Math.max(0, Math.min(1, globalLeft / m.globalTime)) : 1);
  const isLowTime = perQ ? timeLeft <= 3 : (isFlash && globalLeft <= 10);
  const accent = q ? UNI[q.character.u].color : '#c8283a';
  const glow = q ? UNI[q.character.u].glow : '#ff5a5a';

  const kindLabel = (k: Kind) => {
    if (en) {
      if (k === 'who') return 'Who is this?';
      if (k === 'quote') return 'Whose profile excerpt is this?';
      if (k === 'work') return 'Which film or series is this character from?';
      return 'Which profile excerpt matches them?';
    }
    if (k === 'who') return '这是谁？';
    if (k === 'quote') return '这份档案侧写属于谁？';
    if (k === 'work') return '这个角色出自哪部作品？';
    return '哪份侧写属于 TA？';
  };

  const showPortrait = !q || (!activeMode.noFace && q.kind !== 'quote');
  // 静默俱乐部里，'pick-line' 会直接暴露答案，因此只给 quote / work 补上台词做线索
  const showQuote = q?.kind === 'quote' || (!!activeMode.noFace && q?.kind === 'work');
  const showNameHint = q?.kind === 'work' || q?.kind === 'pick-line';
  const showWorkHint = q?.kind === 'who';

  const wrongUniqueCount = new Set(answers.filter((a) => !a.ok).map((a) => a.q.character.id)).size;

  return (
    <div className="screen quiz-screen" style={{ ['--accent' as string]: accent, ['--glow' as string]: glow }}>
      <div className="topbar">
        <button className="btn sm" onClick={onBack}>← {en ? 'Back' : '返回'}</button>
        <h2>{isReview ? (en ? 'Mistake Review' : '错题复盘') : isDaily ? (en ? 'Daily Quiz' : '每日指认') : (en ? 'Case File Quiz' : '档案指认')}</h2>
        <div style={{ flex: 1 }} />
        {phase === 'play' && (
          <div className="quiz-hud">
            <span className="stat">{en ? 'Score' : '分'} <b>{score}</b></span>
            <span className="stat">{en ? 'Streak' : '连对'} <b>{streak}</b></span>
            <span className="stat quiz-lives" aria-label={en ? `${lives} lives remaining` : `剩余 ${lives} 条命`}>
              {Array.from({ length: m.lives }).map((_, i) => (
                <span key={i} className={i < lives ? 'life on' : 'life off'}>●</span>
              ))}
            </span>
            {perQ && (
              <span className={'stat quiz-timer' + (isLowTime ? ' low' : '')}>{Math.ceil(timeLeft)}s</span>
            )}
            <span className={'stat' + (isFlash && isLowTime ? ' quiz-timer low' : '')}><b>{isFlash ? correctCount : index + 1}</b>/{isFlash ? `∞ · ${Math.ceil(globalLeft)}s` : m.total}</span>
          </div>
        )}
      </div>

      {phase === 'play' && (
        <div className="timewrap">
          <div className={'timebar' + (isLowTime || timePct < 0.2 ? ' low' : '')}>
            <i style={{ width: timePct * 100 + '%' }} />
          </div>
        </div>
      )}

      <div className="quiz-body">
        {phase === 'intro' && (
          <div className="panel quiz-intro">
            <div className="eyebrow">{isDaily ? `DAILY CASE · ${dailyKey}` : 'CASE FILE · IDENTIFICATION'}</div>
            <h2>{isDaily ? (en ? 'Daily Quiz' : '每日指认') : (en ? 'Case File Quiz' : '档案指认')}</h2>
            <p>
              {isDaily
                ? en
                  ? 'Today’s file is on the table. Five faces, five prompts, one shot today.'
                  : '今天的档案已经摆在桌上。五张面孔，五个问题，只有今天这一轮。'
                : en
                  ? <>{CHARACTERS.length} faces inhabit the Red Room. Some step forward; others leave only a file note.<br />Can you tell who they are?</>
                  : <>红房间里有 {CHARACTERS.length} 张面孔。有人从幕后走出来，有人只留下一段档案侧写。<br />你能认出他们是谁吗？</>}
            </p>

            {!isDaily && (
              <div className="memory-sizes quiz-modes">
                {QUIZ_MODES.map((opt) => {
                  const best = quizBest(profile.progress.quiz, opt.id);
                  return (
                    <button
                      key={opt.id}
                      className={'memory-size' + (opt.id === mode ? ' on' : '')}
                      onClick={() => setMode(opt.id)}
                    >
                      <div className="memory-size-label">{modeLabelOf(opt)}</div>
                      <div className="memory-size-sub">{modeSubOf(opt)}</div>
                      {best > 0 && (
                        <div className="quiz-mode-best">
                          {en ? `Best ${best}` : `最高 ${best}`}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="found-row" style={{ marginTop: 12 }}>
              <span className="tag">{isDaily ? (en ? '5 Qs' : '5 道题') : (m.total === 999 ? (en ? '60s Blitz' : '60 秒') : (en ? `${m.total} Qs` : `${m.total} 道题`))}</span>
              <span className="tag">{m.roundTime > 0 ? (en ? `${m.roundTime}s / Q` : `每题 ${m.roundTime} 秒`) : (en ? '60s total · +3s / ×5 streak' : '全局 60 秒 · 5 连对 +3s')}</span>
              <span className="tag">{en ? `${m.lives} strikes` : `${m.lives} 次失误出局`}</span>
              {isSilent
                ? <span className="tag">{en ? 'Blind +30 pts' : '盲辨 +30 分'}</span>
                : <span className="tag">{en ? 'Streak bonus' : '连对加分'}</span>}
            </div>
            {!isDaily && <p className="quiz-mode-desc">{modeDescOf(m)}</p>}

            {quizBest(profile.progress.quiz, isDaily ? 'daily' : mode) > 0 && (
              <p style={{ marginTop: 10, fontSize: '.85rem', opacity: .8 }}>
                {en
                  ? `Best: ${quizBest(profile.progress.quiz, isDaily ? 'daily' : mode)} · Best streak: ${quizBestStreak(profile.progress.quiz, isDaily ? 'daily' : mode)}`
                  : `本模式最高分 ${quizBest(profile.progress.quiz, isDaily ? 'daily' : mode)} · 本模式最长连对 ${quizBestStreak(profile.progress.quiz, isDaily ? 'daily' : mode)}`}
              </p>
            )}
            {dailyLocked && (
              <div className="carry-note">
                {en
                  ? `❖ Today’s attempt is used (${dailyQuizDoneOn(profile.progress.daily, dailyKey!) ? 'Cleared' : 'Attempted'}). Resets at 00:00.`
                  : `❖ 今日指认资格已用尽（${dailyQuizDoneOn(profile.progress.daily, dailyKey!) ? '已完成' : '已挑战'}），明日 00:00 刷新新题。`}
              </div>
            )}
            <div className="row">
              <button className="btn" onClick={onBack}>{en ? 'Back' : '返回'}</button>
              {!dailyLocked && (
                <button className="btn primary" onClick={() => start(m)}>{isDaily ? (en ? 'Start Daily Quiz' : '开始今日指认') : (en ? 'Start Quiz' : '开始指认')}</button>
              )}
            </div>
          </div>
        )}

        {visibilityPaused && phase === 'play' && (
          <div className="pause-banner" role="status">
            {en ? 'Paused · Return to the tab to resume' : '已暂停 · 回到游戏即可继续'}
          </div>
        )}
      {phase === 'play' && q && (
          <div className="quiz-card" key={`${index}-${q.character.id}-${q.kind}`}>
            <div className="quiz-qhead">
              <div className="eyebrow">{kindLabel(q.kind)}</div>
              <div className="quiz-round">{isFlash ? (en ? `Correct ${correctCount}` : `已答对 ${correctCount}`) : (en ? `Q ${index + 1} / ${m.total}` : `第 ${index + 1} / ${m.total} 题`)}</div>
            </div>

            <div className="quiz-main">
              <div className={'quiz-portrait' + (!showPortrait && picked === null ? ' is-mystery' : '')} style={{ borderColor: UNI[q.character.u].color }}>
                {showPortrait || picked !== null ? (
                  <Portrait id={q.character.id} className="art" />
                ) : (
                  <div className="quiz-mystery">
                    <Portrait id={q.character.id} className="art quiz-mystery-art" />
                    <div className="quiz-mystery-veil">
                      <span>?</span>
                      {isSilent && <em className="quiz-mystery-tag">NO HAY BANDA</em>}
                    </div>
                  </div>
                )}
              </div>

              <div className="quiz-question">
                {showQuote && <blockquote className="quiz-quote">“{charLine(q.character, lang)}”</blockquote>}
                {showNameHint && (
                  <div className="quiz-namehint">
                    <div className="quiz-namehint-zh">{en ? q.character.en : q.character.zh}</div>
                    <div className="quiz-namehint-en">{en ? q.character.zh : q.character.en}</div>
                  </div>
                )}
                {showWorkHint && (
                  <div className="quiz-namehint">
                    <div className="quiz-namehint-en" style={{ fontSize: '.95rem', opacity: .72 }}>
                      {en ? UNI[q.character.u].en : UNI[q.character.u].zh} · {charWork(q.character, lang)}
                    </div>
                  </div>
                )}

                <div className={'quiz-options' + (q.kind === 'pick-line' ? ' is-lines' : '')}>
                  {q.options.map((opt, optIdx) => {
                    const isCorrect = opt === q.answer;
                    const isPicked = picked === opt;
                    const isEliminated = eliminated.includes(opt);
                    const show = picked !== null;
                    let cls = 'quiz-opt';
                    if (show && isCorrect) cls += ' correct';
                    else if (show && isPicked && !isCorrect) cls += ' wrong';
                    else if (show) cls += ' dim';
                    else if (isEliminated) cls += ' eliminated';
                    return (
                      <button
                        key={opt}
                        className={cls}
                        data-key={String(optIdx + 1)}
                        disabled={picked !== null || isEliminated}
                        onClick={() => commitAnswer(opt)}
                      >
                        {displayQuizOpt(q.kind, opt, en)}
                      </button>
                    );
                  })}
                </div>

                {picked === null && (
                  <div className="quiz-tools">
                    <button
                      type="button"
                      className={'wager-btn' + (wager ? ' on' : '') + (wagerStreak === 1 ? ' primed' : '')}
                      data-key="W"
                      onClick={() => {
                        const next = !wager;
                        setWager(next);
                        wagerRef.current = next;
                        audio.uiClick?.();
                      }}
                      title={en ? 'Risk this round (W): ×2 score (2 in a row restores +1 life); miss costs 2 lives' : '押注本题 (W)：答对得分 ×2（连中 2 次恢复 1 条命）；答错扣 2 条命'}
                    >
                      {wager
                        ? (en
                          ? `✦ Wagered ×2 (−2 lives on miss)${wagerStreak === 1 ? ' · 1/2' : ''}`
                          : `✦ 已押注 ×2（错 −2 命）${wagerStreak === 1 ? ' · 1/2' : ''}`)
                        : wagerStreak === 1
                          ? (en ? '✦ All-In ×2 · 1/2 (+1 life next)' : '✦ 孤注一掷 ×2 · 1/2（再中回血）')
                          : (en ? '✦ All-In ×2' : '✦ 孤注一掷 ×2')}
                    </button>
                    <button
                      type="button"
                      className="btn sm quiz-elim-btn"
                      data-key="E"
                      disabled={elimLeft <= 0 || q.options.filter((o) => o !== q.answer && !eliminated.includes(o)).length === 0}
                      onClick={useEliminate}
                      title={en ? 'Remove 1 wrong option (E)' : '划掉 1 个错误选项 (E)'}
                    >
                      {en ? `Eliminate 1 (${elimLeft})` : `排查 1 项 (${elimLeft})`}
                    </button>
                  </div>
                )}

                {picked !== null && (
                  <>
                    <div className={`quiz-feedback ${picked === q.answer ? 'ok' : 'bad'}`} aria-live="polite">
                      {picked === '__timeout__'
                        ? (en ? 'Time’s up.' : '时间到了。')
                        : picked === q.answer
                          ? (en ? 'Correct.' : '指认正确。')
                          : (en ? 'Incorrect.' : '指认错误。')}
                      {lastGain && lastGain.total > 0 && (
                        <span className="quiz-gain-pill">
                          +{lastGain.total}
                          {lastGain.timeBonus > 0 ? ` · +${lastGain.timeBonus}⚡` : ''}
                          {lastGain.streakBonus > 0 ? ` · +${lastGain.streakBonus}🔥` : ''}
                          {lastGain.modeBonus > 0 ? (en ? ` · +${lastGain.modeBonus} Blind` : ` · +${lastGain.modeBonus} 静默`) : ''}
                          {lastGain.multiplier > 1 ? ' · ×2' : ''}
                          {lastGain.flashTimeBonus > 0 ? ` · +${lastGain.flashTimeBonus}s` : ''}
                        </span>
                      )}
                      {wagerNote && <span className="quiz-wager-note"> {wagerNote}</span>}
                      {q.kind === 'pick-line'
                        ? <><span className="quiz-feedback-sub"> — {en ? `${q.character.en}:` : `${q.character.zh} 的档案侧写是：`}</span><div className="quiz-feedback-line">“{charLine(q.character, lang)}”</div></>
                        : <>{' '}{en ? 'Answer: ' : '答案：'}<b>{displayQuizOpt(q.kind, q.answer, en)}</b><span className="quiz-feedback-sub"> — {en ? q.character.en : q.character.zh} · {charWork(q.character, lang)}</span></>}
                    </div>
                    <div className="quiz-next-row">
                      <span className="quiz-next-hint">{en ? 'Advancing automatically' : '即将自动进入下一题'}</span>
                      <button className="btn sm primary" onClick={advanceAnswered} autoFocus>
                        {S.current.lives <= 0 || index + 1 >= m.total ? (en ? 'View Results' : '查看结果') : (en ? 'Next →' : '下一题 →')}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {phase === 'result' && (
          <div className="panel quiz-result">
            <div className="eyebrow">{isDaily ? 'DAILY CASE CLOSED' : 'CASE CLOSED'}</div>
            <h2>
              {correctCount >= Math.ceil(Math.max(1, answers.length) * 0.8)
                ? (en ? 'Clear File' : '档案清晰')
                : correctCount >= Math.ceil(Math.max(1, answers.length) * 0.5)
                  ? (en ? 'Open Questions' : '仍有疑点')
                  : (en ? 'Lost in the Red Room' : '迷失在红房间')}
            </h2>
            <p>
              {en ? 'Score ' : '得分 '}<b style={{ color: 'var(--vermilion)', fontSize: '1.3em' }}>{score}</b>
              {!isReview && score > 0 && score > prevModeBest && (
                <span className="quiz-new-best">{en ? 'NEW BEST' : '新纪录'}</span>
              )}
              <br />
              <span style={{ fontSize: '.85em', opacity: 0.8 }}>
                {en
                  ? `${correctCount} / ${answers.length} (${answers.length > 0 ? Math.round((correctCount / answers.length) * 100) : 0}%) · Best streak ×${bestStreak}`
                  : `答对 ${correctCount} / ${answers.length}（${answers.length > 0 ? Math.round((correctCount / answers.length) * 100) : 0}%）· 最长连对 ×${bestStreak}`}
                {answers.length > 0 && S.current.totalElapsedMs > 0
                  ? (en
                    ? ` · Avg ${(S.current.totalElapsedMs / answers.length / 1000).toFixed(1)}s`
                    : ` · 均速 ${(S.current.totalElapsedMs / answers.length / 1000).toFixed(1)}s`)
                  : ''}
                {!isDaily && !isReview ? ` · ${modeLabelOf(m)}` : ''}
              </span>
            </p>
            {isDaily && correctCount < DAILY_QUIZ_PASS && (
              <div className="carry-note">
                {en ? `Score ${DAILY_QUIZ_PASS}+ correct to clear today’s Daily Quiz.` : `答对 ${DAILY_QUIZ_PASS} 题以上才算完成今日指认（这次不计入）。`}
              </div>
            )}
            {quizBest(profile.progress.quiz, isDaily ? 'daily' : m.id) > 0 && (
              <div className="carry-note">
                {en ? 'Mode Best: ' : '本模式最高分 '}
                {Math.max(quizBest(profile.progress.quiz, isDaily ? 'daily' : m.id), score)}
              </div>
            )}

            {answers.length > 0 && (
              <div className="quiz-review">
                {answers.map((a, i) => (
                  <div key={i} className={`quiz-review-row ${a.ok ? 'ok' : 'bad'}`}>
                    <span className="quiz-review-mark">{a.ok ? '●' : '○'}</span>
                    <span className="quiz-review-name">{en ? a.q.character.en : a.q.character.zh}</span>
                    <span className="quiz-review-sub">
                      {a.q.kind === 'work'
                        ? charWork(a.q.character, lang)
                        : a.q.kind === 'pick-line'
                          ? (en ? 'Line check' : '台词辨认')
                          : (en ? a.q.character.zh : a.q.character.en)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="row">
              <button className="btn" onClick={onBack}>{en ? 'Back' : '返回'}</button>
              {!isReview && <button className="btn" onClick={() => setSharing(true)}>{en ? 'Share Card' : '分享战绩'}</button>}
              {wrongUniqueCount > 0 && (
                <button className="btn" onClick={startReview}>{en ? `Review Misses (${wrongUniqueCount})` : `复盘错题 (${wrongUniqueCount} 题)`}</button>
              )}
              {!isTodayDaily && (
                <button className="btn primary" onClick={() => start()}>{isReview ? (en ? 'Back to Quiz' : '回到正式指认') : (en ? 'Play Again' : '再来一次')}</button>
              )}
            </div>
          </div>
        )}
      </div>
      {sharing && (
        <ShareCard
          lang={lang}
          info={{
            kind: 'quiz',
            title: isDaily ? (en ? 'Daily Quiz' : '每日指认') : modeLabelOf(m),
            subtitle: 'CASE FILE · IDENTIFICATION',
            score,
            lines: [
              en ? `${correctCount} / ${answers.length} correct` : `答对 ${correctCount} / ${answers.length} 题`,
              en ? `Best streak ×${bestStreak}` : `最长连对 ×${bestStreak}`,
              en ? `Mode: ${isDaily ? 'Daily' : modeLabelOf(m)}` : `模式：${isDaily ? '每日' : m.label}`,
            ],
            date: dailyKey ?? dateKey(),
            shareText: isDaily ? dailyResultShareText({ date: dailyKey ?? dateKey(), mode: 'quiz', score }) : undefined,
          }}
          onClose={() => setSharing(false)}
        />
      )}
    </div>
  );
}
