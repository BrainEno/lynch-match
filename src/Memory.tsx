import { useCallback, useEffect, useRef, useState } from 'react';
import { CHARACTERS, CHAR_MAP, UNI } from './data/characters';
import { preloadCharacterIds, preloadWithTimeout } from './art/preload';
import { Portrait } from './art/Sprite';
import { audio } from './audio';
import { applyMemoryResult, applyMemoryStart, dailyAttemptedOn, dailyMemoryDoneOn, markDailyAttempted, markDailyMemory, type MemoryScoring } from './progress';
import { seededRand } from './rng';
import type { Save } from './storage';
import { addCredits, addRecent } from './storage';
import { calcModeReward } from './data/economy';
import { dateKey } from './daily';
import { ShareCard } from './ShareCard';
import { dailyResultShareText } from './dailyShare';
import { getLang } from './i18n';
import { charLine } from './data/lines.en';
import { getCompanionPerk } from './data/companions';

export type MemoryVariant = 'classic' | 'unreliable' | 'rush' | 'bonds' | 'trio';

interface VariantMeta {
  id: MemoryVariant;
  mult: number;
  zh: string;
  en: string;
  descZh: string;
  descEn: string;
}

export const MEMORY_VARIANTS: VariantMeta[] = [
  {
    id: 'classic',
    mult: 1.0,
    zh: '经典翻牌',
    en: 'Classic',
    descZh: '翻开两张相同的面孔配对。连对 3 次可充能一次「✦ 瞬时微光」扫盘。',
    descEn: 'Match two identical faces behind the curtain. Hit a ×3 streak to charge a Flash Peek.',
  },
  {
    id: 'unreliable',
    mult: 1.5,
    zh: '⚡ 不可靠的记忆',
    en: '⚡ Unreliable',
    descZh: '连续翻错 2 次时，红房间会悄悄调换 2 张未翻开牌的位置并留下短暂残影。',
    descEn: 'After 2 consecutive misses, the Red Room secretly swaps 2 face-down cards with a brief afterimage.',
  },
  {
    id: 'rush',
    mult: 1.6,
    zh: '☕ 限时黑咖啡',
    en: '☕ Coffee Rush',
    descZh: '倒计时竞速模式！配对成功 +3 秒（×3 连对 +6 秒），翻错 -2 秒，归零即幕布合上。',
    descEn: 'Countdown sprint! Each match restores +3s (+6s on ×3 streak), misses cost -2s.',
  },
  {
    id: 'bonds',
    mult: 1.4,
    zh: '◈ 作品羁绊',
    en: '◈ Twin Bonds',
    descZh: '不再找同一张脸，而是配对「来自同一部林奇宇宙」的任意两位角色！翻开后卡框会透出作品色。',
    descEn: 'Match any two different characters from the same Lynch universe! Card borders reveal universe colors.',
  },
  {
    id: 'trio',
    mult: 1.8,
    zh: '✦ 三连重影',
    en: '✦ Triple Echo',
    descZh: '每组藏有 3 张相同面孔，需连续翻出 3 张才算消除！第 2 张配对错误会立刻合牌不浪费步数。',
    descEn: 'Find 3 copies of each face in a row! Mismatching on the 2nd flip resets immediately.',
  },
];

export const rushSecondsFor = (pairs: number): number => Math.round(pairs * 4.5 + 14);

export function calcMemoryPeekMs(pairs: number, variant: MemoryVariant, isDaily: boolean): number {
  const basePeek = isDaily ? 720 + pairs * 55 : 900 + pairs * 90;
  return variant === 'trio' ? Math.round(basePeek * 1.15) : basePeek;
}

export function nextMemoryCharge(streak: number): { pips: number; earned: boolean } {
  const safe = Math.max(0, Math.floor(streak));
  if (safe === 0) return { pips: 0, earned: false };
  const earned = safe % 3 === 0;
  return { pips: earned ? 3 : safe % 3, earned };
}

interface SizeOption {
  id: MemorySizeId;
  cols: number;
  rows: number;
  pairs: number;
  label: string;
  sub: string;
}

export type MemorySizeId = '4x3' | '4x4' | '4x5' | '4x6' | '6x4' | '6x5' | '6x6';

const SIZES: SizeOption[] = [
  { id: '4x3', cols: 4, rows: 3, pairs: 6,  label: '轻松', sub: '4×3 · 6 对' },
  { id: '4x4', cols: 4, rows: 4, pairs: 8,  label: '标准', sub: '4×4 · 8 对' },
  { id: '4x5', cols: 4, rows: 5, pairs: 10, label: '进阶', sub: '4×5 · 10 对' },
  { id: '4x6', cols: 4, rows: 6, pairs: 12, label: '困难', sub: '4×6 · 12 对' },
  { id: '6x4', cols: 6, rows: 4, pairs: 12, label: '宽幕', sub: '6×4 · 12 对' },
  { id: '6x5', cols: 6, rows: 5, pairs: 15, label: '噩梦', sub: '6×5 · 15 对' },
  { id: '6x6', cols: 6, rows: 6, pairs: 18, label: '深渊', sub: '6×6 · 18 对' },
];

type CardState = 'down' | 'up' | 'matched';

export interface MCard {
  id: number;
  char: string;
  state: CardState;
}

interface Props {
  profile: Save;
  onProfile: (f: (p: Save) => Save) => void;
  onBack: () => void;
  dailyKey?: string;
  dailySeed?: number;
  dailySizeId?: SizeOption['id'];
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

export function targetGroupsFor(size: { cols: number; rows: number; pairs: number }, variant: MemoryVariant): number {
  if (variant === 'trio') return Math.max(2, Math.floor((size.cols * size.rows) / 3));
  return size.pairs;
}

export function buildMemoryDeck(
  size: { cols: number; rows: number; pairs: number },
  variant: MemoryVariant,
  rand: () => number = Math.random,
): MCard[] {
  if (variant === 'trio') {
    const groups = targetGroupsFor(size, 'trio');
    const chars = shuffle(CHARACTERS, rand).slice(0, groups).map((c) => c.id);
    return shuffle([...chars, ...chars, ...chars], rand).map((char, i) => ({
      id: i,
      char,
      state: 'down' as CardState,
    }));
  }
  if (variant === 'bonds') {
    // 按林奇作品宇宙分组，每个宇宙总是成对抽取不同角色，保证牌桌 100% 可完全两两配对
    const byUni = new Map<string, string[]>();
    for (const c of CHARACTERS) {
      const arr = byUni.get(c.u) ?? [];
      arr.push(c.id);
      byUni.set(c.u, arr);
    }
    const pools = shuffle(
      Array.from(byUni.values())
        .map((ids) => shuffle(ids, rand))
        .filter((ids) => ids.length >= 2),
      rand,
    );
    const chosen: string[] = [];
    const targetPairs = size.pairs;
    let cursor = 0;
    let guard = 0;
    while (chosen.length < targetPairs * 2 && guard < 200) {
      guard += 1;
      const pool = pools[cursor % pools.length];
      cursor += 1;
      if (pool.length >= 2) {
        chosen.push(pool.pop()!, pool.pop()!);
      }
      if (pools.every((p) => p.length < 2)) break;
    }
    return shuffle(chosen, rand).map((char, i) => ({
      id: i,
      char,
      state: 'down' as CardState,
    }));
  }
  const chars = shuffle(CHARACTERS, rand).slice(0, size.pairs).map((c) => c.id);
  return shuffle([...chars, ...chars], rand).map((char, i) => ({
    id: i,
    char,
    state: 'down' as CardState,
  }));
}

export function cardsMatch(a: MCard, b: MCard, variant: MemoryVariant): boolean {
  if (a.id === b.id) return false;
  if (variant === 'bonds') {
    const ua = CHAR_MAP[a.char]?.u;
    const ub = CHAR_MAP[b.char]?.u;
    return Boolean(ua && ub && ua === ub);
  }
  return a.char === b.char;
}

export interface MemoryPar {
  steps3: number;
  steps2: number;
  speed3: number;
  speed2: number;
}

/** 步数版与竞速版的 3★ / 2★ 达标线 */
export function memoryPar(groups: number, variant: MemoryVariant): MemoryPar {
  const safeGroups = Math.max(1, groups);
  const speedMult = variant === 'trio' ? 1.25 : 1;
  return {
    steps3: Math.ceil(safeGroups * 1.6),
    steps2: Math.ceil(safeGroups * 2.2),
    speed3: Math.round((safeGroups * 2.4 + 4) * speedMult),
    speed2: Math.round((safeGroups * 3.8 + 8) * speedMult),
  };
}

export function calcMemoryStars(opts: {
  scoring: MemoryScoring;
  moves: number;
  seconds: number;
  groups: number;
  variant: MemoryVariant;
}): number {
  const par = memoryPar(opts.groups, opts.variant);
  if (opts.scoring === 'speed') {
    if (opts.seconds <= par.speed3) return 3;
    if (opts.seconds <= par.speed2) return 2;
    return 1;
  }
  if (opts.moves <= par.steps3) return 3;
  if (opts.moves <= par.steps2) return 2;
  return 1;
}

const fmt = (s: number) => {
  const v = Math.max(0, Math.floor(s));
  return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`;
};

export function Memory({ profile, onProfile, onBack, dailyKey, dailySeed, dailySizeId }: Props) {
  const lang = getLang(profile.settings.lang);
  const en = lang === 'en';
  const sizeLabel = (s: SizeOption) => {
    if (!en) return s.label;
    const map: Record<MemorySizeId, string> = {
      '4x3': 'Relaxed',
      '4x4': 'Standard',
      '4x5': 'Advanced',
      '4x6': 'Hard',
      '6x4': 'Wide',
      '6x5': 'Nightmare',
      '6x6': 'Abyss',
    };
    return map[s.id];
  };
  const sizeSub = (s: SizeOption) => (en ? `${s.cols}×${s.rows} · ${s.pairs} pairs` : s.sub);
  const isDaily = !!dailyKey;
  const dailySize = isDaily ? (SIZES.find((s) => s.id === dailySizeId) ?? SIZES[1]) : null;
  const initialSize = dailySize ?? SIZES[1];
  const deckRand = () => (isDaily && dailySeed != null ? seededRand(dailySeed) : Math.random);

  const [size, setSize] = useState<SizeOption>(initialSize);
  /** 评判版本：steps（统计步数版） / speed（极速竞速版） */
  const [scoring, setScoring] = useState<MemoryScoring>('steps');
  const activeScoring: MemoryScoring = isDaily ? 'steps' : scoring;
  /** 规则变体：classic / unreliable / rush / bonds / trio */
  const [variant, setVariant] = useState<MemoryVariant>('classic');
  const activeVariant: MemoryVariant = isDaily ? 'unreliable' : variant;
  const activeVariantMeta = MEMORY_VARIANTS.find((v) => v.id === activeVariant) ?? MEMORY_VARIANTS[0];
  const targetGroups = targetGroupsFor(size, activeVariant);
  const groupSize = activeVariant === 'trio' ? 3 : 2;
  const par = memoryPar(targetGroups, activeVariant);

  const [phase, setPhase] = useState<'intro' | 'peek' | 'play' | 'won' | 'lost'>('intro');
  const [cards, setCards] = useState<MCard[]>(() => buildMemoryDeck(initialSize, isDaily ? 'unreliable' : 'classic', deckRand()));
  const [flipped, setFlipped] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [matchedPairs, setMatchedPairs] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [timeLeft, setTimeLeft] = useState(() => rushSecondsFor(initialSize.pairs));
  const [timerPulse, setTimerPulse] = useState(false);
  const [lock, setLock] = useState(false);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [missStreak, setMissStreak] = useState(0);
  const [flashCharges, setFlashCharges] = useState(0);
  const [flashActive, setFlashActive] = useState(false);
  const [shiftedIds, setShiftedIds] = useState<number[]>([]);
  const [mismatchIndices, setMismatchIndices] = useState<number[]>([]);
  const [peekDurationMs, setPeekDurationMs] = useState(() => calcMemoryPeekMs(initialSize.pairs, isDaily ? 'unreliable' : 'classic', isDaily));
  const pendingFlipBackRef = useRef<{ indices: number[]; shouldShift: boolean } | null>(null);
  const [memNotice, setMemNotice] = useState<string | null>(null);
  const [result, setResult] = useState<{
    stars: number;
    moves: number;
    seconds: number;
    pairs: number;
    bestStreak: number;
    variant: MemoryVariant;
    scoring: MemoryScoring;
    isNewBest: boolean;
    won: boolean;
    matched: number;
  } | null>(null);
  const [lastMatch, setLastMatch] = useState<string | null>(null);
  /** intro 页的两个页签：选牌桌 / 看成绩册 */
  const [introTab, setIntroTab] = useState<'play' | 'book'>('play');
  const [bookTab, setBookTab] = useState<MemoryScoring>('steps');
  const [sharing, setSharing] = useState(false);
  const [petBubble, setPetBubble] = useState<string | null>(null);
  const [petMood, setPetMood] = useState<'idle' | 'happy' | 'urgent'>('idle');
  const [petCollapsed, setPetCollapsed] = useState(false);

  const companionId = profile.companion && CHAR_MAP[profile.companion] ? profile.companion : null;
  const companionPerk = companionId ? getCompanionPerk(companionId) : null;

  const timerRef = useRef<number | null>(null);
  const flipBackRef = useRef<number | null>(null);
  const peekRef = useRef<number | null>(null);
  const matchToastRef = useRef<number | null>(null);
  const shiftTimerRef = useRef<number | null>(null);
  const petTimerRef = useRef<number | null>(null);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const lockRef = useRef(lock);
  lockRef.current = lock;
  const movesRef = useRef(moves);
  movesRef.current = moves;
  const matchedRef = useRef(matchedPairs);
  matchedRef.current = matchedPairs;
  const bestStreakRef = useRef(bestStreak);
  bestStreakRef.current = bestStreak;
  const secondsRef = useRef(seconds);
  secondsRef.current = seconds;
  const isTodayDaily = isDaily && dailyKey === dateKey();
  const dailyLocked = isTodayDaily && dailyAttemptedOn(profile.progress.daily, 'memory', dailyKey!);
  const variantRef = useRef<MemoryVariant>(activeVariant);
  variantRef.current = activeVariant;
  const scoringRef = useRef<MemoryScoring>(activeScoring);
  scoringRef.current = activeScoring;

  const sayPet = useCallback((msg: string, mood: 'idle' | 'happy' | 'urgent' = 'idle', ms = 2400) => {
    setPetBubble(msg);
    setPetMood(mood);
    if (petTimerRef.current) window.clearTimeout(petTimerRef.current);
    petTimerRef.current = window.setTimeout(() => {
      setPetBubble(null);
      setPetMood('idle');
      petTimerRef.current = null;
    }, ms);
  }, []);

  const clearTimer = useCallback(() => {
    if (timerRef.current) { window.clearInterval(timerRef.current); timerRef.current = null; }
  }, []);
  const clearFlipBack = useCallback(() => {
    if (flipBackRef.current) { window.clearTimeout(flipBackRef.current); flipBackRef.current = null; }
  }, []);
  const clearPeek = useCallback(() => {
    if (peekRef.current) { window.clearTimeout(peekRef.current); peekRef.current = null; }
  }, []);
  const clearMatchToast = useCallback(() => {
    if (matchToastRef.current) { window.clearTimeout(matchToastRef.current); matchToastRef.current = null; }
  }, []);
  const clearShiftTimer = useCallback(() => {
    if (shiftTimerRef.current) { window.clearTimeout(shiftTimerRef.current); shiftTimerRef.current = null; }
  }, []);

  useEffect(() => () => {
    clearTimer();
    clearFlipBack();
    clearPeek();
    clearMatchToast();
    clearShiftTimer();
    if (petTimerRef.current) window.clearTimeout(petTimerRef.current);
  }, [clearTimer, clearFlipBack, clearPeek, clearMatchToast, clearShiftTimer]);

  /** 主动技：消耗 1 次「瞬时微光」，让所有未配对牌短暂闪现 850ms */
  const useFlashPeek = useCallback(() => {
    if (phaseRef.current !== 'play' || lockRef.current || flashCharges <= 0 || flipped.length > 0) return;
    setFlashCharges((n) => n - 1);
    setFlashActive(true);
    setLock(true);
    lockRef.current = true;
    audio.lucid();
    clearPeek();
    peekRef.current = window.setTimeout(() => {
      setFlashActive(false);
      setLock(false);
      lockRef.current = false;
      peekRef.current = null;
    }, 850);
  }, [clearPeek, flashCharges, flipped.length]);

  // 统一快捷键：Esc 关闭分享卡或返回主菜单，F / Space 触发「瞬时微光」扫盘
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Escape') {
        if (sharing) {
          setSharing(false);
          return;
        }
        onBack();
        return;
      }
      if ((e.key === 'f' || e.key === 'F' || e.key === ' ') && phaseRef.current === 'play') {
        if (flashCharges > 0 && flipped.length === 0 && !lockRef.current) {
          e.preventDefault();
          useFlashPeek();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sharing, onBack, flashCharges, flipped.length, useFlashPeek]);

  // 介绍页就提前预热初始牌桌的角色立绘，点开始后立即可见
  useEffect(() => {
    if (cards.length > 0) {
      void preloadCharacterIds(cards.map((c) => c.char), profile.equippedSkins);
    }
  }, [cards, profile.equippedSkins]);

  useEffect(() => {
    if (phase !== 'play') { clearTimer(); return; }
    timerRef.current = window.setInterval(() => {
      setSeconds((s) => s + 1);
      if (variantRef.current === 'rush') {
        setTimeLeft((prev) => {
          const next = prev - 1;
          if (next === 15 || next === 10 || next === 5) {
            audio.countdownTick(next);
            setTimerPulse(true);
            window.setTimeout(() => setTimerPulse(false), 750);
            if (companionId) {
              sayPet(
                en ? `Only ${next}s left — focus!` : `还剩 ${next} 秒，稳住节奏！`,
                'urgent',
                2200,
              );
            }
          }
          if (next <= 0) {
            clearTimer();
            clearFlipBack();
            setLock(true);
            lockRef.current = true;
            setResult({
              stars: 0,
              moves: movesRef.current,
              seconds: secondsRef.current + 1,
              pairs: targetGroupsFor(size, 'rush'),
              bestStreak: bestStreakRef.current,
              variant: 'rush',
              scoring: scoringRef.current,
              isNewBest: false,
              won: false,
              matched: matchedRef.current,
            });
            setPhase('lost');
            phaseRef.current = 'lost';
            audio.lose();
            return 0;
          }
          return next;
        });
      }
    }, 1000);
    return () => clearTimer();
  }, [phase, clearTimer, clearFlipBack, companionId, en, sayPet, size]);

  const skipPeek = useCallback(() => {
    if (phaseRef.current !== 'peek') return;
    clearPeek();
    setCards((cur) => cur.map((c) => ({ ...c, state: 'down' as CardState })));
    setLock(false);
    lockRef.current = false;
    setPhase('play');
    phaseRef.current = 'play';
  }, [clearPeek]);

  const start = useCallback(async (s: SizeOption = size, v: MemoryVariant = activeVariant) => {
    clearTimer();
    clearFlipBack();
    clearPeek();
    clearMatchToast();
    clearShiftTimer();
    const runVariant: MemoryVariant = isDaily ? 'unreliable' : v;
    const deck = buildMemoryDeck(s, runVariant, deckRand());
    // 先把本局全部角色立绘解码到缓存再开启预览，避免短暂的记忆预览期被图片加载吃掉
    await preloadWithTimeout(
      preloadCharacterIds(deck.map((c) => c.char), profile.equippedSkins),
      15000,
    );
    // 开局就记一局（中途离开也会计入累计局数）；今日每日挑战开局即消耗当日限定资格
    onProfile((p) => ({
      ...p,
      progress: {
        ...applyMemoryStart(p.progress),
        ...(isTodayDaily && dailyKey ? { daily: markDailyAttempted(p.progress.daily, 'memory', dailyKey) } : {}),
      },
    }));
    // Peek: show all cards face up briefly.
    setCards(deck.map((c) => ({ ...c, state: 'up' as CardState })));
    setFlipped([]);
    setMoves(0);
    setMatchedPairs(0);
    setSeconds(0);
    setTimeLeft(rushSecondsFor(s.pairs));
    setTimerPulse(false);
    setStreak(0);
    setBestStreak(0);
    setMissStreak(0);
    setFlashCharges(0);
    setFlashActive(false);
    setShiftedIds([]);
    setMismatchIndices([]);
    pendingFlipBackRef.current = null;
    setMemNotice(null);
    setLock(true);
    lockRef.current = true;
    setResult(null);
    setLastMatch(null);
    setPhase('peek');
    phaseRef.current = 'peek';
    audio.unlock();

    const peekMs = calcMemoryPeekMs(s.pairs, runVariant, isDaily);
    setPeekDurationMs(peekMs);
    peekRef.current = window.setTimeout(() => {
      setCards((cur) => cur.map((c) => ({ ...c, state: 'down' as CardState })));
      setLock(false);
      lockRef.current = false;
      setPhase('play');
      phaseRef.current = 'play';
      peekRef.current = null;
    }, peekMs);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clearTimer, clearFlipBack, clearPeek, clearMatchToast, onProfile, size, activeVariant, isDaily, dailySeed]);

  const onFlip = (index: number) => {
    if (phaseRef.current !== 'play' || lockRef.current) return;
    let baseCards = cards;
    let baseFlipped = flipped;

    // 快节奏连翻零卡手：若上一次翻错正在等待合牌且未触发换位，直接立即合上旧牌并翻开新牌
    const pending = pendingFlipBackRef.current;
    if (pending) {
      if (pending.shouldShift) return;
      if (pending.indices.includes(index)) return;
      clearFlipBack();
      const pendingSet = new Set(pending.indices);
      baseCards = cards.map((c, i) => (pendingSet.has(i) ? { ...c, state: 'down' as CardState } : c));
      baseFlipped = [];
      pendingFlipBackRef.current = null;
      setMismatchIndices([]);
    }

    const card = baseCards[index];
    if (!card || card.state !== 'down') return;
    if (baseFlipped.includes(index)) return;

    audio.select();
    buzz(6);

    const curVariant = variantRef.current;
    const needCount = curVariant === 'trio' ? 3 : 2;
    const nextFlipped = [...baseFlipped, index];
    const nextCards = baseCards.map((c, i) => (i === index ? { ...c, state: 'up' as CardState } : c));
    setCards(nextCards);
    setFlipped(nextFlipped);

    if (nextFlipped.length === 1) return;

    // 三连重影模式下：翻到第 2 张如果已经与第 1 张不同，直接判定失误合牌，不浪费第 3 次点击
    const firstCard = nextCards[nextFlipped[0]];
    const latestCard = nextCards[index];
    const pairOk = cardsMatch(firstCard, latestCard, curVariant);

    if (pairOk && nextFlipped.length < needCount) {
      setMemNotice(
        en
          ? `✦ ${nextFlipped.length}/${needCount} matched — find the 3rd copy!`
          : `✦ 已找到 ${nextFlipped.length}/${needCount} 张，再找出第 3 张！`,
      );
      clearShiftTimer();
      shiftTimerRef.current = window.setTimeout(() => setMemNotice(null), 1300);
      return;
    }

    const isMatch = pairOk && nextFlipped.length >= needCount;
    const nextMoves = moves + 1;
    setMoves(nextMoves);

    if (isMatch) {
      const flippedSet = new Set(nextFlipped);
      const nextMatched = matchedPairs + 1;
      const nextStreak = streak + 1;
      const nextBestStreak = Math.max(bestStreak, nextStreak);
      setMatchedPairs(nextMatched);
      setStreak(nextStreak);
      setBestStreak(nextBestStreak);
      setMissStreak(0);
      const matchedCards = nextCards.map((c, i) => (flippedSet.has(i) ? { ...c, state: 'matched' as CardState } : c));
      setCards(matchedCards);
      setFlipped([]);

      const earnedStreak = nextStreak > 0 && nextStreak % 3 === 0;
      if (curVariant === 'rush') {
        const bonusSec = earnedStreak ? 6 : 3;
        setTimeLeft((tLeft) => Math.min(180, tLeft + bonusSec));
      }

      if (earnedStreak) {
        setFlashCharges((n) => Math.min(2, n + 1));
        audio.causal(Math.min(nextStreak, 6));
        setMemNotice(
          curVariant === 'rush'
            ? en
              ? '✦ Streak ×3 · +6s & Earned 1 Flash Peek!'
              : '✦ 连对 ×3 · 回时 +6 秒并获得「瞬时微光」！'
            : en
              ? '✦ Streak ×3 · Earned 1 Flash Peek!'
              : '✦ 连对 ×3 · 获得 1 次「瞬时微光」扫盘！',
        );
        clearShiftTimer();
        shiftTimerRef.current = window.setTimeout(() => setMemNotice(null), 1800);
        if (companionId) {
          sayPet(
            en ? `Streak ×${nextStreak}! Flash Peek charged!` : `连对 ×${nextStreak}！瞬时微光已充能！`,
            'happy',
            2200,
          );
        }
      } else {
        audio.match(Math.min(nextMatched, 8));
      }
      buzz([10, 20, 12]);

      const chA = CHAR_MAP[firstCard.char];
      const chB = CHAR_MAP[latestCard.char];
      if (curVariant === 'bonds' && chA && chB) {
        const uniMeta = UNI[chA.u];
        const uniName = en ? uniMeta.en : uniMeta.zh;
        const nameA = en ? chA.en : chA.zh;
        const nameB = en ? chB.en : chB.zh;
        setLastMatch(`${nameA} × ${nameB} · ${uniName}`);
      } else {
        const name = (en ? chA?.en : chA?.zh) ?? '';
        setLastMatch(curVariant === 'trio' ? `${name} ×3` : name);
      }
      clearMatchToast();
      matchToastRef.current = window.setTimeout(() => { setLastMatch(null); matchToastRef.current = null; }, 1400);

      // mark seen
      const seenIds = nextFlipped.map((idx) => nextCards[idx].char);
      onProfile((p) => {
        const seen = { ...p.seen };
        let changed = false;
        for (const id of seenIds) {
          if (!seen[id]) { seen[id] = 1; changed = true; }
        }
        return changed ? { ...p, seen } : p;
      });

      const totalGroups = targetGroupsFor(size, curVariant);
      if (nextMatched >= totalGroups) {
        clearTimer();
        const curScoring = scoringRef.current;
        const stars = calcMemoryStars({
          scoring: curScoring,
          moves: nextMoves,
          seconds,
          groups: totalGroups,
          variant: curVariant,
        });
        const prevBoardBest =
          curScoring === 'speed'
            ? profile.progress.memory?.speedBest?.[size.id]
            : profile.progress.memory?.best?.[size.id];
        const isNewBest = !prevBoardBest
          || stars > prevBoardBest.stars
          || (curScoring === 'speed'
            ? (stars === prevBoardBest.stars && seconds < prevBoardBest.seconds)
              || (stars === prevBoardBest.stars && seconds === prevBoardBest.seconds && nextMoves < prevBoardBest.moves)
            : (stars === prevBoardBest.stars && nextMoves < prevBoardBest.moves)
              || (stars === prevBoardBest.stars && nextMoves === prevBoardBest.moves && seconds < prevBoardBest.seconds));
        const vMeta = MEMORY_VARIANTS.find((v) => v.id === curVariant) ?? MEMORY_VARIANTS[0];
        setResult({
          stars,
          moves: nextMoves,
          seconds,
          pairs: totalGroups,
          bestStreak: nextBestStreak,
          variant: curVariant,
          scoring: curScoring,
          isNewBest,
          won: true,
          matched: nextMatched,
        });
        setPhase('won');
        phaseRef.current = 'won';
        audio.win();
        onProfile((p) => {
          const today = dailyKey ?? dateKey();
          const alreadyDoneDaily = isDaily && dailyMemoryDoneOn(p.progress.daily, today);
          const reward = calcModeReward({ isNewBest, isDaily, alreadyDoneDaily });
          const next = applyMemoryResult(p.progress, {
            size: size.id,
            won: true,
            moves: nextMoves,
            seconds,
            stars,
            scoring: curScoring,
          });
          const progress = isDaily && dailyKey ? { ...next, daily: markDailyMemory(next.daily, dailyKey) } : next;
          const baseScore =
            curScoring === 'speed'
              ? Math.max(250, 1200 - seconds * 12 + (curVariant === 'rush' ? timeLeft * 10 : 0))
              : Math.max(200, 1000 - nextMoves * 10 + (curVariant === 'rush' ? timeLeft * 12 : 0));
          const scoringTagZh = curScoring === 'speed' ? '竞速' : '步数';
          const scoringTagEn = curScoring === 'speed' ? 'SPEED' : 'STEPS';
          return addRecent(
            addCredits({ ...p, progress }, reward),
            {
              kind: 'memory',
              title: `${isDaily ? '每日翻牌' : `${vMeta.zh}·${scoringTagZh}`} · ${size.sub}`,
              sub: `MEMORY · ${scoringTagEn} · ${vMeta.en.toUpperCase()}`,
              score: Math.round(baseScore * vMeta.mult),
              stars,
              lines: [
                `${totalGroups} ${curVariant === 'trio' ? '组三连' : '对'}全部配对 · 最长连对 ×${nextBestStreak}`,
                curScoring === 'speed'
                  ? `${fmt(seconds)}（竞速评星）· ${nextMoves} 步 · ${vMeta.zh}`
                  : `${nextMoves} 步（步数评星）· ${fmt(seconds)} · ${vMeta.zh}`,
              ],
              date: today,
            },
          );
        });
      }
    } else {
      audio.fail();
      buzz([12, 30, 12]);
      setStreak(0);
      if (curVariant === 'rush') {
        setTimeLeft((tLeft) => Math.max(1, tLeft - 2));
      }
      const nextMiss = missStreak + 1;
      const shouldShift = curVariant === 'unreliable' && nextMiss >= 2;
      setMissStreak(shouldShift ? 0 : nextMiss);
      setMismatchIndices(nextFlipped);
      pendingFlipBackRef.current = { indices: nextFlipped, shouldShift };
      if (shouldShift) {
        setLock(true);
        lockRef.current = true;
      }
      const flippedSet = new Set(nextFlipped);
      flipBackRef.current = window.setTimeout(() => {
        setCards((cur) => {
          const reset = cur.map((c, i) => (flippedSet.has(i) ? { ...c, state: 'down' as CardState } : c));
          if (!shouldShift) return reset;
          const downIndices = reset.map((c, idx) => (c.state === 'down' ? idx : -1)).filter((idx) => idx >= 0);
          if (downIndices.length < 2) return reset;
          const i1 = downIndices[Math.floor(Math.random() * downIndices.length)];
          const others = downIndices.filter((idx) => idx !== i1 && reset[idx].char !== reset[i1].char);
          if (!others.length) return reset;
          const i2 = others[Math.floor(Math.random() * others.length)];
          const swapped = reset.slice();
          const tmp = swapped[i1];
          swapped[i1] = swapped[i2];
          swapped[i2] = tmp;
          setShiftedIds([swapped[i1].id, swapped[i2].id]);
          setMemNotice(en ? '⚡ Memory shift · The Red Room swapped 2 cards!' : '⚡ 记忆错位 · 红房间调换了 2 张牌的位置！');
          audio.shuffle();
          clearShiftTimer();
          shiftTimerRef.current = window.setTimeout(() => {
            setShiftedIds([]);
            setMemNotice(null);
          }, 1500);
          return swapped;
        });
        pendingFlipBackRef.current = null;
        setMismatchIndices([]);
        setFlipped([]);
        setLock(false);
        lockRef.current = false;
        flipBackRef.current = null;
      }, 720);
    }
  };

  /** 回到介绍页（从结算页点「换个难度」或返回）：停掉所有未完成的计时器 */
  const backToIntro = () => {
    clearPeek();
    clearTimer();
    clearFlipBack();
    clearMatchToast();
    pendingFlipBackRef.current = null;
    setMismatchIndices([]);
    setFlipped([]);
    setLock(false);
    lockRef.current = false;
    setPhase('intro');
    phaseRef.current = 'intro';
  };

  const onSizeChange = (s: SizeOption) => {
    if (isDaily) return;
    clearPeek();
    clearTimer();
    clearFlipBack();
    clearMatchToast();
    pendingFlipBackRef.current = null;
    setMismatchIndices([]);
    setSize(s);
    setCards(buildMemoryDeck(s, activeVariant));
    setFlipped([]);
    setMoves(0);
    setMatchedPairs(0);
    setSeconds(0);
    setTimeLeft(rushSecondsFor(s.pairs));
    setLock(false);
    lockRef.current = false;
    setResult(null);
    setLastMatch(null);
    setPhase('intro');
    phaseRef.current = 'intro';
  };

  const onVariantChange = (v: MemoryVariant) => {
    if (isDaily) return;
    setVariant(v);
    if (v === 'rush') setScoring('speed');
    setCards(buildMemoryDeck(size, v));
    setTimeLeft(rushSecondsFor(size.pairs));
  };

  const activeBestMap = activeScoring === 'speed' ? profile.progress.memory?.speedBest : profile.progress.memory?.best;
  const best = activeBestMap?.[size.id];
  const liveStars = calcMemoryStars({
    scoring: activeScoring,
    moves,
    seconds,
    groups: targetGroups,
    variant: activeVariant,
  });
  const unitLabel = activeVariant === 'trio' ? (en ? 'Trios' : '三连') : (en ? 'Pairs' : '配对');
  const sizeSubForVariant = (s: SizeOption) => {
    if (activeVariant === 'trio') {
      const g = targetGroupsFor(s, 'trio');
      return en ? `${s.cols}×${s.rows} · ${g} trios` : `${s.cols}×${s.rows} · ${g} 组三连`;
    }
    return sizeSub(s);
  };

  return (
    <div className="screen memory-screen" style={{ ['--accent' as string]: '#c8283a', ['--glow' as string]: '#ff5a5a' }}>
      <div className="topbar">
        <button className="btn sm" onClick={onBack}>← {en ? 'Back' : '返回'}</button>
        <h2>
          {isDaily
            ? en ? 'Daily Memory' : '每日翻牌'
            : en ? 'Red Room Memory' : '红房间翻牌'}
        </h2>
        <div style={{ flex: 1 }} />
        {(phase === 'play' || phase === 'peek') && (
          <div className="quiz-hud">
            {streak > 1 && <span className="causal-pill">{en ? `Streak ×${streak}` : `连对 ×${streak}`}</span>}
            {phase === 'play' && activeVariant === 'unreliable' && missStreak === 1 && (
              <span className="mem-shift-warn" role="status">
                {en ? '⚡ 1 miss → shift' : '⚡ 再错 1 次换位'}
              </span>
            )}
            {phase === 'play' && flashCharges > 0 ? (
              <button
                type="button"
                className="btn sm wager-btn on"
                onClick={useFlashPeek}
                disabled={lock || flipped.length > 0}
                title={en ? 'Spend 1 streak charge to briefly reveal all unmatched cards (F / Space)' : '消耗 1 次连对充能，短暂闪现所有未配对牌（快捷键 F / 空格）'}
              >
                {en ? `✦ Flash Peek ×${flashCharges}` : `✦ 瞬时微光 ×${flashCharges}`}
              </button>
            ) : phase === 'play' && (
              <span
                className="mem-charge-pill"
                title={en ? 'Match 3 in a row to charge a Flash Peek' : '连续配对 3 次可充能一次「瞬时微光」扫盘'}
              >
                <span>✦</span>
                <span className="mem-charge-pips" aria-hidden="true">
                  {[1, 2, 3].map((pip) => (
                    <i key={pip} className={nextMemoryCharge(streak).pips >= pip ? 'on' : ''} />
                  ))}
                </span>
              </span>
            )}
            {phase === 'play' && (
              <span
                className="mem-live-stars"
                title={
                  activeScoring === 'speed'
                    ? en
                      ? `Speedrun rating: 3★ ≤ ${fmt(par.speed3)}, 2★ ≤ ${fmt(par.speed2)}`
                      : `极速竞速评星：3★ ≤ ${fmt(par.speed3)}，2★ ≤ ${fmt(par.speed2)}`
                    : en
                      ? `Precision rating: 3★ ≤ ${par.steps3} moves, 2★ ≤ ${par.steps2} moves`
                      : `统计步数评星：3★ ≤ ${par.steps3} 步，2★ ≤ ${par.steps2} 步`
                }
              >
                {[1, 2, 3].map((i) => (
                  <span key={i} className={i <= liveStars ? '' : 'off'}>★</span>
                ))}
              </span>
            )}
            <span className={'stat' + (activeScoring === 'steps' ? ' is-primary-metric' : '')}>
              {en ? 'Moves' : '步数'} <b>{moves}</b>
              {activeScoring === 'steps' && <small style={{ opacity: 0.65 }}>/{par.steps3}</small>}
            </span>
            <span className="stat">{unitLabel} <b>{matchedPairs}</b>/{targetGroups}</span>
            {activeVariant === 'rush' ? (
              <span className={'stat' + (activeScoring === 'speed' ? ' is-primary-metric' : '') + (timeLeft <= 15 ? ' mem-timer-urgent' : '') + (timerPulse ? ' mem-timer-pulse' : '')}>
                {en ? 'Left' : '倒计时'} <b>{fmt(timeLeft)}</b>
              </span>
            ) : (
              <span className={'stat' + (activeScoring === 'speed' ? ' is-primary-metric' : '')}>
                <b>{fmt(seconds)}</b>
                {activeScoring === 'speed' && <small style={{ opacity: 0.65 }}>/{fmt(par.speed3)}</small>}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="memory-body">
        {phase === 'intro' && (
          <div className="panel memory-intro">
            <div className="eyebrow">{isDaily ? `DAILY MEMORY · ${dailyKey}` : 'RED ROOM · MEMORY'}</div>
            <h2>{isDaily ? (en ? 'Daily Memory' : '每日翻牌') : (en ? 'Red Room Memory' : '红房间翻牌')}</h2>
            {!isDaily && (
              <div className="seg memory-tabs">
                <button className={'seg-btn' + (introTab === 'play' ? ' on' : '')} onClick={() => setIntroTab('play')}>
                  {en ? 'Play & Modes' : '玩法与牌桌'}
                </button>
                <button className={'seg-btn' + (introTab === 'book' ? ' on' : '')} onClick={() => { setBookTab(scoring); setIntroTab('book'); }}>
                  {en ? 'Records' : '成绩册'} <span className="seg-n">{Object.keys(profile.progress.memory?.best ?? {}).length + Object.keys(profile.progress.memory?.speedBest ?? {}).length}/{SIZES.length * 2}</span>
                </button>
              </div>
            )}
            {isDaily ? (
              <>
                <p>
                  {en
                    ? `Today’s curtain is locked: ${sizeSub(size)}, the same faces for everyone.`
                    : `今天的红幕已经固定。${size.sub}，同一组面孔，只属于今天。`}
                </p>
                <div className="found-row" style={{ marginTop: 0 }}>
                  <span className="tag bank">{en ? 'Once Daily' : '每日限定 1 次'}</span>
                  <span className="tag">{en ? 'Unreliable Memory' : '不可靠的记忆'}</span>
                  <span className="tag">{sizeLabel(size)}</span>
                  <span className="tag">{sizeSub(size)}</span>
                </div>
                {dailyLocked && (
                  <div className="carry-note">
                    {en
                      ? `❖ Today’s attempt is used (${dailyMemoryDoneOn(profile.progress.daily, dailyKey!) ? 'Cleared' : 'Attempted'}). Resets at 00:00.`
                      : `❖ 今日翻牌资格已用尽（${dailyMemoryDoneOn(profile.progress.daily, dailyKey!) ? '已完成' : '已挑战'}），明日 00:00 刷新新牌桌。`}
                  </div>
                )}
                <div className="row">
                  <button className="btn" onClick={onBack}>{en ? 'Back' : '返回'}</button>
                  {!dailyLocked && (
                    <button className="btn primary" onClick={() => start(size, 'unreliable')}>{en ? 'Start Daily Memory' : '开始今日翻牌'}</button>
                  )}
                </div>
              </>
            ) : introTab === 'book' ? (
              <>
                <div className="seg memory-tabs" style={{ marginTop: 4 }}>
                  <button type="button" className={'seg-btn' + (bookTab === 'steps' ? ' on' : '')} onClick={() => setBookTab('steps')}>
                    {en ? '🎯 Precision (Steps)' : '🎯 步数榜'} <span className="seg-n">{Object.keys(profile.progress.memory?.best ?? {}).length}/{SIZES.length}</span>
                  </button>
                  <button type="button" className={'seg-btn' + (bookTab === 'speed' ? ' on' : '')} onClick={() => setBookTab('speed')}>
                    {en ? '⏱ Speedrun (Time)' : '⏱ 竞速榜'} <span className="seg-n">{Object.keys(profile.progress.memory?.speedBest ?? {}).length}/{SIZES.length}</span>
                  </button>
                </div>
                <p>
                  {bookTab === 'speed'
                    ? en
                      ? 'Speedrun ledger: ranked by stars, fastest clear time, then fewest moves.'
                      : '极速竞速账本：按星级 → 最短用时 → 最少步数独立计榜。'
                    : en
                      ? 'Precision ledger: ranked by stars, fewest moves, then fastest clear time.'
                      : '统计步数账本：按星级 → 最少步数 → 最短用时独立计榜。'}
                </p>
                <div className="mem-book">
                  {SIZES.map((s) => {
                    const b =
                      bookTab === 'speed'
                        ? profile.progress.memory?.speedBest?.[s.id]
                        : profile.progress.memory?.best?.[s.id];
                    return (
                      <div key={s.id} className={'mem-book-row' + (b ? ' ok' : '')}>
                        <span className="mem-book-size">{sizeSub(s)}</span>
                        <span className="mem-book-label">{sizeLabel(s)}</span>
                        <span className="mem-book-best">
                          {b ? (
                            bookTab === 'speed' ? (
                              <>
                                <b>{fmt(b.seconds)}</b> · {b.moves} {en ? 'moves' : '步'} · <i className="mem-stars">{'★'.repeat(b.stars)}{'☆'.repeat(3 - b.stars)}</i>
                              </>
                            ) : (
                              <>
                                <b>{b.moves}</b> {en ? 'moves' : '步'} · {fmt(b.seconds)} · <i className="mem-stars">{'★'.repeat(b.stars)}{'☆'.repeat(3 - b.stars)}</i>
                              </>
                            )
                          ) : (
                            <em>{en ? 'Unclear' : '未通关'}</em>
                          )}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="row">
                  <button className="btn" onClick={onBack}>{en ? 'Back' : '返回'}</button>
                  <button className="btn primary" onClick={() => setIntroTab('play')}>{en ? 'Choose Board' : '去选牌桌'}</button>
                </div>
              </>
            ) : (
              <>
                <div className="memory-scoring-bar" role="radiogroup" aria-label={en ? 'Rating Standard' : '翻牌评判标准'}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={scoring === 'steps'}
                    className={'memory-scoring-btn' + (scoring === 'steps' ? ' on' : '')}
                    onClick={() => setScoring('steps')}
                  >
                    <strong>{en ? '🎯 Precision (Steps)' : '🎯 统计步数版'}</strong>
                    <small>{en ? 'Rated by fewest moves · independent ledger' : '按最少步数评星 · 独立步数榜'}</small>
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={scoring === 'speed'}
                    className={'memory-scoring-btn' + (scoring === 'speed' ? ' on' : '')}
                    onClick={() => setScoring('speed')}
                  >
                    <strong>{en ? '⏱ Speedrun (Time)' : '⏱ 极速竞速版'}</strong>
                    <small>{en ? 'Rated by fastest clear · independent ledger' : '按最短用时评星 · 独立竞速榜'}</small>
                  </button>
                </div>
                <div className="memory-variant-grid" role="group" aria-label={en ? 'Memory Modes' : '翻牌玩法模式'}>
                  {MEMORY_VARIANTS.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      className={'memory-variant-chip' + (variant === v.id ? ' on' : '')}
                      onClick={() => onVariantChange(v.id)}
                    >
                      <span>{en ? v.en : v.zh}</span>
                      {v.mult > 1 && <em className="seg-n">×{v.mult}</em>}
                    </button>
                  ))}
                </div>
                <p className="memory-variant-note">
                  {en ? activeVariantMeta.descEn : activeVariantMeta.descZh}
                  {activeVariant === 'rush' && (
                    <>
                      {' '}
                      <b>{en ? `(${fmt(rushSecondsFor(size.pairs))} start)` : `（当前牌桌初始 ${fmt(rushSecondsFor(size.pairs))}）`}</b>
                    </>
                  )}
                </p>
                <div className="memory-par-line">
                  {activeScoring === 'speed' ? (
                    <>
                      <span>{en ? 'Speedrun Par:' : '竞速评星标准：'}</span>
                      <b>★★★ ≤ {fmt(par.speed3)}</b>
                      <span>·</span>
                      <b>★★ ≤ {fmt(par.speed2)}</b>
                    </>
                  ) : (
                    <>
                      <span>{en ? 'Steps Par:' : '步数评星标准：'}</span>
                      <b>★★★ ≤ {par.steps3} {en ? 'moves' : '步'}</b>
                      <span>·</span>
                      <b>★★ ≤ {par.steps2} {en ? 'moves' : '步'}</b>
                    </>
                  )}
                </div>
                <div className="memory-sizes">
                  {SIZES.map((s) => (
                    <button
                      key={s.id}
                      className={'memory-size' + (s.id === size.id ? ' on' : '')}
                      onClick={() => onSizeChange(s)}
                    >
                      <div className="memory-size-label">{sizeLabel(s)}</div>
                      <div className="memory-size-sub">{sizeSubForVariant(s)}</div>
                      {activeBestMap?.[s.id] && (
                        <div className="memory-size-best">
                          {'★'.repeat(activeBestMap[s.id].stars)}{'☆'.repeat(3 - activeBestMap[s.id].stars)}
                        </div>
                      )}
                    </button>
                  ))}
                </div>
                {best && (
                  <p style={{ marginTop: 10, fontSize: '.85rem', opacity: .8 }}>
                    {activeScoring === 'speed'
                      ? en
                        ? `Speedrun best: ${fmt(best.seconds)} · ${best.moves} moves · `
                        : `竞速榜最佳：${fmt(best.seconds)} · ${best.moves} 步 · `
                      : en
                        ? `Steps best: ${best.moves} moves · ${fmt(best.seconds)} · `
                        : `步数榜最佳：${best.moves} 步 · ${fmt(best.seconds)} · `}
                    {'★'.repeat(best.stars)}{'☆'.repeat(3 - best.stars)}
                  </p>
                )}
                <div className="row">
                  <button className="btn" onClick={onBack}>{en ? 'Back' : '返回'}</button>
                  <button className="btn primary" onClick={() => start(size, activeVariant)}>
                    {en
                      ? `Start ${activeScoring === 'speed' ? 'Speedrun' : 'Precision'} · ${activeVariantMeta.en}`
                      : `开始${activeScoring === 'speed' ? '竞速版' : '步数版'} · ${activeVariantMeta.zh}`}
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {(phase === 'play' || phase === 'peek') && (
          <div className="memory-stage" onClick={phase === 'peek' ? skipPeek : undefined}>
            {phase === 'peek' && (
              <button className="memory-peek-banner" onClick={skipPeek}>
                {en ? 'Memorize the faces… Tap to start' : '记住这些面孔… 点一下开始'}
                <span className="memory-peek-bar" aria-hidden="true">
                  <i style={{ animationDuration: `${peekDurationMs}ms` }} />
                </span>
              </button>
            )}
            <div className="memory-board-wrap">
              <div
                className="memory-board"
                data-cols={size.cols}
                data-rows={size.rows}
                style={{ gridTemplateColumns: `repeat(${size.cols}, minmax(0, 1fr))` }}
              >
                {cards.map((c, i) => {
                  const up = c.state === 'up' || c.state === 'matched' || flashActive;
                  const matched = c.state === 'matched';
                  const shifted = shiftedIds.includes(c.id);
                  const mismatched = mismatchIndices.includes(i);
                  const ch = CHAR_MAP[c.char];
                  const bondColor = activeVariant === 'bonds' && ch ? UNI[ch.u].color : undefined;
                  return (
                    <button
                      key={c.id}
                      className={'mcard' + (up ? ' up' : '') + (matched ? ' matched' : '') + (shifted ? ' shifted' : '') + (mismatched ? ' mismatch' : '') + (activeVariant === 'bonds' ? ' bond-mode' : '')}
                      style={bondColor ? ({ ['--bond-c' as string]: bondColor }) : undefined}
                      onClick={() => onFlip(i)}
                      aria-label={up ? (en ? ch?.en : ch?.zh) : (en ? 'Flip card' : '翻开卡片')}
                      disabled={c.state === 'matched' || phase === 'peek' || flashActive}
                    >
                      <div className="mcard-inner">
                        <div className="mcard-face mcard-back" aria-hidden="true">
                          <div className="mcard-back-eye" />
                        </div>
                        <div className="mcard-face mcard-front">
                          <Portrait id={c.char} className="art" />
                          {activeVariant === 'bonds' && ch && (
                            <span className="mcard-uni-badge" style={{ background: UNI[ch.u].color }}>
                              {en ? UNI[ch.u].en : UNI[ch.u].zh}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="memory-footnote">
              {memNotice ? (
                <span className="memory-shift-notice">{memNotice}</span>
              ) : lastMatch ? (
                <span className="memory-match-name">{en ? `Matched: ${lastMatch}` : `配对成功：${lastMatch}`}</span>
              ) : (
                <span className="eyebrow">
                  {activeVariant === 'unreliable'
                    ? en ? 'Unreliable Memory active · watch for shifting cards' : '不可靠的记忆已开启 · 留心牌位变化'
                    : activeVariant === 'rush'
                      ? en ? 'Coffee Rush · +3s per match, -2s per miss' : '限时黑咖啡 · 配对 +3 秒，失误 -2 秒'
                      : activeVariant === 'bonds'
                        ? en ? 'Twin Bonds · match any two characters from the same universe' : '作品羁绊 · 配对同一部林奇宇宙的任意两位角色'
                        : activeVariant === 'trio'
                          ? en ? `Triple Echo · flip ${groupSize} identical faces in a row` : '三连重影 · 连续翻出 3 张相同面孔消除'
                          : en ? 'Memorize the faces before the curtain closes.' : '记住面孔。红幕会再合上。'}
                </span>
              )}
            </div>
          </div>
        )}

        {phase === 'won' && result && (
          <div className="panel memory-result">
            <div className="eyebrow">
              {isDaily
                ? 'DAILY MEMORY COMPLETE'
                : `MEMORY · ${result.scoring === 'speed' ? 'SPEEDRUN' : 'PRECISION'} · ${activeVariantMeta.en.toUpperCase()}`}
            </div>
            <h2>
              {isDaily ? (en ? 'Today’s Curtain Falls' : '今日幕布落下') : (en ? 'Curtain Closed' : '幕布落下')}
              {!isDaily && result.isNewBest && (
                <span className="mem-new-best">{en ? '✦ NEW BEST' : '✦ 新纪录'}</span>
              )}
            </h2>
            <div className="bigstar stars">
              {[1, 2, 3].map((i) => (
                <span key={i} className={i <= result.stars ? '' : 'off'}>★</span>
              ))}
            </div>
            <p>
              {result.scoring === 'speed' ? (
                <>
                  {en ? 'Cleared in ' : '竞速用时 '}
                  <b style={{ color: 'var(--vermilion)', fontSize: '1.2em' }}>{fmt(result.seconds)}</b>
                  {en ? ` · ${result.moves} moves` : ` · ${result.moves} 步`}
                </>
              ) : (
                <>
                  {en ? 'Cleared in ' : '用了 '}
                  <b style={{ color: 'var(--vermilion)', fontSize: '1.2em' }}>{result.moves}</b>
                  {en ? ' moves · ' : ' 步 · '}
                  {fmt(result.seconds)}
                </>
              )}
              <br />
              <span style={{ fontSize: '.85em', opacity: 0.8 }}>
                {result.variant === 'trio'
                  ? en ? `All ${result.pairs} trios matched · Best streak ×${result.bestStreak}` : `${result.pairs} 组三连全部消除 · 最长连对 ×${result.bestStreak}`
                  : en ? `All ${result.pairs} pairs matched · Best streak ×${result.bestStreak}` : `${result.pairs} 对全部配对完成 · 最长连对 ×${result.bestStreak}`}
              </span>
            </p>
            {isDaily ? (
              <div className="carry-note">{en ? 'Daily Memory logged. A new curtain drops tomorrow.' : '今日翻牌已记录。明天会换一张新的红幕。'}</div>
            ) : best && (
              <div className="carry-note">
                {result.scoring === 'speed'
                  ? en
                    ? `Speedrun Best: ${fmt(best.seconds)} · ${best.moves} moves · `
                    : `竞速榜最佳：${fmt(best.seconds)} · ${best.moves} 步 · `
                  : en
                    ? `Steps Best: ${best.moves} moves · ${fmt(best.seconds)} · `
                    : `步数榜最佳：${best.moves} 步 · ${fmt(best.seconds)} · `}
                {'★'.repeat(best.stars)}{'☆'.repeat(3 - best.stars)}
              </div>
            )}
            <div className="row">
              {!isDaily && <button className="btn" onClick={backToIntro}>{en ? 'Change Mode / Size' : '换模式 / 难度'}</button>}
              <button className="btn" onClick={() => setSharing(true)}>{en ? 'Share Card' : '分享战绩'}</button>
              {!isTodayDaily && <button className="btn" onClick={() => start(size, activeVariant)}>{en ? 'Play Again' : '再来一次'}</button>}
              <button className="btn primary" onClick={onBack}>{en ? 'Back' : '返回'}</button>
            </div>
          </div>
        )}

        {phase === 'lost' && result && (
          <div className="panel memory-result">
            <div className="eyebrow">{en ? 'COFFEE RUSH · TIME UP' : '限时黑咖啡 · 时间耗尽'}</div>
            <h2>{en ? 'The Curtain Dropped Early' : '红幕提前合上了'}</h2>
            <p>
              {en
                ? `Matched ${result.matched} / ${result.pairs} pairs in ${result.moves} moves · Best streak ×${result.bestStreak}`
                : `已配对 ${result.matched} / ${result.pairs} 对 · 用了 ${result.moves} 步 · 最长连对 ×${result.bestStreak}`}
            </p>
            <div className="row">
              <button className="btn" onClick={backToIntro}>{en ? 'Change Mode / Size' : '换模式 / 难度'}</button>
              <button className="btn primary" onClick={() => start(size, activeVariant)}>{en ? 'Retry Rush' : '再来一局'}</button>
              <button className="btn" onClick={onBack}>{en ? 'Back' : '返回'}</button>
            </div>
          </div>
        )}
      </div>

      {phase === 'play' && companionId && CHAR_MAP[companionId] && (
        <div className={`companion-pet mood-${petMood}${petCollapsed ? ' collapsed' : ''}`} aria-live="polite">
          {!petCollapsed && petBubble && (
            <div className={`companion-bubble mood-${petMood}`}>{petBubble}</div>
          )}
          <div className="companion-pet-body">
            <button
              type="button"
              className="companion-pet-avatar"
              title={`${en ? CHAR_MAP[companionId].en : CHAR_MAP[companionId].zh}${companionPerk ? ` · ${en ? companionPerk.titleEn : companionPerk.titleZh}` : ''}`}
              aria-label={en ? `Companion ${CHAR_MAP[companionId].en}` : `同行者 ${CHAR_MAP[companionId].zh}，点击互动`}
              onClick={() => {
                audio.uiClick();
                if (petCollapsed) setPetCollapsed(false);
                const ch = CHAR_MAP[companionId];
                const rawLine = charLine(ch, lang);
                const shortLine = rawLine.length > 52 ? rawLine.slice(0, 50) + '…' : rawLine;
                sayPet(shortLine, 'idle', 3000);
              }}
            >
              <Portrait id={companionId} className="art" />
            </button>
            <button
              type="button"
              className="companion-pet-toggle"
              aria-label={petCollapsed ? (en ? 'Expand companion' : '展开同行者') : (en ? 'Collapse companion' : '收起同行者')}
              onClick={() => setPetCollapsed((c) => !c)}
            >
              {petCollapsed ? '▸' : '×'}
            </button>
          </div>
        </div>
      )}

      {sharing && result && (
        <ShareCard
          lang={lang}
          info={{
            kind: 'memory',
            title: isDaily
              ? en ? 'Daily Memory' : '每日翻牌'
              : `${en ? activeVariantMeta.en : activeVariantMeta.zh} · ${result.scoring === 'speed' ? (en ? 'Speedrun' : '竞速版') : (en ? 'Precision' : '步数版')} · ${sizeLabel(size)}`,
            subtitle: sizeSubForVariant(size),
            stars: result.stars,
            lines: [
              result.variant === 'trio'
                ? en ? `All ${result.pairs} trios matched` : `${result.pairs} 组三连全部消除`
                : en ? `All ${result.pairs} pairs matched` : `${result.pairs} 对全部配对`,
              result.scoring === 'speed'
                ? en ? `Time ${fmt(result.seconds)} · ${result.moves} moves` : `用时 ${fmt(result.seconds)} · ${result.moves} 步`
                : en ? `${result.moves} moves · ${fmt(result.seconds)}` : `${result.moves} 步 · ${fmt(result.seconds)}`,
            ],
            date: dailyKey ?? dateKey(),
            shareText: isDaily ? dailyResultShareText({ date: dailyKey ?? dateKey(), mode: 'memory', score: Math.max(0, 1000 - result.moves * 10) }) : undefined,
          }}
          onClose={() => setSharing(false)}
        />
      )}
    </div>
  );
}
