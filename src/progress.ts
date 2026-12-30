/**
 * 长期进度：每关的历史记录、每日挑战的连续天数、收藏的按宇宙统计。
 *
 * 全部是纯函数（不读写存储），便于测试；存档的读写与迁移见 storage.ts。
 * 收藏本身仍以 Save.seen（角色 id → 连过次数）为准，这里只做统计与汇总。
 */
import { CHARACTERS, UNIVERSES, type UniverseId } from './data/characters';
import { LEVELS } from './levels';
import { dayDiff, isDateKey } from './daily';

/** 每日挑战的历史最多保留的天数（约一年） */
export const MAX_DAILY_HISTORY = 366;

export interface LevelRecord {
  attempts: number; // 开局次数（含失败）
  clears: number; // 通关次数
  bestStars: number; // 最高星级（0–3）
  bestScore: number; // 最高结算分
  bestCombo: number; // 单局最高连击（含失败局）
  bestTimeLeft: number; // 通关时最多剩余秒数
  /** 契约通关最高倍率（>1 表示曾经携契约通关） */
  bestPactMult?: number;
  /** 单局最高因果连锁数 */
  bestCausal?: number;
}

export interface DailyState {
  streak: number; // 截至最近一次通关的连续天数（连连看每日）
  longest: number; // 历史最长连续天数（连连看每日）
  last: string | null; // 最近一次完成每日挑战的日期（YYYY-MM-DD）
  cleared: string[]; // 连连看每日完成过的日期（按时间顺序，最多 MAX_DAILY_HISTORY 条）
  quizCleared?: string[]; // 档案指认每日完成过的日期
  memoryCleared?: string[]; // 翻牌每日完成过的日期
  dossierCleared?: string[]; // 每日案卷完成过的日期
  /** 每日限定一次：记录各模式已经消耗过当日挑战资格的日期（无论胜负） */
  attempted?: Partial<Record<DailyKind, string[]>>;
}

export interface QuizState {
  bestScore: number;
  bestStreak: number;
  rounds: number;
  correct: number;
  /** 各模式的单局最高分（键为模式 id：classic / flash / abyss / silent / marathon / daily） */
  bestByMode?: Record<string, number>;
  /** 各模式的历史最长连对纪录；旧存档缺失时回退到全局 bestStreak */
  bestStreakByMode?: Record<string, number>;
}

export interface MemoryBest {
  moves: number;
  seconds: number;
  stars: number;
}

/** 单局翻牌脑力记录（用于暗房脑力档案与近 10 局趋势） */
export interface MemoryRunEntry {
  date: string;
  at: number;
  size: string;
  variant: string;
  won: boolean;
  groups: number;
  matched: number;
  moves: number;
  seconds: number;
  bestStreak: number;
  /** 配对精准度（0–100，matched / moves） */
  accuracy: number;
  /** 回溯记忆命中（第 1 张牌的搭档之前已经翻开见过，且本步一次命中） */
  recallHits?: number;
  /** 回溯记忆机会总数 */
  recallOpportunities?: number;
}

export const MAX_MEMORY_HISTORY = 15;

export interface MemoryState {
  best: Record<string, MemoryBest>;
  games: number;
  wins: number;
  /** 历史最长连对 */
  bestStreak?: number;
  /** 累计翻牌步数（含超时局） */
  totalMoves?: number;
  /** 累计成功配对组数 */
  totalMatched?: number;
  /** 累计翻牌用时（秒） */
  totalSeconds?: number;
  /** 累计回溯记忆命中次数 */
  recallHits?: number;
  /** 累计回溯记忆机会次数 */
  recallOpportunities?: number;
  /** 最近翻牌脑力记录（新的在前，最多 MAX_MEMORY_HISTORY 条） */
  history?: MemoryRunEntry[];
}

export interface DossierState {
  bestScore: number;
  bestStreak: number;
  wins: number; // 累计完成「一桩命案」的次数
  rounds: number; // 累计出题数
  correct: number; // 累计答对数
}

/** 日历用：某一天完成了哪些玩法 */
export type DailyKind = 'link' | 'quiz' | 'memory' | 'dossier';

export interface CalCell {
  date: string;
  /** 该日完成了哪几种玩法（按 link / quiz / memory / dossier 顺序） */
  done: DailyKind[];
  /** 是否是这个月的「今天」 */
  today: boolean;
  /** 该日四种都完成 */
  perfect: boolean;
}

/** 某月（YYYY-MM）的日历网格（周一开头）：含前后补位，方便直接排版成 7 列 */
export function calendarMonth(d: DailyState, month: string, today: string): CalCell[] {
  const m = /^(\d{4})-(\d{2})$/.exec(month);
  if (!m) return [];
  const year = Number(m[1]);
  const mon = Number(m[2]);
  if (mon < 1 || mon > 12) return [];
  const first = new Date(Date.UTC(year, mon - 1, 1));
  const daysInMonth = new Date(Date.UTC(year, mon, 0)).getUTCDate();
  // 周一开头的网格：getUTCDay() 里 0 = 周日，这里换成 0 = 周一
  const lead = (first.getUTCDay() + 6) % 7;
  const sets = {
    link: new Set(d.cleared ?? []),
    quiz: new Set(d.quizCleared ?? []),
    memory: new Set(d.memoryCleared ?? []),
    dossier: new Set(d.dossierCleared ?? []),
  };
  const cells: CalCell[] = [];
  for (let i = 0; i < lead; i++) cells.push({ date: '', done: [], today: false, perfect: false });
  for (let day = 1; day <= daysInMonth; day++) {
    const date = `${year}-${String(mon).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const done: DailyKind[] = [];
    if (sets.link.has(date)) done.push('link');
    if (sets.quiz.has(date)) done.push('quiz');
    if (sets.memory.has(date)) done.push('memory');
    if (sets.dossier.has(date)) done.push('dossier');
    cells.push({ date, done, today: date === today, perfect: done.length === 4 });
  }
  while (cells.length % 7 !== 0) cells.push({ date: '', done: [], today: false, perfect: false });
  return cells;
}

/** 某月里完成全部四种玩法的天数 */
export function perfectDays(d: DailyState, month: string): number {
  const all = (d.dossierCleared ?? []).filter((x) => x.startsWith(month) && (d.cleared ?? []).includes(x));
  return all.filter((x) => (d.quizCleared ?? []).includes(x) && (d.memoryCleared ?? []).includes(x)).length;
}

/** 连续「全清」天数：从今天往前数（今天还没全清就从昨天开始） */
export function perfectStreak(d: DailyState, today: string): number {
  const sets = [
    new Set(d.dossierCleared ?? []),
    new Set(d.cleared ?? []),
    new Set(d.quizCleared ?? []),
    new Set(d.memoryCleared ?? []),
  ];
  const complete = (k: string) => sets.every((s) => s.has(k));
  let cursor = today;
  if (!complete(cursor)) cursor = previousKeySafe(cursor);
  let n = 0;
  while (complete(cursor) && n < 400) {
    n++;
    cursor = previousKeySafe(cursor);
  }
  return n;
}

/** 历史最长的「四重梦境」连续天数（四种每日挑战同一天全部完成） */
export function longestPerfectRun(d: DailyState): number {
  const all = (d.cleared ?? [])
    .filter((k) => (d.quizCleared ?? []).includes(k) && (d.memoryCleared ?? []).includes(k) && (d.dossierCleared ?? []).includes(k))
    .sort();
  let best = 0;
  let run = 0;
  for (let i = 0; i < all.length; i++) {
    run = i > 0 && dayDiff(all[i - 1], all[i]) === 1 ? run + 1 : 1;
    if (run > best) best = run;
  }
  return best;
}

function previousKeySafe(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d - 1));
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(t.getUTCDate()).padStart(2, '0')}`;
}

export interface Progress {
  levels: Record<number, LevelRecord>;
  daily: DailyState;
  quiz: QuizState;
  memory: MemoryState;
  dossier: DossierState;
}

export interface ResultInput {
  levelId: number;
  won: boolean;
  stars: number;
  score: number;
  maxCombo: number;
  timeLeft: number;
  /** 本局发生的日期（本地时区 YYYY-MM-DD） */
  date: string;
  /** 是否为每日挑战 */
  daily?: boolean;
  /** 本局启用的梦境契约总倍率 */
  pactMult?: number;
  /** 本局最高因果连锁数 */
  maxCausal?: number;
}

export const emptyLevelRecord = (): LevelRecord => ({
  attempts: 0,
  clears: 0,
  bestStars: 0,
  bestScore: 0,
  bestCombo: 0,
  bestTimeLeft: 0,
});

export const emptyDaily = (): DailyState => ({
  streak: 0,
  longest: 0,
  last: null,
  cleared: [],
  quizCleared: [],
  memoryCleared: [],
  dossierCleared: [],
});

export const emptyQuiz = (): QuizState => ({ bestScore: 0, bestStreak: 0, rounds: 0, correct: 0, bestByMode: {}, bestStreakByMode: {} });

export const emptyMemory = (): MemoryState => ({ best: {}, games: 0, wins: 0 });

export const emptyDossier = (): DossierState => ({ bestScore: 0, bestStreak: 0, wins: 0, rounds: 0, correct: 0 });

export const emptyProgress = (): Progress => ({
  levels: {},
  daily: emptyDaily(),
  quiz: emptyQuiz(),
  memory: emptyMemory(),
  dossier: emptyDossier(),
});

/**
 * 记录一局的结果，返回新的进度（不修改原对象）。
 *
 * 每日挑战是独立的「今日梦境」：它借用某一关的棋盘，但不该写进主线关卡的
 * 通关/星级记录（否则未解锁的关卡会凭空多出星，主线进度也会被每日挑战污染）。
 * 因此 daily 的结果只更新每日连续天数。
 */
export function applyResult(p: Progress, r: ResultInput): Progress {
  if (r.daily) return r.won ? { ...p, daily: markDaily(p.daily, r.date) } : p;
  const prev = p.levels[r.levelId] ?? emptyLevelRecord();
  const stars = Math.max(0, Math.min(3, Math.floor(r.stars)));
  const prevPact = prev.bestPactMult ?? 0;
  const nextPact = r.won && typeof r.pactMult === 'number' && r.pactMult > 1 ? Math.max(prevPact, r.pactMult) : prevPact;
  const prevCausal = prev.bestCausal ?? 0;
  const nextCausal = typeof r.maxCausal === 'number' && r.maxCausal > 0 ? Math.max(prevCausal, Math.floor(r.maxCausal)) : prevCausal;
  const rec: LevelRecord = {
    attempts: prev.attempts + 1,
    clears: prev.clears + (r.won ? 1 : 0),
    bestStars: r.won ? Math.max(prev.bestStars, stars) : prev.bestStars,
    bestScore: r.won ? Math.max(prev.bestScore, r.score) : prev.bestScore,
    bestCombo: Math.max(prev.bestCombo, r.maxCombo),
    bestTimeLeft: r.won ? Math.max(prev.bestTimeLeft, r.timeLeft) : prev.bestTimeLeft,
    ...(nextPact > 1 ? { bestPactMult: Math.round(nextPact * 100) / 100 } : {}),
    ...(nextCausal > 0 ? { bestCausal: nextCausal } : {}),
  };
  return { ...p, levels: { ...p.levels, [r.levelId]: rec } };
}

/**
 * 记录一次每日挑战通关。
 * - 同一天重复完成：不变化
 * - 时间回拨（日期早于最近一次）：不改写历史
 * - 与上次相隔一天：连续天数 +1，否则重新从 1 开始
 */
export function markDaily(d: DailyState, date: string): DailyState {
  if (!isDateKey(date)) return d;
  const cleared = [...new Set([...(d.cleared ?? []), date])].sort().slice(-MAX_DAILY_HISTORY);
  const diff = d.last === null ? null : dayDiff(d.last, date);

  // 往日挑战可回放并补入日历，但不能回拨“最近一次”或篡改当前连续天数。
  if (diff !== null && diff <= 0) {
    return cleared.length === (d.cleared ?? []).length && cleared.every((key, i) => key === d.cleared?.[i])
      ? d
      : { ...d, cleared };
  }

  const streak = diff === 1 ? d.streak + 1 : 1;
  return {
    ...d,
    streak,
    longest: Math.max(d.longest, streak),
    last: date,
    cleared,
  };
}

/** 截至 today，连续天数是否仍然有效（今天或昨天完成过才算） */
export function currentStreak(d: DailyState, today: string): number {
  if (d.last === null || !isDateKey(today)) return 0;
  const gap = dayDiff(d.last, today);
  return gap === 0 || gap === 1 ? d.streak : 0;
}

export const dailyDoneOn = (d: DailyState, today: string): boolean => d.last === today;

export function markDailyQuiz(d: DailyState, date: string): DailyState {
  if (!isDateKey(date)) return d;
  const list = d.quizCleared ?? [];
  if (list.includes(date)) return d;
  return { ...d, quizCleared: [...list, date].slice(-MAX_DAILY_HISTORY) };
}

export function markDailyMemory(d: DailyState, date: string): DailyState {
  if (!isDateKey(date)) return d;
  const list = d.memoryCleared ?? [];
  if (list.includes(date)) return d;
  return { ...d, memoryCleared: [...list, date].slice(-MAX_DAILY_HISTORY) };
}

export function markDailyDossier(d: DailyState, date: string): DailyState {
  if (!isDateKey(date)) return d;
  const list = d.dossierCleared ?? [];
  if (list.includes(date)) return d;
  return { ...d, dossierCleared: [...list, date].slice(-MAX_DAILY_HISTORY) };
}

export const dailyQuizDoneOn = (d: DailyState, today: string): boolean => (d.quizCleared ?? []).includes(today);
export const dailyDossierDoneOn = (d: DailyState, today: string): boolean => (d.dossierCleared ?? []).includes(today);
export const dailyMemoryDoneOn = (d: DailyState, today: string): boolean => (d.memoryCleared ?? []).includes(today);

/** 检查某日某模式的每日挑战资格是否已消耗（含已通关） */
export function dailyAttemptedOn(d: DailyState, kind: DailyKind, date: string): boolean {
  if (!isDateKey(date)) return false;
  if ((d.attempted?.[kind] ?? []).includes(date)) return true;
  if (kind === 'link') return (d.cleared ?? []).includes(date) || d.last === date;
  if (kind === 'quiz') return dailyQuizDoneOn(d, date);
  if (kind === 'memory') return dailyMemoryDoneOn(d, date);
  return dailyDossierDoneOn(d, date);
}

/** 标记某日某模式的每日挑战已开局（每日限定一次，开局即消耗资格） */
export function markDailyAttempted(d: DailyState, kind: DailyKind, date: string): DailyState {
  if (!isDateKey(date)) return d;
  const prevMap = d.attempted ?? {};
  const list = prevMap[kind] ?? [];
  if (list.includes(date)) return d;
  return {
    ...d,
    attempted: {
      ...prevMap,
      [kind]: [...list, date].sort().slice(-MAX_DAILY_HISTORY),
    },
  };
}

/**
 * 某个模式的历史最高分。
 * 新存档带有分模式记录（bestByMode）；旧存档只有全局最高分——无法分辨它属于哪个模式，
 * 因此沿用全局最高分，避免老玩家已经拿到的成就或纪录消失。
 */
export function quizBest(quiz: QuizState | undefined, mode?: string): number {
  if (!quiz) return 0;
  if (!mode) return quiz.bestScore;
  const byMode = quiz.bestByMode ?? {};
  // 旧存档没有分模式记录：无法区分是哪个模式拿的分，沿用全局最高分，避免已获得的成就消失
  if (Object.keys(byMode).length === 0) return quiz.bestScore;
  return byMode[mode] ?? 0;
}

/** 某个模式的历史最长连对；旧存档只能回退到没有分模式的全局值。 */
export function quizBestStreak(quiz: QuizState | undefined, mode?: string): number {
  if (!quiz) return 0;
  if (!mode) return quiz.bestStreak;
  const byMode = quiz.bestStreakByMode ?? {};
  if (Object.keys(byMode).length === 0) return quiz.bestStreak;
  return byMode[mode] ?? 0;
}

export interface QuizResultInput {
  score: number;
  streak: number;
  rounds: number;
  correct: number;
  /** 模式 id（如 classic / silent / daily）；提供时同时记录该模式的最高分 */
  mode?: string;
}

export function applyQuizResult(p: Progress, r: QuizResultInput): Progress {
  const prev = p.quiz ?? emptyQuiz();
  const score = Math.max(0, Math.floor(num(r.score)));
  const bestByMode = { ...(prev.bestByMode ?? {}) };
  const bestStreakByMode = { ...(prev.bestStreakByMode ?? {}) };
  const streak = Math.max(0, Math.floor(num(r.streak)));
  if (typeof r.mode === 'string' && r.mode) {
    bestByMode[r.mode] = Math.max(bestByMode[r.mode] ?? 0, score);
    bestStreakByMode[r.mode] = Math.max(bestStreakByMode[r.mode] ?? 0, streak);
  }
  return {
    ...p,
    quiz: {
      bestScore: Math.max(prev.bestScore, score),
      bestStreak: Math.max(prev.bestStreak, streak),
      rounds: prev.rounds + Math.max(0, Math.floor(num(r.rounds))),
      correct: prev.correct + Math.max(0, Math.floor(num(r.correct))),
      bestByMode,
      bestStreakByMode,
    },
  };
}

export interface MemoryResultInput {
  size: string;
  won: boolean;
  moves: number;
  seconds: number;
  stars: number;
  variant?: string;
  groups?: number;
  matched?: number;
  bestStreak?: number;
  recallHits?: number;
  recallOpportunities?: number;
  date?: string;
}

/**
 * 记一局翻牌「开始」：局数在对局开始时就 +1，这样中途放弃的牌局也会被算进
 * 「累计局数」，不会出现 games 永远等于 wins 的情况。
 */
export function applyMemoryStart(p: Progress): Progress {
  const prev = p.memory ?? emptyMemory();
  return { ...p, memory: { ...prev, best: { ...prev.best }, games: prev.games + 1 } };
}

export function applyMemoryResult(p: Progress, r: MemoryResultInput): Progress {
  const prev = p.memory ?? emptyMemory();
  const best = { ...prev.best };
  const moves = Math.max(0, Math.floor(num(r.moves)));
  const seconds = Math.max(0, Math.floor(num(r.seconds)));
  const stars = Math.max(0, Math.min(3, Math.floor(num(r.stars))));
  const groups = Math.max(0, Math.floor(num(r.groups)));
  const matched = Math.max(0, Math.floor(num(r.matched, r.won ? groups : 0)));
  const bestStreak = Math.max(0, Math.floor(num(r.bestStreak)));
  const recallOpp = Math.max(0, Math.floor(num(r.recallOpportunities)));
  const recallHits = Math.min(recallOpp, Math.max(0, Math.floor(num(r.recallHits))));

  if (r.won) {
    const cur = best[r.size];
    const next: MemoryBest = { moves, seconds, stars };
    if (!cur || next.stars > cur.stars || (next.stars === cur.stars && next.moves < cur.moves) || (next.stars === cur.stars && next.moves === cur.moves && next.seconds < cur.seconds)) {
      best[r.size] = next;
    }
  }

  const nextBestStreak = Math.max(prev.bestStreak ?? 0, bestStreak);
  const nextTotalMoves = (prev.totalMoves ?? 0) + moves;
  const nextTotalMatched = (prev.totalMatched ?? 0) + matched;
  const nextTotalSeconds = (prev.totalSeconds ?? 0) + seconds;
  const nextRecallHits = (prev.recallHits ?? 0) + recallHits;
  const nextRecallOpp = (prev.recallOpportunities ?? 0) + recallOpp;

  const accuracy = moves > 0 && matched > 0 ? Math.min(100, Math.round((matched / moves) * 100)) : 0;
  const shouldLogEntry = moves > 0 || matched > 0;
  const prevHistory = prev.history ?? [];
  const nextHistory: MemoryRunEntry[] = shouldLogEntry
    ? [
        {
          date: typeof r.date === 'string' && isDateKey(r.date) ? r.date : '',
          at: Date.now(),
          size: r.size,
          variant: typeof r.variant === 'string' && r.variant ? r.variant : 'classic',
          won: Boolean(r.won),
          groups: groups || matched,
          matched,
          moves,
          seconds,
          bestStreak,
          accuracy,
          ...(recallOpp > 0 ? { recallHits, recallOpportunities: recallOpp } : {}),
        },
        ...prevHistory,
      ].slice(0, MAX_MEMORY_HISTORY)
    : prevHistory;

  return {
    ...p,
    memory: {
      best,
      games: prev.games,
      wins: prev.wins + (r.won ? 1 : 0),
      ...(nextBestStreak > 0 ? { bestStreak: nextBestStreak } : {}),
      ...(nextTotalMoves > 0 ? { totalMoves: nextTotalMoves } : {}),
      ...(nextTotalMatched > 0 ? { totalMatched: nextTotalMatched } : {}),
      ...(nextTotalSeconds > 0 ? { totalSeconds: nextTotalSeconds } : {}),
      ...(nextRecallOpp > 0 ? { recallHits: nextRecallHits, recallOpportunities: nextRecallOpp } : {}),
      ...(nextHistory.length > 0 ? { history: nextHistory } : {}),
    },
  };
}

export interface MemoryBrainSummary {
  games: number;
  wins: number;
  winRatePct: number;
  accuracyPct: number | null;
  recallPct: number | null;
  recallOpportunities: number;
  avgSecPerGroup: number | null;
  bestStreak: number;
  clearedSizes: number;
  threeStarSizes: number;
  brainIndex: number;
  rankZh: string;
  rankEn: string;
  /** 最近最多 10 局，按时间从旧到新排列，便于画趋势柱图 */
  recentTrend: MemoryRunEntry[];
}

export function summarizeMemoryBrain(m: MemoryState | undefined, totalSizes = 7): MemoryBrainSummary {
  const games = m?.games ?? 0;
  const wins = m?.wins ?? 0;
  const bestEntries = Object.values(m?.best ?? {});
  const clearedSizes = bestEntries.length;
  const threeStarSizes = bestEntries.filter((b) => b.stars >= 3).length;
  const totalMoves = m?.totalMoves ?? 0;
  const totalMatched = m?.totalMatched ?? 0;
  const totalSeconds = m?.totalSeconds ?? 0;
  const recallOpp = m?.recallOpportunities ?? 0;
  const recallHits = Math.min(recallOpp, m?.recallHits ?? 0);
  const bestStreak = m?.bestStreak ?? 0;
  const history = m?.history ?? [];

  const winRatePct = games > 0 ? Math.min(100, Math.round((wins / games) * 100)) : 0;
  const accuracyPct = totalMoves > 0 && totalMatched > 0
    ? Math.min(100, Math.round((totalMatched / totalMoves) * 100))
    : null;
  const recallPct = recallOpp > 0 ? Math.min(100, Math.round((recallHits / recallOpp) * 100)) : null;
  const avgSecPerGroup = totalMatched > 0 && totalSeconds > 0
    ? Math.round((totalSeconds / totalMatched) * 10) / 10
    : null;

  // 综合脑力指数（0–100）：精准度 40% + 回溯记忆 30% + 速度 15% + 棋盘覆盖 15%
  let brainIndex = 0;
  if (accuracyPct !== null || clearedSizes > 0) {
    const accScore = accuracyPct ?? Math.min(85, 50 + threeStarSizes * 10);
    const recScore = recallPct ?? accScore;
    const speedScore = avgSecPerGroup !== null
      ? Math.max(20, Math.min(100, Math.round(115 - avgSecPerGroup * 8)))
      : 60;
    const coverageScore = Math.min(100, Math.round((clearedSizes / Math.max(1, totalSizes)) * 70 + (threeStarSizes / Math.max(1, totalSizes)) * 30));
    brainIndex = Math.max(1, Math.min(100, Math.round(accScore * 0.4 + recScore * 0.3 + speedScore * 0.15 + coverageScore * 0.15)));
  }

  let rankZh = '初入红幕';
  let rankEn = 'Curtain Initiate';
  if (brainIndex >= 88) {
    rankZh = '黑屋记忆大师';
    rankEn = 'Black Lodge Savant';
  } else if (brainIndex >= 74) {
    rankZh = '蓝玫瑰探员';
    rankEn = 'Blue Rose Agent';
  } else if (brainIndex >= 58) {
    rankZh = '清醒梦行者';
    rankEn = 'Lucid Dreamer';
  } else if (brainIndex >= 35) {
    rankZh = '暗房观测者';
    rankEn = 'Darkroom Observer';
  }

  return {
    games,
    wins,
    winRatePct,
    accuracyPct,
    recallPct,
    recallOpportunities: recallOpp,
    avgSecPerGroup,
    bestStreak,
    clearedSizes,
    threeStarSizes,
    brainIndex,
    rankZh,
    rankEn,
    recentTrend: history.slice(0, 10).reverse(),
  };
}

export interface DossierResultInput {
  won: boolean;
  score: number;
  streak: number;
  rounds: number;
  correct: number;
}

/** 记录一局「一桩命案」的结算 */
export function applyDossierResult(p: Progress, r: DossierResultInput): Progress {
  const prev = p.dossier ?? emptyDossier();
  return {
    ...p,
    dossier: {
      bestScore: Math.max(prev.bestScore, Math.floor(num(r.score))),
      bestStreak: Math.max(prev.bestStreak, Math.floor(num(r.streak))),
      wins: prev.wins + (r.won ? 1 : 0),
      rounds: prev.rounds + Math.max(0, Math.floor(num(r.rounds))),
      correct: prev.correct + Math.max(0, Math.floor(num(r.correct))),
    },
  };
}

/** 收藏统计：总体与每个宇宙的收录进度 */
export interface CollectionStat {
  id: UniverseId;
  zh: string;
  en: string;
  have: number;
  total: number;
}

export function collectionByUniverse(seen: Record<string, number>): CollectionStat[] {
  return UNIVERSES.map((u) => {
    const members = CHARACTERS.filter((c) => c.u === u.id);
    return {
      id: u.id,
      zh: u.zh,
      en: u.en,
      have: members.filter((c) => (seen[c.id] ?? 0) > 0).length,
      total: members.length,
    };
  });
}

export function collectionSummary(seen: Record<string, number>) {
  const byUniverse = collectionByUniverse(seen);
  // 只统计真正存在的角色 id，避免存档里残留的旧 id 虚增进度
  const have = CHARACTERS.filter((c) => (seen[c.id] ?? 0) > 0).length;
  const total = CHARACTERS.length;
  return {
    have,
    total,
    percent: Math.round((have / total) * 100),
    complete: have === total,
    byUniverse,
    unknownIds: Object.keys(seen).filter((id) => !CHARACTERS.some((c) => c.id === id)).length,
  };
}

/** 关卡层面的汇总：通关关数、三星关数、总通关次数 */
export function levelSummary(p: Progress) {
  let cleared = 0;
  let threeStar = 0;
  let clears = 0;
  let attempts = 0;
  let starTotal = 0;
  for (const l of LEVELS) {
    const r = p.levels[l.id];
    if (!r) continue;
    attempts += r.attempts;
    clears += r.clears;
    if (r.clears > 0) cleared++;
    if (r.bestStars >= 3) threeStar++;
    starTotal += r.bestStars;
  }
  return {
    cleared,
    threeStar,
    clears,
    attempts,
    starTotal,
    starMax: LEVELS.length * 3,
    percent: Math.round((cleared / LEVELS.length) * 100),
  };
}

/* ------------------------------ 校验与迁移 ------------------------------ */

const num = (x: unknown, fallback = 0): number =>
  typeof x === 'number' && Number.isFinite(x) && x >= 0 ? x : fallback;

function normalizeRecord(x: unknown): LevelRecord {
  const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
  const bestPactMult = num(o.bestPactMult);
  const bestCausal = Math.floor(num(o.bestCausal));
  return {
    attempts: Math.floor(num(o.attempts)),
    clears: Math.floor(num(o.clears)),
    bestStars: Math.min(3, Math.floor(num(o.bestStars))),
    bestScore: Math.floor(num(o.bestScore)),
    bestCombo: Math.floor(num(o.bestCombo)),
    bestTimeLeft: num(o.bestTimeLeft),
    ...(bestPactMult > 1 ? { bestPactMult: Math.round(bestPactMult * 100) / 100 } : {}),
    ...(bestCausal > 0 ? { bestCausal } : {}),
  };
}

function normalizeDateList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const dates = Array.from(new Set(raw.filter(isDateKey))).sort();
  return dates.slice(-MAX_DAILY_HISTORY);
}

function normalizeDaily(x: unknown): DailyState {
  if (!x || typeof x !== 'object') return emptyDaily();
  const o = x as Record<string, unknown>;
  const last = isDateKey(o.last) ? o.last : null;
  const rawAtt = o.attempted && typeof o.attempted === 'object' ? (o.attempted as Record<string, unknown>) : null;
  const attempted: Partial<Record<DailyKind, string[]>> = {};
  if (rawAtt) {
    for (const k of ['link', 'quiz', 'memory', 'dossier'] as const) {
      const list = normalizeDateList(rawAtt[k]);
      if (list.length) attempted[k] = list;
    }
  }
  return {
    streak: Math.floor(num(o.streak)),
    longest: Math.floor(num(o.longest)),
    last,
    cleared: normalizeDateList(o.cleared),
    quizCleared: normalizeDateList(o.quizCleared),
    memoryCleared: normalizeDateList(o.memoryCleared),
    dossierCleared: normalizeDateList(o.dossierCleared),
    ...(Object.keys(attempted).length ? { attempted } : {}),
  };
}

function normalizeQuiz(x: unknown): QuizState {
  if (!x || typeof x !== 'object') return emptyQuiz();
  const o = x as Record<string, unknown>;
  const cleanByMode = (raw: unknown): Record<string, number> => {
    const result: Record<string, number> = {};
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return result;
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      const n = Math.floor(num(v));
      if (k && n > 0) result[k] = n;
    }
    return result;
  };
  const bestByMode = cleanByMode(o.bestByMode);
  const bestStreakByMode = cleanByMode(o.bestStreakByMode);
  return {
    bestScore: Math.floor(num(o.bestScore)),
    bestStreak: Math.floor(num(o.bestStreak)),
    rounds: Math.floor(num(o.rounds)),
    correct: Math.floor(num(o.correct)),
    bestByMode,
    bestStreakByMode,
  };
}

function normalizeMemory(x: unknown): MemoryState {
  if (!x || typeof x !== 'object') return emptyMemory();
  const o = x as Record<string, unknown>;
  const best: Record<string, MemoryBest> = {};
  if (o.best && typeof o.best === 'object') {
    for (const [k, v] of Object.entries(o.best as Record<string, unknown>)) {
      if (!v || typeof v !== 'object') continue;
      const r = v as Record<string, unknown>;
      best[k] = {
        moves: Math.floor(num(r.moves)),
        seconds: Math.floor(num(r.seconds)),
        stars: Math.max(0, Math.min(3, Math.floor(num(r.stars)))),
      };
    }
  }
  const bestStreak = Math.floor(num(o.bestStreak));
  const totalMoves = Math.floor(num(o.totalMoves));
  const totalMatched = Math.floor(num(o.totalMatched));
  const totalSeconds = Math.floor(num(o.totalSeconds));
  const recallOpportunities = Math.floor(num(o.recallOpportunities));
  const recallHits = Math.min(recallOpportunities, Math.floor(num(o.recallHits)));
  const history: MemoryRunEntry[] = Array.isArray(o.history)
    ? o.history
        .filter((h): h is Record<string, unknown> => Boolean(h && typeof h === 'object'))
        .map((h) => {
          const hOpp = Math.floor(num(h.recallOpportunities));
          const hHits = Math.min(hOpp, Math.floor(num(h.recallHits)));
          return {
            date: typeof h.date === 'string' && isDateKey(h.date) ? h.date : '',
            at: Math.floor(num(h.at)),
            size: typeof h.size === 'string' ? h.size.slice(0, 12) : '4x4',
            variant: typeof h.variant === 'string' ? h.variant.slice(0, 20) : 'classic',
            won: Boolean(h.won),
            groups: Math.floor(num(h.groups)),
            matched: Math.floor(num(h.matched)),
            moves: Math.floor(num(h.moves)),
            seconds: Math.floor(num(h.seconds)),
            bestStreak: Math.floor(num(h.bestStreak)),
            accuracy: Math.min(100, Math.floor(num(h.accuracy))),
            ...(hOpp > 0 ? { recallHits: hHits, recallOpportunities: hOpp } : {}),
          };
        })
        .slice(0, MAX_MEMORY_HISTORY)
    : [];
  return {
    best,
    games: Math.floor(num(o.games)),
    wins: Math.floor(num(o.wins)),
    ...(bestStreak > 0 ? { bestStreak } : {}),
    ...(totalMoves > 0 ? { totalMoves } : {}),
    ...(totalMatched > 0 ? { totalMatched } : {}),
    ...(totalSeconds > 0 ? { totalSeconds } : {}),
    ...(recallOpportunities > 0 ? { recallHits, recallOpportunities } : {}),
    ...(history.length > 0 ? { history } : {}),
  };
}

/**
 * 校验并补全进度数据。
 * legacy 为旧版存档中的星级与最高分（v1 没有逐局记录）：
 * 只为缺失的关卡补一条近似记录，已存在的记录优先。
 */
export function normalizeDossier(raw: unknown): DossierState {
  const d = (raw && typeof raw === 'object' ? raw : {}) as Partial<DossierState>;
  return {
    bestScore: Math.max(0, Math.floor(num(d.bestScore))),
    bestStreak: Math.max(0, Math.floor(num(d.bestStreak))),
    wins: Math.max(0, Math.floor(num(d.wins))),
    rounds: Math.max(0, Math.floor(num(d.rounds))),
    correct: Math.max(0, Math.floor(num(d.correct))),
  };
}

export function normalizeProgress(
  raw: unknown,
  legacy: { stars?: Record<string, number>; best?: Record<string, number> } = {},
): Progress {
  const levels: Record<number, LevelRecord> = {};
  if (raw && typeof raw === 'object' && (raw as Progress).levels && typeof (raw as Progress).levels === 'object') {
    for (const [k, v] of Object.entries((raw as Progress).levels)) {
      const id = Number(k);
      if (Number.isInteger(id) && id > 0) levels[id] = normalizeRecord(v);
    }
  }
  const legacyIds = new Set([...Object.keys(legacy.stars ?? {}), ...Object.keys(legacy.best ?? {})]);
  for (const k of legacyIds) {
    const id = Number(k);
    if (!Number.isInteger(id) || id <= 0 || levels[id]) continue;
    const stars = Math.min(3, Math.floor(num(legacy.stars?.[k])));
    const score = Math.floor(num(legacy.best?.[k]));
    // 星级只会在通关后出现，因此有星级就说明至少通关过一次
    const clears = stars > 0 ? 1 : 0;
    levels[id] = { ...emptyLevelRecord(), attempts: clears, clears, bestStars: stars, bestScore: score };
  }
  const daily = normalizeDaily((raw as Progress | undefined)?.daily);
  const quiz = normalizeQuiz((raw as Progress | undefined)?.quiz);
  const memory = normalizeMemory((raw as Progress | undefined)?.memory);
  const dossier = normalizeDossier((raw as Progress | undefined)?.dossier);
  return { levels, daily, quiz, memory, dossier };
}
