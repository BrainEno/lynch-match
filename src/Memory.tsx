import { useCallback, useEffect, useRef, useState } from 'react';
import { CHARACTERS, CHAR_MAP } from './data/characters';
import { preloadCharacterIds, preloadWithTimeout } from './art/preload';
import { Portrait } from './art/Sprite';
import { audio } from './audio';
import { applyMemoryResult, applyMemoryStart, dailyAttemptedOn, dailyMemoryDoneOn, markDailyAttempted, markDailyMemory } from './progress';
import { seededRand } from './rng';
import type { Save } from './storage';
import { addCredits, addRecent } from './storage';
import { calcModeReward } from './data/economy';
import { dateKey } from './daily';
import { ShareCard } from './ShareCard';
import { dailyResultShareText } from './dailyShare';
import { getLang } from './i18n';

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

interface MCard {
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

function buildDeck(pairs: number, rand: () => number = Math.random): MCard[] {
  const chars = shuffle(CHARACTERS, rand).slice(0, pairs).map((c) => c.id);
  const deck = shuffle([...chars, ...chars], rand).map((char, i) => ({ id: i, char, state: 'down' as CardState }));
  return deck;
}

function calcStars(moves: number, pairs: number): number {
  if (moves <= Math.ceil(pairs * 1.6)) return 3;
  if (moves <= Math.ceil(pairs * 2.2)) return 2;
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
  /** 规则变体：classic（经典） / unreliable（不可靠的记忆：连续翻错 2 次会悄悄互换 2 张未翻开的牌并留下残影） */
  const [variant, setVariant] = useState<'classic' | 'unreliable'>('classic');
  const [phase, setPhase] = useState<'intro' | 'peek' | 'play' | 'won'>('intro');
  const [cards, setCards] = useState<MCard[]>(() => buildDeck(initialSize.pairs, deckRand()));
  const [flipped, setFlipped] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [matchedPairs, setMatchedPairs] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [lock, setLock] = useState(false);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [missStreak, setMissStreak] = useState(0);
  const [flashCharges, setFlashCharges] = useState(0);
  const [flashActive, setFlashActive] = useState(false);
  const [shiftedIds, setShiftedIds] = useState<number[]>([]);
  const [memNotice, setMemNotice] = useState<string | null>(null);
  const [result, setResult] = useState<{ stars: number; moves: number; seconds: number; pairs: number; bestStreak: number; unreliable: boolean } | null>(null);
  const [lastMatch, setLastMatch] = useState<string | null>(null);
  /** intro 页的两个页签：选牌桌 / 看成绩册 */
  const [introTab, setIntroTab] = useState<'play' | 'book'>('play');
  const [sharing, setSharing] = useState(false);

  const timerRef = useRef<number | null>(null);
  const flipBackRef = useRef<number | null>(null);
  const peekRef = useRef<number | null>(null);
  const matchToastRef = useRef<number | null>(null);
  const shiftTimerRef = useRef<number | null>(null);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const lockRef = useRef(lock);
  lockRef.current = lock;
  const isTodayDaily = isDaily && dailyKey === dateKey();
  const dailyLocked = isTodayDaily && dailyAttemptedOn(profile.progress.daily, 'memory', dailyKey!);
  const variantRef = useRef(variant);
  variantRef.current = isDaily ? 'unreliable' : variant;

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

  useEffect(() => () => { clearTimer(); clearFlipBack(); clearPeek(); clearMatchToast(); clearShiftTimer(); }, [clearTimer, clearFlipBack, clearPeek, clearMatchToast, clearShiftTimer]);

  // 统一 Esc 快捷键：关闭分享卡或返回主菜单
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (sharing) {
        setSharing(false);
        return;
      }
      onBack();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sharing, onBack]);

  // 介绍页就提前预热初始牌桌的角色立绘，点开始后立即可见
  useEffect(() => {
    if (cards.length > 0) {
      void preloadCharacterIds(cards.map((c) => c.char), profile.equippedSkins);
    }
  }, [cards, profile.equippedSkins]);

  useEffect(() => {
    if (phase !== 'play') { clearTimer(); return; }
    timerRef.current = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearTimer();
  }, [phase, clearTimer]);

  const skipPeek = useCallback(() => {
    if (phaseRef.current !== 'peek') return;
    clearPeek();
    setCards((cur) => cur.map((c) => ({ ...c, state: 'down' as CardState })));
    setLock(false);
    lockRef.current = false;
    setPhase('play');
    phaseRef.current = 'play';
  }, [clearPeek]);

  const start = useCallback(async (s: SizeOption = size) => {
    clearTimer();
    clearFlipBack();
    clearPeek();
    clearMatchToast();
    clearShiftTimer();
    const deck = buildDeck(s.pairs, deckRand());
    // 先把本局全部角色立绘解码到缓存再开启预览，避免短暂的记忆预览期被图片加载吃掉
    await preloadWithTimeout(
      preloadCharacterIds(deck.map((c) => c.char), profile.equippedSkins),
      1800,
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
    setStreak(0);
    setBestStreak(0);
    setMissStreak(0);
    setFlashCharges(0);
    setFlashActive(false);
    setShiftedIds([]);
    setMemNotice(null);
    setLock(true);
    lockRef.current = true;
    setResult(null);
    setLastMatch(null);
    setPhase('peek');
    phaseRef.current = 'peek';
    audio.unlock();

    const peekMs = isDaily ? 720 + s.pairs * 55 : 900 + s.pairs * 90; // 每日预览更短，考验瞬时记忆
    peekRef.current = window.setTimeout(() => {
      setCards((cur) => cur.map((c) => ({ ...c, state: 'down' as CardState })));
      setLock(false);
      lockRef.current = false;
      setPhase('play');
      phaseRef.current = 'play';
      peekRef.current = null;
    }, peekMs);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clearTimer, clearFlipBack, clearPeek, clearMatchToast, onProfile, size, isDaily, dailySeed]);

  const onFlip = (index: number) => {
    if (phaseRef.current !== 'play' || lockRef.current) return;
    const card = cards[index];
    if (!card || card.state !== 'down') return;
    if (flipped.includes(index)) return;

    audio.select();
    buzz(6);

    const nextFlipped = [...flipped, index];
    const nextCards = cards.map((c, i) => (i === index ? { ...c, state: 'up' as CardState } : c));
    setCards(nextCards);
    setFlipped(nextFlipped);

    if (nextFlipped.length < 2) return;

    // evaluate pair
    const [a, b] = nextFlipped;
    const ca = nextCards[a];
    const cb = nextCards[b];
    const isMatch = ca.char === cb.char;
    const nextMoves = moves + 1;
    setMoves(nextMoves);

    if (isMatch) {
      const nextMatched = matchedPairs + 1;
      const nextStreak = streak + 1;
      const nextBestStreak = Math.max(bestStreak, nextStreak);
      setMatchedPairs(nextMatched);
      setStreak(nextStreak);
      setBestStreak(nextBestStreak);
      setMissStreak(0);
      const matchedCards = nextCards.map((c, i) => (i === a || i === b ? { ...c, state: 'matched' as CardState } : c));
      setCards(matchedCards);
      setFlipped([]);
      if (nextStreak > 0 && nextStreak % 3 === 0) {
        setFlashCharges((n) => Math.min(2, n + 1));
        audio.causal(Math.min(nextStreak, 6));
        setMemNotice(en ? '✦ Streak ×3 · Earned 1 Flash Peek!' : '✦ 连对 ×3 · 获得 1 次「瞬时微光」扫盘！');
        clearShiftTimer();
        shiftTimerRef.current = window.setTimeout(() => setMemNotice(null), 1800);
      } else {
        audio.match(Math.min(nextMatched, 8));
      }
      buzz([10, 20, 12]);

      const chMeta = CHAR_MAP[ca.char];
      const name = (en ? chMeta?.en : chMeta?.zh) ?? '';
      setLastMatch(name);
      clearMatchToast();
      matchToastRef.current = window.setTimeout(() => { setLastMatch(null); matchToastRef.current = null; }, 1200);

      // mark seen
      onProfile((p) => {
        const seen = { ...p.seen };
        let changed = false;
        for (const id of [ca.char, cb.char]) {
          if (!seen[id]) { seen[id] = 1; changed = true; }
        }
        return changed ? { ...p, seen } : p;
      });

      if (nextMatched >= size.pairs) {
        clearTimer();
        const stars = calcStars(nextMoves, size.pairs);
        const isUnreliable = variantRef.current === 'unreliable';
        setResult({ stars, moves: nextMoves, seconds, pairs: size.pairs, bestStreak: nextBestStreak, unreliable: isUnreliable });
        setPhase('won');
        phaseRef.current = 'won';
        audio.win();
        onProfile((p) => {
          const today = dailyKey ?? dateKey();
          const alreadyDoneDaily = isDaily && dailyMemoryDoneOn(p.progress.daily, today);
          const reward = calcModeReward({ isNewBest: false, isDaily, alreadyDoneDaily });
          const next = applyMemoryResult(p.progress, {
            size: size.id,
            won: true,
            moves: nextMoves,
            seconds,
            stars,
          });
          const progress = isDaily && dailyKey ? { ...next, daily: markDailyMemory(next.daily, dailyKey) } : next;
          const baseScore = Math.max(0, 1000 - nextMoves * 10);
          return addRecent(
            addCredits({ ...p, progress }, reward),
            {
              kind: 'memory',
              title: `${isDaily ? '每日翻牌' : isUnreliable ? '不可靠的记忆' : '红房间翻牌'} · ${size.sub}`,
              sub: isUnreliable ? 'UNRELIABLE MEMORY' : 'RED ROOM · MEMORY',
              score: isUnreliable ? Math.round(baseScore * 1.5) : baseScore,
              stars,
              lines: [
                `${size.pairs} 对全部配对 · 最长连对 ×${nextBestStreak}`,
                `${nextMoves} 步 · ${fmt(seconds)}${isUnreliable ? ' · 不可靠变奏' : ''}`,
              ],
              date: today,
            },
          );
        });
      }
    } else {
      setStreak(0);
      const nextMiss = missStreak + 1;
      const shouldShift = variantRef.current === 'unreliable' && nextMiss >= 2;
      setMissStreak(shouldShift ? 0 : nextMiss);
      setLock(true);
      lockRef.current = true;
      flipBackRef.current = window.setTimeout(() => {
        setCards((cur) => {
          const reset = cur.map((c, i) => (i === a || i === b ? { ...c, state: 'down' as CardState } : c));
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
        setFlipped([]);
        setLock(false);
        lockRef.current = false;
        flipBackRef.current = null;
      }, 750);
    }
  };

  /** 主动技：消耗 1 次「瞬时微光」，让所有未配对牌短暂闪现 850ms */
  const useFlashPeek = () => {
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
  };

  /** 回到介绍页（从结算页点「换个难度」或返回）：停掉所有未完成的计时器 */
  const backToIntro = () => {
    clearPeek();
    clearTimer();
    clearFlipBack();
    clearMatchToast();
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
    setSize(s);
    setCards(buildDeck(s.pairs));
    setFlipped([]);
    setMoves(0);
    setMatchedPairs(0);
    setSeconds(0);
    setLock(false);
    lockRef.current = false;
    setResult(null);
    setLastMatch(null);
    setPhase('intro');
    phaseRef.current = 'intro';
  };

  const best = profile.progress.memory?.best?.[size.id];

  return (
    <div className="screen memory-screen" style={{ ['--accent' as string]: '#c8283a', ['--glow' as string]: '#ff5a5a' }}>
      <div className="topbar">
        <button className="btn sm" onClick={onBack}>← {en ? 'Back' : '返回'}</button>
        <h2>{isDaily ? (en ? 'Daily Memory' : '每日翻牌') : (en ? 'Red Room Memory' : '红房间翻牌')}</h2>
        <div style={{ flex: 1 }} />
        {(phase === 'play' || phase === 'peek') && (
          <div className="quiz-hud">
            {streak > 1 && <span className="causal-pill">{en ? `Streak ×${streak}` : `连对 ×${streak}`}</span>}
            {phase === 'play' && flashCharges > 0 && (
              <button
                type="button"
                className="btn sm wager-btn on"
                onClick={useFlashPeek}
                disabled={lock || flipped.length > 0}
                title={en ? 'Spend 1 streak charge to briefly reveal all unmatched cards' : '消耗 1 次连对充能，短暂闪现所有未配对牌'}
              >
                {en ? `✦ Flash Peek ×${flashCharges}` : `✦ 瞬时微光 ×${flashCharges}`}
              </button>
            )}
            <span className="stat">{en ? 'Moves' : '步数'} <b>{moves}</b></span>
            <span className="stat">{en ? 'Pairs' : '配对'} <b>{matchedPairs}</b>/{size.pairs}</span>
            <span className="stat"><b>{fmt(seconds)}</b></span>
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
                  {en ? 'Board Sizes' : '选牌桌'}
                </button>
                <button className={'seg-btn' + (introTab === 'book' ? ' on' : '')} onClick={() => setIntroTab('book')}>
                  {en ? 'Records' : '成绩册'} <span className="seg-n">{Object.keys(profile.progress.memory?.best ?? {}).length}/{SIZES.length}</span>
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
                    <button className="btn primary" onClick={() => start(size)}>{en ? 'Start Daily Memory' : '开始今日翻牌'}</button>
                  )}
                </div>
              </>
            ) : introTab === 'book' ? (
              <>
                <p>{en ? 'Your ledger across seven board sizes: fewest moves, fastest clear, and stars.' : '七张牌桌的账本。每一张都记下你的最少步数、最快时间与星级。'}</p>
                <div className="mem-book">
                  {SIZES.map((s) => {
                    const b = profile.progress.memory?.best?.[s.id];
                    return (
                      <div key={s.id} className={'mem-book-row' + (b ? ' ok' : '')}>
                        <span className="mem-book-size">{sizeSub(s)}</span>
                        <span className="mem-book-label">{sizeLabel(s)}</span>
                        <span className="mem-book-best">
                          {b ? (
                            <>
                              <b>{b.moves}</b> {en ? 'moves' : '步'} · {fmt(b.seconds)} · <i className="mem-stars">{'★'.repeat(b.stars)}{'☆'.repeat(3 - b.stars)}</i>
                            </>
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
                <p>
                  {en
                    ? 'Two copies of each face hide behind the curtain. Hit a ×3 streak to charge a Flash Peek.'
                    : '幕布后面藏着同一张面孔的两次出现。连对 3 次可充能一次「✦ 瞬时微光」扫盘。'}
                </p>
                <div className="seg memory-variant-seg">
                  <button
                    type="button"
                    className={'seg-btn' + (variant === 'classic' ? ' on' : '')}
                    onClick={() => setVariant('classic')}
                  >
                    {en ? 'Classic' : '经典翻牌'}
                  </button>
                  <button
                    type="button"
                    className={'seg-btn' + (variant === 'unreliable' ? ' on' : '')}
                    onClick={() => setVariant('unreliable')}
                  >
                    {en ? '⚡ Unreliable Memory' : '⚡ 不可靠的记忆'} <span className="seg-n">×1.5</span>
                  </button>
                </div>
                {variant === 'unreliable' && (
                  <p className="memory-variant-note">
                    {en
                      ? 'After 2 consecutive misses, the Red Room secretly swaps 2 face-down cards with a brief afterimage.'
                      : '连续翻错 2 次时，红房间会悄悄调换 2 张未翻开牌的位置并留下短暂残影。'}
                  </p>
                )}
                <div className="memory-sizes">
                  {SIZES.map((s) => (
                    <button
                      key={s.id}
                      className={'memory-size' + (s.id === size.id ? ' on' : '')}
                      onClick={() => onSizeChange(s)}
                    >
                      <div className="memory-size-label">{sizeLabel(s)}</div>
                      <div className="memory-size-sub">{sizeSub(s)}</div>
                      {profile.progress.memory?.best?.[s.id] && (
                        <div className="memory-size-best">
                          {'★'.repeat(profile.progress.memory!.best[s.id].stars)}{'☆'.repeat(3 - profile.progress.memory!.best[s.id].stars)}
                        </div>
                      )}
                    </button>
                  ))}
                </div>
                {best && (
                  <p style={{ marginTop: 10, fontSize: '.85rem', opacity: .8 }}>
                    {en
                      ? `Best here: ${best.moves} moves · ${fmt(best.seconds)} · `
                      : `当前难度最佳：${best.moves} 步 · ${fmt(best.seconds)} · `}
                    {'★'.repeat(best.stars)}{'☆'.repeat(3 - best.stars)}
                  </p>
                )}
                <div className="row">
                  <button className="btn" onClick={onBack}>{en ? 'Back' : '返回'}</button>
                  <button className="btn primary" onClick={() => start(size)}>{en ? 'Start Memory' : '开始翻牌'}</button>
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
                  return (
                    <button
                      key={c.id}
                      className={'mcard' + (up ? ' up' : '') + (matched ? ' matched' : '') + (shifted ? ' shifted' : '')}
                      onClick={() => onFlip(i)}
                      aria-label={up ? (en ? CHAR_MAP[c.char]?.en : CHAR_MAP[c.char]?.zh) : (en ? 'Flip card' : '翻开卡片')}
                      disabled={c.state === 'matched' || phase === 'peek' || flashActive}
                    >
                      <div className="mcard-inner">
                        <div className="mcard-face mcard-back" aria-hidden="true">
                          <div className="mcard-back-eye" />
                        </div>
                        <div className="mcard-face mcard-front">
                          <Portrait id={c.char} className="art" />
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
                  {variantRef.current === 'unreliable'
                    ? en ? 'Unreliable Memory active · watch for shifting cards' : '不可靠的记忆已开启 · 留心牌位变化'
                    : en ? 'Memorize the faces before the curtain closes.' : '记住面孔。红幕会再合上。'}
                </span>
              )}
            </div>
          </div>
        )}

        {phase === 'won' && result && (
          <div className="panel memory-result">
            <div className="eyebrow">{isDaily ? 'DAILY MEMORY COMPLETE' : 'MEMORY COMPLETE'}</div>
            <h2>{isDaily ? (en ? 'Today’s Curtain Falls' : '今日幕布落下') : (en ? 'Curtain Closed' : '幕布落下')}</h2>
            <div className="bigstar stars">
              {[1, 2, 3].map((i) => (
                <span key={i} className={i <= result.stars ? '' : 'off'}>★</span>
              ))}
            </div>
            <p>
              {en ? 'Cleared in ' : '用了 '}<b style={{ color: 'var(--vermilion)', fontSize: '1.2em' }}>{result.moves}</b>{en ? ' moves · ' : ' 步 · '}{fmt(result.seconds)}
              <br />
              <span style={{ fontSize: '.85em', opacity: 0.8 }}>
                {en ? `All ${result.pairs} pairs matched` : `${result.pairs} 对全部配对完成`}
              </span>
            </p>
            {isDaily ? (
              <div className="carry-note">{en ? 'Daily Memory logged. A new curtain drops tomorrow.' : '今日翻牌已记录。明天会换一张新的红幕。'}</div>
            ) : best && (
              <div className="carry-note">
                {en
                  ? `Best: ${best.moves} moves · ${fmt(best.seconds)} · `
                  : `最佳：${best.moves} 步 · ${fmt(best.seconds)} · `}
                {'★'.repeat(best.stars)}{'☆'.repeat(3 - best.stars)}
              </div>
            )}
            <div className="row">
              {!isDaily && <button className="btn" onClick={backToIntro}>{en ? 'Change Size' : '换个难度'}</button>}
              <button className="btn" onClick={() => setSharing(true)}>{en ? 'Share Card' : '分享战绩'}</button>
              {!isTodayDaily && <button className="btn" onClick={() => start(size)}>{en ? 'Play Again' : '再来一次'}</button>}
              <button className="btn primary" onClick={onBack}>{en ? 'Back' : '返回'}</button>
            </div>
          </div>
        )}
      </div>
      {sharing && result && (
        <ShareCard
          lang={lang}
          info={{
            kind: 'memory',
            title: isDaily ? (en ? 'Daily Memory' : '每日翻牌') : `${en ? 'Memory' : '红房间翻牌'} · ${sizeLabel(size)}`,
            subtitle: sizeSub(size),
            stars: result.stars,
            lines: [
              en ? `All ${result.pairs} pairs matched` : `${result.pairs} 对全部配对`,
              en ? `${result.moves} moves · ${fmt(result.seconds)}` : `${result.moves} 步 · ${fmt(result.seconds)}`,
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
