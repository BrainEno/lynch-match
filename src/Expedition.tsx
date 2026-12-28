import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Portrait } from './art/Sprite';
import { audio } from './audio';
import { dateKey } from './daily';
import { CHAR_MAP, UNI } from './data/characters';
import { TICKET_SYMBOL } from './data/economy';
import {
  aggregateTalismans,
  calcExpeditionTickets,
  draftTalismans,
  EXPEDITION_NIGHTS,
  TALISMAN_MAP,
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
import { addCredits, addRecent, recordExpeditionResult, type Save } from './storage';

type Phase = 'intro' | 'playing' | 'draft' | 'victory' | 'defeat';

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

  const warned30Ref = useRef(false);
  const lastTickSecRef = useRef(11);
  const lastMatchAtRef = useRef(0);
  const boardRef = useRef<HTMLDivElement | null>(null);
  const [boardPx, setBoardPx] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

  const night = EXPEDITION_NIGHTS[nightIdx] ?? EXPEDITION_NIGHTS[0];
  const mods = useMemo(() => aggregateTalismans(talismans), [talismans]);

  useEffect(() => {
    const el = boardRef.current;
    if (!el) return;
    const sync = () => {
      const r = el.getBoundingClientRect();
      setBoardPx({ w: r.width, h: r.height });
    };
    sync();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(sync) : null;
    ro?.observe(el);
    window.addEventListener('resize', sync);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', sync);
    };
  }, [phase, nightIdx, grid.length]);

  const showToast = useCallback((msg: string) => {
    setNotice(msg);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(''), 2600);
    return () => clearTimeout(id);
  }, [notice]);

  const startNight = useCallback((idx: number, owned: TalismanId[]) => {
    const n = EXPEDITION_NIGHTS[idx];
    const m = aggregateTalismans(owned);
    const b = buildGrid(n.level);
    const pairs = countTiles(b) / 2;
    const totalT = Math.round(pairs * n.level.spp) + m.extraTime;
    setNightIdx(idx);
    setGrid(b);
    setSel(null);
    setHintPair(null);
    setPath(null);
    setTimeLeft(totalT);
    setMaxTime(totalT);
    setCombo(0);
    setHints(n.level.hints + m.extraHints);
    setShuffles(n.level.shuffles + m.extraShuffles);
    setCoffee(n.level.coffee + m.extraCoffee);
    setFrozenUntil(0);
    setDark(false);
    setCorruptKey(null);
    setCorruptLeft(0);
    setShieldLeft(m.mistakeShield);
    warned30Ref.current = false;
    lastTickSecRef.current = 11;
    lastMatchAtRef.current = Date.now();
    setPhase('playing');
  }, []);

  const beginExpedition = () => {
    const seed = (Date.now() & 0x7fffffff) || 43025;
    setRunSeed(seed);
    setTalismans([]);
    setTotalScore(0);
    setMaxCombo(0);
    setNightsCleared(0);
    setEarnedTickets(0);
    startNight(0, []);
  };

  const finishRun = useCallback(
    (won: boolean, cleared: number, finalScore: number, owned: TalismanId[]) => {
      const m = aggregateTalismans(owned);
      const tickets = calcExpeditionTickets(cleared, finalScore, m);
      setEarnedTickets(tickets);
      setNightsCleared(cleared);
      setPhase(won ? 'victory' : 'defeat');
      if (won) audio.win();
      else audio.lose();

      const today = dateKey();
      onProfile((p) => {
        let next = addCredits(p, tickets);
        next = recordExpeditionResult(next, {
          nightReached: Math.max(cleared, won ? 4 : nightIdx + 1),
          won,
          score: finalScore,
        });
        next = addRecent(next, {
          kind: 'expedition',
          title: lang === 'en' ? 'Red Room Expedition' : '红房间四夜远征',
          sub: won
            ? lang === 'en'
              ? 'All 4 Nights Cleared'
              : '全四夜生还'
            : lang === 'en'
              ? `Reached Night ${nightIdx + 1}/4`
              : `止步第 ${nightIdx + 1} / 4 夜`,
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
    [lang, nightIdx, onProfile],
  );

  // 主计时器：倒计时 + 30s 语音提醒 + 最后 10 秒滴答 + 停电 + 换位 + 腐化
  useEffect(() => {
    if (phase !== 'playing') return;
    let tickCount = 0;
    const id = window.setInterval(() => {
      const now = Date.now();
      const frozen = now < frozenUntil;
      tickCount += 1;

      if (!frozen) {
        setTimeLeft((prev) => {
          const next = Math.max(0, prev - 0.25);
          if (next > 0 && next <= 30 && !warned30Ref.current) {
            warned30Ref.current = true;
            audio.lowTimeVoice(lang === 'en' ? 'Thirty seconds remaining' : '还剩三十秒', lang);
          }
          const sec = Math.ceil(next);
          if (sec >= 1 && sec <= 10 && sec < lastTickSecRef.current) {
            lastTickSecRef.current = sec;
            audio.countdownTick(sec);
          }
          if (next <= 0) {
            finishRun(false, nightIdx, totalScore, talismans);
          }
          return next;
        });
      }

      if (night.level.blackout > 0 && tickCount % 4 === 0 && !frozen) {
        const idleSec = (now - lastMatchAtRef.current) / 1000;
        if (!dark && idleSec >= 10) {
          setDark(true);
          audio.warn();
          showToast(lang === 'en' ? 'Power failure! Match any pair to restore light.' : '停电了！连出任意一对即可恢复照明');
        }
      }

      if (night.level.drift > 0 && tickCount % (night.level.drift * 4) === 0 && !frozen) {
        setGrid((g) => driftTwoTiles(g));
        setSel(null);
      }

      if ((night.level.corrupt ?? 0) > 0 && !frozen) {
        setCorruptLeft((cl) => {
          if (cl > 0) {
            const nxt = cl - 0.25;
            if (nxt <= 0) {
              setCorruptKey(null);
              setTimeLeft((t) => Math.max(1, t - 4));
              audio.warn();
              showToast(lang === 'en' ? 'Corruption drained −4s!' : '红幕腐化超时 −4 秒');
              return 0;
            }
            return nxt;
          }
          return 0;
        });
      }
    }, 250);
    return () => clearInterval(id);
  }, [phase, frozenUntil, night, dark, nightIdx, totalScore, talismans, lang, finishRun, showToast]);

  // 定期生成红幕腐化目标
  useEffect(() => {
    if (phase !== 'playing' || !(night.level.corrupt ?? 0)) return;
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
        setCorruptKey(pick);
        setCorruptLeft(10 + mods.corruptWindowBonus);
      }
    }, waitMs);
    return () => clearTimeout(id);
  }, [phase, night, corruptKey, grid, mods.corruptWindowBonus]);

  const handleTileClick = (r: number, c: number) => {
    if (phase !== 'playing') return;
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

    // 匹配成功！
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
      setCorruptLeft(0);
    }

    const basePts = 120 + nextCombo * 25 + mods.matchBonusScore + (purified ? 250 + mods.purifyBonusScore : 0);
    const gained = Math.round(basePts * mods.scoreMult);
    const nextScore = totalScore + gained;
    setTotalScore(nextScore);

    let bonusTime = 0;
    if (purified) bonusTime += 3 + mods.purifyBonusTime;
    if (nextCombo >= 3 && mods.comboTimeBonus > 0) bonusTime += mods.comboTimeBonus;
    if (bonusTime > 0) {
      setTimeLeft((t) => Math.min(maxTime + 30, t + bonusTime));
      if (purified) {
        showToast(
          lang === 'en'
            ? `Purified! +${250 + mods.purifyBonusScore} pts & +${3 + mods.purifyBonusTime}s`
            : `净化红幕腐化！+${250 + mods.purifyBonusScore} 分 · +${3 + mods.purifyBonusTime} 秒`,
        );
      }
    }

    audio.match(nextCombo);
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

    window.setTimeout(() => {
      setPath(null);
      const left = countTiles(afterG);
      if (left === 0) {
        const nextCleared = nightIdx + 1;
        setNightsCleared(nextCleared);
        const clearScore = nextScore + Math.round(timeLeft * 20);
        setTotalScore(clearScore);
        if (nextCleared >= EXPEDITION_NIGHTS.length) {
          finishRun(true, 4, clearScore, talismans);
        } else {
          audio.lucid();
          const choices = draftTalismans(talismans, runSeed + nextCleared * 7919, 3);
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
    if (phase !== 'playing' || hints <= 0) return;
    const mv = findMove(grid);
    if (!mv) return;
    setHints((h) => h - 1);
    setHintPair([mv.a, mv.b]);
    audio.hint();
  };

  const useShuffle = () => {
    if (phase !== 'playing' || shuffles <= 0) return;
    setShuffles((s) => s - 1);
    setGrid((g) => shuffleGrid(g, night.level.gravity));
    setSel(null);
    setHintPair(null);
    audio.shuffle();
  };

  const useCoffee = () => {
    if (phase !== 'playing' || coffee <= 0) return;
    setCoffee((c) => c - 1);
    setFrozenUntil(Date.now() + 10000);
    audio.coffee();
    showToast(lang === 'en' ? 'Hot black coffee! Timer frozen for 10s.' : '黑咖啡生效：冻结倒计时 10 秒');
  };

  const pickTalisman = (id: TalismanId) => {
    const nextOwned = [...talismans, id];
    setTalismans(nextOwned);
    audio.coffee();
    startNight(nightIdx + 1, nextOwned);
  };

  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;

  const polylinePoints = useMemo(() => {
    if (!path || !rows || !cols || !boardPx.w || !boardPx.h) return '';
    const cw = boardPx.w / cols;
    const ch = boardPx.h / rows;
    return path.map(([pr, pc]) => `${(pc + 0.5) * cw},${(pr + 0.5) * ch}`).join(' ');
  }, [path, rows, cols, boardPx]);

  const urgent = phase === 'playing' && timeLeft <= 30 && timeLeft > 0;
  const best = profile.expeditionBest;

  return (
    <div className="screen expedition-screen">
      <div className="topbar">
        <button type="button" className="btn sm" onClick={onBack}>
          ← {lang === 'en' ? 'Back' : '返回'}
        </button>
        <div className="exp-head-title">
          <div className="eyebrow">RED ROOM EXPEDITION</div>
          <h2>{lang === 'en' ? 'Four-Night Gauntlet' : '红房间四夜远征'}</h2>
        </div>
        <div className="stat">
          {lang === 'en' ? 'BEST' : '最佳'} <b>{best?.wins ? `${best.wins} 通关` : `第 ${best?.bestNight ?? 0} 夜`}</b>
        </div>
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
            {EXPEDITION_NIGHTS.map((n) => (
              <div key={n.night} className="exp-night-pill">
                <b>{lang === 'en' ? n.titleEn : n.titleZh}</b>
                <span>{lang === 'en' ? n.subtitleEn : n.subtitleZh}</span>
              </div>
            ))}
          </div>
          <div className="exp-actions">
            <button type="button" className="btn primary" onClick={beginExpedition}>
              {lang === 'en' ? 'Enter Night I →' : '踏入第一夜 →'}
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
            <div className={'exp-hud-item' + (urgent ? ' timer-urgent' : '')}>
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

          {talismans.length > 0 && (
            <div className="exp-relic-strip">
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

          {notice && <div className="exp-notice" role="status">{notice}</div>}

          <div
            ref={boardRef}
            className={'exp-board' + (dark ? ' is-dark' : '')}
            style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
          >
            {grid.map((row, r) =>
              row.map((cell, c) => {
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
                    onClick={() => handleTileClick(r, c)}
                    aria-label={vis && ch ? (lang === 'en' ? ch.en : ch.zh) : 'Hidden'}
                  >
                    {vis ? <Portrait id={cell.t} className="art" /> : <span className="veil-mark">?</span>}
                    {isCorrupt && <span className="exp-corrupt-badge">{Math.ceil(corruptLeft)}s</span>}
                  </button>
                );
              }),
            )}
            {polylinePoints && (
              <svg className="exp-path-svg" viewBox={`0 0 ${boardPx.w} ${boardPx.h}`} aria-hidden="true">
                <polyline points={polylinePoints} fill="none" stroke="var(--vermilion)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </div>

          <div className="exp-tools">
            <button type="button" className="btn sm" disabled={hints <= 0} onClick={useHint}>
              {lang === 'en' ? 'Hint' : '提示'} ({hints})
            </button>
            <button type="button" className="btn sm" disabled={shuffles <= 0} onClick={useShuffle}>
              {lang === 'en' ? 'Shuffle' : '洗牌'} ({shuffles})
            </button>
            <button type="button" className="btn sm" disabled={coffee <= 0} onClick={useCoffee}>
              {lang === 'en' ? 'Coffee' : '黑咖啡'} ({coffee})
            </button>
            <button type="button" className="btn sm" onClick={() => finishRun(false, nightIdx, totalScore, talismans)}>
              {lang === 'en' ? 'Retreat' : '撤离结算'}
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
            {draftChoices.map((tl) => (
              <button
                key={tl.id}
                type="button"
                className="exp-draft-card"
                onClick={() => pickTalisman(tl.id)}
              >
                <div className="exp-draft-mark">{tl.mark}</div>
                <b>{lang === 'en' ? tl.titleEn : tl.titleZh}</b>
                <p className="exp-draft-effect">{lang === 'en' ? tl.effectEn : tl.effectZh}</p>
                <span className="exp-draft-flavor">{lang === 'en' ? tl.flavorEn : tl.flavorZh}</span>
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
            <button type="button" className="btn primary" onClick={beginExpedition}>
              {lang === 'en' ? 'Run Again' : '再来一轮远征'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
