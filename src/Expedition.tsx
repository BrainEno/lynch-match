import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { preloadBoardGrid, preloadWithTimeout } from './art/preload';
import { Portrait } from './art/Sprite';
import { audio, type AudioMood } from './audio';
import { emptyResonance, stepResonance, type ResonanceState } from './resonance';
import { type BoardOrientationPref } from './boardLayout';
import { dateKey } from './daily';
import { CHAR_MAP, UNI } from './data/characters';
import { getCompanionPerk } from './data/companions';
import { TICKET_SYMBOL } from './data/economy';
import { charLine } from './data/lines.en';
import {
  aggregateTalismansWithSynergies,
  applyEventChoice,
  calcExpeditionBoardGeo,
  calcExpeditionTickets,
  draftTalismans,
  drawIntermissionEvent,
  emptyEventBonus,
  generateExpeditionNights,
  projectExpeditionPath,
  TALISMAN_MAP,
  wouldActivateSynergy,
  type ExpeditionEvent,
  type ExpeditionEventBonus,
  type ExpeditionEventChoice,
  type Talisman,
  type TalismanId,
} from './expedition/logic';
import {
  applyMove,
  buildGrid,
  countTiles,
  findMove,
  findPath,
  shuffleGrid,
  type Grid,
  type Pt,
} from './game';
import { getLang } from './i18n';
import { isTvMode } from './tvMode';
import { SettingsPanel } from './SettingsPanel';
import { ShareCard } from './ShareCard';
import { addCredits, addRecent, recordExpeditionRelic, recordExpeditionResult, type Save } from './storage';

type Phase = 'intro' | 'playing' | 'draft' | 'event' | 'victory' | 'defeat';

const fmtTime = (s: number) => {
  const m = Math.floor(Math.max(0, s) / 60);
  const r = Math.max(0, Math.ceil(s)) % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
};

/** 简单分身换位：随机交换棋盘上两张非墙、非红幕牌的位置 */
function driftTwoTiles(g: Grid): Grid {
  const pts: Pt[] = [];
  for (let r = 0; r < g.length; r++) {
    for (let c = 0; c < g[r].length; c++) {
      const cell = g[r][c];
      if (cell && !cell.wall && !cell.veil) pts.push([r, c]);
    }
  }
  if (pts.length < 2) return g;
  const i = Math.floor(Math.random() * pts.length);
  let j = Math.floor(Math.random() * (pts.length - 1));
  if (j >= i) j += 1;
  const [r1, c1] = pts[i];
  const [r2, c2] = pts[j];
  const next = g.map((row) => [...row]);
  const tmp = next[r1][c1];
  next[r1][c1] = next[r2][c2];
  next[r2][c2] = tmp;
  return next;
}

const getInitialStageArea = () => {
  if (typeof window === 'undefined') return { w: 1024, h: 640 };
  return {
    w: Math.max(300, window.innerWidth - 32),
    h: Math.max(280, window.innerHeight - 230),
  };
};

export function Expedition({
  profile,
  onProfile,
  onBack,
}: {
  profile: Save;
  onProfile: (f: (p: Save) => Save) => void;
  onBack: () => void;
}) {
  const lang = getLang(profile.settings.lang);
  const [phase, setPhase] = useState<Phase>('intro');
  const [runSeed, setRunSeed] = useState<number>(() => (Date.now() & 0x7fffffff) || 43025);
  const [nightIdx, setNightIdx] = useState<number>(0);
  const [talismans, setTalismans] = useState<TalismanId[]>([]);
  const [draftChoices, setDraftChoices] = useState<Talisman[]>([]);
  const [curEvent, setCurEvent] = useState<ExpeditionEvent | null>(null);
  const [usedEventIds, setUsedEventIds] = useState<string[]>([]);
  const [eventBonus, setEventBonus] = useState<ExpeditionEventBonus>(emptyEventBonus);
  const resonanceRef = useRef<ResonanceState>(emptyResonance());

  const [grid, setGrid] = useState<Grid>([]);
  const [sel, setSel] = useState<Pt | null>(null);
  const [hintPair, setHintPair] = useState<[Pt, Pt] | null>(null);
  const [path, setPath] = useState<Pt[] | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [maxTime, setMaxTime] = useState<number>(1);
  const [totalScore, setTotalScore] = useState<number>(0);
  const [combo, setCombo] = useState<number>(0);
  const [maxCombo, setMaxCombo] = useState<number>(0);
  const [hints, setHints] = useState<number>(2);
  const [shuffles, setShuffles] = useState<number>(2);
  const [coffee, setCoffee] = useState<number>(1);
  const [frozenUntil, setFrozenUntil] = useState<number>(0);
  const [dark, setDark] = useState<boolean>(false);
  const [corruptKey, setCorruptKey] = useState<string | null>(null);
  const [corruptLeft, setCorruptLeft] = useState<number>(0);
  const [shieldLeft, setShieldLeft] = useState<number>(0);
  const [notice, setNotice] = useState<string>('');
  const [earnedTickets, setEarnedTickets] = useState<number>(0);
  const [nightsCleared, setNightsCleared] = useState<number>(0);
  const [paused, setPaused] = useState<boolean>(false);
  const [showSet, setShowSet] = useState<boolean>(false);
  const [loadingNight, setLoadingNight] = useState<boolean>(false);
  const [sharing, setSharing] = useState<boolean>(false);
  const [timeMilestone, setTimeMilestone] = useState<30 | 10 | 5 | null>(null);
  const [timeMilestoneKey, setTimeMilestoneKey] = useState<number>(0);
  const [orientPref, setOrientPref] = useState<BoardOrientationPref>('auto');
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [petBubble, setPetBubble] = useState<string | null>(null);
  const [petMood, setPetMood] = useState<'idle' | 'happy' | 'alert'>('idle');
  const [petCollapsed, setPetCollapsed] = useState<boolean>(false);
  const petTimerRef = useRef<number | null>(null);

  const companionId = profile.companion && CHAR_MAP[profile.companion] ? profile.companion : null;
  const companionPerk = companionId ? getCompanionPerk(companionId) : null;

  const petSay = useCallback((msg: string, mood: 'idle' | 'happy' | 'alert' = 'happy', ms = 2600) => {
    setPetBubble(msg);
    setPetMood(mood);
    if (petTimerRef.current !== null) window.clearTimeout(petTimerRef.current);
    petTimerRef.current = window.setTimeout(() => {
      petTimerRef.current = null;
      setPetBubble(null);
      setPetMood('idle');
    }, ms);
  }, []);

  const warned30Ref = useRef(false);
  const warned10Ref = useRef(false);
  const warned5Ref = useRef(false);
  const lastMatchAtRef = useRef(0);
  const resolvingRef = useRef(false);
  const finishedRef = useRef(false);
  const matchTimerRef = useRef<number | null>(null);
  const timeLeftRef = useRef(0);
  const corruptLeftRef = useRef(0);
  const totalScoreRef = useRef(0);
  const talismansRef = useRef<TalismanId[]>([]);
  const nightIdxRef = useRef(0);

  timeLeftRef.current = timeLeft;
  corruptLeftRef.current = corruptLeft;
  totalScoreRef.current = totalScore;
  talismansRef.current = talismans;
  nightIdxRef.current = nightIdx;

  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageArea, setStageArea] = useState<{ w: number; h: number }>(getInitialStageArea);

  const nights = useMemo(() => generateExpeditionNights(runSeed), [runSeed]);
  const night = nights[nightIdx] ?? nights[0];
  const { mods: baseMods, synergies: activeSynergies } = useMemo(
    () => aggregateTalismansWithSynergies(talismans),
    [talismans],
  );
  const mods = useMemo(
    () => ({
      ...baseMods,
      extraTime: baseMods.extraTime + eventBonus.timeNext,
      extraHints: baseMods.extraHints + eventBonus.hints,
      extraShuffles: baseMods.extraShuffles + eventBonus.shuffles,
      extraCoffee: baseMods.extraCoffee + eventBonus.coffee,
      scoreMult: baseMods.scoreMult + eventBonus.scoreMultAdd,
      mistakeShield: baseMods.mistakeShield + eventBonus.shieldAdd,
    }),
    [baseMods, eventBonus],
  );

  useEffect(() => {
    return () => {
      if (matchTimerRef.current !== null) {
        window.clearTimeout(matchTimerRef.current);
        matchTimerRef.current = null;
      }
      if (petTimerRef.current !== null) {
        window.clearTimeout(petTimerRef.current);
        petTimerRef.current = null;
      }
      audio.setMood('calm');
    };
  }, []);

  const expUrgent = timeLeft <= 15;
  const expFlow = combo >= 3;
  useEffect(() => {
    let mood: AudioMood = 'calm';
    if (phase === 'playing') {
      if (dark) mood = 'blackout';
      else if (expUrgent) mood = 'urgent';
      else if (expFlow) mood = 'flow';
    }
    audio.setMood(mood);
  }, [phase, dark, expUrgent, expFlow]);

  const tvMode = useMemo(() => isTvMode(), []);

  useLayoutEffect(() => {
    if (tvMode) {
      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 720;
      setStageArea({ w: Math.max(640, vw - 24), h: Math.max(320, vh - 190) });
      return;
    }
    let lastVw = window.innerWidth;
    let lastVh = window.innerHeight;
    const sync = () => {
      const el = stageRef.current;
      let nextW: number;
      let nextH: number;
      if (el && el.offsetWidth > 0 && el.offsetHeight > 0) {
        nextW = el.offsetWidth;
        nextH = el.offsetHeight;
      } else if (typeof window !== 'undefined') {
        nextW = Math.max(300, window.innerWidth - 32);
        nextH = Math.max(280, window.innerHeight - 230);
      } else {
        return;
      }
      setStageArea((prev) =>
        Math.abs(prev.w - nextW) < 2 && Math.abs(prev.h - nextH) < 2
          ? prev
          : { w: nextW, h: nextH },
      );
    };
    sync();
    let raf = 0;
    const onWinResize = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      // 仅在窗口真实大幅缩放或旋转横竖屏时重新计算，彻底杜绝消除/连击/提示变动引起棋盘卡片缩放抖动
      if (Math.abs(vw - lastVw) < 24 && Math.abs(vh - lastVh) < 64) return;
      lastVw = vw;
      lastVh = vh;
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        raf = 0;
        sync();
      });
    };
    window.addEventListener('resize', onWinResize);
    window.addEventListener('orientationchange', onWinResize);
    return () => {
      window.removeEventListener('resize', onWinResize);
      window.removeEventListener('orientationchange', onWinResize);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [tvMode, phase, nightIdx]);

  const showToast = useCallback((msg: string) => {
    setNotice(msg);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(''), 2600);
    return () => clearTimeout(id);
  }, [notice]);

  useEffect(() => {
    if (timeMilestone === null) return;
    const id = window.setTimeout(() => setTimeMilestone(null), 950);
    return () => clearTimeout(id);
  }, [timeMilestone, timeMilestoneKey]);

  const startNight = useCallback(
    async (idx: number, owned: TalismanId[], bonusOverride?: ExpeditionEventBonus) => {
      if (matchTimerRef.current !== null) {
        window.clearTimeout(matchTimerRef.current);
        matchTimerRef.current = null;
      }
      resolvingRef.current = false;
      finishedRef.current = false;
      resonanceRef.current = emptyResonance();

      const eb = bonusOverride ?? eventBonus;
      const n = nights[idx];
      const { mods: baseM } = aggregateTalismansWithSynergies(owned);
      const m = {
        ...baseM,
        extraTime: baseM.extraTime + eb.timeNext,
        extraHints: baseM.extraHints + eb.hints,
        extraShuffles: baseM.extraShuffles + eb.shuffles,
        extraCoffee: baseM.extraCoffee + eb.coffee,
        scoreMult: baseM.scoreMult + eb.scoreMultAdd,
        mistakeShield: baseM.mistakeShield + eb.shieldAdd,
      };
      const b = buildGrid(n.level);
      const pairs = countTiles(b) / 2;
      const totalT = Math.max(20, Math.round(pairs * n.level.spp) + m.extraTime);

      setLoadingNight(true);
      await preloadWithTimeout(preloadBoardGrid(b, profile.equippedSkins), 15000);
      setLoadingNight(false);

      setNightIdx(idx);
      nightIdxRef.current = idx;
      setGrid(b);
      setSel(null);
      setHintPair(null);
      setPath(null);
      setTimeLeft(totalT);
      timeLeftRef.current = totalT;
      setMaxTime(totalT);
      setCombo(0);
      setHints(n.level.hints + m.extraHints);
      setShuffles(n.level.shuffles + m.extraShuffles);
      setCoffee(n.level.coffee + m.extraCoffee);
      setFrozenUntil(0);
      setDark(false);
      setCorruptKey(null);
      setCorruptLeft(0);
      corruptLeftRef.current = 0;
      setShieldLeft(m.mistakeShield);
      setPaused(false);
      setShowSet(false);
      setTimeMilestone(null);
      warned30Ref.current = false;
      warned10Ref.current = false;
      warned5Ref.current = false;
      lastMatchAtRef.current = Date.now();
      setPhase('playing');
    },
    [profile.equippedSkins, nights, eventBonus],
  );

  const beginExpedition = () => {
    if (loadingNight) return;
    const seed = (Date.now() & 0x7fffffff) || 43025;
    setRunSeed(seed);
    setTalismans([]);
    talismansRef.current = [];
    setUsedEventIds([]);
    setEventBonus(emptyEventBonus());
    setCurEvent(null);
    setTotalScore(0);
    totalScoreRef.current = 0;
    setMaxCombo(0);
    setNightsCleared(0);
    setEarnedTickets(0);
    setSharing(false);
    void startNight(0, []);
  };

  const finishRun = useCallback(
    (won: boolean, cleared: number, finalScore: number, owned: TalismanId[]) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      if (matchTimerRef.current !== null) {
        window.clearTimeout(matchTimerRef.current);
        matchTimerRef.current = null;
      }
      resolvingRef.current = false;
      setPaused(false);
      setShowSet(false);

      const { mods: m } = aggregateTalismansWithSynergies(owned);
      const tickets = calcExpeditionTickets(cleared, finalScore, m);
      setEarnedTickets(tickets);
      setNightsCleared(cleared);
      setPhase(won ? 'victory' : 'defeat');
      if (won) audio.win();
      else audio.lose();

      const today = dateKey();
      const reached = Math.max(cleared, won ? 4 : nightIdxRef.current + 1);
      onProfile((p) => {
        let next = addCredits(p, tickets);
        next = recordExpeditionResult(next, {
          nightReached: reached,
          won,
          score: finalScore,
          relics: owned,
          date: today,
        });
        next = addRecent(next, {
          kind: 'expedition',
          title: lang === 'en' ? 'Red Room Expedition' : '红房间四夜远征',
          sub: won
            ? lang === 'en'
              ? 'All 4 Nights Cleared'
              : '全四夜生还'
            : lang === 'en'
              ? `Reached Night ${nightIdxRef.current + 1}/4`
              : `止步第 ${nightIdxRef.current + 1} / 4 夜`,
          score: finalScore,
          stars: won ? 3 : cleared >= 2 ? 2 : cleared >= 1 ? 1 : 0,
          lines: [
            `${lang === 'en' ? 'Nights' : '通过夜数'}: ${cleared}/4`,
            `${lang === 'en' ? 'Relics' : '携带遗物'}: ${owned.length}`,
            `${TICKET_SYMBOL} +${tickets}`,
          ],
          date: today,
        });
        return next;
      });
    },
    [lang, onProfile],
  );

  // 主计时器：倒计时 + 30/10/5s 清脆提示铃声与数字闪烁 + 停电 + 换位 + 腐化（暂停或打开设置时自动冻结）
  useEffect(() => {
    if (phase !== 'playing' || paused || showSet || loadingNight) return;
    let tickCount = 0;
    const id = window.setInterval(() => {
      if (finishedRef.current) return;
      const now = Date.now();
      const frozen = now < frozenUntil;
      tickCount += 1;

      if (!frozen) {
        const nextTime = Math.max(0, timeLeftRef.current - 0.25);
        timeLeftRef.current = nextTime;
        setTimeLeft(nextTime);

        let milestone: 30 | 10 | 5 | null = null;
        if (nextTime > 0 && nextTime <= 30 && !warned30Ref.current) {
          warned30Ref.current = true;
          milestone = 30;
        }
        if (nextTime > 0 && nextTime <= 10 && !warned10Ref.current) {
          warned10Ref.current = true;
          milestone = 10;
        }
        if (nextTime > 0 && nextTime <= 5 && !warned5Ref.current) {
          warned5Ref.current = true;
          milestone = 5;
        }
        if (milestone !== null) {
          audio.milestoneBell(milestone);
          setTimeMilestone(milestone);
          setTimeMilestoneKey((k) => k + 1);
          if (companionId && milestone <= 10) {
            petSay(
              lang === 'en' ? `${milestone}s left — focus!` : `只剩 ${milestone} 秒，稳住节奏！`,
              'alert',
              2200,
            );
          }
        }
        if (nextTime <= 0) {
          finishRun(false, nightIdxRef.current, totalScoreRef.current, talismansRef.current);
          return;
        }
      }

      if (night.level.blackout > 0 && tickCount % 4 === 0 && !frozen) {
        const idleSec = (now - lastMatchAtRef.current) / 1000;
        if (!dark && idleSec >= 10) {
          setDark(true);
          audio.warn();
          showToast(lang === 'en' ? 'Power failure! Match any pair to restore light.' : '停电了！连出任意一对即可恢复照明');
        }
      }

      if (night.level.drift > 0 && tickCount % (night.level.drift * 4) === 0 && !frozen && !resolvingRef.current) {
        setGrid((g) => driftTwoTiles(g));
        setSel(null);
        setHintPair(null);
        showToast(lang === 'en' ? 'Doppelganger shift! Two cards swapped.' : '分身换位：棋盘上有两张牌交换了位置');
      }

      if ((night.level.corrupt ?? 0) > 0 && !frozen && corruptLeftRef.current > 0) {
        const nxt = corruptLeftRef.current - 0.25;
        if (nxt <= 0) {
          corruptLeftRef.current = 0;
          setCorruptLeft(0);
          setCorruptKey(null);
          const penalized = Math.max(1, timeLeftRef.current - 4);
          timeLeftRef.current = penalized;
          setTimeLeft(penalized);
          audio.corruptExpire();
          showToast(lang === 'en' ? 'Corruption drained −4s!' : '红幕腐化超时 −4 秒');
        } else {
          corruptLeftRef.current = nxt;
          setCorruptLeft(nxt);
        }
      }
    }, 250);
    return () => clearInterval(id);
  }, [phase, paused, showSet, loadingNight, frozenUntil, night, dark, lang, finishRun, showToast]);

  // 定期生成红幕腐化目标（暂停时暂停计时）
  useEffect(() => {
    if (phase !== 'playing' || paused || showSet || loadingNight || !(night.level.corrupt ?? 0)) return;
    if (corruptKey) return;
    const waitMs = Math.max(5000, ((night.level.corrupt ?? 12) - 4) * 1000);
    const id = window.setTimeout(() => {
      const candidates: string[] = [];
      for (let r = 0; r < grid.length; r++) {
        for (let c = 0; c < grid[r].length; c++) {
          const cell = grid[r][c];
          if (cell && !cell.wall && !cell.veil) {
            candidates.push(`${r},${c}`);
          }
        }
      }
      if (candidates.length > 0) {
        const pick = candidates[Math.floor(Math.random() * candidates.length)];
        const windowSec = 10 + mods.corruptWindowBonus;
        setCorruptKey(pick);
        corruptLeftRef.current = windowSec;
        setCorruptLeft(windowSec);
      }
    }, waitMs);
    return () => clearTimeout(id);
  }, [phase, paused, showSet, loadingNight, night, corruptKey, grid, mods.corruptWindowBonus]);

  const handleTileClick = (r: number, c: number) => {
    if (phase !== 'playing' || paused || showSet || loadingNight || resolvingRef.current) return;
    const cell = grid[r]?.[c];
    if (!cell || cell.wall) return;
    if (cell.veil) {
      audio.sealBlocked();
      return;
    }

    if (!sel) {
      setSel([r, c]);
      audio.select();
      return;
    }
    const [sr, sc] = sel;
    if (sr === r && sc === c) {
      setSel(null);
      return;
    }

    const first = grid[sr]?.[sc];
    if (!first || first.wall || first.t !== cell.t) {
      if (shieldLeft > 0) {
        setShieldLeft((s) => s - 1);
        setSel([r, c]);
        audio.select();
        showToast(lang === 'en' ? 'Locket absorbed the mistake!' : '劳拉的吊坠盒挡下了一次失误');
        return;
      }
      setCombo(0);
      setSel([r, c]);
      audio.sealBlocked();
      return;
    }

    const p = findPath(grid, sel, [r, c]);
    if (!p) {
      if (shieldLeft > 0) {
        setShieldLeft((s) => s - 1);
        setSel([r, c]);
        audio.select();
        showToast(lang === 'en' ? 'Locket absorbed the blocked path!' : '劳拉的吊坠盒挡下了一次失误');
        return;
      }
      setCombo(0);
      setSel([r, c]);
      audio.sealBlocked();
      return;
    }

    // 匹配成功！锁住点击直到 180ms 连线展示完毕，避免连点破坏棋盘状态
    resolvingRef.current = true;
    const nextCombo = combo + 1;
    setCombo(nextCombo);
    setMaxCombo((m) => Math.max(m, nextCombo));
    lastMatchAtRef.current = Date.now();
    if (dark) setDark(false);

    const k1 = `${sr},${sc}`;
    const k2 = `${r},${c}`;
    const purified = corruptKey !== null && (corruptKey === k1 || corruptKey === k2);
    if (purified) {
      setCorruptKey(null);
      corruptLeftRef.current = 0;
      setCorruptLeft(0);
    }

    const matchedChar = CHAR_MAP[cell.t];
    const res = matchedChar ? stepResonance(resonanceRef.current, matchedChar.u) : null;
    if (res) resonanceRef.current = res.next;
    const resScore = res?.bonusScore ?? 0;
    const resTime = res?.bonusTime ?? 0;
    if (res?.triggered) {
      audio.resonance(res.streak);
      if (!purified) {
        const uLabel = lang === 'en' ? UNI[matchedChar!.u].en : UNI[matchedChar!.u].zh;
        showToast(
          lang === 'en'
            ? `◎ ${uLabel} Resonance ×${res.streak} · +${resScore} · +${resTime}s`
            : `◎ ${uLabel} 共鸣 ×${res.streak} · +${resScore} 分 · +${resTime}s`,
        );
      }
    }

    const basePts = 120 + nextCombo * 25 + mods.matchBonusScore + resScore + (purified ? 250 + mods.purifyBonusScore : 0);
    const gained = Math.round(basePts * mods.scoreMult);
    const nextScore = totalScore + gained;
    totalScoreRef.current = nextScore;
    setTotalScore(nextScore);

    let bonusTime = resTime;
    if (purified) bonusTime += 3 + mods.purifyBonusTime;
    if (nextCombo >= 3 && mods.comboTimeBonus > 0) bonusTime += mods.comboTimeBonus;
    if (bonusTime > 0) {
      const boosted = Math.min(maxTime + 30, timeLeftRef.current + bonusTime);
      timeLeftRef.current = boosted;
      setTimeLeft(boosted);
      if (purified) {
        audio.rescue();
        showToast(
          lang === 'en'
            ? `Purified! +${250 + mods.purifyBonusScore} pts & +${3 + mods.purifyBonusTime}s`
            : `净化红幕腐化！+${250 + mods.purifyBonusScore} 分 · +${3 + mods.purifyBonusTime} 秒`,
        );
        if (companionId) {
          petSay(
            lang === 'en' ? 'Clean rescue! Corruption cleared!' : '漂亮！腐化红幕已净化！',
            'happy',
            2400,
          );
        }
      }
    }

    if (!purified) {
      audio.match(nextCombo);
      if (companionId && nextCombo >= 4 && nextCombo % 3 === 1) {
        petSay(
          lang === 'en' ? `Combo ×${nextCombo}! Keep that rhythm!` : `×${nextCombo} 连击！红幕正在松动！`,
          'happy',
          2200,
        );
      }
    }
    setPath(p);
    setSel(null);
    setHintPair(null);

    const afterG = applyMove(grid, sel, [r, c], night.level.gravity);

    // 录入见过的新角色
    const matchedId = cell.t;
    onProfile((prof) => ({
      ...prof,
      seen: { ...prof.seen, [matchedId]: (prof.seen[matchedId] ?? 0) + 1 },
    }));

    matchTimerRef.current = window.setTimeout(() => {
      matchTimerRef.current = null;
      resolvingRef.current = false;
      setPath(null);
      const left = countTiles(afterG);
      if (left === 0) {
        const nextCleared = nightIdxRef.current + 1;
        setNightsCleared(nextCleared);
        const clearScore = nextScore + Math.round(timeLeftRef.current * 20);
        totalScoreRef.current = clearScore;
        setTotalScore(clearScore);
        if (nextCleared >= nights.length) {
          finishRun(true, 4, clearScore, talismansRef.current);
        } else {
          audio.lucid();
          const choices = draftTalismans(talismansRef.current, runSeed + nextCleared * 7919, 3);
          setDraftChoices(choices);
          setPhase('draft');
        }
        return;
      }

      if (!findMove(afterG)) {
        const reshuffled = shuffleGrid(afterG, night.level.gravity);
        setGrid(reshuffled);
        showToast(lang === 'en' ? 'No moves — auto-reshuffled!' : '无解，已自动重排棋盘');
      } else {
        setGrid(afterG);
      }
    }, 180);
  };

  const useHint = () => {
    if (phase !== 'playing' || paused || showSet || resolvingRef.current || hints <= 0) return;
    const mv = findMove(grid);
    if (!mv) return;
    setHints((h) => h - 1);
    setHintPair([mv.a, mv.b]);
    audio.hint();
  };

  const useShuffle = () => {
    if (phase !== 'playing' || paused || showSet || resolvingRef.current || shuffles <= 0) return;
    setShuffles((s) => s - 1);
    setGrid((g) => shuffleGrid(g, night.level.gravity));
    setSel(null);
    setHintPair(null);
    audio.shuffle();
  };

  const useCoffee = () => {
    if (phase !== 'playing' || paused || showSet || coffee <= 0) return;
    setCoffee((c) => c - 1);
    setFrozenUntil(Date.now() + 10000);
    audio.coffee();
    showToast(lang === 'en' ? 'Hot black coffee! Timer frozen for 10s.' : '黑咖啡生效：冻结倒计时 10 秒');
  };

  const pickTalisman = (id: TalismanId) => {
    if (loadingNight) return;
    const nextOwned = [...talismans, id];
    setTalismans(nextOwned);
    talismansRef.current = nextOwned;
    onProfile((p) => recordExpeditionRelic(p, id));
    const syn = wouldActivateSynergy(talismans, id);
    if (syn) {
      audio.lucid();
      showToast(
        lang === 'en'
          ? `✦ Synergy Activated: ${syn.titleEn}`
          : `✦ 羁绊激活：${syn.titleZh}`,
      );
    } else {
      audio.coffee();
    }
    const ev = drawIntermissionEvent(runSeed, nightIdx + 1, usedEventIds);
    setCurEvent(ev);
    setUsedEventIds((ids) => [...ids, ev.id]);
    setPhase('event');
  };

  const pickEventChoice = (choice: ExpeditionEventChoice) => {
    if (loadingNight) return;
    audio.uiClick();
    const res = applyEventChoice(eventBonus, totalScoreRef.current, choice);
    setEventBonus(res.bonus);
    totalScoreRef.current = res.totalScore;
    setTotalScore(res.totalScore);
    showToast(lang === 'en' ? choice.outcomeEn : choice.outcomeZh);
    setCurEvent(null);
    void startNight(nightIdx + 1, talismansRef.current, res.bonus);
  };

  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;

  // 键盘快捷键：Esc 暂停/继续或关闭弹窗，H 提示，R 洗牌，C 黑咖啡
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Escape') {
        if (sharing) {
          setSharing(false);
          return;
        }
        if (showSet) {
          setShowSet(false);
          setPaused(false);
          return;
        }
        if (phase === 'playing') {
          setPaused((p) => !p);
          return;
        }
        if (phase === 'intro') {
          onBack();
        }
        return;
      }
      if (phase !== 'playing' || paused || showSet || loadingNight) return;
      const k = e.key.toLowerCase();
      if (k === 'h') useHint();
      else if (k === 'r') useShuffle();
      else if (k === 'c') useCoffee();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const boardGeo = useMemo(
    () =>
      calcExpeditionBoardGeo({
        cols: cols || 6,
        rows: rows || 4,
        areaW: Math.max(200, stageArea.w - 10),
        areaH: Math.max(180, stageArea.h - 10),
        orientPref,
        autoFit: profile.settings.auto,
        cardSize: profile.settings.cardSize,
      }),
    [cols, rows, stageArea.w, stageArea.h, orientPref, profile.settings.auto, profile.settings.cardSize],
  );

  const boardMetrics = useMemo(
    () => ({
      w: boardGeo.W,
      h: boardGeo.H,
      padLeft: boardGeo.padX,
      padRight: boardGeo.padX,
      padTop: boardGeo.padY,
      padBottom: boardGeo.padY,
      gapX: boardGeo.gap,
      gapY: boardGeo.gap,
    }),
    [boardGeo],
  );

  const projectedPts = useMemo(() => {
    if (!path || !rows || !cols || !boardMetrics.w || !boardMetrics.h) return [];
    return projectExpeditionPath(path, rows, cols, boardMetrics, boardGeo.transposed);
  }, [path, rows, cols, boardMetrics, boardGeo.transposed]);

  const polylinePoints = useMemo(
    () => projectedPts.map((pt) => `${pt.x},${pt.y}`).join(' '),
    [projectedPts],
  );

  const activeCharId = sel ? grid[sel[0]]?.[sel[1]]?.t ?? null : hoverId;
  const activeChar = activeCharId ? CHAR_MAP[activeCharId] : null;
  const canToggleOrient = cols > rows && (stageArea.h > stageArea.w * 0.85 || orientPref !== 'auto');

  const urgent = phase === 'playing' && timeLeft <= 30 && timeLeft > 0;
  const best = profile.expeditionBest;

  return (
    <div className={'screen expedition-screen' + (phase === 'playing' ? ' is-playing' : '')}>
      <div className="topbar">
        <button type="button" className="btn sm" onClick={onBack}>
          ← {lang === 'en' ? 'Back' : '返回'}
        </button>
        <div className="exp-head-title">
          <div className="eyebrow">RED ROOM EXPEDITION</div>
          <h2>{lang === 'en' ? 'Four-Night Gauntlet' : '红房间四夜远征'}</h2>
        </div>
        {phase === 'playing' ? (
          <div className="row" style={{ margin: 0, gap: 6 }}>
            <button
              type="button"
              className="btn sm"
              onClick={() => setPaused((p) => !p)}
            >
              {paused ? (lang === 'en' ? 'Resume' : '继续') : (lang === 'en' ? 'Pause' : '暂停')}
            </button>
            <button
              type="button"
              className="btn sm"
              onClick={() => {
                setPaused(true);
                setShowSet(true);
              }}
            >
              {lang === 'en' ? 'Settings' : '设置'}
            </button>
          </div>
        ) : (
          <div className="stat">
            {lang === 'en' ? 'BEST' : '最佳'}{' '}
            <b>
              {best?.wins
                ? lang === 'en'
                  ? `${best.wins} Wins`
                  : `${best.wins} 通关`
                : lang === 'en'
                  ? `Night ${best?.bestNight ?? 0}`
                  : `第 ${best?.bestNight ?? 0} 夜`}
            </b>
          </div>
        )}
      </div>

      {phase === 'intro' && (
        <div className="exp-card-panel">
          <div className="eyebrow">{lang === 'en' ? 'ROGUELIKE RUN · 4 NIGHTS' : '肉鸽连战模式 · 共 4 夜'}</div>
          <h3>{lang === 'en' ? 'Survive Four Nights Behind the Curtain' : '穿越四重红幕之夜'}</h3>
          <p className="exp-lead">
            {lang === 'en'
              ? 'Clear four escalating Lynchian boards in a single run. After each night, draft 1 of 3 iconic relics to shape your build and earn bonus Dream Tickets.'
              : '连续闯过四夜逐步升级的林奇棋盘（常规 → 重力腐化 → 红幕菱形 → 黑屋停电换位）。每通过一夜，从随机 3 件林奇遗物中三选一强化你的构筑，通关可获得高额梦境票并解锁隐藏磁带。'}
          </p>
          <div className="exp-night-preview">
            {nights.map((n) => (
              <div key={n.night} className="exp-night-pill">
                <b>{lang === 'en' ? n.titleEn : n.titleZh}</b>
                <span>{lang === 'en' ? n.subtitleEn : n.subtitleZh}</span>
              </div>
            ))}
          </div>
          <div className="exp-actions">
            <button
              type="button"
              className="btn"
              disabled={loadingNight}
              onClick={() => {
                audio.uiClick();
                setRunSeed(((Date.now() ^ Math.floor(Math.random() * 0xfffff)) & 0x7fffffff) || 43025);
              }}
            >
              {lang === 'en' ? '↻ Reroll Route' : '↻ 重掷夜幕路线'}
            </button>
            <button type="button" className="btn primary" disabled={loadingNight} onClick={beginExpedition}>
              {loadingNight
                ? lang === 'en'
                  ? 'Preparing Portraits…'
                  : '正在预加载卡面…'
                : lang === 'en'
                  ? 'Enter Night I →'
                  : '踏入第一夜 →'}
            </button>
          </div>
        </div>
      )}

      {phase === 'playing' && (
        <div className="exp-play-wrap">
          <div className="exp-hud">
            <div className="exp-hud-item">
              <span>{lang === 'en' ? night.titleEn : night.titleZh}</span>
              <b>{night.night} / 4</b>
            </div>
            <div
              key={timeMilestone !== null ? `ms-${timeMilestoneKey}` : 'ms-idle'}
              className={
                'exp-hud-item' +
                (urgent ? ' timer-urgent' : '') +
                (timeMilestone !== null ? ` timer-milestone-flash ms-${timeMilestone}` : '')
              }
            >
              <span>{lang === 'en' ? 'TIME' : '倒计时'}</span>
              <b>{fmtTime(timeLeft)}</b>
            </div>
            <div className="exp-hud-item">
              <span>{lang === 'en' ? 'SCORE' : '总分'}</span>
              <b>{totalScore}</b>
            </div>
            <div className="exp-hud-item">
              <span>{lang === 'en' ? 'COMBO' : '连击'}</span>
              <b>×{combo}</b>
            </div>
          </div>

          {(talismans.length > 0 || activeSynergies.length > 0) && (
            <div className="exp-relic-strip">
              {activeSynergies.map((syn) => (
                <span
                  key={syn.id}
                  className="exp-relic-chip is-synergy"
                  title={lang === 'en' ? syn.effectEn : syn.effectZh}
                >
                  ✦ {lang === 'en' ? syn.titleEn : syn.titleZh}
                </span>
              ))}
              {talismans.map((id) => {
                const tl = TALISMAN_MAP[id];
                return (
                  <span key={id} className="exp-relic-chip" title={lang === 'en' ? tl.effectEn : tl.effectZh}>
                    {tl.mark} {lang === 'en' ? tl.titleEn : tl.titleZh}
                  </span>
                );
              })}
            </div>
          )}

          <div ref={stageRef} className={'exp-stage' + (!profile.settings.auto ? ' is-manual-size' : '')}>
            {notice && <div className="exp-notice" role="status">{notice}</div>}
            <div
              className={'exp-board' + (dark ? ' is-dark' : '')}
              style={{
                width: boardGeo.W,
                height: boardGeo.H,
                padding: `${boardGeo.padY}px ${boardGeo.padX}px`,
                gap: boardGeo.gap,
                gridTemplateColumns: `repeat(${boardGeo.vCols}, ${boardGeo.w}px)`,
                gridTemplateRows: `repeat(${boardGeo.vRows}, ${boardGeo.h}px)`,
              }}
            >
              {Array.from({ length: boardGeo.vRows }, (_, vr) =>
                Array.from({ length: boardGeo.vCols }, (_, vc) => {
                  const r = boardGeo.transposed ? vc : vr;
                  const c = boardGeo.transposed ? vr : vc;
                  const cell = grid[r]?.[c] ?? null;
                  const key = `${r},${c}`;
                  if (!cell) return <div key={key} className="exp-cell is-empty" />;
                  if (cell.wall) return <div key={key} className="exp-cell is-wall" />;
                  const vis = !cell.veil;
                  const isSel = sel !== null && sel[0] === r && sel[1] === c;
                  const isHint = hintPair?.some(([hr, hc]) => hr === r && hc === c) ?? false;
                  const isCorrupt = corruptKey === key;
                  const ch = CHAR_MAP[cell.t];
                  return (
                    <button
                      key={key}
                      type="button"
                      className={
                        'tile exp-tile' +
                        (isSel ? ' sel' : '') +
                        (isHint ? ' hint' : '') +
                        (!vis ? ' veiled' : '') +
                        (isCorrupt ? ' corrupt' : '')
                      }
                      style={{ ['--c' as string]: ch ? UNI[ch.u].color : '#c8283a' }}
                      data-tile-x={Math.round(boardGeo.padX + vc * boardGeo.pw)}
                      data-tile-y={Math.round(boardGeo.padY + vr * boardGeo.ph)}
                      onClick={() => handleTileClick(r, c)}
                      onMouseEnter={() => vis && setHoverId(cell.t)}
                      onMouseLeave={() => setHoverId((cur) => (cur === cell.t ? null : cur))}
                      aria-label={vis && ch ? (lang === 'en' ? ch.en : ch.zh) : 'Hidden'}
                    >
                      {vis ? <Portrait id={cell.t} className="art" /> : <span className="veil-mark">?</span>}
                      {isCorrupt && <span className="exp-corrupt-badge">⏳ {Math.ceil(corruptLeft)}s</span>}
                    </button>
                  );
                }),
              )}
              {polylinePoints && (
                <svg
                  className="exp-path-svg"
                  viewBox={`0 0 ${boardMetrics.w} ${boardMetrics.h}`}
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <polyline
                    points={polylinePoints}
                    fill="none"
                    stroke="rgba(255, 224, 176, 0.55)"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <polyline
                    points={polylinePoints}
                    fill="none"
                    stroke="var(--vermilion)"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {projectedPts.length >= 2 && (
                    <>
                      <circle cx={projectedPts[0].x} cy={projectedPts[0].y} r="5" fill="#fff" stroke="var(--vermilion)" strokeWidth="2.5" />
                      <circle
                        cx={projectedPts[projectedPts.length - 1].x}
                        cy={projectedPts[projectedPts.length - 1].y}
                        r="5"
                        fill="#fff"
                        stroke="var(--vermilion)"
                        strokeWidth="2.5"
                      />
                    </>
                  )}
                </svg>
              )}
            </div>
          </div>

          <div className="exp-caption" aria-live="polite">
            {activeChar ? (
              <>
                <b>{lang === 'en' ? activeChar.en : activeChar.zh}</b>
                <span> · {lang === 'en' ? UNI[activeChar.u].en : UNI[activeChar.u].zh}</span>
              </>
            ) : (
              <span>
                {lang === 'en'
                  ? 'Shortcuts: Esc Pause · H Hint · R Shuffle · C Coffee'
                  : '快捷键：Esc 暂停 · H 提示 · R 洗牌 · C 黑咖啡'}
              </span>
            )}
          </div>

          <div className="exp-tools">
            <button type="button" className="btn sm" disabled={hints <= 0 || paused} onClick={useHint}>
              {lang === 'en' ? 'Hint' : '提示'} ({hints})
            </button>
            <button type="button" className="btn sm" disabled={shuffles <= 0 || paused} onClick={useShuffle}>
              {lang === 'en' ? 'Shuffle' : '洗牌'} ({shuffles})
            </button>
            <button type="button" className="btn sm" disabled={coffee <= 0 || paused} onClick={useCoffee}>
              {lang === 'en' ? 'Coffee' : '黑咖啡'} ({coffee})
            </button>
            {canToggleOrient && (
              <button
                type="button"
                className="btn sm"
                onClick={() => setOrientPref(boardGeo.transposed ? 'landscape' : 'portrait')}
              >
                ⇄ {boardGeo.transposed ? (lang === 'en' ? 'Landscape' : '横屏') : (lang === 'en' ? 'Portrait' : '竖屏')}
              </button>
            )}
            <button type="button" className="btn sm" onClick={() => finishRun(false, nightIdx, totalScore, talismans)}>
              {lang === 'en' ? 'Retreat' : '撤离结算'}
            </button>
          </div>
        </div>
      )}

      {phase === 'playing' && companionId && CHAR_MAP[companionId] && (
        <div className={`companion-pet mood-${petMood}${petCollapsed ? ' collapsed' : ''}`} aria-live="polite">
          {!petCollapsed && petBubble && (
            <div className={`companion-bubble mood-${petMood}`}>{petBubble}</div>
          )}
          <div className="companion-pet-body">
            <button
              type="button"
              className="companion-pet-avatar"
              title={`${lang === 'en' ? CHAR_MAP[companionId].en : CHAR_MAP[companionId].zh}${companionPerk ? ` · ${lang === 'en' ? companionPerk.titleEn : companionPerk.titleZh}` : ''}`}
              aria-label={
                lang === 'en'
                  ? `Companion ${CHAR_MAP[companionId].en}`
                  : `同行者 ${CHAR_MAP[companionId].zh}，点击互动`
              }
              onClick={() => {
                audio.uiClick();
                if (petCollapsed) setPetCollapsed(false);
                const ch = CHAR_MAP[companionId];
                const rawLine = charLine(ch, lang);
                const shortLine = rawLine.length > 52 ? rawLine.slice(0, 50) + '…' : rawLine;
                const lines =
                  lang === 'en'
                    ? [
                        shortLine,
                        `Night ${night.night} of 4 — stay sharp behind the curtain.`,
                        'Purify ⏳ tiles first for bonus score and extra seconds!',
                      ]
                    : [
                        shortLine,
                        `第 ${night.night} / 4 夜，稳住呼吸继续推进。`,
                        '优先清理带 ⏳ 的红幕腐化牌，能拿高分与回时！',
                      ];
                petSay(lines[Math.floor(Math.random() * lines.length)], 'happy', 2800);
              }}
            >
              <Portrait id={companionId} className="art" />
              <span className="companion-pet-tag">
                {lang === 'en' ? CHAR_MAP[companionId].en : CHAR_MAP[companionId].zh}
              </span>
            </button>
            <button
              type="button"
              className="companion-pet-toggle"
              aria-label={petCollapsed ? (lang === 'en' ? 'Expand companion' : '展开同行者') : (lang === 'en' ? 'Collapse companion' : '收起同行者')}
              onClick={() => {
                audio.uiClick();
                setPetCollapsed((c) => !c);
              }}
            >
              {petCollapsed ? '✦' : '−'}
            </button>
          </div>
        </div>
      )}

      {phase === 'draft' && (
        <div className="exp-card-panel">
          <div className="eyebrow">
            {lang === 'en' ? `NIGHT ${nightIdx + 1} CLEARED · RELIC DRAFT` : `第 ${nightIdx + 1} 夜已通过 · 遗物三选一`}
          </div>
          <h3>{lang === 'en' ? 'Choose One Relic for the Next Night' : '选择一件林奇遗物带入下一夜'}</h3>
          <div className="exp-draft-grid">
            {draftChoices.map((tl) => {
              const syn = wouldActivateSynergy(talismans, tl.id);
              return (
                <button
                  key={tl.id}
                  type="button"
                  className={'exp-draft-card' + (syn ? ' is-synergy-match' : '')}
                  disabled={loadingNight}
                  onClick={() => pickTalisman(tl.id)}
                >
                  {syn && (
                    <span className="exp-synergy-badge">
                      ✦ {lang === 'en' ? `Completes ${syn.titleEn}` : `激活羁绊：${syn.titleZh}`}
                    </span>
                  )}
                  <div className="exp-draft-mark">{tl.mark}</div>
                  <b>{lang === 'en' ? tl.titleEn : tl.titleZh}</b>
                  <p className="exp-draft-effect">{lang === 'en' ? tl.effectEn : tl.effectZh}</p>
                  {syn && (
                    <span className="exp-synergy-note">
                      {lang === 'en' ? syn.effectEn : syn.effectZh}
                    </span>
                  )}
                  <span className="exp-draft-flavor">{lang === 'en' ? tl.flavorEn : tl.flavorZh}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {phase === 'event' && curEvent && (
        <div className="exp-card-panel exp-event-panel">
          <div className="eyebrow">
            {lang === 'en' ? `INTERMISSION · BEFORE NIGHT ${nightIdx + 2}` : `夜幕间隙抉择 · 第 ${nightIdx + 2} 夜前`}
          </div>
          <div className="exp-event-mark" aria-hidden="true">{curEvent.mark}</div>
          <h3>{lang === 'en' ? curEvent.titleEn : curEvent.titleZh}</h3>
          <p className="exp-lead">{lang === 'en' ? curEvent.promptEn : curEvent.promptZh}</p>
          <div className="exp-event-choices">
            {curEvent.choices.map((ch) => (
              <button
                key={ch.id}
                type="button"
                className={'exp-event-choice' + (ch.risk ? ' is-risk' : '')}
                disabled={loadingNight}
                onClick={() => pickEventChoice(ch)}
              >
                <b>{lang === 'en' ? ch.labelEn : ch.labelZh}</b>
                <span>{lang === 'en' ? ch.outcomeEn : ch.outcomeZh}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {(phase === 'victory' || phase === 'defeat') && (
        <div className="exp-card-panel">
          <div className="eyebrow">
            {phase === 'victory'
              ? lang === 'en'
                ? 'EXPEDITION COMPLETE'
                : '四夜远征生还'
              : lang === 'en'
                ? 'LOST IN THE LODGE'
                : '迷失于红幕'}
          </div>
          <h3>
            {phase === 'victory'
              ? lang === 'en'
                ? 'You Walked Out of the Black Lodge!'
                : '你带着全部遗物走出了黑屋！'
              : lang === 'en'
                ? `Stopped at Night ${nightIdx + 1} / 4`
                : `止步于第 ${nightIdx + 1} / 4 夜`}
          </h3>
          <div className="exp-summary-stats">
            <div>
              <span>{lang === 'en' ? 'Total Score' : '最终总分'}</span>
              <b>{totalScore}</b>
            </div>
            <div>
              <span>{lang === 'en' ? 'Nights Cleared' : '通过夜数'}</span>
              <b>{nightsCleared} / 4</b>
            </div>
            <div>
              <span>{lang === 'en' ? 'Max Combo' : '最高连击'}</span>
              <b>×{maxCombo}</b>
            </div>
            <div>
              <span>{lang === 'en' ? 'Dream Tickets' : '梦境票奖励'}</span>
              <b>{TICKET_SYMBOL} +{earnedTickets}</b>
            </div>
          </div>
          <div className="exp-actions">
            <button type="button" className="btn" onClick={onBack}>
              {lang === 'en' ? 'Back to Title' : '返回首页'}
            </button>
            <button type="button" className="btn" onClick={() => setSharing(true)}>
              {lang === 'en' ? 'Share Run' : '分享战绩'}
            </button>
            <button type="button" className="btn primary" onClick={beginExpedition}>
              {lang === 'en' ? 'Run Again' : '再来一轮远征'}
            </button>
          </div>
        </div>
      )}

      {phase === 'playing' && paused && !showSet && (
        <div className="overlay">
          <div className="panel">
            <div className="eyebrow">PAUSED</div>
            <h2>{lang === 'en' ? 'Expedition Paused' : '远征已暂停'}</h2>
            <p>{lang === 'en' ? 'The timer and Red Room hazards are frozen while paused.' : '计时器、停电与红幕腐化均已冻结。'}</p>
            <div className="row">
              <button type="button" className="btn" onClick={() => setShowSet(true)}>
                {lang === 'en' ? 'Settings' : '打开设置'}
              </button>
              <button type="button" className="btn primary" onClick={() => setPaused(false)}>
                {lang === 'en' ? 'Resume' : '继续远征'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showSet && (
        <div className="overlay">
          <div className="panel">
            <button
              type="button"
              className="close"
              onClick={() => {
                setShowSet(false);
                setPaused(false);
              }}
              aria-label={lang === 'en' ? 'Close' : '关闭'}
            >
              ✕
            </button>
            <div className="eyebrow">SETTINGS</div>
            <h2>{lang === 'en' ? 'Settings' : '设置'}</h2>
            <SettingsPanel profile={profile} onProfile={onProfile} />
            <div className="row">
              <button
                type="button"
                className="btn primary sm"
                onClick={() => {
                  setShowSet(false);
                  setPaused(false);
                }}
              >
                {lang === 'en' ? 'Done & Resume' : '完成并继续'}
              </button>
            </div>
          </div>
        </div>
      )}

      {sharing && (
        <ShareCard
          lang={lang}
          info={{
            kind: 'link',
            title: lang === 'en' ? 'Red Room Expedition' : '红房间四夜远征',
            subtitle:
              phase === 'victory'
                ? lang === 'en'
                  ? 'ALL 4 NIGHTS CLEARED'
                  : '四夜远征生还'
                : lang === 'en'
                  ? `NIGHT ${nightIdx + 1} / 4`
                  : `止步第 ${nightIdx + 1} / 4 夜`,
            score: totalScore,
            stars: phase === 'victory' ? 3 : nightsCleared >= 2 ? 2 : nightsCleared >= 1 ? 1 : 0,
            lines: [
              `${lang === 'en' ? 'Nights Cleared' : '通过夜数'}：${nightsCleared} / 4`,
              `${lang === 'en' ? 'Max Combo' : '最高连击'}：×${maxCombo} · ${lang === 'en' ? 'Relics' : '遗物'} ${talismans.length}`,
            ],
            date: dateKey(),
          }}
          onClose={() => setSharing(false)}
        />
      )}
    </div>
  );
}
