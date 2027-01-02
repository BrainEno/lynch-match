import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { LEVELS, type Level } from './levels';
import { CHAR_MAP, CHARACTERS, UNI } from './data/characters';
import { CharacterDossierModal } from './components/CharacterDossierModal';
import { Portrait } from './art/Sprite';
import { preloadBoardGrid, preloadCharacterIds, preloadWithTimeout } from './art/preload';
import { SpriteCameo } from './art/SpriteCameo';
import { SPRITE_MAP, hasSprite } from './data/sprites';
import { getCompanionPerk, type CompanionPerk } from './data/companions';
import { getSkinsForChar } from './data/skins';
import {
  TICKET_SYMBOL,
  calcLinkReward,
  isSpriteUnlocked,
  nextRedeemTarget,
} from './data/economy';
import { audio, type AudioMood } from './audio';
import { isTvMode } from './tvMode';
import { CHARACTER_QUOTES } from './data/quotes';
import { emptyResonance, stepResonance, type ResonanceState } from './resonance';
import { getLang, t } from './i18n';
import {
  BANK_CAP,
  COMBO_CAP,
  EMPTY_BANK,
  applyGravity,
  countTiles,
  diagnoseBlockedLink,
  findHint,
  findMove,
  findOnboardingPair,
  findPath,
  guestUniverses,
  reveal,
  shuffleGrid,
  syncIds,
  timeRefund,
  type Bank,
  type Grid,
  type Pt,
  type Run,
  type Tile,
} from './game';
import {
  CAUSAL_TIME_BONUS,
  HESITATION_DARK_MS,
  HESITATION_TIME_DRAIN,
  HESITATION_TRIGGER_SEC,
  HESITATION_WARN_SEC,
  LUCID_CHARGE_TARGET,
  LUCID_DURATION_SEC,
  availablePacts,
  calcMistakePenalty,
  canBreakSeal,
  computeCausalUnlocked,
  createStrategicRun,
  effectiveGravity,
  getBossConfig,
  hasAnySealed,
  hasUnsealedMove,
  movePairKeys,
  pactScoreMultiplier,
  pactTicketMultiplier,
  pairKey,
  previewTileImpact,
  reinforcementPlan,
  shatterAllSeals,
  spawnReinforcementWave,
  type PactId,
} from './strategy';
import { writeRun, type Save } from './storage';
import { applyResult, dailyAttemptedOn, dailyDoneOn, markDailyAttempted } from './progress';
import { addCredits, addRecent } from './storage';
import { ShareCard } from './ShareCard';
import { dailyResultShareText } from './dailyShare';
import { dateKey } from './daily';
import { SettingsPanel } from './SettingsPanel';
import {
  FIT_MAX,
  FIT_MIN_MOUSE,
  FIT_MIN_TOUCH,
  FIT_MIN_TOUCH_WIDE,
  calcPortraitFillGeo,
  calcSizedBoardGeo,
  projectCell,
  projectPathPoint,
  projectedGravityLabel,
  shouldTransposeBoard,
  type BoardOrientationPref,
} from './boardLayout';

interface Props {
  levelId: number;
  resume: Run | null;
  profile: Save;
  onProfile: (f: (p: Save) => Save) => void;
  onExit: () => void;
  onNext: (id: number) => void;
  onRetry: () => void;
  dailyKey?: string;
  dailyGrid?: Grid;
}

type Phase = 'intro' | 'play' | 'pause' | 'won' | 'lost';

const GRAV: Record<string, string> = {
  none: '',
  down: '重力 ↓',
  up: '重力 ↑',
  left: '重力 ←',
  right: '重力 →',
  centerH: '左右合拢',
  centerV: '上下合拢',
};
const GRAV_EN: Record<string, string> = {
  none: '',
  down: 'Gravity ↓',
  up: 'Gravity ↑',
  left: 'Gravity ←',
  right: 'Gravity →',
  centerH: 'Pull H',
  centerV: 'Pull V',
};
const SHAPE: Record<string, string> = {
  diamond: '菱形',
  ring: '回字',
  cross: '十字',
  hourglass: '沙漏',
  holes: '窗洞',
  twin: '双岛',
  stairs: '阶梯',
  frame: '边框',
  wings: '双翼',
  pyramid: '金字塔',
  arch: '拱门',
  spiral: '回旋',
};
const SHAPE_EN: Record<string, string> = {
  diamond: 'Diamond',
  ring: 'Ring',
  cross: 'Cross',
  hourglass: 'Hourglass',
  holes: 'Holes',
  twin: 'Twin',
  stairs: 'Stairs',
  frame: 'Frame',
  wings: 'Wings',
  pyramid: 'Pyramid',
  arch: 'Arch',
  spiral: 'Spiral',
};

export const mechanics = (l: Level, lang: 'zh' | 'en' = 'zh') => {
  const en = lang === 'en';
  const t: string[] = [];
  const g = en ? GRAV_EN[l.gravity] : GRAV[l.gravity];
  const s = en ? SHAPE_EN[l.shape] : SHAPE[l.shape];
  if (g) t.push(g);
  if (s) t.push(s);
  if (l.veil) t.push(en ? 'Red Veil' : '红幕迷雾');
  if (l.walls) t.push(en ? 'Walls' : '立柱');
  if (l.drift) t.push(en ? 'Swap' : '分身换位');
  if (l.blackout) t.push(en ? 'Blackout' : '突然停电');
  if (l.corrupt) t.push(en ? 'Corruption' : '红幕腐化');
  return t;
};

const fmt = (s: number) => {
  const v = Math.max(0, Math.ceil(s));
  return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`;
};

const buzz = (ms: number | number[]) => {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* unsupported */
  }
};

function jag(points: [number, number][]): string {
  const out: string[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[i + 1];
    const len = Math.hypot(x2 - x1, y2 - y1);
    const n = Math.max(2, Math.round(len / 11));
    const nx = -(y2 - y1) / (len || 1);
    const ny = (x2 - x1) / (len || 1);
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const off = k === 0 ? 0 : (Math.random() - 0.5) * 7;
      out.push(`${(x1 + (x2 - x1) * t + nx * off).toFixed(1)},${(y1 + (y2 - y1) * t + ny * off).toFixed(1)}`);
    }
  }
  const last = points[points.length - 1];
  out.push(`${last[0]},${last[1]}`);
  return out.join(' ');
}

function find(grid: Grid, id: number): Pt | null {
  for (let r = 0; r < grid.length; r++)
    for (let c = 0; c < grid[r].length; c++) if (grid[r][c]?.id === id) return [r, c];
  return null;
}

interface TileProps {
  tile: Tile;
  x: number;
  y: number;
  w: number;
  h: number;
  sel: boolean;
  hint: boolean;
  warn: boolean;
  shake: boolean;
  blocked: boolean;
  guideStep?: 1 | 2;
  dejaReveal: boolean;
  dejaShift: boolean;
  masked: boolean;
  fresh: boolean;
  sealReady: boolean;
  silent: boolean;
  corruptSec?: number;
  onPick: (id: number) => void;
  onHover: (t: string | null) => void;
  onFlash: (t: string) => void;
}

const TileView = memo(function TileView({
  tile,
  x,
  y,
  w,
  h,
  sel,
  hint,
  warn,
  shake,
  blocked,
  guideStep,
  dejaReveal,
  dejaShift,
  masked,
  fresh,
  sealReady,
  silent,
  corruptSec,
  onPick,
  onHover,
  onFlash,
}: TileProps) {
  // 位置用 left/top 而不是 transform：悬停/选中时的 scale 会围绕卡片中心缩放，不会把位移也一起放大
  const style = { width: w, height: h, left: x, top: y };
  if (tile.wall) return <div className="wall" style={style} />;
  const cls = [
    'tile',
    sel && 'sel',
    hint && 'hint',
    warn && 'warn',
    shake && 'shake',
    blocked && 'blocked',
    guideStep && 'guide-target',
    tile.veil && 'veil',
    tile.sealed && 'sealed',
    tile.sealed && sealReady && 'seal-ready',
    dejaReveal && 'deja-reveal',
    dejaShift && 'deja-shift',
    masked && 'masked',
    fresh && 'fresh',
    corruptSec !== undefined && 'corrupt',
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <button
      className={cls}
      style={style}
      aria-label={silent || masked ? '红房间角色牌' : CHAR_MAP[tile.t]?.zh}
      onClick={() => onPick(tile.id)}
      onFocus={() => !tile.veil && !masked && !silent && onHover(tile.t)}
      data-tile-id={tile.id}
      data-tile-x={Math.round(x)}
      data-tile-y={Math.round(y)}
      // 鼠标：悬停即显示角色名。触屏/触控笔的 pointerenter 与 pointerleave 会在按下/抬起时各触发一次，
      // 若不过滤 pointerType，手指一抬起名字就消失，所以只处理鼠标的悬停事件。
      onPointerEnter={(e) => e.pointerType === 'mouse' && !tile.veil && !masked && !silent && onHover(tile.t)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && onHover(null)}
      // 触屏：按下一张牌时短暂显示它的角色名（由 Game 负责计时收起）
      onPointerDown={(e) => e.pointerType !== 'mouse' && !tile.veil && !masked && !silent && onFlash(tile.t)}
    >
      {tile.veil ? (
        <div className="veil-face" />
      ) : masked ? (
        <div className="mask-face" aria-hidden="true">
          <span>?</span>
        </div>
      ) : (
        <Portrait id={tile.t} className="art" />
      )}
      {tile.sealed && !tile.veil && (
        <span className="seal-badge" aria-hidden="true">
          {sealReady ? '✦' : '◆'}
        </span>
      )}
      {warn && !tile.veil && corruptSec === undefined && (
        <span className="swap-badge" aria-label="即将换位">
          ⇄
        </span>
      )}
      {corruptSec !== undefined && !tile.veil && (
        <span className="corrupt-badge" aria-label={`红幕腐化剩余 ${Math.ceil(corruptSec)} 秒`}>
          ⏳{Math.ceil(corruptSec)}
        </span>
      )}
      {guideStep && !tile.veil && (
        <span className="guide-badge" aria-hidden="true">
          {guideStep}
        </span>
      )}
    </button>
  );
});

/** 触屏按下角色名的显示时长（毫秒） */
const FLASH_MS = 1800;

interface BoardVfx {
  key: number;
  x: number;
  y: number;
  text: string;
  color: string;
  strong?: boolean;
  sparks?: boolean;
}
interface QuoteWhisper {
  key: number;
  text: string;
  by: string;
  color: string;
}
interface Ghost {
  key: number;
  t: string;
  r: number;
  c: number;
}

export default function Game({ levelId, resume, profile, onProfile, onExit, onNext, onRetry, dailyKey, dailyGrid }: Props) {
  const level = LEVELS[levelId - 1];
  const uni = UNI[level.theme];
  const settings = profile.settings;
  const lang = getLang(settings.lang);
  const en = lang === 'en';
  const tr = t(lang);
  const isDaily = !!dailyKey;
  const isTodayDaily = isDaily && dailyKey === dateKey();
  const dailyLocked = isTodayDaily && dailyAttemptedOn(profile.progress.daily, 'link', dailyKey!);
  const boss = isDaily ? null : getBossConfig(level.id);
  const companionId =
    !isDaily && profile.companion && isSpriteUnlocked(profile.companion, profile.unlockedSprites)
      ? profile.companion
      : null;
  const companionPerk = useMemo(() => getCompanionPerk(companionId), [companionId]);
  const companionPerkRef = useRef<CompanionPerk | null>(companionPerk);
  companionPerkRef.current = companionPerk;
  const companionHintsRef = useRef(0);
  const wavePlan = useMemo(() => reinforcementPlan(level.id, isDaily), [level.id, isDaily]);
  const wavesSpawnedRef = useRef(0);
  const [wavesSpawned, setWavesSpawned] = useState(0);
  const [freshIds, setFreshIds] = useState<number[]>([]);
  const idleAcc = useRef(0);
  const idleWarned = useRef(false);
  const mistakeStreakRef = useRef(0);
  // 红幕腐化：id -> 剩余倒计时（秒）。限时内消除救下奖励 +250 分与 +3s，超时侵蚀 −4s 并断连击
  const [corruptMap, setCorruptMap] = useState<Record<number, number>>({});
  const corruptMapRef = useRef<Record<number, number>>({});
  corruptMapRef.current = corruptMap;
  const corruptAcc = useRef(0);
  const lucidTarget = companionPerk?.lucidTarget ?? LUCID_CHARGE_TARGET;
  const effectiveComboCap = companionPerk?.comboCap ?? COMBO_CAP;

  const applyCompanionToRun = useCallback((base: Run, perk: CompanionPerk | null): Run => {
    if (!perk) return base;
    const noShuffle = (base.pacts ?? []).includes('noShuffle');
    const bonusTime = perk.timeBonusPct ? Math.round(base.totalTime * perk.timeBonusPct) : 0;
    return {
      ...base,
      totalTime: base.totalTime + bonusTime,
      timeLeft: base.timeLeft + bonusTime,
      coffee: base.coffee + (perk.extraCoffee ?? 0),
      shuffles: noShuffle ? base.shuffles : base.shuffles + (perk.extraShuffles ?? 0),
    };
  }, []);

  const [selectedPacts, setSelectedPacts] = useState<PactId[]>(() => resume?.pacts ?? []);
  const [run, setRun] = useState<Run>(() => {
    if (resume) {
      syncIds(resume.grid);
      return resume;
    }
    const r0 = createStrategicRun(level, isDaily ? EMPTY_BANK : (profile.bank ?? EMPTY_BANK), [], dailyGrid, isDaily);
    if (isTvMode()) {
      const tvBonus = Math.max(30, Math.round(r0.totalTime * 0.5));
      return { ...r0, totalTime: r0.totalTime + tvBonus, timeLeft: r0.timeLeft + tvBonus };
    }
    return r0;
  });
  const runRef = useRef(run);
  runRef.current = run;
  const activePacts = run.pacts ?? [];
  const activeGravity = effectiveGravity(level.gravity, activePacts);
  const silentPact = activePacts.includes('silent');
  const [phase, setPhase] = useState<Phase>(resume ? 'pause' : 'intro');
  const profileRef = useRef(profile);
  profileRef.current = profile;

  const [sel, setSel] = useState<number | null>(null);
  const selRef = useRef<number | null>(null);
  selRef.current = sel;
  const [hintIds, setHintIds] = useState<number[]>([]);
  const [warnIds, setWarnIds] = useState<number[]>([]);
  const [shakeIds, setShakeIds] = useState<number[]>([]);
  const [blockedIds, setBlockedIds] = useState<number[]>([]);
  const [blockedBolt, setBlockedBolt] = useState<{ key: number; pts: string } | null>(null);
  const [comboBarKey, setComboBarKey] = useState(0);
  const [maskedIds, setMaskedIds] = useState<number[]>([]);
  const [ghosts, setGhosts] = useState<Ghost[]>([]);
  const [vfx, setVfx] = useState<BoardVfx[]>([]);
  const [boardBump, setBoardBump] = useState(false);
  const [whisper, setWhisper] = useState<QuoteWhisper | null>(null);
  const resonanceRef = useRef<ResonanceState>(emptyResonance());
  const usedWhispersRef = useRef<Set<string>>(new Set());
  const lastWhisperAtRef = useRef(0);
  const [bolt, setBolt] = useState<{ key: number; pts: string; lucid?: boolean } | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  // 触屏没有悬停：按下一张牌后，角色名显示 FLASH_MS 毫秒再自动收起
  const flashTimer = useRef<number | undefined>(undefined);
  const flashName = useCallback((t: string) => {
    setHover(t);
    window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setHover(null), FLASH_MS);
  }, []);
  useEffect(() => () => window.clearTimeout(flashTimer.current), []);
  const [notice, setNotice] = useState<string | null>(null);
  const [noticeTone, setNoticeTone] = useState<'default' | 'reward' | 'penalty'>('default');
  const [rescueFlash, setRescueFlash] = useState(false);
  const [penaltyFlash, setPenaltyFlash] = useState(false);
  const [timeMilestone, setTimeMilestone] = useState<30 | 10 | 5 | null>(null);
  const [timeMilestoneKey, setTimeMilestoneKey] = useState(0);
  const [petBubble, setPetBubble] = useState<string | null>(null);
  const [petMood, setPetMood] = useState<'idle' | 'happy' | 'alert'>('idle');
  const [petCollapsed, setPetCollapsed] = useState(false);
  const petTimer = useRef<number | undefined>(undefined);
  const [toasts, setToasts] = useState<{ key: number; t: string }[]>([]);
  const [dark, setDark] = useState(false);
  const [flicker, setFlicker] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [startingGame, setStartingGame] = useState(false);
  const [loadProgress, setLoadProgress] = useState<{ loaded: number; total: number } | null>(null);
  const [result, setResult] = useState<{
    stars: number;
    bonus: number;
    score: number;
    found: string[];
    carry: Bank;
    combo: number;
    timeLeft: number;
    mistakes: number;
    creditsEarned: number;
    cameoId: string | null;
    pactMult: number;
    maxCausal: number;
  } | null>(null);
  const [sharing, setSharing] = useState(false);
  const [inspectChar, setInspectChar] = useState<string | null>(null);
  const warned30 = useRef(false);
  const warned10 = useRef(false);
  const warned5 = useRef(false);
  const petSay = useCallback((msg: string, mood: 'idle' | 'happy' | 'alert' = 'idle', ms = 2600) => {
    setPetBubble(msg);
    setPetMood(mood);
    window.clearTimeout(petTimer.current);
    petTimer.current = window.setTimeout(() => {
      setPetBubble(null);
      setPetMood('idle');
    }, ms);
  }, []);
  useEffect(() => () => window.clearTimeout(petTimer.current), []);
  const guests = useMemo(() => guestUniverses(level, run.grid), [level, run.grid]);
  const carried = run.carried ?? EMPTY_BANK;
  const [area, setArea] = useState({ w: 900, h: 600 });

  // 开局与暂停阶段提前把当前棋盘与本关角色池立绘解码进浏览器缓存，杜绝开局倒计时已走但卡片仍在缓慢加载
  useEffect(() => {
    void preloadBoardGrid(run.grid, profile.equippedSkins, companionId ? [companionId] : undefined);
    const poolIds =
      level.pool === 'all'
        ? []
        : CHARACTERS.filter((c) => (level.pool as string[]).includes(c.u)).map((c) => c.id);
    if (poolIds.length > 0) {
      void preloadCharacterIds(poolIds, profile.equippedSkins);
    }
  }, [run.grid, level.pool, profile.equippedSkins, companionId]);

  const areaRef = useRef<HTMLDivElement>(null);
  const keyN = useRef(1);
  const lastMatch = useRef(0);
  const driftAcc = useRef(0);
  const driftPair = useRef<[number, number] | null>(null);
  const blackAcc = useRef(0);
  const maskAcc = useRef(0);
  const tickN = useRef(0);
  const timeouts = useRef<number[]>([]);
  // 停电的预警闪烁与黑屏超时：必须能在暂停时整体取消，否则暂停后仍会变黑
  const blackTimers = useRef<number[]>([]);
  const clearBlackout = useCallback(() => {
    blackTimers.current.forEach((i) => clearTimeout(i));
    blackTimers.current = [];
  }, []);
  const laterBlack = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    blackTimers.current.push(id);
    return id;
  }, []);
  const later = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timeouts.current.push(id);
    return id;
  }, []);

  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const discard = useRef(false);
  const lostRecorded = useRef(false);

  useEffect(() => {
    const ids = timeouts.current;
    return () => {
      ids.forEach((i) => clearTimeout(i));
      if (isDaily) return;
      const ph = phaseRef.current;
      if (!discard.current && (ph === 'play' || ph === 'pause') && runRef.current.timeLeft > 0 && countTiles(runRef.current.grid) > 0) {
        writeRun(runRef.current);
      }
    };
  }, [isDaily]);

  const tvMode = useMemo(() => isTvMode(), []);

  /* ----- 分设备首帧自适应后锁定尺寸（全平台移除 ResizeObserver，杜绝消除/连击/清醒梦/HUD 变动引起棋盘抖动重绘） ----- */
  useLayoutEffect(() => {
    if (tvMode) {
      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 720;
      setArea({ w: Math.max(640, vw - 24), h: Math.max(360, vh - 160) });
      return;
    }
    const el = areaRef.current;
    if (!el) return;
    let lastVw = window.innerWidth;
    let lastVh = window.innerHeight;
    const measure = () => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (w <= 0 || h <= 0) return;
      setArea((prev) =>
        Math.abs(prev.w - w) < 2 && Math.abs(prev.h - h) < 2 ? prev : { w, h },
      );
    };
    measure();
    let raf = 0;
    const onWinResize = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      // 仅在窗口真实大幅缩放或旋转横竖屏时重新计算，忽略移动端地址栏微调与 HUD 内部变化
      if (Math.abs(vw - lastVw) < 24 && Math.abs(vh - lastVh) < 64) return;
      lastVw = vw;
      lastVh = vh;
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        raf = 0;
        measure();
      });
    };
    window.addEventListener('resize', onWinResize);
    window.addEventListener('orientationchange', onWinResize);
    return () => {
      window.removeEventListener('resize', onWinResize);
      window.removeEventListener('orientationchange', onWinResize);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [tvMode]);
  const { cols, rows } = level;
  const [orientPref, setOrientPref] = useState<BoardOrientationPref>('auto');
  const isCompact = area.w <= 640;
  const isPortraitScreen = area.h > area.w * 1.04;
  const transposed = shouldTransposeBoard(area.w, area.h, cols, rows, orientPref);
  const usePortraitFill = settings.auto && transposed && isCompact;

  const portraitGeo = useMemo(
    () => (usePortraitFill ? calcPortraitFillGeo(cols, rows, area.w, area.h, transposed) : null),
    [usePortraitFill, cols, rows, area.w, area.h, transposed],
  );

  const fit = useMemo(() => {
    if (portraitGeo) return portraitGeo.w;
    // 扣除 .board-area 内边距及缓冲，用精确布局公式二分求解最大卡片宽度，彻底杜绝溢出导致的滚动条/提示条振荡闪烁
    const inset = isCompact ? 6 : 24;
    const availW = Math.max(0, area.w - inset);
    const availH = Math.max(0, area.h - inset);
    // 触屏设备：宁可让棋盘可滚动，也不把卡片缩到手指点不准的尺寸。
    const coarse = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
    const minFit = coarse ? (area.w >= 400 ? FIT_MIN_TOUCH_WIDE : FIT_MIN_TOUCH) : FIT_MIN_MOUSE;
    let lo = tvMode ? 48 : area.w >= 1024 ? 36 : minFit;
    let hi = tvMode ? 132 : area.w >= 1024 ? 116 : area.w > 640 ? 96 : FIT_MAX;
    let best = lo;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const g = calcSizedBoardGeo(cols, rows, mid, isCompact, transposed);
      if (g.W <= availW && g.H <= availH) {
        best = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    return best;
  }, [tvMode, portraitGeo, area.w, area.h, cols, rows, isCompact, transposed]);
  const size = tvMode || settings.auto ? fit : Math.max(36, Math.min(116, settings.cardSize));
  const G = useMemo(
    () => (!tvMode && portraitGeo ? portraitGeo : calcSizedBoardGeo(cols, rows, size, isCompact, transposed)),
    [tvMode, portraitGeo, cols, rows, size, isCompact, transposed],
  );
  const Gref = useRef(G);
  Gref.current = G;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const hintBtnRef = useRef<HTMLButtonElement>(null);
  const shuffleBtnRef = useRef<HTMLButtonElement>(null);
  const coffeeBtnRef = useRef<HTMLButtonElement>(null);

  // 首局 3 秒可视化新手引导：首次游玩尚未完成第 1 对连消时，直接在棋盘高亮推荐对子与金色虚线通路
  const [guideDismissed, setGuideDismissed] = useState(false);
  const firstLinkSeen = (profile.tutorialSeen ?? []).includes('first_link');
  const onboardingActive = phase === 'play' && !resume && !firstLinkSeen && !guideDismissed && run.pairsDone === 0;
  const onboardingActiveRef = useRef(onboardingActive);
  onboardingActiveRef.current = onboardingActive;
  const markFirstLinkSeen = useCallback(() => {
    setGuideDismissed(true);
    onProfile((p) => {
      const seen = p.tutorialSeen ?? [];
      if (seen.includes('first_link')) return p;
      return { ...p, tutorialSeen: [...seen, 'first_link'] };
    });
  }, [onProfile]);
  const guideMove = useMemo(
    () => (onboardingActive ? findOnboardingPair(run.grid, (run.lucidLeft ?? 0) > 0 ? 3 : 2) : null),
    [onboardingActive, run.grid, run.lucidLeft],
  );
  const guideAId = guideMove ? run.grid[guideMove.a[0]]?.[guideMove.a[1]]?.id ?? null : null;
  const guideBId = guideMove ? run.grid[guideMove.b[0]]?.[guideMove.b[1]]?.id ?? null : null;
  const guideBoltPts = useMemo(() => {
    if (!guideMove) return null;
    return guideMove.path
      .map(([pr, pc]) => {
        const [vpr, vpc] = projectPathPoint(pr, pc, G.transposed);
        const x = vpc === 0 ? G.padX * 0.45 : vpc === G.vCols + 1 ? G.W - G.padX * 0.45 : G.padX + (vpc - 1) * G.pw + G.w / 2;
        const y = vpr === 0 ? G.padY * 0.45 : vpr === G.vRows + 1 ? G.H - G.padY * 0.45 : G.padY + (vpr - 1) * G.ph + G.h / 2;
        return `${x},${y}`;
      })
      .join(' ');
  }, [guideMove, G]);

  /* ----- 计时与机制 ----- */
  useEffect(() => {
    if (phase !== 'play') return;
    const id = window.setInterval(() => {
      const cur = runRef.current;
      const inLucid = (cur.lucidLeft ?? 0) > 0;
      if (!inLucid && cur.timeLeft - 0.25 <= 0) {
        setRun({ ...cur, timeLeft: 0, combo: 0, causalChain: 0 });
        setPhase('lost');
        if (!isDaily) writeRun(null);
        audio.lose();
        // 失败局也记入逐关记录（attempts / bestCombo / bestCausal），但不改变星级与最高分。
        // 用 ref 保证同一局只记一次（计时器的闭包可能被重跑）。
        if (!isDaily && !lostRecorded.current) {
          lostRecorded.current = true;
          const today = dateKey();
          onProfile((p) => ({
            ...p,
            progress: applyResult(p.progress, {
              levelId,
              won: false,
              stars: 0,
              score: 0,
              maxCombo: cur.maxCombo,
              maxCausal: cur.maxCausal ?? 0,
              timeLeft: 0,
              date: today,
              daily: false,
            }),
          }));
        }
        return;
      }
      const nextTime = inLucid ? cur.timeLeft : cur.timeLeft - 0.25;
      if (nextTime > 32) warned30.current = false;
      if (nextTime > 12) warned10.current = false;
      if (nextTime > 7) warned5.current = false;
      if (!inLucid && nextTime > 0) {
        let milestone: 30 | 10 | 5 | null = null;
        if (cur.totalTime > 32 && nextTime <= 30 && nextTime > 10 && !warned30.current) {
          warned30.current = true;
          milestone = 30;
        } else if (nextTime <= 10 && nextTime > 5 && !warned10.current) {
          warned10.current = true;
          milestone = 10;
        } else if (nextTime <= 5 && !warned5.current) {
          warned5.current = true;
          milestone = 5;
        }
        if (milestone !== null) {
          audio.milestoneBell(milestone);
          setTimeMilestone(milestone);
          setTimeMilestoneKey((k) => k + 1);
          later(() => setTimeMilestone(null), 1450);
          petSay(
            milestone === 30 ? '还剩 30 秒，稳住节奏！' : milestone === 10 ? '最后 10 秒，集中精神！' : '最后 5 秒，全力冲刺！',
            'alert',
            2200,
          );
        }
      }

      const comboWinMs = companionPerkRef.current?.comboWindowMs ?? 6000;
      const stale = performance.now() - lastMatch.current > comboWinMs;
      setRun((r) => {
        const lucidRem = (r.lucidLeft ?? 0) > 0 ? Math.max(0, (r.lucidLeft ?? 0) - 0.25) : 0;
        const froze = (r.lucidLeft ?? 0) > 0;
        return {
          ...r,
          timeLeft: froze ? r.timeLeft : r.timeLeft - 0.25,
          lucidLeft: lucidRem,
          combo: stale && !froze ? 0 : r.combo,
        };
      });

      // 红房间凝视：长时间未消除触发预警闪烁 → 犹豫停电并扣时（清醒梦停表或首局引导期间不计）
      if ((runRef.current.lucidLeft ?? 0) <= 0 && !onboardingActiveRef.current) {
        idleAcc.current += 0.25;
        if (idleAcc.current >= HESITATION_WARN_SEC && !idleWarned.current) {
          idleWarned.current = true;
          setFlicker(true);
          audio.warn();
          setNotice('红房间的灯光正在变暗… 快找出一对！');
          later(() => setNotice(null), 1600);
        }
        if (idleAcc.current >= HESITATION_TRIGGER_SEC) {
          idleAcc.current = 0;
          idleWarned.current = false;
          setFlicker(false);
          setDark(true);
          audio.fail();
          setRun((r) => ({ ...r, timeLeft: Math.max(0, r.timeLeft - HESITATION_TIME_DRAIN) }));
          setNotice(`红房间凝视 · 犹豫停电 −${HESITATION_TIME_DRAIN} 秒`);
          later(() => setNotice(null), 1800);
          laterBlack(() => setDark(false), HESITATION_DARK_MS);
        }
      }

      // 红幕腐化：限时救牌制造优先级冲突（仅在非每日、非清醒梦停表期间运行）
      if (level.corrupt && level.corrupt > 0 && !isDaily && (runRef.current.lucidLeft ?? 0) <= 0) {
        const curMap = corruptMapRef.current;
        const aliveIds = new Set<number>();
        runRef.current.grid.forEach((row) => row.forEach((t) => t && !t.wall && !t.veil && aliveIds.add(t.id)));
        const nextMap: Record<number, number> = {};
        let expiredCount = 0;
        let mapChanged = false;
        for (const [k, v] of Object.entries(curMap)) {
          const id = Number(k);
          if (!aliveIds.has(id)) {
            mapChanged = true;
            continue;
          }
          const nv = v - 0.25;
          if (nv <= 0) {
            expiredCount += 1;
            mapChanged = true;
          } else {
            nextMap[id] = nv;
            mapChanged = true;
          }
        }
        if (expiredCount > 0) {
          audio.corruptExpire();
          setPenaltyFlash(true);
          later(() => setPenaltyFlash(false), 650);
          setRun((r) => ({ ...r, combo: 0, timeLeft: Math.max(0, r.timeLeft - 5 * expiredCount) }));
          setNoticeTone('penalty');
          setNotice(`⚠ 红幕腐化超时 · −${5 * expiredCount} 秒 · 连击中断`);
          later(() => {
            setNotice(null);
            setNoticeTone('default');
          }, 2200);
          petSay('红幕腐化超时了！优先消除红金倒计时牌！', 'alert', 2400);
        }
        corruptAcc.current += 0.25;
        if (corruptAcc.current >= level.corrupt && Object.keys(nextMap).length < 2) {
          corruptAcc.current = 0;
          const clean: Tile[] = [];
          runRef.current.grid.forEach((row) =>
            row.forEach((t) => t && !t.wall && !t.veil && nextMap[t.id] === undefined && clean.push(t)),
          );
          if (clean.length > 0) {
            const target = clean[(levelId * 7 + runRef.current.pairsDone * 3 + Math.floor(idleAcc.current * 4)) % clean.length];
            nextMap[target.id] = 15;
            audio.warn();
            mapChanged = true;
          }
        }
        if (mapChanged) {
          corruptMapRef.current = nextMap;
          setCorruptMap(nextMap);
        }
      }

      // 分身换位
      if (level.drift) {
        driftAcc.current += 0.25;
        if (driftAcc.current >= level.drift - 1.6 && !driftPair.current) {
          const tiles: Tile[] = [];
          runRef.current.grid.forEach((row) => row.forEach((t) => t && !t.wall && !t.veil && tiles.push(t)));
          if (tiles.length >= 2) {
            const a = tiles[Math.floor(Math.random() * tiles.length)];
            const others = tiles.filter((t) => t.t !== a.t);
            if (others.length) {
              const b = others[Math.floor(Math.random() * others.length)];
              driftPair.current = [a.id, b.id];
              setWarnIds([a.id, b.id]);
              audio.warn();
            }
          }
        }
        if (driftAcc.current >= level.drift) {
          driftAcc.current = 0;
          const pair = driftPair.current;
          driftPair.current = null;
          setWarnIds([]);
          if (pair) {
            setRun((r) => {
              const pa = find(r.grid, pair[0]);
              const pb = find(r.grid, pair[1]);
              if (!pa || !pb) return r;
              const g = r.grid.map((row) => row.slice());
              const tmp = g[pa[0]][pa[1]];
              g[pa[0]][pa[1]] = g[pb[0]][pb[1]];
              g[pb[0]][pb[1]] = tmp;
              return { ...r, grid: g };
            });
            audio.shuffle();
          }
        }
      }
      // Boss 分身伪装（第 20 / 40 / 50 关）
      if (boss && boss.maskInterval > 0) {
        maskAcc.current += 0.25;
        if (maskAcc.current >= boss.maskInterval) {
          maskAcc.current = 0;
          const visible: Tile[] = [];
          runRef.current.grid.forEach((row) => row.forEach((t) => t && !t.wall && !t.veil && visible.push(t)));
          if (visible.length >= 2) {
            const a = visible[Math.floor(Math.random() * visible.length)];
            const rest = visible.filter((t) => t.id !== a.id);
            const b = rest[Math.floor(Math.random() * rest.length)];
            setMaskedIds([a.id, b.id]);
            audio.warn();
            laterBlack(() => setMaskedIds([]), boss.maskDuration * 1000);
          }
        }
      }
      // 停电
      if (level.blackout) {
        blackAcc.current += 0.25;
        if (blackAcc.current >= level.blackout) {
          blackAcc.current = 0;
          setFlicker(true);
          audio.warn();
          laterBlack(() => {
            setFlicker(false);
            setDark(true);
            laterBlack(() => setDark(false), 2200);
          }, 800);
        }
      }
      tickN.current++;
      if (!isDaily && tickN.current % 20 === 0) writeRun(runRef.current);
    }, 250);
    return () => clearInterval(id);
  }, [phase, level.drift, level.blackout, boss, later, laterBlack, isDaily, levelId, onProfile]);

  // 离开对局中（暂停 / 通关 / 失败）时，取消未完成的停电与分身伪装并恢复正常画面
  useEffect(() => {
    if (phase === 'play') return;
    clearBlackout();
    setFlicker(false);
    setDark(false);
    setMaskedIds([]);
  }, [phase, clearBlackout]);
  useEffect(() => {
    return () => {
      clearBlackout();
      audio.setMood('calm');
    };
  }, [clearBlackout]);

  // 动态情绪配乐：随停电 / 清醒梦 / 最后 15 秒残局 / 连击实时切换
  const isUrgent = run.timeLeft <= 15;
  const isFlow = run.combo >= 3;
  const isLucid = (run.lucidLeft ?? 0) > 0;
  useEffect(() => {
    let mood: AudioMood = 'calm';
    if (phase === 'play') {
      if (dark) mood = 'blackout';
      else if (isLucid) mood = 'lucid';
      else if (isUrgent) mood = 'urgent';
      else if (isFlow) mood = 'flow';
    }
    audio.setMood(mood);
  }, [phase, dark, isLucid, isUrgent, isFlow]);

  // 切后台自动暂停；Esc 暂停
  useEffect(() => {
    const vis = () => {
      if (document.hidden && phaseRef.current === 'play') setPhase('pause');
    };
    const key = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        setPhase((p) => (p === 'play' ? 'pause' : p === 'pause' ? 'play' : p));
        return;
      }
      if (phaseRef.current !== 'play') return;
      const k = e.key.toLowerCase();
      if (k === 'h') hintBtnRef.current?.click();
      else if (k === 's') shuffleBtnRef.current?.click();
      else if (k === 'c') coffeeBtnRef.current?.click();
    };
    document.addEventListener('visibilitychange', vis);
    window.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('visibilitychange', vis);
      window.removeEventListener('keydown', key);
    };
  }, []);

  // 持久化棋盘
  useEffect(() => {
    if (isDaily) return;
    if (phase === 'play' || phase === 'pause') writeRun(run);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run.grid, phase, isDaily]);

  // 无路可走时自动洗牌（使用本局有效重力，且考虑清醒梦 3 拐弯）
  useEffect(() => {
    if (phase !== 'play') return;
    if (countTiles(run.grid) === 0) return;
    const maxTurns = (run.lucidLeft ?? 0) > 0 ? 3 : 2;
    if (!findMove(run.grid, maxTurns)) {
      const id = later(() => {
        audio.shuffle();
        setNotice('无路可走 · 红房间替你重新洗牌');
        later(() => setNotice(null), 2200);
        setRun((r) => ({ ...r, grid: shuffleGrid(r.grid, effectiveGravity(level.gravity, r.pacts)), causalUnlocked: [] }));
        setSel(null);
      }, 750);
      return () => clearTimeout(id);
    }
  }, [run.grid, run.lucidLeft, phase, level.gravity, later]);

  /* ----- 结算 ----- */
  const finish = useCallback(
    (r: Run) => {
      const ratio = r.timeLeft / r.totalTime;
      const stars = ratio >= 0.4 ? 3 : ratio >= 0.15 ? 2 : 1;
      const bonus = Math.round(r.timeLeft) * 10 + stars * 500;
      const pactMult = pactScoreMultiplier(r.pacts);
      const score = Math.round((r.score + bonus) * pactMult);
      // 剩余道具结转到下一关（每种最多 BANK_CAP 件）
      const carry: Bank = {
        hints: Math.min(BANK_CAP, r.hints),
        shuffles: Math.min(BANK_CAP, r.shuffles),
        coffee: Math.min(BANK_CAP, r.coffee),
      };
      const today = dailyKey ?? dateKey();
      const firstClear = !isDaily && (profileRef.current.stars[levelId] ?? 0) === 0;
      const alreadyDoneDaily = isDaily && dailyDoneOn(profileRef.current.progress.daily, today);
      const baseCredits = calcLinkReward({ firstClear, stars, isDaily, alreadyDoneDaily });
      const creditsEarned = Math.round(baseCredits * pactTicketMultiplier(r.pacts));
      // 本关结算彩蛋：优先播放已兑换动画且本关新收录/出现的角色
      const unlockedPool = Object.keys(SPRITE_MAP).filter((id) =>
        isSpriteUnlocked(id, profileRef.current.unlockedSprites),
      );
      const cameoId = r.found.find((id) => unlockedPool.includes(id)) ?? unlockedPool[0] ?? null;
      const maxCausal = r.maxCausal ?? 0;
      setResult({
        stars,
        bonus,
        score,
        found: r.found,
        carry,
        combo: r.maxCombo,
        timeLeft: r.timeLeft,
        mistakes: r.mistakes,
        creditsEarned,
        cameoId,
        pactMult,
        maxCausal,
      });
      if (!isDaily) writeRun(null);
      onProfile((p) => {
        if (isDaily && dailyKey) {
          return addRecent(
            addCredits(
              {
                ...p,
                plays: p.plays + 1,
                progress: applyResult(p.progress, {
                  levelId,
                  won: true,
                  stars,
                  score,
                  maxCombo: r.maxCombo,
                  maxCausal,
                  timeLeft: r.timeLeft,
                  date: today,
                  daily: true,
                }),
              },
              creditsEarned,
            ),
            {
              kind: 'link',
              title: `每日连连看 · ${level.zh}`,
              sub: 'DAILY DREAM · LINK',
              score,
              stars,
              lines: [
                `剩余 ${Math.round(r.timeLeft)} 秒 · 最高连击 ×${r.maxCombo}${maxCausal > 0 ? ` · 因果 ×${maxCausal}` : ''}`,
                `失误 ${r.mistakes} 次`,
              ],
              date: today,
            },
          );
        }
        return addRecent(
          addCredits(
            {
              ...p,
              unlocked: Math.max(p.unlocked, Math.min(LEVELS.length, levelId + 1)),
              stars: { ...p.stars, [levelId]: Math.max(p.stars[levelId] || 0, stars) },
              best: { ...p.best, [levelId]: Math.max(p.best[levelId] || 0, score) },
              plays: p.plays + 1,
              bank: carry,
              progress: applyResult(p.progress, {
                levelId,
                won: true,
                stars,
                score,
                maxCombo: r.maxCombo,
                maxCausal,
                pactMult,
                timeLeft: r.timeLeft,
                date: today,
                daily: false,
              }),
            },
            creditsEarned,
          ),
          {
            kind: 'link',
            title: `第 ${levelId} 关 · ${level.zh}`,
            sub: `LEVEL ${String(levelId).padStart(2, '0')} · ${level.en}`,
            score,
            stars,
            lines: [
              `剩余 ${Math.round(r.timeLeft)} 秒 · 最高连击 ×${r.maxCombo}${maxCausal > 0 ? ` · 因果 ×${maxCausal}` : ''}`,
              `${pactMult > 1 ? `梦境契约 ×${pactMult} · ` : ''}失误 ${r.mistakes} 次`,
            ],
            date: today,
          },
        );
      });
      audio.win();
      setPhase('won');
    },
    [levelId, level.zh, level.en, onProfile, isDaily, dailyKey],
  );

  /* ----- 点击 ----- */
  const onPick = useCallback(
    (id: number) => {
      if (phaseRef.current !== 'play') return;
      const r = runRef.current;
      const pos = find(r.grid, id);
      if (!pos) return;
      const tile = r.grid[pos[0]][pos[1]];
      if (!tile || tile.wall || tile.veil) return;
      const cur = selRef.current;
      if (cur === null) {
        setSel(id);
        audio.select();
        return;
      }
      if (cur === id) {
        setSel(null);
        return;
      }
      const sp = find(r.grid, cur);
      const st = sp ? r.grid[sp[0]][sp[1]] : null;
      if (!sp || !st) {
        setSel(id);
        return;
      }
      if (st.t !== tile.t) {
        setSel(id);
        audio.select();
        return;
      }
      const lucidActive = (r.lucidLeft ?? 0) > 0;
      const maxTurns = lucidActive ? 3 : 2;
      const path = findPath(r.grid, sp, pos, maxTurns);
      if (!path) {
        const perk = companionPerkRef.current;
        mistakeStreakRef.current += 1;
        const pen = calcMistakePenalty(mistakeStreakRef.current, perk?.mistakePenalty);
        const diag = diagnoseBlockedLink(r.grid, sp, pos, maxTurns);
        const g = Gref.current;
        const toScreen = ([pr, pc]: Pt): [number, number] => {
          const [vpr, vpc] = projectPathPoint(pr, pc, g.transposed);
          const x = vpc === 0 ? g.padX * 0.45 : vpc === g.vCols + 1 ? g.W - g.padX * 0.45 : g.padX + (vpc - 1) * g.pw + g.w / 2;
          const y = vpr === 0 ? g.padY * 0.45 : vpr === g.vRows + 1 ? g.H - g.padY * 0.45 : g.padY + (vpr - 1) * g.ph + g.h / 2;
          return [x, y];
        };
        const bk = keyN.current++;
        const pts = diag.path.map((pt) => toScreen(pt).join(',')).join(' ');
        setBlockedBolt({ key: bk, pts });
        setBlockedIds(diag.blockerIds);
        later(() => setBlockedBolt((curB) => (curB?.key === bk ? null : curB)), 480);
        later(() => setBlockedIds([]), 480);
        setShakeIds([cur, id]);
        later(() => setShakeIds([]), 380);
        setSel(null);
        audio.fail();
        buzz([15, 40, 15]);
        setRun((x) => ({
          ...x,
          combo: perk?.keepComboOnMistake ? x.combo : 0,
          causalChain: 0,
          lucidCharge: perk?.keepLucidOnMistake ? (x.lucidCharge ?? 0) : Math.max(0, (x.lucidCharge ?? 0) - 1),
          mistakes: x.mistakes + 1,
          timeLeft: Math.max(0, x.timeLeft - pen),
        }));
        const reasonEn = diag.reason === 'turns' ? `Needs >${maxTurns} turns` : 'Path blocked';
        const reasonZh = diag.reason === 'turns' ? `超过 ${maxTurns} 个拐弯` : '路径受阻';
        setNotice(
          en
            ? mistakeStreakRef.current > 1
              ? `${reasonEn} · Miss ×${mistakeStreakRef.current} · −${pen}s`
              : `${reasonEn} · −${pen}s`
            : mistakeStreakRef.current > 1
              ? `${reasonZh} · 连续失误 ×${mistakeStreakRef.current} · −${pen} 秒`
              : `${reasonZh} · −${pen} 秒`,
        );
        later(() => setNotice(null), 1200);
        return;
      }

      const pk = pairKey(st.id, tile.id);
      const isCausal = (r.causalUnlocked ?? []).includes(pk);

      // Boss 关「红幕封印」校验：需 3 连击、因果连锁或清醒梦才能解封（不扣时，公平提示）
      if (
        (st.sealed || tile.sealed) &&
        !canBreakSeal({
          combo: r.combo,
          causalChain: r.causalChain ?? 0,
          lucidLeft: r.lucidLeft ?? 0,
          isCausalPair: isCausal,
        })
      ) {
        setShakeIds([cur, id]);
        later(() => setShakeIds([]), 380);
        setSel(null);
        audio.sealBlocked();
        buzz([20, 30, 20]);
        setNotice(en ? 'Red Curtain Seal · Requires 3× Combo, Causal Chain, or Lucid Moment' : '红幕封印 · 需 3 连击 / 因果连锁 / 清醒梦解封');
        later(() => setNotice(null), 1800);
        return;
      }

      // ---- 成功消除 ----
      const rescuedCorrupt = (corruptMapRef.current[st.id] !== undefined ? 1 : 0) + (corruptMapRef.current[tile.id] !== undefined ? 1 : 0);
      if (rescuedCorrupt > 0) {
        const cleaned = { ...corruptMapRef.current };
        delete cleaned[st.id];
        delete cleaned[tile.id];
        corruptMapRef.current = cleaned;
        setCorruptMap(cleaned);
      }
      idleAcc.current = 0;
      blackAcc.current = 0;
      idleWarned.current = false;
      mistakeStreakRef.current = 0;
      clearBlackout();
      setFlicker(false);
      setDark(false);
      const grav = effectiveGravity(level.gravity, r.pacts);
      const prevMoveKeys = movePairKeys(r.grid, 2);

      const g = Gref.current;
      const toScreen = ([pr, pc]: Pt): [number, number] => {
        const [vpr, vpc] = projectPathPoint(pr, pc, g.transposed);
        const x = vpc === 0 ? g.padX * 0.45 : vpc === g.vCols + 1 ? g.W - g.padX * 0.45 : g.padX + (vpc - 1) * g.pw + g.w / 2;
        const y = vpr === 0 ? g.padY * 0.45 : vpr === g.vRows + 1 ? g.H - g.padY * 0.45 : g.padY + (vpr - 1) * g.ph + g.h / 2;
        return [x, y];
      };
      setBolt({
        key: keyN.current++,
        pts: jag(path.map(toScreen)),
        lucid: lucidActive || isCausal,
      });
      const gk = keyN.current++;
      setGhosts((gs) => [...gs, { key: gk, t: tile.t, r: sp[0], c: sp[1] }, { key: gk + 1000000, t: tile.t, r: pos[0], c: pos[1] }]);
      later(() => setGhosts((gs) => gs.filter((x) => x.key !== gk && x.key !== gk + 1000000)), 520);
      later(() => setBolt(null), 600);
      setSel(null);
      setHintIds([]);

      const perk = companionPerkRef.current;
      const now = performance.now();
      const comboWin = perk?.comboWindowMs ?? 6000;
      const comboCap = perk?.comboCap ?? COMBO_CAP;
      const combo = now - lastMatch.current < comboWin || lucidActive ? r.combo + 1 : 1;
      lastMatch.current = now;
      setComboBarKey((k) => k + 1);
      if (onboardingActiveRef.current) markFirstLinkSeen();
      audio.match(combo);
      buzz(combo >= 4 || isCausal ? [10, 20, 18] : 12);

      let grid: Grid = r.grid.map((row) => row.slice());
      grid[sp[0]][sp[1]] = null;
      grid[pos[0]][pos[1]] = null;
      grid = applyGravity(grid, grav);
      grid = reveal(grid);

      // 红幕增援波次：棋盘消至阈值时从空位涌入全新面孔（逆向构造 100% 保证可解），打破后盘枯燥感
      let wavePairsAdded = 0;
      let waveTimeBonus = 0;
      const remPairsNow = countTiles(grid) / 2;
      if (remPairsNow > 0 && wavesSpawnedRef.current < wavePlan.triggers.length) {
        const threshold = wavePlan.triggers[wavesSpawnedRef.current];
        if (remPairsNow / Math.max(1, r.pairsTotal) <= threshold) {
          const wave = spawnReinforcementWave(grid, level, wavePlan.pairsPerWave);
          if (wave.pairsAdded > 0) {
            grid = wave.grid;
            wavesSpawnedRef.current += 1;
            setWavesSpawned(wavesSpawnedRef.current);
            wavePairsAdded = wave.pairsAdded;
            waveTimeBonus = wave.pairsAdded * 2;
            setFreshIds(wave.spawnedIds);
            later(() => setFreshIds([]), 2600);
            audio.shuffle();
            setNotice(en ? `❖ Red Curtain Wave · +${wave.pairsAdded} New Pairs (+${waveTimeBonus}s)` : `❖ 红幕增援 · +${wave.pairsAdded} 对新面孔涌入（+${waveTimeBonus}s）`);
            later(() => setNotice(null), 2200);
          }
        }
      }

      // 防死锁保护：若只剩下封印牌或已无普通可连对子，自动瓦解剩余红幕封印
      let sealsShattered = false;
      if (hasAnySealed(grid) && !hasUnsealedMove(grid, maxTurns)) {
        grid = shatterAllSeals(grid);
        sealsShattered = true;
      }

      const nextCausalUnlocked = computeCausalUnlocked(prevMoveKeys, grid);
      let nextCausalChain = 0;
      let causalScore = 0;
      let causalTime = 0;
      let nextLucidCharge = r.lucidCharge ?? 0;
      let nextLucidLeft = r.lucidLeft ?? 0;
      const targetCharge = perk?.lucidTarget ?? LUCID_CHARGE_TARGET;

      if (isCausal) {
        nextCausalChain = (r.causalChain ?? 0) + 1;
        causalScore = 150 * Math.min(nextCausalChain, 6);
        causalTime =
          ((r.pacts ?? []).includes('timeRift') ? CAUSAL_TIME_BONUS * 2 : CAUSAL_TIME_BONUS) +
          (perk?.extraCausalTime ?? 0);
        audio.causal(nextCausalChain);
        if (!lucidActive) {
          nextLucidCharge += 1;
          if (nextLucidCharge >= targetCharge) {
            nextLucidCharge = 0;
            nextLucidLeft = LUCID_DURATION_SEC;
            audio.lucid();
            setNotice(en ? `✦ Lucid Moment · Timer Frozen ${LUCID_DURATION_SEC}s · 3-Turn Links!` : `✦ 清醒梦时刻 · 时间静止 ${LUCID_DURATION_SEC} 秒 · 允许 3 拐弯！`);
            later(() => setNotice(null), 2400);
          } else {
            setNotice(en ? `⚡ Causal Chain ×${nextCausalChain} · +${causalScore} · +${causalTime}s` : `⚡ 因果连锁 ×${nextCausalChain} · +${causalScore} 分 · +${causalTime}s`);
            later(() => setNotice(null), 1500);
          }
        } else {
          setNotice(en ? `⚡ Lucid Chain ×${nextCausalChain} · +${causalScore}` : `⚡ 清醒因果 ×${nextCausalChain} · +${causalScore} 分`);
          later(() => setNotice(null), 1400);
        }
      } else if (sealsShattered) {
        setNotice(en ? 'Red Curtain Seals Shattered!' : '红幕封印瓦解！');
        later(() => setNotice(null), 1600);
      }

      const nextPairsDone = r.pairsDone + 1;
      let bonusHint = 0;
      if (
        perk?.hintEveryPairs &&
        nextPairsDone % perk.hintEveryPairs === 0 &&
        companionHintsRef.current < 2 &&
        !(r.pacts ?? []).includes('noHint')
      ) {
        companionHintsRef.current += 1;
        bonusHint = 1;
        if (!isCausal) {
          setNotice(en ? `✦ ${perk.titleEn} · +1 Hint restored` : `✦ ${perk.titleZh} · 回复 +1 次提示`);
          later(() => setNotice(null), 1500);
        }
      }

      const isNew = !profileRef.current.seen[tile.t] && !r.found.includes(tile.t);
      onProfile((p) => ({ ...p, seen: { ...p.seen, [tile.t]: (p.seen[tile.t] || 0) + 1 } }));
      if (isNew) {
        const k = keyN.current++;
        // 同时只展示一条最新收录提示，避免快速消除时堆叠遮挡棋盘
        setToasts([{ key: k, t: tile.t }]);
        later(() => setToasts((ts) => ts.filter((x) => x.key !== k)), 2000);
      }
      const pairGain = Math.round(100 * Math.min(combo, comboCap) * (perk?.scoreMult ?? 1));
      const rescueScore = rescuedCorrupt * 300;
      const rescueTime = rescuedCorrupt * 5;

      // 同宇宙连消共鸣
      const charInfo = CHAR_MAP[tile.t];
      const uId = charInfo?.u;
      const res = uId ? stepResonance(resonanceRef.current, uId) : null;
      if (res) resonanceRef.current = res.next;
      const resScore = res?.bonusScore ?? 0;
      const resTime = res?.bonusTime ?? 0;
      const resColor = uId ? UNI[uId].color : '#c41e1e';
      if (res?.triggered) {
        audio.resonance(res.streak);
        if (res.bonusCharge > 0 && !lucidActive) {
          nextLucidCharge = Math.min(targetCharge, nextLucidCharge + res.bonusCharge);
        }
        if (!isCausal && rescuedCorrupt === 0) {
          const uLabel = en ? UNI[uId!].en : UNI[uId!].zh;
          setNotice(
            en
              ? `◎ ${uLabel} Resonance ×${res.streak} · +${resScore} · +${resTime}s`
              : `◎ ${uLabel} 共鸣 ×${res.streak} · +${resScore} 分 · +${resTime}s`,
          );
          later(() => setNotice(null), 1500);
        }
      }

      // 空间落点飘字 & 火花粒子（上限 12 条，pointer-events: none）
      const Gnow = Gref.current;
      const [vr1, vc1] = projectCell(sp[0], sp[1], Gnow.transposed);
      const [vr2, vc2] = projectCell(pos[0], pos[1], Gnow.transposed);
      const fxX = Gnow.padX + ((vc1 + vc2) / 2) * Gnow.pw + Gnow.w / 2;
      const fxY = Gnow.padY + ((vr1 + vr2) / 2) * Gnow.ph + Gnow.h / 2;
      const totalPairGain = pairGain + causalScore + rescueScore + resScore;
      const vk = keyN.current++;
      const labelText = res?.triggered
        ? `+${totalPairGain} ◎×${res.streak}`
        : isCausal
          ? `+${totalPairGain} ⚡×${nextCausalChain}`
          : `+${totalPairGain}`;
      setVfx((list) => [
        ...list.slice(-11),
        {
          key: vk,
          x: fxX,
          y: fxY,
          text: labelText,
          color: res?.triggered ? resColor : isCausal ? '#d98a1c' : '#c41e1e',
          strong: Boolean(res?.triggered || isCausal || combo >= 3),
          sparks: Boolean(res?.triggered || isCausal || rescuedCorrupt > 0 || combo >= 3),
        },
      ]);
      later(() => setVfx((list) => list.filter((it) => it.key !== vk)), 950);

      // 高连击 / 共鸣 / 因果微震动（TV 端完全禁用，杜绝大屏抖动感）
      if (!tvMode && !settingsRef.current.reduceMotion && (combo >= 3 || isCausal || res?.triggered || rescuedCorrupt > 0)) {
        setBoardBump(true);
        later(() => setBoardBump(false), 180);
      }

      // 考证原片台词低语字幕（单局去重 + 至少 10 秒冷却）
      const q = CHARACTER_QUOTES[tile.t];
      if (q && !usedWhispersRef.current.has(tile.t) && now - lastWhisperAtRef.current >= 10000) {
        usedWhispersRef.current.add(tile.t);
        lastWhisperAtRef.current = now;
        const wk = keyN.current++;
        setWhisper({
          key: wk,
          text: en ? q.quoteEn : q.quoteZh,
          by: en ? charInfo.en : charInfo.zh,
          color: resColor,
        });
        later(() => setWhisper((w) => (w && w.key === wk ? null : w)), 3600);
      }
      if (rescuedCorrupt > 0) {
        audio.rescue();
        setRescueFlash(true);
        later(() => setRescueFlash(false), 720);
        setNoticeTone('reward');
        setNotice(en ? `✦ Corrupted Tile Purged! +${rescueScore} · +${rescueTime}s` : `✦ 限时净化成功！+${rescueScore} 分 · +${rescueTime} 秒`);
        later(() => {
          setNotice(null);
          setNoticeTone('default');
        }, 2200);
        petSay(en ? `Nice! Purged for +${rescueTime}s!` : `太棒了！限时净化 +${rescueTime} 秒！`, 'happy', 2400);
      } else if (bonusHint > 0) {
        petSay(en ? 'Companion Perk · +1 Hint!' : `同行天赋触发 · 提示 +1！`, 'happy', 2200);
      } else if (combo >= 4 && combo % 2 === 0) {
        petSay(en ? `Sweet! Combo ×${Math.min(combo, comboCap)}!` : `漂亮！连击 ×${Math.min(combo, comboCap)}！`, 'happy', 1800);
      }
      const next: Run = {
        ...r,
        grid,
        combo,
        maxCombo: Math.max(r.maxCombo, combo),
        score: r.score + pairGain + causalScore + rescueScore + resScore,
        timeLeft: r.timeLeft + timeRefund(level, combo) + causalTime + waveTimeBonus + rescueTime + resTime,
        hints: r.hints + bonusHint,
        pairsDone: nextPairsDone,
        pairsTotal: r.pairsTotal + wavePairsAdded,
        found: isNew ? [...r.found, tile.t] : r.found,
        causalChain: nextCausalChain,
        maxCausal: Math.max(r.maxCausal ?? 0, nextCausalChain),
        lucidCharge: nextLucidCharge,
        lucidLeft: nextLucidLeft,
        causalUnlocked: nextCausalUnlocked,
      };
      setRun(next);
      if (countTiles(grid) === 0) finish(next);
    },
    [cols, rows, level, wavePlan, later, onProfile, finish],
  );

  /* ----- 道具 ----- */
  const useHint = () => {
    if (phase !== 'play' || run.hints <= 0) return;
    const mv = findHint(run.grid, activeGravity);
    if (!mv) return;
    const a = run.grid[mv.a[0]][mv.a[1]];
    const b = run.grid[mv.b[0]][mv.b[1]];
    if (!a || !b) return;
    setHintIds([a.id, b.id]);
    audio.hint();
    buzz(8);
    later(() => setHintIds([]), 2800);
    setRun((r) => ({ ...r, hints: r.hints - 1 }));
  };
  const useShuffle = () => {
    if (phase !== 'play' || run.shuffles <= 0) return;
    audio.shuffle();
    setSel(null);
    setRun((r) => ({
      ...r,
      shuffles: r.shuffles - 1,
      grid: shuffleGrid(r.grid, activeGravity),
      combo: 0,
      causalChain: 0,
      causalUnlocked: [],
    }));
    resonanceRef.current = emptyResonance();
  };
  const useCoffee = () => {
    if (phase !== 'play' || run.coffee <= 0) return;
    const sec = companionPerkRef.current?.coffeeSeconds ?? 20;
    audio.coffee();
    setNotice(en ? `Damn Fine Coffee · +${sec}s` : `一杯好咖啡，+${sec} 秒`);
    later(() => setNotice(null), 1600);
    setRun((r) => ({ ...r, coffee: r.coffee - 1, timeLeft: r.timeLeft + sec }));
  };

  const timePct = Math.max(0, Math.min(1, run.timeLeft / run.totalTime));
  const hoverChar = !silentPact && hover ? CHAR_MAP[hover] : null;
  const lucidLeft = run.lucidLeft ?? 0;
  const lucidCharge = run.lucidCharge ?? 0;
  const causalChain = run.causalChain ?? 0;
  const sealReady = canBreakSeal({
    combo: run.combo,
    causalChain,
    lucidLeft,
    isCausalPair: false,
  });

  // 既视感预览：选中一张牌时，立即标出消掉它会揭开的红幕与会滑落的牌
  const dejaVu = useMemo(() => {
    if (phase !== 'play' || sel === null || (!level.veil && activeGravity === 'none')) {
      return { revealSet: new Set<number>(), shiftSet: new Set<number>() };
    }
    const pos = find(run.grid, sel);
    if (!pos) return { revealSet: new Set<number>(), shiftSet: new Set<number>() };
    const imp = previewTileImpact(run.grid, pos, activeGravity);
    return { revealSet: new Set(imp.revealIds), shiftSet: new Set(imp.shiftIds) };
  }, [phase, sel, run.grid, level.veil, activeGravity]);

  const pactList = useMemo(() => availablePacts(level), [level]);
  const previewPactMult = pactScoreMultiplier(selectedPacts);
  const previewTicketMult = pactTicketMultiplier(selectedPacts);
  const togglePact = (id: PactId) => {
    setSelectedPacts((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const cells = useMemo(() => {
    const out: { tile: Tile; r: number; c: number }[] = [];
    run.grid.forEach((row, r) => row.forEach((tile, c) => tile && out.push({ tile, r, c })));
    return out;
  }, [run.grid]);

  const selChar = useMemo(() => {
    if (sel === null || silentPact) return null;
    const pos = find(run.grid, sel);
    const tile = pos ? run.grid[pos[0]][pos[1]] : null;
    return tile && !tile.wall && !tile.veil ? CHAR_MAP[tile.t] ?? null : null;
  }, [sel, run.grid, silentPact]);

  const unlockedCompanions = useMemo(() => {
    if (isDaily) return [];
    return Object.keys(SPRITE_MAP).filter((id) => CHAR_MAP[id] && isSpriteUnlocked(id, profile.unlockedSprites));
  }, [isDaily, profile.unlockedSprites]);

  const previewTime = useMemo(() => {
    const base = selectedPacts.includes('timeRift') ? Math.max(15, Math.round(run.totalTime * 0.8)) : run.totalTime;
    const bonus = companionPerk?.timeBonusPct ? Math.round(base * companionPerk.timeBonusPct) : 0;
    return base + bonus;
  }, [run.totalTime, selectedPacts, companionPerk]);

  const visualGravityText = projectedGravityLabel(activeGravity, transposed);
  const mobilePortrait = isCompact && isPortraitScreen;

  return (
    <div
      className={
        'screen game' +
        (transposed ? ' is-portrait-board' : '') +
        (mobilePortrait ? ' is-mobile-portrait' : '')
      }
      style={{ ['--accent' as string]: uni.color, ['--glow' as string]: uni.glow }}
    >
      <div className="hud">
        <button className="btn sm hud-back" onClick={onExit} aria-label={tr.back}>
          <span className="hud-back-full">{tr.leave}</span>
          <span className="hud-back-short">←</span>
        </button>
        <div className="lvname">
          <span className="lvname-id">{isDaily ? (en ? 'Daily' : '每日挑战') : (en ? `Lv.${level.id}` : `第 ${level.id} 关`)}</span>
          <span className="lvname-sep"> · </span>
          <span className="lvname-zh">{en ? level.en : level.zh}</span>
        </div>
        {transposed && visualGravityText && (
          <span className="hud-grav-badge" title={en ? 'Visual gravity direction in portrait' : '竖屏布局下的视觉重力方向'}>
            {visualGravityText}
          </span>
        )}
        {!mobilePortrait && wavePlan.triggers.length > 0 && wavesSpawned < wavePlan.triggers.length && (
          <span className="hud-wave-badge" title={en ? `${wavePlan.triggers.length - wavesSpawned} reinforcement wave(s) remaining` : `还有 ${wavePlan.triggers.length - wavesSpawned} 波红幕增援新角色即将涌入`}>
            {en ? `Waves ${wavePlan.triggers.length - wavesSpawned}` : `增援 ${wavePlan.triggers.length - wavesSpawned}`}
          </span>
        )}
        <div className="hud-spacer" />
        {!mobilePortrait && causalChain > 0 && (
          <div className="causal-pill" key={`c-${causalChain}`}>
            {en ? `⚡ Chain ×${causalChain}` : `⚡ 因果 ×${causalChain}`}
          </div>
        )}
        <div
          className={'lucid-pill' + (lucidLeft > 0 ? ' active' : '')}
          title={lucidLeft > 0 ? (en ? 'Lucid Moment: timer frozen, 3-turn links allowed' : '清醒梦时刻：倒计时暂停，连线允许 3 拐弯') : (en ? `Causal charge (${lucidTarget} to trigger Lucid Moment)` : `因果连锁充能（满 ${lucidTarget} 格触发清醒梦时刻）`)}
        >
          {lucidLeft > 0 ? (
            <span>✦ {mobilePortrait ? `${Math.ceil(lucidLeft)}s` : (en ? `Lucid ${Math.ceil(lucidLeft)}s` : `清醒梦 ${Math.ceil(lucidLeft)}s`)}</span>
          ) : (
            <span className="lucid-pips" aria-label={en ? `Lucid charge ${lucidCharge}/${lucidTarget}` : `清醒梦充能 ${lucidCharge}/${lucidTarget}`}>
              {Array.from({ length: lucidTarget }, (_, i) => (
                <i key={i} className={i < lucidCharge ? 'on' : ''} />
              ))}
            </span>
          )}
        </div>
        {!mobilePortrait && run.combo > 1 && (
          <div className="combo" key={run.combo}>
            <span>{en ? `Combo ×${Math.min(run.combo, effectiveComboCap)}` : `连击 ×${Math.min(run.combo, effectiveComboCap)}`}</span>
            <span className="combo-meter" aria-hidden="true">
              <i
                key={comboBarKey}
                className={lucidLeft > 0 || phase !== 'play' ? 'is-paused' : ''}
                style={{ animationDuration: `${companionPerk?.comboWindowMs ?? 6000}ms` }}
              />
            </span>
          </div>
        )}
        <div className="stat stat-score">
          <span className="stat-label">{en ? 'Score ' : '得分 '}</span><b>{run.score}</b>
        </div>
        <div className="stat stat-pairs">
          <span className="stat-label">{en ? 'Left ' : '剩余 '}</span><b>{run.pairsTotal - run.pairsDone}</b><span className="stat-label">{en ? '' : ' 对'}</span>
        </div>
        {(() => {
          const timeUrgency = lucidLeft > 0 ? 'frozen' : run.timeLeft <= 10 ? 'crit' : run.timeLeft <= 30 ? 'warn' : 'normal';
          const milestoneCls = timeMilestone ? ` cue-milestone cue-m${timeMilestone}` : '';
          return (
            <div className={`stat stat-time is-${timeUrgency}${milestoneCls}`}>
              <b
                key={timeMilestone ? `m-${timeMilestoneKey}` : 'steady'}
                className={
                  lucidLeft > 0
                    ? 'time-frozen'
                    : timeUrgency === 'crit'
                      ? 'time-crit'
                      : timeUrgency === 'warn'
                        ? 'time-warn'
                        : undefined
                }
              >
                {fmt(run.timeLeft)}
              </b>
            </div>
          );
        })()}
        <button
          className="btn sm"
          onClick={() => {
            audio.uiClick();
            setShowSettings((s) => {
              const next = !s;
              if (next && phase === 'play') setPhase('pause');
              return next;
            });
          }}
          aria-label="设置"
        >
          <span className="hud-gear">⚙</span><span className="hud-gear-label"> 设置</span>
        </button>
        <button
          className="btn sm"
          onClick={() => {
            audio.uiClick();
            setPhase((p) => (p === 'play' ? 'pause' : p));
          }}
          disabled={phase !== 'play'}
        >
          ❚❚
        </button>
      </div>
      <div className="timewrap">
        <div className={'timebar' + (lucidLeft <= 0 && run.timeLeft <= 10 ? ' low' : lucidLeft <= 0 && run.timeLeft <= 30 ? ' warn' : '') + (lucidLeft > 0 ? ' lucid' : '')}>
          <i style={{ width: timePct * 100 + '%' }} />
        </div>
      </div>
      {mobilePortrait && phase === 'play' && (run.combo > 1 || causalChain > 0) && (
        <div className="mobile-streak-ribbon" aria-hidden="true">
          {causalChain > 0 && <span className="causal-pill">{en ? `⚡ Chain ×${causalChain}` : `⚡ 因果 ×${causalChain}`}</span>}
          {run.combo > 1 && (
            <span className="combo">
              <span>{en ? `Combo ×${Math.min(run.combo, effectiveComboCap)}` : `连击 ×${Math.min(run.combo, effectiveComboCap)}`}</span>
              <span className="combo-meter">
                <i
                  key={comboBarKey}
                  className={lucidLeft > 0 ? 'is-paused' : ''}
                  style={{ animationDuration: `${companionPerk?.comboWindowMs ?? 6000}ms` }}
                />
              </span>
            </span>
          )}
        </div>
      )}
      {((onboardingActive && guideMove) || (!isDaily && levelId === 1 && (profile.stars[1] ?? 0) === 0 && phase === 'play' && run.pairsDone > 0 && run.pairsDone < 3)) && (
        <div className="l1-coach" role="status">
          {onboardingActive && guideMove ? (
            <>
              {sel === guideAId || sel === guideBId
                ? en
                  ? tvMode
                    ? '② Select the linked twin along the gold line to clear!'
                    : '② Tap the linked twin along the gold line to clear!'
                  : tvMode
                    ? '② 移至金色虚线另一端按确认，完成首次连消！'
                    : '② 再点金色虚线另一端的相同面孔，完成首次消除！'
                : en
                  ? tvMode
                    ? '① Select card 1 (gold border) · Match identical faces in ≤2 turns'
                    : '① Tap card 1 (gold border) · Match identical faces in ≤2 turns'
                  : tvMode
                    ? '① 方向键移至金色 ① 号牌按确认 · 同脸最多拐 2 弯即可连消'
                    : '① 点选金色 ① 号牌 · 同脸最多拐 2 弯即可连消'}
              <button
                type="button"
                className="l1-coach-skip"
                onClick={() => {
                  audio.uiClick();
                  markFirstLinkSeen();
                }}
              >
                {en ? 'Skip' : '跳过'}
              </button>
            </>
          ) : (
            <>
              {run.pairsDone === 1 && (en ? 'Nice! Keep matching fast to build combos and earn bonus time. Open ⚙ Settings for audio & Red Room Dark Mode.' : '干得好！连续消除维持连击并回补时间。点右上角 ⚙ 设置可调音量与「红房间」暗色主题。')}
              {run.pairsDone === 2 && (en ? 'Clear one more pair to trigger Causal Chains — opening new paths charges Lucid Moment!' : '再消一对即可感受【因果连锁】——打通新通路会充能触发清醒梦停表！')}
            </>
          )}
        </div>
      )}
      {showSettings && (
        <div className="pop">
          <div className="pop-head">
            <span>{en ? `Settings${phase === 'pause' ? ' (Paused)' : ''}` : `游戏设置${phase === 'pause' ? '（已自动暂停）' : ''}`}</span>
            <button type="button" className="btn sm" onClick={() => { audio.uiClick(); setShowSettings(false); }}>
              {en ? 'Done' : '完成'}
            </button>
          </div>
          <SettingsPanel profile={profile} onProfile={onProfile} currentSize={size} />
        </div>
      )}
      {dark && <div className="darkbanner">{en ? '— BLACKOUT —' : '— 停 电 —'}</div>}
      {lucidLeft > 0 && (
        <div className="lucidbanner">
          {en
            ? `✦ LUCID MOMENT · Timer Frozen · 3-Turn Links (${Math.ceil(lucidLeft)}s)`
            : `✦ 清 醒 梦 · 时间静止 · 允许 3 拐弯 (${Math.ceil(lucidLeft)}s)`}
        </div>
      )}
      {notice && <div className={`notice${noticeTone !== 'default' ? ` is-${noticeTone}` : ''}`}>{notice}</div>}

      <div className={'board-area' + (G.W <= area.w + 2 && G.H <= area.h + 2 ? ' is-fitted' : '')} ref={areaRef}>
        <div
          className={[
            'board',
            boardBump && 'is-bump',
            phase !== 'play' && 'hide',
            dark && 'dark',
            flicker && 'flicker',
            lucidLeft > 0 && 'lucid',
            rescueFlash && 'rescue-flash',
            penaltyFlash && 'penalty-flash',
          ]
            .filter(Boolean)
            .join(' ')}
          style={{ width: G.W, height: G.H }}
          onClick={(e) => {
            if (e.target === e.currentTarget && sel !== null) setSel(null);
          }}
        >
          {cells.map(({ tile, r, c }) => {
            const [vr, vc] = projectCell(r, c, G.transposed);
            return (
              <TileView
                key={tile.id}
                tile={tile}
                x={G.padX + vc * G.pw}
                y={G.padY + vr * G.ph}
                w={G.w}
                h={G.h}
                sel={sel === tile.id}
                hint={hintIds.includes(tile.id)}
                warn={warnIds.includes(tile.id)}
                shake={shakeIds.includes(tile.id)}
                blocked={blockedIds.includes(tile.id)}
                guideStep={
                  guideAId !== null && guideBId !== null
                    ? sel === guideAId
                      ? tile.id === guideBId
                        ? 2
                        : undefined
                      : sel === guideBId
                        ? tile.id === guideAId
                          ? 2
                          : undefined
                        : tile.id === guideAId
                          ? 1
                          : tile.id === guideBId
                            ? 2
                            : undefined
                    : undefined
                }
                dejaReveal={dejaVu.revealSet.has(tile.id)}
                dejaShift={dejaVu.shiftSet.has(tile.id)}
                masked={maskedIds.includes(tile.id)}
                fresh={freshIds.includes(tile.id)}
                sealReady={sealReady}
                silent={silentPact}
                corruptSec={corruptMap[tile.id]}
                onPick={onPick}
                onHover={setHover}
                onFlash={flashName}
              />
            );
          })}
          {ghosts.map((gh) => {
            const [vr, vc] = projectCell(gh.r, gh.c, G.transposed);
            return (
              <div
                key={gh.key}
                className="ghost"
                style={{ width: G.w, height: G.h, transform: `translate(${G.padX + vc * G.pw}px, ${G.padY + vr * G.ph}px)` }}
              >
                <Portrait id={gh.t} className="art" />
              </div>
            );
          })}
          {vfx.length > 0 && (
            <div className="vfx-layer" aria-hidden="true">
              {vfx.map((item) => (
                <div
                  key={item.key}
                  className={'vfx-float' + (item.strong ? ' is-strong' : '')}
                  style={{ left: item.x, top: item.y, ['--vfx-c' as string]: item.color }}
                >
                  <span>{item.text}</span>
                  {item.sparks && (
                    <i className="vfx-sparks">
                      <b /><b /><b /><b /><b /><b />
                    </i>
                  )}
                </div>
              ))}
            </div>
          )}
          {bolt && (
            <svg className="bolt-layer" width={G.W} height={G.H} key={bolt.key}>
              <polyline points={bolt.pts} stroke={bolt.lucid ? '#ffd27d' : uni.glow} strokeWidth={bolt.lucid ? '11' : '9'} opacity={bolt.lucid ? '.5' : '.35'} />
              <polyline
                points={bolt.pts}
                stroke={bolt.lucid ? '#fff6d6' : '#fff'}
                strokeWidth={bolt.lucid ? '3.2' : '2.6'}
                style={{ filter: `drop-shadow(0 0 6px ${bolt.lucid ? '#ffd27d' : uni.glow})` }}
              />
            </svg>
          )}
          {blockedBolt && (
            <svg className="bolt-layer is-blocked" width={G.W} height={G.H} key={blockedBolt.key} aria-hidden="true">
              <polyline
                points={blockedBolt.pts}
                stroke="rgba(239,68,68,.35)"
                strokeWidth="7"
                strokeDasharray="7 6"
              />
              <polyline
                points={blockedBolt.pts}
                stroke="#ff6b6b"
                strokeWidth="2.4"
                strokeDasharray="7 6"
              />
            </svg>
          )}
          {guideBoltPts && (
            <svg className="bolt-layer is-guide" width={G.W} height={G.H} aria-hidden="true">
              <polyline
                points={guideBoltPts}
                stroke="rgba(255, 210, 125, 0.34)"
                strokeWidth="8"
                strokeDasharray="7 6"
              />
              <polyline
                points={guideBoltPts}
                stroke="#ffd27d"
                strokeWidth="2.6"
                strokeDasharray="7 6"
              />
            </svg>
          )}
        </div>
      </div>
      <div className="whisper-slot" aria-live="polite">
        {whisper && phase === 'play' && (
          <div
            key={whisper.key}
            className="quote-whisper"
            style={{ ['--wq-c' as string]: whisper.color }}
            role="status"
          >
            <span className="quote-whisper-text">“{whisper.text}”</span>
            <span className="quote-whisper-by">— {whisper.by}</span>
          </div>
        )}
      </div>
      {(G.W > area.w + 8 || G.H > area.h + 8) && (phase === 'play' || phase === 'pause') && (
        <div className="scroll-hint" aria-hidden="true">
          {G.W > area.w + 8 && G.H > area.h + 8 ? '↔ 可滑动查看完整棋盘 ↕' : G.W > area.w + 8 ? '← 左右滑动查看完整棋盘 →' : '↑↓ 上下滑动查看完整棋盘'}
        </div>
      )}

      <div className="dock">
        <button ref={hintBtnRef} className="btn sm" onClick={useHint} disabled={phase !== 'play' || run.hints <= 0}>
          {en ? 'Hint' : '提示'}<span className="n">{run.hints}</span>
        </button>
        <button ref={shuffleBtnRef} className="btn sm" onClick={useShuffle} disabled={phase !== 'play' || run.shuffles <= 0}>
          {en ? 'Shuffle' : '洗牌'}<span className="n">{run.shuffles}</span>
        </button>
        <button ref={coffeeBtnRef} className="btn sm" onClick={useCoffee} disabled={phase !== 'play' || run.coffee <= 0}>
          ☕<span className="dock-coffee-label">{en ? ' Coffee' : ' 好咖啡'}</span><span className="n">{run.coffee}</span>
        </button>
        {cols > rows && (isCompact || orientPref !== 'auto') && (
          <button
            type="button"
            className="btn sm dock-orient-btn"
            onClick={() => {
              audio.uiClick();
              setOrientPref(transposed ? 'landscape' : 'portrait');
            }}
            title={transposed ? (en ? 'Switch to landscape board' : '切换回横版棋盘') : (en ? 'Switch to portrait board' : '切换为竖屏全屏铺满棋盘')}
          >
            {transposed ? (en ? '⇄ Portrait' : '⇄ 竖屏') : (en ? '⇄ Landscape' : '⇄ 横屏')}
          </button>
        )}
        {mobilePortrait && (
          <button
            type="button"
            className="btn sm dock-zoom-btn"
            onClick={() => {
              audio.uiClick();
              onProfile((p) => {
                const enteringLarge = p.settings.auto;
                return {
                  ...p,
                  settings: {
                    ...p.settings,
                    auto: !enteringLarge,
                    cardSize: enteringLarge ? Math.max(58, fit + 12) : p.settings.cardSize,
                  },
                };
              });
            }}
            title={settings.auto ? (en ? 'Large card mode (58px+)' : '切换大牌模式（58px+ 宽间距防误触，可滑动棋盘）') : (en ? 'Auto-fit screen' : '切回整屏自适应')}
          >
            {settings.auto ? (en ? '🔍 Large' : '🔍 大牌') : (en ? '⊡ Fit' : '⊡ 适屏')}
          </button>
        )}
        {mobilePortrait && selChar && (
          <button
            type="button"
            className="dock-sel-pill"
            onClick={() => setSel(null)}
            title={en ? 'Tap to deselect' : '点击取消选中'}
          >
            <Portrait id={selChar.id} className="dock-sel-art" />
            <span className="dock-sel-name">{en ? selChar.en : selChar.zh}</span>
            <span className="dock-sel-x" aria-hidden="true">×</span>
          </button>
        )}
        <div className="hovername">
          {silentPact ? (
            <span className="hover-hint">{en ? 'Silencio · Names hidden' : '静默俱乐部 · 角色名已隐藏'}</span>
          ) : hoverChar ? (
            en ? hoverChar.en : `${hoverChar.zh} · ${hoverChar.en}`
          ) : (
            <span className="hover-hint">{en ? 'Hover or tap a card for name' : '点按卡片查看角色名'}</span>
          )}
        </div>
      </div>

      <div className="toasts">
        {toasts.map((t) => (
          <div className="toast" key={t.key} style={{ borderColor: UNI[CHAR_MAP[t.t].u].glow }}>
            <Portrait id={t.t} className="art" />
            <div>
              <small>{en ? 'COLLECTED · NEW' : '已收录 NEW'}</small>
              {en ? CHAR_MAP[t.t].en : CHAR_MAP[t.t].zh}
            </div>
          </div>
        ))}
      </div>

      {phase === 'intro' && (
        <div className="overlay">
          <div className="panel panel-intro">
            <div className="eyebrow">
              {isDaily ? `DAILY CASE · ${dailyKey}` : boss ? `BOSS STAGE · LEVEL ${String(level.id).padStart(2, '0')}` : `LEVEL ${String(level.id).padStart(2, '0')} / ${LEVELS.length}`}
            </div>
            <h2>{isDaily ? (en ? `Daily Dream: ${level.en}` : `今日梦境：${level.zh}`) : (en ? level.en : level.zh)}</h2>
            <div className="sub">{en ? UNI[level.theme].en : level.en}</div>
            {!en && <p>{level.blurb}</p>}
            {boss && (
              <div className="boss-banner">
                <strong>❖ {en ? `Boss Rule · ${boss.titleEn}` : `终章规则 · ${boss.titleZh}`}</strong>
                <span>{en ? boss.descEn : boss.descZh}</span>
              </div>
            )}
            <div className="found-row" style={{ marginTop: 0 }}>
              {isDaily && <span className="tag bank">{en ? `Once daily · −15% time · ${TICKET_SYMBOL}+55` : `每日限定 1 次 · 限时 −15% · ${TICKET_SYMBOL}+55`}</span>}
              {mechanics(level, lang).length === 0 ? <span className="tag">{en ? 'Classic Rules' : '经典规则'}</span> : mechanics(level, lang).map((m) => <span className="tag" key={m}>{m}</span>)}
              <span className="tag">
                {en ? `Time ${fmt(previewTime)}` : `限时 ${fmt(previewTime)}`}
              </span>
              {wavePlan.triggers.length > 0 && (
                <span className="tag guest">{en ? `Waves ×${wavePlan.triggers.length}` : `红幕增援 ×${wavePlan.triggers.length}`}</span>
              )}
              {guests.length > 0 && <span className="tag guest">{en ? `Guests · ${guests.map((u) => UNI[u].en).join(', ')}` : `跨宇宙客串 · ${guests.map((u) => UNI[u].zh).join('、')}`}</span>}
              {!isDaily && carried.hints + carried.shuffles + carried.coffee > 0 && (
                <span className="tag bank">
                  {en ? 'Carryover' : '结转'}
                  {carried.hints > 0 && (en ? ` Hint+${carried.hints}` : ` 提示+${carried.hints}`)}
                  {carried.shuffles > 0 && (en ? ` Shuffle+${carried.shuffles}` : ` 洗牌+${carried.shuffles}`)}
                  {carried.coffee > 0 && (en ? ` Coffee+${carried.coffee}` : ` 咖啡+${carried.coffee}`)}
                </span>
              )}
            </div>
            {!isDaily && (
              <div className="companion-box">
                <div className="companion-head">
                  <span>{en ? '✦ Red Room Companion · Iconic Perk' : '✦ 红房间同行者 · 典藏天赋'}</span>
                  {companionPerk && companionId ? (
                    <b className="companion-active-name">{en ? `${CHAR_MAP[companionId]?.en} · ${companionPerk.titleEn}` : `${CHAR_MAP[companionId]?.zh} · ${companionPerk.titleZh}`}</b>
                  ) : (
                    <span className="pact-hint">{en ? 'Bring an unlocked animated character for a bonus' : '携带已解锁的动态角色获得专属加成'}</span>
                  )}
                </div>
                {unlockedCompanions.length > 0 ? (
                  <>
                    <div className="companion-row">
                      <button
                        type="button"
                        className={'companion-chip' + (!companionId ? ' on' : '')}
                        onClick={() => onProfile((p) => ({ ...p, companion: null }))}
                      >
                        {en ? 'None' : '无同行'}
                      </button>
                      {unlockedCompanions.map((id) => {
                        const ch = CHAR_MAP[id];
                        const on = companionId === id;
                        return (
                          <button
                            type="button"
                            key={id}
                            className={'companion-chip' + (on ? ' on' : '')}
                            onClick={() => onProfile((p) => ({ ...p, companion: on ? null : id }))}
                          >
                            <Portrait id={id} className="companion-chip-art" />
                            <span>{en ? ch.en : ch.zh}</span>
                          </button>
                        );
                      })}
                    </div>
                    {companionPerk && (
                      <div className="companion-perk-desc">
                        ✦ {en ? `${companionPerk.titleEn}: ${companionPerk.descEn}` : `${companionPerk.titleZh}：${companionPerk.descZh}`}
                      </div>
                    )}
                    {companionId && (() => {
                      const skins = getSkinsForChar(companionId);
                      if (skins.length === 0) return null;
                      const eqSkin = profile.equippedSkins?.[companionId] ?? null;
                      return (
                        <div className="companion-skin-row">
                          <span className="companion-skin-label">{en ? 'Skin' : '同行皮肤'}</span>
                          <button
                            type="button"
                            className={'companion-skin-chip' + (!eqSkin ? ' on' : '')}
                            onClick={() => {
                              audio.uiClick();
                              onProfile((p) => {
                                const nextEq = { ...(p.equippedSkins ?? {}) };
                                delete nextEq[companionId];
                                return { ...p, equippedSkins: nextEq };
                              });
                            }}
                          >
                            {en ? 'Default' : '原版立绘'}
                          </button>
                          {skins.map((sk) => {
                            const owned = (profile.unlockedSkins ?? []).includes(sk.id);
                            const active = eqSkin === sk.id;
                            return (
                              <button
                                key={sk.id}
                                type="button"
                                className={'companion-skin-chip' + (active ? ' on' : '') + (!owned ? ' locked' : '')}
                                disabled={!owned}
                                title={owned ? (en ? sk.en : `${sk.name} · ${sk.era}`) : (en ? `Unlock in Gallery (${sk.cost} tickets)` : `需在档案管理解锁（${sk.cost} 梦境票）`)}
                                onClick={() => {
                                  if (!owned) return;
                                  audio.uiClick();
                                  onProfile((p) => ({
                                    ...p,
                                    equippedSkins: { ...(p.equippedSkins ?? {}), [companionId]: sk.id },
                                  }));
                                }}
                              >
                                {!owned ? '🔒 ' : ''}{en ? sk.en : sk.name}
                              </button>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </>
                ) : (
                  <div className="companion-perk-desc muted">
                    {en ? `Unlock an Iconic animated character in the Gallery with ${TICKET_SYMBOL} tickets to bring them along.` : `在收藏馆用 ${TICKET_SYMBOL} 梦境票解锁典藏动态角色后，即可在此携其同行。`}
                  </div>
                )}
              </div>
            )}
            {!isDaily && (
              <div className="pact-box">
                <div className="pact-head">
                  <span>{en ? 'Dream Pacts · Optional Challenges' : '梦境契约 · 可选加难'}</span>
                  {selectedPacts.length > 0 ? (
                    <b className="pact-mult">
                      {en ? `Score ×${previewPactMult} · ${TICKET_SYMBOL} +${Math.round((previewTicketMult - 1) * 100)}%` : `得分 ×${previewPactMult} · ${TICKET_SYMBOL} +${Math.round((previewTicketMult - 1) * 100)}%`}
                    </b>
                  ) : (
                    <span className="pact-hint">{en ? 'Toggle to stack score multipliers' : '勾选叠加倍率，普通通关可不选'}</span>
                  )}
                </div>
                <div className="pact-grid">
                  {pactList.map((p) => {
                    const on = selectedPacts.includes(p.id);
                    return (
                      <button
                        type="button"
                        key={p.id}
                        className={'pact-chip' + (on ? ' on' : '')}
                        onClick={() => togglePact(p.id)}
                      >
                        <span className="pact-chip-name">{en ? p.en : p.zh}</span>
                        <span className="pact-chip-desc">{en ? p.descEn : p.descZh}</span>
                        <span className="pact-chip-mult">×{p.scoreMult}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            <small className="rules">
              {en
                ? 'Clear newly opened paths to trigger ⚡ Causal Chain (3 charges → ✦ Lucid Moment: freeze timer + 3-turn links) · Select a card to preview gravity & veil'
                : '消掉刚打通的新通路触发⚡因果连锁（充能 3 格进入✦清醒梦：停表 + 允许 3 拐弯）· 选中牌可预览重力与红幕变化'}
            </small>
            {dailyLocked && (
              <div className="carry-note">
                {en
                  ? `❖ Daily Dream already attempted (${dailyDoneOn(profile.progress.daily, dailyKey!) ? 'Cleared' : 'Attempted'}). Resets at 00:00.`
                  : `❖ 今日梦境资格已用尽（${dailyDoneOn(profile.progress.daily, dailyKey!) ? '已通关' : '已挑战'}），明日 00:00 刷新新棋盘。`}
              </div>
            )}
            <div className="row">
              <button className="btn" onClick={onExit}>
                {en ? 'Back' : '返回'}
              </button>
              {!dailyLocked && (
                <button
                  className="btn primary"
                  disabled={startingGame}
                  onClick={async () => {
                    if (startingGame) return;
                    setStartingGame(true);
                    audio.unlock();
                    lastMatch.current = 0;
                    companionHintsRef.current = 0;
                    wavesSpawnedRef.current = 0;
                    setWavesSpawned(0);
                    setFreshIds([]);
                    idleAcc.current = 0;
                    idleWarned.current = false;
                    mistakeStreakRef.current = 0;
                    if (isTodayDaily && dailyKey) {
                      onProfile((p) => ({
                        ...p,
                        progress: { ...p.progress, daily: markDailyAttempted(p.progress.daily, 'link', dailyKey) },
                      }));
                    }
                    let targetGrid = runRef.current.grid;
                    if (!isDaily && (selectedPacts.length > 0 || companionPerk)) {
                      const fresh0 = createStrategicRun(level, profile.bank ?? EMPTY_BANK, selectedPacts, dailyGrid, false);
                      const fresh = isTvMode() ? (() => { const b = Math.max(30, Math.round(fresh0.totalTime * 0.5)); return { ...fresh0, totalTime: fresh0.totalTime + b, timeLeft: fresh0.timeLeft + b }; })() : fresh0;
                      const nextRun = applyCompanionToRun(fresh, companionPerk);
                      targetGrid = nextRun.grid;
                      setRun(nextRun);
                    }
                    await preloadWithTimeout(
                      preloadBoardGrid(
                        targetGrid,
                        profile.equippedSkins,
                        companionId ? [companionId] : undefined,
                        (loaded, total) => setLoadProgress({ loaded, total }),
                      ),
                      15000,
                    );
                    await new Promise<void>((r) => requestAnimationFrame(() => r()));
                    setLoadProgress(null);
                    setStartingGame(false);
                    setPhase('play');
                  }}
                >
                  {startingGame
                    ? loadProgress && loadProgress.total > 0
                      ? (en
                          ? `Loading cards (${loadProgress.loaded}/${loadProgress.total})…`
                          : `牌面加载中 (${loadProgress.loaded}/${loadProgress.total})…`)
                      : (en ? 'Loading board…' : '牌面加载中…')
                    : selectedPacts.length > 0
                      ? (en ? `Start Pact (×${previewPactMult})` : `契约开始 (×${previewPactMult})`)
                      : isDaily
                        ? (en ? 'Start Daily (1 try)' : '开始今日挑战（限定 1 次）')
                        : (en ? 'Start' : '开始')}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      {phase === 'play' && companionId && CHAR_MAP[companionId] && (
        <div className={`companion-pet mood-${petMood}${petCollapsed ? ' collapsed' : ''}`} aria-live="polite">
          {!petCollapsed && petBubble && (
            <div className={`companion-bubble mood-${petMood}`}>
              {petBubble}
            </div>
          )}
          <div className="companion-pet-body">
            <button
              type="button"
              className="companion-pet-avatar"
              title={en ? `${CHAR_MAP[companionId].en}${companionPerk ? ` · ${companionPerk.titleEn}` : ''} (tap to interact)` : `${CHAR_MAP[companionId].zh}${companionPerk ? ` · ${companionPerk.titleZh}` : ''}（点击互动）`}
              aria-label={en ? `Companion ${CHAR_MAP[companionId].en}, tap to interact` : `同行者 ${CHAR_MAP[companionId].zh}，点击互动`}
              onClick={() => {
                audio.uiClick();
                if (petCollapsed) {
                  setPetCollapsed(false);
                }
                const ch = CHAR_MAP[companionId];
                const lines = en
                  ? [
                      companionPerk ? `${companionPerk.titleEn} active!` : `${ch.en} is right beside you.`,
                      'Steady your breath — the clue is right behind the curtain.',
                      'Prioritize the ⏳ crimson-gold cards for bonus score & time!',
                    ]
                  : [
                      companionPerk ? `${companionPerk.titleZh}生效中！` : `${ch.zh}正在一旁陪伴你。`,
                      ch.line.length > 34 ? ch.line.slice(0, 32) + '…' : ch.line,
                      '稳住呼吸，红幕的线索就在眼前。',
                      '优先清理带 ⏳ 的红金腐化牌，能拿双倍惊喜！',
                    ];
                const pick = lines[Math.floor(Math.random() * lines.length)];
                petSay(pick, 'happy', 2800);
              }}
            >
              <Portrait id={companionId} className="art" />
              <span className="companion-pet-tag">{en ? CHAR_MAP[companionId].en : CHAR_MAP[companionId].zh}</span>
            </button>
            <button
              type="button"
              className="companion-pet-toggle"
              aria-label={petCollapsed ? (en ? 'Expand companion' : '展开同行者') : (en ? 'Collapse companion' : '收起同行者')}
              title={petCollapsed ? (en ? 'Expand companion' : '展开同行者') : (en ? 'Collapse companion' : '收起同行者')}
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

      {phase === 'pause' && (
        <div className="overlay">
          <div className="panel">
            <div className="eyebrow">PAUSED</div>
            <h2>{resume && run.pairsDone === resume.pairsDone && run.timeLeft === resume.timeLeft ? tr.pausedResume : tr.pausedTitle}</h2>
            <p>{tr.pausedDesc}</p>
            <div className="row">
              <button className="btn" onClick={onExit}>
                {isDaily ? (en ? 'Leave' : '离开') : tr.saveAndLeave}
              </button>
              <button
                className="btn"
                onClick={() => {
                  audio.uiClick();
                  setShowSettings((s) => !s);
                }}
              >
                ⚙ {tr.settingsTitle}
              </button>
              <button
                className="btn"
                onClick={() => {
                  discard.current = true;
                  setShowSettings(false);
                  if (!isDaily) writeRun(null);
                  onRetry();
                }}
              >
                {tr.restartLevel}
              </button>
              <button
                className="btn primary"
                onClick={() => {
                  audio.unlock();
                  audio.uiClick();
                  setShowSettings(false);
                  setPhase('play');
                }}
              >
                {tr.resume}
              </button>
            </div>
          </div>
        </div>
      )}
      {phase === 'won' && result && (
        <div className="overlay overlay-won">
          <div className="panel panel-won">
            <div className="won-confetti" aria-hidden="true">
              {Array.from({ length: 12 }).map((_, idx) => (
                <i key={idx} style={{ '--ci': idx } as CSSProperties} />
              ))}
            </div>
            <div className="eyebrow">{isDaily ? 'DAILY CASE COMPLETE' : result.stars === 3 ? (en ? 'PERFECT CLEAR · 3 STARS' : 'PERFECT CLEAR · 三星达成') : 'STAGE CLEAR'}</div>
            <h2 className="won-title">
              {isDaily ? tr.dailyCleared : result.stars === 3 ? (en ? 'Perfect Clear!' : '完美破局！') : result.stars === 2 ? (en ? 'Well Played!' : '漂亮过关！') : (en ? 'Close Call Clear!' : '惊险通关！')}
            </h2>
            <div className="bigstar stars won-stars">
              {[1, 2, 3].map((i) => (
                <span key={i} className={i <= result.stars ? 'lit' : 'off'} style={{ '--star-i': i } as CSSProperties}>
                  ★
                </span>
              ))}
            </div>
            <p>
              {en ? 'Score ' : '得分 '}<b style={{ color: 'var(--vermilion)', fontSize: '1.3em' }}>{result.score}</b>
              {result.pactMult > 1 && <span className="won-pact-badge">{en ? `Pact ×${result.pactMult}` : `契约 ×${result.pactMult}`}</span>}
              <br />
              <span style={{ fontSize: '.85em', opacity: 0.8 }}>
                {en
                  ? `Time Bonus +${result.bonus} · Max Combo ×${Math.min(run.maxCombo, effectiveComboCap)}${result.maxCausal > 0 ? ` · Chain ×${result.maxCausal}` : ''} · Mistakes ${run.mistakes}`
                  : `时间奖励 +${result.bonus} · 最高连击 ×${Math.min(run.maxCombo, effectiveComboCap)}${result.maxCausal > 0 ? ` · 因果连锁 ×${result.maxCausal}` : ''} · 失误 ${run.mistakes} 次`}
              </span>
            </p>
            {isDaily ? (
              <div className="carry-note">
                {en ? 'Daily Dream recorded. A new board arrives tomorrow.' : '今日挑战已记录。明天会出现新的梦境。'}
              </div>
            ) : (
              <div className="carry-note">
                {result.carry.hints + result.carry.shuffles + result.carry.coffee > 0
                  ? (en
                      ? `Carryover: Hints ${result.carry.hints} · Shuffles ${result.carry.shuffles} · Coffee ${result.carry.coffee}`
                      : `下一关结转：提示 ${result.carry.hints} · 洗牌 ${result.carry.shuffles} · 咖啡 ${result.carry.coffee}`)
                  : (en ? 'All items used — no carryover.' : '本关道具已用完，下一关不结转')}
              </div>
            )}
            {result.creditsEarned > 0 && (() => {
              const target = nextRedeemTarget(profile.credits, profile.seen, profile.unlockedSprites);
              return (
                <div className="settle-ticket-box">
                  <div className="settle-ticket-gain">
                    <span className="ticket-mark">{TICKET_SYMBOL}</span>
                    <b>+{result.creditsEarned}</b>
                    <span className="settle-ticket-bal">{tr.settleCurrent(profile.credits)}</span>
                  </div>
                  {target && (
                    <div className="settle-ticket-goal">
                      <div className="settle-ticket-bar">
                        <i style={{ width: `${Math.round(target.progress * 100)}%` }} />
                      </div>
                      <span>
                        {target.missing === 0
                          ? tr.settleReady(en ? (CHAR_MAP[target.id]?.en ?? target.zh) : target.zh)
                          : tr.settleNeed(en ? (CHAR_MAP[target.id]?.en ?? target.zh) : target.zh, TICKET_SYMBOL, target.missing)}
                      </span>
                    </div>
                  )}
                </div>
              );
            })()}
            {result.cameoId && hasSprite(result.cameoId) && (
              <div className="game-won-cameo" aria-label={en ? `${CHAR_MAP[result.cameoId]?.en ?? result.cameoId} celebration` : `${CHAR_MAP[result.cameoId]?.zh ?? result.cameoId} 亮相庆祝`}>
                <SpriteCameo id={result.cameoId} variant={SPRITE_MAP[result.cameoId].motion} size={86} loop />
              </div>
            )}
            {result.found.length > 0 && (
              <>
                <div className="eyebrow">{tr.newChars}</div>
                <div className="found-row">
                  {result.found.map((t) => (
                    <button
                      type="button"
                      className="mini mini-btn"
                      key={t}
                      style={{ borderColor: UNI[CHAR_MAP[t].u].color }}
                      title={en ? `${CHAR_MAP[t].en} · View dossier` : `${CHAR_MAP[t].zh} · 点击查看档案与经典台词`}
                      aria-label={en ? `View ${CHAR_MAP[t].en}` : `查看 ${CHAR_MAP[t].zh} 的档案`}
                      onClick={() => setInspectChar(t)}
                    >
                      <Portrait id={t} className="art" />
                    </button>
                  ))}
                </div>
                <div className="found-hint">{en ? 'Tap portrait for film origin & quote' : '点击头像查看作品出处与经典台词'}</div>
              </>
            )}
            <div className="row">
              <button className="btn" onClick={onExit}>
                {isDaily ? (en ? 'Back' : '返回') : (en ? 'Levels' : '关卡')}
              </button>
              <button className="btn" onClick={() => setSharing(true)}>
                {tr.shareResult}
              </button>
              {!isTodayDaily && (
                <button className="btn" onClick={onRetry}>
                  {tr.playAgain}
                </button>
              )}
              {!isDaily && (levelId < LEVELS.length ? (
                <button className="btn primary" onClick={() => onNext(levelId + 1)}>
                  {tr.nextLevel}
                </button>
              ) : (
                <button className="btn primary" onClick={onExit}>
                  {tr.allClearBack}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      {sharing && result && (
        <ShareCard
          info={{
            kind: 'link',
            title: isDaily ? (en ? `Daily Dream · ${level.en}` : `今日梦境 · ${level.zh}`) : (en ? `Level ${levelId} · ${level.en}` : `第 ${levelId} 关 · ${level.zh}`),
            subtitle: en ? UNI[level.theme].en : level.en,
            score: result.score,
            stars: result.stars,
            lines: en
              ? [`${Math.round(result.timeLeft)}s left · Max Combo ×${Math.min(result.combo, COMBO_CAP)}`, `${result.mistakes} mistakes`]
              : [`剩余 ${Math.round(result.timeLeft)} 秒 · 最高连击 ×${Math.min(result.combo, COMBO_CAP)}`, `失误 ${result.mistakes} 次`],
            date: dailyKey ?? dateKey(),
            shareText: isDaily ? dailyResultShareText({ date: dailyKey ?? dateKey(), mode: 'link', score: result.score }) : undefined,
          }}
          onClose={() => setSharing(false)}
        />
      )}
      {inspectChar && CHAR_MAP[inspectChar] && (
        <CharacterDossierModal
          charId={inspectChar}
          profile={profile}
          onProfile={onProfile}
          onClose={() => setInspectChar(null)}
          onSelectChar={(id) => setInspectChar(id)}
          allowRedeem={false}
        />
      )}
      {phase === 'lost' && (() => {
        const remPairs = Math.max(0, run.pairsTotal - run.pairsDone);
        const pctDone = Math.min(99, Math.round((run.pairsDone / Math.max(1, run.pairsTotal)) * 100));
        const soClose = remPairs <= 3 || pctDone >= 75;
        return (
          <div className="overlay overlay-lost">
            <div className="panel panel-lost">
              <div className="eyebrow">{soClose ? (en ? 'SO CLOSE' : 'SO CLOSE · 功亏一篑') : (en ? "TIME'S UP · CURTAIN CLOSED" : "TIME'S UP · 红幕闭合")}</div>
              <h2 className="lost-title">{soClose ? (en ? `Only ${remPairs} pair${remPairs > 1 ? 's' : ''} left!` : `只差最后 ${remPairs} 对！`) : tr.timeUp}</h2>
              <div className="lost-progress-wrap" aria-label={en ? `Progress ${pctDone}%` : `本关进度 ${pctDone}%`}>
                <div className="lost-progress-meta">
                  <span>{en ? 'Cleared ' : '已完成 '}<b>{pctDone}%</b></span>
                  <span>{en ? '' : '仅差 '}<b>{remPairs}</b>{en ? ' pairs left' : ' 对'}</span>
                </div>
                <div className="lost-progress-bar">
                  <i style={{ width: `${pctDone}%` }} />
                </div>
              </div>
              <p className="lost-copy">
                {isTodayDaily
                  ? (en ? 'Daily Dream allows one attempt. A fresh board arrives at 00:00.' : '今日挑战仅限一次，明日 00:00 将刷新全新棋盘。')
                  : remPairs <= 3
                    ? (en ? 'The curtain was almost open — strike while the iron is hot and claim it!' : '红幕几乎已经为你拉开——趁现在手感正热，立刻再冲一次把这关拿下！')
                    : pctDone >= 65
                      ? (en ? `You cleared ${pctDone}% of the board — just one more push!` : `你已经清理了 ${pctDone}% 的棋盘，离过关只差临门一脚。`)
                      : (en ? '“We are like the dreamer who dreams.” Remember the layout and try again!' : '“我们都在梦里。”记住刚才的牌面分布，换个起手节奏再来一局！')}
              </p>
              <div className="row">
                <button className={isTodayDaily ? 'btn primary' : 'btn'} onClick={onExit}>
                  {isDaily ? (en ? 'Back' : '返回') : (en ? 'Levels' : '关卡')}
                </button>
                {!isTodayDaily && (
                  <button className="btn primary retry-cta" onClick={onRetry}>
                    ↻ {tr.tryAgain}
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
