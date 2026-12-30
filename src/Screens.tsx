import { useEffect, useState } from 'react';
import { audio, TRACKS } from './audio';
import { CHARACTERS, CHAR_MAP, UNI, UNIVERSES, type UniverseId } from './data/characters';
import { ARCHETYPES, CHARACTER_PROFILES, type ArchetypeId } from './data/characterProfiles';
import { CHARACTER_QUOTES } from './data/quotes';
import { evaluateStoryTapes } from './data/storyTapes';
import { TALISMANS } from './expedition/logic';
import { CharacterDossierModal } from './components/CharacterDossierModal';
import { CHAPTERS, CHAPTER_MASTERY_STARS, LEVELS } from './levels';
import { Portrait } from './art/Sprite';
import {
  CHARACTER_SKINS,
  MAX_SHOWCASE_SKINS,
  PLANNED_SKINS,
  SKIN_MAP,
  getHighestSkinTier,
  getSkinsForChar,
  skinTierLabel,
} from './data/skins';
import { hasSprite } from './data/sprites';
import {
  TIERS,
  TIER_ORDER,
  UNIVERSE_FIRST_LEVEL,
  getCharacterTier,
  tierCounts,
  type CharacterTier,
} from './data/tiers';
import {
  TICKET_SYMBOL,
  canAffordAnyLockedSprite,
  getSpriteCost,
  isSpriteUnlocked,
} from './data/economy';
import { getLang, t, tierLabel, universeLevelLabel } from './i18n';
import { mechanics } from './Game.tsx';
import { SettingsPanel } from './SettingsPanel';
import { HowTo } from './HowTo';
import { SaveTools } from './SaveTools';
import { guestCount, type Run } from './game';
import { getBossConfig } from './strategy';
import { toggleShowcaseSkin, type Save } from './storage';
import { dailyDoneSummary, dateKey, dailyPlan } from './daily';
import { currentStreak, dailyDoneOn, dailyDossierDoneOn, dailyQuizDoneOn, dailyMemoryDoneOn, collectionSummary } from './progress';

const FLOATERS: { id: string; x: string; y: string; rot: number; d: number; s: number }[] = [
  { id: 'cooper', x: '4%', y: '10%', rot: -2, d: 0, s: 1 },
  { id: 'laura', x: '11%', y: '56%', rot: 2, d: 1.2, s: 0.88 },
  { id: 'bob', x: '3%', y: '74%', rot: -1.5, d: 2.4, s: 0.82 },
  { id: 'giant', x: '84%', y: '10%', rot: 2, d: 0.6, s: 1 },
  { id: 'mystery', x: '88%', y: '50%', rot: -2, d: 1.8, s: 0.9 },
  { id: 'rabbit', x: '79%', y: '72%', rot: 1.5, d: 3, s: 0.84 },
  { id: 'audrey', x: '20%', y: '4%', rot: 1, d: 2, s: 0.72 },
  { id: 'frank', x: '72%', y: '4%', rot: -1, d: 3.4, s: 0.72 },
];

export function TitleScreen({
  profile,
  onProfile,
  savedRun,
  interacted,
  onContinue,
  onStart,
  onDaily,
  onQuiz,
  onQuizDaily,
  onMemory,
  onMemoryDaily,
  onDossier,
  onDossierDaily,
  onExpedition,
  onTapes,
  onCase,
  onGallery,
  onJournal,
  onReset,
}: {
  profile: Save;
  onProfile: (f: (p: Save) => Save) => void;
  savedRun: Run | null;
  interacted: boolean;
  onContinue: () => void;
  onStart: () => void;
  onDaily: () => void;
  onQuiz: () => void;
  onQuizDaily: () => void;
  onMemory: () => void;
  onMemoryDaily: () => void;
  onDossier: () => void;
  onDossierDaily: () => void;
  onExpedition: () => void;
  onTapes: () => void;
  onCase: () => void;
  onGallery: () => void;
  onJournal: () => void;
  onReset: () => void;
}) {
  const [showSet, setShowSet] = useState(false);
  const [showHow, setShowHow] = useState(false);
  useEffect(() => {
    if (!showSet && !showHow) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      if (showSet) setShowSet(false);
      else if (showHow) setShowHow(false);
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [showSet, showHow]);
  const tapeSummary = evaluateStoryTapes(profile);
  const expBest = profile.expeditionBest;
  const seenN = collectionSummary(profile.seen).have;
  const today = dateKey();
  const daily = dailyPlan(today);
  const dailyLevel = LEVELS.find((l) => l.id === daily.levelId);
  const doneToday = dailyDoneOn(profile.progress.daily, today);
  const quizDailyDone = dailyQuizDoneOn(profile.progress.daily, today);
  const memoryDailyDone = dailyMemoryDoneOn(profile.progress.daily, today);
  const streak = currentStreak(profile.progress.daily, today);
  const quizBest = profile.progress.quiz?.bestScore ?? 0;
  const memoryWins = Object.keys(profile.progress.memory?.best ?? {}).length;
  const levelCleared = Object.values(profile.progress.levels ?? {}).filter((r) => r.clears > 0).length;
  const dossierBest = profile.progress.dossier?.bestScore ?? 0;
  const dossierDailyDone = dailyDossierDoneOn(profile.progress.daily, today);
  const canRedeemNow = canAffordAnyLockedSprite(profile.credits, profile.seen, profile.unlockedSprites);
  const lang = getLang(profile.settings.lang);
  const tr = t(lang);
  const dailies = dailyDoneSummary(profile.progress, today, lang);
  const curTrackIdx = Math.max(0, Math.min(TRACKS.length - 1, profile.settings.track ?? 0));
  const curTrack = TRACKS[curTrackIdx];
  const isDarkRoom = Boolean(profile.settings.darkRoom);
  const musicOn = Boolean(profile.settings.music);

  const toggleDarkRoom = () => {
    onProfile((p) => ({
      ...p,
      settings: { ...p.settings, darkRoom: !p.settings.darkRoom },
    }));
  };

  const cycleTrack = () => {
    const next = (curTrackIdx + 1) % TRACKS.length;
    audio.unlock();
    audio.setTrack(next);
    if (!musicOn) audio.start();
    onProfile((p) => ({
      ...p,
      settings: { ...p.settings, track: next, music: true },
    }));
  };

  const toggleMusic = () => {
    const next = !musicOn;
    audio.unlock();
    if (next) audio.start();
    else audio.stop();
    onProfile((p) => ({
      ...p,
      settings: { ...p.settings, music: next },
    }));
  };

  const toggleLang = () => {
    onProfile((p) => ({
      ...p,
      settings: { ...p.settings, lang: lang === 'en' ? 'zh' : 'en' },
    }));
  };

  return (
    <div className="screen title-screen" style={{ ['--accent' as string]: '#c41e1e', ['--glow' as string]: '#c41e1e' }}>
      <header className="atmos-strip" aria-label={lang === 'en' ? 'Atmosphere controls' : '氛围快控'}>
        <div className="atmos-left">
          <span className="atmos-wordmark">{lang === 'en' ? 'LYNCH MATCH' : '红房间'}</span>
          <button type="button" className="atmos-chip atmos-ticket" onClick={onGallery} title={tr.ticketBalanceTip}>
            <span className="ticket-mark">{TICKET_SYMBOL}</span>
            <b className="tabular-nums">{profile.credits}</b>
          </button>
        </div>
        <div className="atmos-right">
          <button
            type="button"
            className={'atmos-chip' + (isDarkRoom ? ' is-active' : '')}
            onClick={toggleDarkRoom}
            title={lang === 'en' ? 'Toggle Red Room dark theme' : '一键切换暗夜红房间'}
          >
            <span aria-hidden="true">{isDarkRoom ? '◐' : '◑'}</span>
            <span>{isDarkRoom ? (lang === 'en' ? 'Paper' : '档案纸') : (lang === 'en' ? 'Red Room' : '红房间')}</span>
          </button>
          <button
            type="button"
            className="atmos-chip atmos-track"
            onClick={cycleTrack}
            title={lang === 'en' ? 'Next soundtrack' : '切换留声机曲目'}
          >
            <span aria-hidden="true">◎</span>
            <span>{lang === 'en' ? curTrack.sub : curTrack.name}</span>
          </button>
          <button
            type="button"
            className={'atmos-chip atmos-mute' + (musicOn ? ' is-active' : '')}
            onClick={toggleMusic}
            aria-label={musicOn ? (lang === 'en' ? 'Mute music' : '静音背景音乐') : (lang === 'en' ? 'Play music' : '开启背景音乐')}
          >
            {musicOn ? '♪' : '♪̸'}
          </button>
          <button
            type="button"
            className="atmos-chip atmos-lang"
            onClick={toggleLang}
            title={lang === 'en' ? 'Switch to Chinese' : '切换为英文'}
          >
            {lang === 'en' ? 'ZH' : 'EN'}
          </button>
        </div>
      </header>
      <div className="curtain" style={{ position: 'absolute', inset: 0 }} />
      <div className="floaters">
        {FLOATERS.map((f) => (
          <div
            key={f.id}
            className="floater"
            style={{
              left: f.x,
              top: f.y,
              width: 102 * f.s,
              animationDelay: f.d + 's',
              ['--rot' as string]: f.rot + 'deg',
            }}
          >
            <Portrait id={f.id} className="art" />
          </div>
        ))}
      </div>
      <div className="title-scroll">
        <div className="title-wrap">
          <div className="eyebrow">{tr.eyebrow(CHARACTERS.length)}</div>
          <h1 className="title-h">{tr.title}</h1>
          <div className="title-en">{tr.titleEn}</div>
          <p className="title-lead">
            {tr.titleLead(CHARACTERS.length)}
          </p>
          <div className="menu">
            {savedRun ? (
              <button className="btn primary menu-main" onClick={onContinue}>
                {tr.continueGame(savedRun.levelId)}
              </button>
            ) : (
              <button className="btn primary menu-main" onClick={onStart}>
                {tr.startLink}
                <span className="btn-sub">{tr.startSub(CHARACTERS.length, LEVELS.length)}</span>
              </button>
            )}

            <div className="menu-label">{lang === 'en' ? 'FLAGSHIP FEATURES' : '双旗舰核心'}</div>
            <div className="shelf shelf-flagship">
              <button className="shelf-card shelf-card-flag" onClick={onStart}>
                <span className="shelf-mark">01 / LINK</span>
                <b>{tr.gameLink}</b>
                <em>{tr.gameLinkDesc}</em>
                <span className="shelf-meta">{tr.gameLinkMeta(levelCleared, LEVELS.length)}</span>
              </button>
              <button className="shelf-card shelf-card-exp shelf-card-flag" onClick={onExpedition}>
                <span className="shelf-mark">02 / EXPEDITION</span>
                <b>{lang === 'en' ? 'Red Room Expedition' : '红房间四夜远征'}</b>
                <em>{lang === 'en' ? 'Seeded 4-night roguelike · Synergies & events' : '动态四夜肉鸽 · 遗物羁绊与夜幕抉择'}</em>
                <span className="shelf-meta">
                  {expBest?.wins
                    ? lang === 'en'
                      ? `${expBest.wins} clears · Best ${expBest.bestScore}`
                      : `已生还 ${expBest.wins} 次 · 最高 ${expBest.bestScore}`
                    : expBest?.bestNight
                      ? lang === 'en'
                        ? `Best Night ${expBest.bestNight}/4`
                        : `最高第 ${expBest.bestNight} / 4 夜`
                      : lang === 'en'
                        ? 'Roguelike 2.0'
                        : '全新肉鸽 2.0'}
                </span>
              </button>
            </div>

            <div className="menu-label">{lang === 'en' ? 'DARKROOM CASE FILES' : '暗房专案三模式'}</div>
            <div className="shelf shelf-cases">
              <button className="shelf-card" onClick={onMemory}>
                <span className="shelf-mark">03 / MEMORY</span>
                <b>{tr.gameMemory}</b>
                <em>{tr.gameMemoryDesc}</em>
                <span className="shelf-meta">{tr.gameMemoryMeta(memoryWins)}</span>
              </button>
              <button className="shelf-card" onClick={onQuiz}>
                <span className="shelf-mark">04 / QUIZ</span>
                <b>{tr.gameQuiz}</b>
                <em>{tr.gameQuizDesc}</em>
                <span className="shelf-meta">{tr.gameQuizMeta(quizBest)}</span>
              </button>
              <button className="shelf-card" onClick={onDossier}>
                <span className="shelf-mark">05 / DOSSIER</span>
                <b>{tr.gameDossier}</b>
                <em>{tr.gameDossierDesc}</em>
                <span className="shelf-meta">{tr.gameDossierMeta(dossierBest)}</span>
              </button>
            </div>

            <div className="menu-label">{tr.dailyLabel}</div>
            <div className="menu-daily-row">
              <button className="btn menu-daily-btn" onClick={onDaily}>
                {tr.dailyLink}
                <span className="btn-sub">{doneToday ? tr.dailyDone : (lang === 'en' ? (dailyLevel?.en ?? `Lv. ${daily.levelId}`) : (dailyLevel?.zh ?? `第 ${daily.levelId} 关`))}</span>
              </button>
              <button className="btn menu-daily-btn" onClick={onMemoryDaily}>
                {tr.dailyMemory}
                <span className="btn-sub">{memoryDailyDone ? tr.dailyDone : tr.dailyMemorySub}</span>
              </button>
              <button className="btn menu-daily-btn" onClick={onQuizDaily}>
                {tr.dailyQuiz}
                <span className="btn-sub">{quizDailyDone ? tr.dailyDone : tr.dailyQuizSub}</span>
              </button>
              <button className="btn menu-daily-btn" onClick={onDossierDaily}>
                {tr.dailyDossier}
                <span className="btn-sub">{dossierDailyDone ? tr.dailyDone : tr.dailyDossierSub}</span>
              </button>
            </div>
            <div className="menu-streak">
              {streak > 0 ? tr.streakActive(streak) : tr.streakIdle}
              <span className="menu-streak-dots" aria-label={tr.todayCount(dailies.done, dailies.total)}>
                {dailies.items.map((it) => (
                  <i key={it.id} className={it.done ? 'on' : ''} title={`${it.label}${it.done ? ` · ${tr.dailyDone}` : ''}`} />
                ))}
                <em>{tr.todayCount(dailies.done, dailies.total)}</em>
              </span>
            </div>

            <div className="menu-links">
              <button className="btn" onClick={onJournal}>
                {tr.journal}
                <span className="btn-sub">{tr.journalSub}</span>
              </button>
              <button className="btn menu-gal-btn" onClick={onTapes}>
                {lang === 'en' ? `Missing Tapes (${tapeSummary.unlockedIds.length}/${tapeSummary.total})` : `失踪磁带 (${tapeSummary.unlockedIds.length}/${tapeSummary.total})`}
                <span className="btn-sub">{lang === 'en' ? 'Cross-mode narrative' : '跨模式录音档案'}</span>
                {tapeSummary.unreadIds.length > 0 && <span className="menu-dot" aria-label="Unread tapes" />}
              </button>
              <button className="btn" onClick={onCase}>
                {tr.caseBoard}
                <span className="btn-sub">{tr.caseBoardSub}</span>
              </button>
            </div>
            <div className="menu-links">
              <button className="btn menu-gal-btn" onClick={onGallery}>
                {tr.gallery(seenN, CHARACTERS.length)}
                {canRedeemNow && <span className="menu-dot" aria-label="Redeemable" />}
              </button>
              <button className="btn" onClick={() => setShowHow(true)}>
                {tr.howTo}
              </button>
              <button className="btn" onClick={() => setShowSet(true)}>
                {tr.settings}
              </button>
            </div>
          </div>
          {!interacted && <div className="title-sound-hint">{tr.soundHint}</div>}
          <p className="title-disclaimer">{tr.disclaimer}</p>
        </div>
      </div>
      <div className="chev title-chev" />
      {showSet && (
        <div className="overlay">
          <div className="panel">
            <button className="close" onClick={() => setShowSet(false)} aria-label={tr.close}>
              ✕
            </button>
            <div className="eyebrow">SETTINGS</div>
            <h2>{tr.settingsTitle}</h2>
            <SettingsPanel profile={profile} onProfile={onProfile} />
            <h4 className="settings-subhead">
              {tr.saveDataHead}
            </h4>
            <SaveTools profile={profile} lang={lang} onImport={(next) => onProfile(() => next)} />
            <div className="row">
              <button
                className="btn sm"
                onClick={() => {
                  if (confirm(tr.clearSaveConfirm)) onReset();
                }}
              >
                {tr.clearSave}
              </button>
              <button className="btn primary sm" onClick={() => setShowSet(false)}>
                {tr.done}
              </button>
            </div>
            <p className="panel-footnote">{tr.saveFootnote}</p>
          </div>
        </div>
      )}
      {showHow && <HowTo lang={lang} onClose={() => setShowHow(false)} />}
    </div>
  );
}

export function LevelSelect({
  profile,
  onBack,
  onPlay,
}: {
  profile: Save;
  onBack: () => void;
  onPlay: (id: number) => void;
}) {
  const totalStars = LEVELS.reduce((a, l) => a + (profile.stars[l.id] || 0), 0);
  const lang = getLang(profile.settings.lang);
  const tr = t(lang);
  return (
    <div className="screen levels-screen">
      <div className="topbar">
        <button className="btn sm" onClick={onBack}>
          {tr.back}
        </button>
        <h2>{tr.selectLevel}</h2>
        <div style={{ flex: 1 }} />
        <div className="stars">
          ★ {totalStars} / {LEVELS.length * 3}
        </div>
      </div>
      <div className="scroll">
        {CHAPTERS.map((chapter) => {
          const chapterLevels = LEVELS.filter((l) => l.id >= chapter.firstLevel && l.id <= chapter.lastLevel);
          const cleared = chapterLevels.filter((l) => (profile.stars[l.id] ?? 0) > 0).length;
          const stars = chapterLevels.reduce((sum, l) => sum + (profile.stars[l.id] ?? 0), 0);
          const mastered = stars >= CHAPTER_MASTERY_STARS;
          return (
            <section className="chapter-section" key={chapter.id}>
              <header className="chapter-head">
                <div>
                  <div className="eyebrow">{chapter.subtitle} · {String(chapter.firstLevel).padStart(2, '0')}–{String(chapter.lastLevel).padStart(2, '0')}</div>
                  <h3>{lang === 'en' ? chapter.titleEn : chapter.title}</h3>
                  <p>{lang === 'en' ? chapter.focusEn : chapter.focus}</p>
                </div>
                <div className="chapter-progress">
                  <b>{cleared}/{chapterLevels.length}</b> {tr.cleared}
                  <span className={mastered ? 'chapter-mastered' : ''}>★ {stars}/{chapterLevels.length * 3} · {mastered ? tr.mastered : tr.masterGoal(CHAPTER_MASTERY_STARS)}</span>
                </div>
              </header>
              <div className="lv-grid">
                {chapterLevels.map((l) => {
                  const locked = l.id > profile.unlocked;
                  const st = profile.stars[l.id] || 0;
                  const u = UNI[l.theme];
                  const mech = mechanics(l, lang);
                  const bossCfg = getBossConfig(l.id);
                  const bestPact = profile.progress.levels[l.id]?.bestPactMult ?? 0;
                  return (
                    <button
                      key={l.id}
                      className={'lv-card' + (locked ? ' locked' : '') + (bossCfg ? ' boss' : '')}
                      style={{ ['--accent' as string]: u.color, ['--glow' as string]: u.glow }}
                      disabled={locked}
                      onClick={() => onPlay(l.id)}
                    >
                      <span className="no">{String(l.id).padStart(2, '0')}</span>
                      <h3>{locked ? (lang === 'en' ? '???' : '？？？') : (lang === 'en' ? l.en : l.zh)}</h3>
                      <div className="en">{locked ? (lang === 'en' ? 'Locked' : 'Locked') : (lang === 'en' ? UNI[l.theme].en : l.en)}</div>
                      <div className="tags">
                        {!locked && bossCfg && <span className="tag boss-tag">❖ BOSS · {lang === 'en' ? bossCfg.titleEn : bossCfg.titleZh}</span>}
                        {!locked && bestPact > 1 && <span className="tag pact-tag">{lang === 'en' ? `Pact ×${bestPact}` : `契约 ×${bestPact}`}</span>}
                        {!locked && <span className="tag">{l.cols}×{l.rows}</span>}
                        {!locked && mech.map((m) => <span className="tag" key={m}>{m}</span>)}
                        {!locked && guestCount(l) > 0 && <span className="tag guest">{tr.guestTag(guestCount(l))}</span>}
                      </div>
                      <div className="stars lv-stars-row">
                        {locked ? (
                          <span className="lv-locked-note">{tr.unlockPrev}</span>
                        ) : (
                          [1, 2, 3].map((i) => <span key={i} className={i <= st ? '' : 'off'}>★</span>)
                        )}
                        {!locked && profile.best[l.id] ? <span className="lv-best-note">{tr.bestScore(profile.best[l.id])}</span> : null}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

export function Gallery({
  profile,
  onProfile,
  onBack,
}: {
  profile: Save;
  onProfile?: (f: (p: Save) => Save) => void;
  onBack: () => void;
}) {
  const [section, setSection] = useState<'characters' | 'expedition'>('characters');
  const [tab, setTab] = useState<'all' | UniverseId>('all');
  const [tierFilter, setTierFilter] = useState<'all' | CharacterTier>('all');
  const [archFilter, setArchFilter] = useState<'all' | ArchetypeId>('all');
  const [detail, setDetail] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'seen' | 'missing' | 'redeem' | 'quoted'>('all');
  const [query, setQuery] = useState('');

  const openDetail = (id: string) => {
    setDetail(id);
  };

  const exp = profile.expeditionBest;
  const relicsSeenSet = new Set(exp?.relicsSeen ?? []);
  const relicCounts = exp?.relicCounts ?? {};
  const expHistory = exp?.history ?? [];
  const favRelicId = Object.entries(relicCounts).sort((a, b) => b[1] - a[1])[0]?.[0];
  const favRelic = favRelicId ? TALISMANS.find((tl) => tl.id === favRelicId) : null;

  const allCounts = tierCounts(CHARACTERS.map((c) => c.id));
  const list = CHARACTERS.filter((c) => {
    const matchesUniverse = tab === 'all' || c.u === tab;
    const matchesTier = tierFilter === 'all' || getCharacterTier(c.id) === tierFilter;
    const prof = CHARACTER_PROFILES[c.id];
    const matchesArch = archFilter === 'all' || prof?.archetype === archFilter;
    const seen = (profile.seen[c.id] ?? 0) > 0;
    const redeemable = hasSprite(c.id) && !isSpriteUnlocked(c.id, profile.unlockedSprites);
    const hasQuote = Boolean(CHARACTER_QUOTES[c.id]);
    const matchesStatus =
      filter === 'all' ||
      (filter === 'seen'
        ? seen
        : filter === 'missing'
          ? !seen
          : filter === 'quoted'
            ? hasQuote
            : redeemable);
    const needle = query.trim().toLocaleLowerCase();
    const matchesQuery =
      !needle ||
      `${c.zh} ${c.en} ${c.work} ${prof?.actor ?? ''} ${prof?.roleZh ?? ''} ${prof?.roleEn ?? ''}`
        .toLocaleLowerCase()
        .includes(needle);
    return matchesUniverse && matchesTier && matchesArch && matchesStatus && matchesQuery;
  });
  const seenN = CHARACTERS.filter((c) => (profile.seen[c.id] ?? 0) > 0).length;
  const lang = getLang(profile.settings.lang);
  const en = lang === 'en';
  const tr = t(lang);
  return (
    <div className="screen gallery-screen">
      <div className="topbar">
        <button className="btn sm" onClick={onBack}>
          {tr.back}
        </button>
        <h2>{tr.galleryTitle}</h2>
        <div style={{ flex: 1 }} />
        <div className="ticket-pill" title={tr.ticketBalanceTip}>
          <span className="ticket-mark">{TICKET_SYMBOL}</span>
          <b>{profile.credits}</b>
        </div>
        <div className="stat gallery-count">
          {section === 'characters' ? (
            <>
              {tr.collectedCount} <b>{seenN}</b> / {CHARACTERS.length}
            </>
          ) : (
            <>
              {en ? 'Relics' : '遗物'} <b>{relicsSeenSet.size}</b> / {TALISMANS.length}
            </>
          )}
        </div>
      </div>

      <div className="seg gallery-section-seg" role="tablist" aria-label={en ? 'Archive Sections' : '档案室分区'}>
        <button
          type="button"
          role="tab"
          aria-selected={section === 'characters'}
          className={'seg-btn' + (section === 'characters' ? ' on' : '')}
          onClick={() => setSection('characters')}
        >
          {en ? 'Character Files' : '角色档案'} <span className="seg-n">{seenN}/{CHARACTERS.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={section === 'expedition'}
          className={'seg-btn' + (section === 'expedition' ? ' on' : '')}
          onClick={() => setSection('expedition')}
        >
          {en ? 'Expedition Relics & Log' : '四夜远征 · 遗物与战绩'} <span className="seg-n">{relicsSeenSet.size}/{TALISMANS.length}</span>
        </button>
      </div>

      {section === 'expedition' ? (
        <div className="scroll">
          <div className="exp-archive-wrap">
            <section className="exp-archive-stats">
              <div className="exp-archive-stat">
                <span>{en ? 'Expedition Clears' : '全四夜生还'}</span>
                <b>{exp?.wins ?? 0}</b>
              </div>
              <div className="exp-archive-stat">
                <span>{en ? 'Farthest Night' : '最远抵达'}</span>
                <b>{en ? `Night ${exp?.bestNight ?? 0} / 4` : `第 ${exp?.bestNight ?? 0} / 4 夜`}</b>
              </div>
              <div className="exp-archive-stat">
                <span>{en ? 'Best Score' : '最高总分'}</span>
                <b>{exp?.bestScore ?? 0}</b>
              </div>
              <div className="exp-archive-stat">
                <span>{en ? 'Total Runs' : '累计出征'}</span>
                <b>{exp?.runs ?? 0}</b>
              </div>
              <div className="exp-archive-stat">
                <span>{en ? 'Relics Discovered' : '遗物图鉴'}</span>
                <b>{relicsSeenSet.size} / {TALISMANS.length}</b>
              </div>
              <div className="exp-archive-stat">
                <span>{en ? 'Signature Relic' : '最常携带'}</span>
                <b>
                  {favRelic
                    ? `${favRelic.mark} ${en ? favRelic.titleEn : favRelic.titleZh}`
                    : en
                      ? '—'
                      : '暂无'}
                </b>
              </div>
            </section>

            <section className="exp-archive-section">
              <div className="exp-archive-head">
                <div>
                  <div className="eyebrow">{en ? 'RELIQUARY · 10 LYNCHIAN TALISMANS' : 'RELIQUARY · 林奇遗物图鉴'}</div>
                  <h3>{en ? 'Red Room Talismans' : '红房间遗物收藏'}</h3>
                </div>
                <span className="exp-archive-badge">
                  {Math.round((relicsSeenSet.size / TALISMANS.length) * 100)}%
                </span>
              </div>
              <div className="exp-relic-codex-grid">
                {TALISMANS.map((tl) => {
                  const unlocked = relicsSeenSet.has(tl.id);
                  const picks = relicCounts[tl.id] ?? 0;
                  return (
                    <article
                      key={tl.id}
                      className={'exp-codex-card' + (unlocked ? ' unlocked' : ' locked')}
                    >
                      <div className="exp-codex-top">
                        <span className="exp-codex-mark" aria-hidden="true">{unlocked ? tl.mark : '?'}</span>
                        <div className="exp-codex-titles">
                          <strong>{unlocked ? (en ? tl.titleEn : tl.titleZh) : (en ? '???' : '？？？')}</strong>
                          <span>{unlocked ? (en ? '' : tl.titleEn) : (en ? 'Undiscovered Relic' : '未收录遗物')}</span>
                        </div>
                        {unlocked && picks > 0 && (
                          <span className="exp-codex-picks">
                            {en ? `×${picks}` : `拾取 ${picks} 次`}
                          </span>
                        )}
                      </div>
                      {unlocked ? (
                        <>
                          <p className="exp-codex-effect">{en ? tl.effectEn : tl.effectZh}</p>
                          <p className="exp-codex-flavor">{en ? tl.flavorEn : tl.flavorZh}</p>
                        </>
                      ) : (
                        <p className="exp-codex-flavor">
                          {en
                            ? 'Draft this talisman between nights in Red Room Expedition to unlock its archive entry.'
                            : '在「红房间四夜远征」的夜幕间隙三选一拾取该遗物后，自动收录至档案室。'}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>

            <section className="exp-archive-section">
              <div className="exp-archive-head">
                <div>
                  <div className="eyebrow">{en ? 'EXPEDITION LOG · RECENT RUNS' : 'EXPEDITION LOG · 历史出征战绩'}</div>
                  <h3>{en ? 'Recent Four-Night Runs' : '最近远征档案'}</h3>
                </div>
                <span className="exp-archive-badge">
                  {en ? `${expHistory.length} records` : `${expHistory.length} 条记录`}
                </span>
              </div>
              {expHistory.length === 0 ? (
                <p className="gallery-empty">
                  {en
                    ? 'No expedition runs logged yet. Enter Red Room Expedition from the main menu to start your first run.'
                    : '尚未记录四夜远征战绩。前往主菜单进入「红房间四夜远征」即可在此留存每次构筑与得分。'}
                </p>
              ) : (
                <div className="exp-history-list">
                  {expHistory.map((run, idx) => (
                    <div key={`${run.at}-${idx}`} className={'exp-history-row' + (run.won ? ' won' : '')}>
                      <div className="exp-history-main">
                        <span className={'exp-history-pill' + (run.won ? ' won' : '')}>
                          {run.won
                            ? en
                              ? 'CLEARED 4/4'
                              : '全四夜生还'
                            : en
                              ? `NIGHT ${run.nightReached}/4`
                              : `止步第 ${run.nightReached} / 4 夜`}
                        </span>
                        <b className="exp-history-score">{run.score.toLocaleString()} {en ? 'pts' : '分'}</b>
                        <span className="exp-history-date">{run.date || '—'}</span>
                      </div>
                      <div className="exp-history-relics">
                        {run.relics.length === 0 ? (
                          <span className="exp-history-empty">
                            {en ? 'No relics drafted' : '未携带遗物'}
                          </span>
                        ) : (
                          run.relics.map((rid) => {
                            const tl = TALISMANS.find((tItem) => tItem.id === rid);
                            return (
                              <span key={rid} className="exp-relic-chip">
                                {tl ? `${tl.mark} ${en ? tl.titleEn : tl.titleZh}` : rid}
                              </span>
                            );
                          })
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      ) : (
        <>
          <section className="gallery-showcase" aria-label={en ? 'Gallery Showcase' : '收藏馆橱窗'}>
            <div className="showcase-head">
              <div className="showcase-title-group">
                <b>{en ? 'Gallery Showcase' : '收藏馆橱窗'}</b>
                <span className="showcase-meta">
                  {(profile.showcaseSkins ?? []).length}/{MAX_SHOWCASE_SKINS} {en ? 'pinned' : '陈列'}
                  {' · '}
                  {en
                    ? `${profile.unlockedSkins.length}/${CHARACTER_SKINS.length} skins owned`
                    : `已解锁皮肤 ${profile.unlockedSkins.length}/${CHARACTER_SKINS.length}`}
                </span>
              </div>
              <span className="showcase-hint">
                {en
                  ? 'Open any character dossier to pin unlocked skins'
                  : '打开角色档案即可将已解锁皮肤放入展柜'}
              </span>
            </div>
            <div className="showcase-grid">
              {Array.from({ length: MAX_SHOWCASE_SKINS }, (_, idx) => {
                const skinId = (profile.showcaseSkins ?? [])[idx];
                const skin = skinId ? SKIN_MAP[skinId] : undefined;
                const char = skin ? CHAR_MAP[skin.charId] : undefined;
                if (!skin || !char) {
                  return (
                    <div key={`empty-${idx}`} className="showcase-slot is-empty">
                      <span className="showcase-slot-idx">0{idx + 1}</span>
                      <span className="showcase-empty-label">{en ? 'Empty Plinth' : '空展位'}</span>
                    </div>
                  );
                }
                return (
                  <div key={skin.id} className={`showcase-slot is-filled is-${skin.tier}`}>
                    <button
                      type="button"
                      className="showcase-slot-main"
                      onClick={() => openDetail(skin.charId)}
                      title={en ? `Open ${char.en}` : `查看「${char.zh}」档案`}
                    >
                      <div className="showcase-thumb">
                        <Portrait id={skin.charId} skinId={skin.id} className="showcase-thumb-img" />
                        <span className={`skin-tier-corner is-${skin.tier}`}>
                          {skin.tier === 'prestige' ? 'Ⅲ' : skin.tier === 'collector' ? 'Ⅱ' : 'Ⅰ'}
                        </span>
                      </div>
                      <div className="showcase-copy">
                        <span className="showcase-char">{en ? char.en : char.zh}</span>
                        <span className="showcase-skin">{en ? skin.en : skin.name}</span>
                        <span className={`skin-tier-pill is-${skin.tier}`}>{skinTierLabel(skin.tier, lang)}</span>
                      </div>
                    </button>
                    <button
                      type="button"
                      className="showcase-unpin"
                      aria-label={en ? `Remove ${skin.en} from showcase` : `撤下「${skin.name}」`}
                      title={en ? 'Remove from showcase' : '撤下橱窗'}
                      onClick={() => onProfile?.((p) => toggleShowcaseSkin(p, skin.id))}
                    >
                      ×
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
          <div className="tabs">
        <button className={'tab' + (tab === 'all' ? ' on' : '')} style={{ ['--c' as string]: '#141210' }} onClick={() => setTab('all')}>
          {tr.all}
        </button>
        {UNIVERSES.map((u) => {
          const total = CHARACTERS.filter((c) => c.u === u.id).length;
          const got = CHARACTERS.filter((c) => c.u === u.id && (profile.seen[c.id] ?? 0) > 0).length;
          return (
            <button key={u.id} className={'tab' + (tab === u.id ? ' on' : '')} style={{ ['--c' as string]: u.color }} onClick={() => setTab(u.id)}>
              {lang === 'en' ? u.en : u.zh} {got}/{total}
            </button>
          );
        })}
      </div>
      <div className="gallery-tools">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={tr.searchPlaceholder}
          aria-label={tr.searchPlaceholder}
        />
        <div className="gallery-tier-filter" role="group" aria-label={tr.allTiers}>
          <button className={'btn sm' + (tierFilter === 'all' ? ' on' : '')} onClick={() => setTierFilter('all')}>
            {tr.allTiers}
          </button>
          {TIER_ORDER.map((tid) => (
            <button
              key={tid}
              className={`btn sm tier-chip tier-${tid}` + (tierFilter === tid ? ' on' : '')}
              onClick={() => setTierFilter(tid)}
            >
              {TIERS[tid].short} · {tierLabel(tid, lang)} {allCounts[tid]}
            </button>
          ))}
        </div>
        <div className="gallery-arch-filter" role="group" aria-label={lang === 'en' ? 'Archetype' : '角色原型'}>
          <button className={'btn sm' + (archFilter === 'all' ? ' on' : '')} onClick={() => setArchFilter('all')}>
            {lang === 'en' ? 'All Roles' : '全部原型'}
          </button>
          {(Object.keys(ARCHETYPES) as ArchetypeId[]).map((aid) => (
            <button
              key={aid}
              className={'btn sm' + (archFilter === aid ? ' on' : '')}
              onClick={() => setArchFilter(aid)}
            >
              {ARCHETYPES[aid].mark} {lang === 'en' ? ARCHETYPES[aid].en : ARCHETYPES[aid].zh}
            </button>
          ))}
        </div>
        <div className="gallery-status" role="group" aria-label="Status">
          {(['all', 'seen', 'missing', 'quoted', 'redeem'] as const).map((value) => (
            <button key={value} className={'btn sm' + (filter === value ? ' on' : '')} onClick={() => setFilter(value)}>
              {value === 'all'
                ? tr.filterAll
                : value === 'seen'
                  ? tr.filterSeen
                  : value === 'missing'
                    ? tr.filterMissing
                    : value === 'quoted'
                      ? lang === 'en'
                        ? 'With Quotes'
                        : '含考证台词'
                      : tr.filterRedeem}
            </button>
          ))}
          <span>{tr.countPeople(list.length)}</span>
        </div>
      </div>
      <div className="scroll">
        {list.length === 0 ? <p className="gallery-empty">{tr.emptyGallery}</p> : (
          <div className="gal-grid">
            {list.map((c) => {
              const got = (profile.seen[c.id] ?? 0) > 0;
              const tier = getCharacterTier(c.id);
              const tierMeta = TIERS[tier];
              const animated = hasSprite(c.id);
              const unlocked = animated && isSpriteUnlocked(c.id, profile.unlockedSprites);
              const cost = animated ? getSpriteCost(c.id) : 0;
              const charSkins = getSkinsForChar(c.id);
              const highestSkinTier = getHighestSkinTier(c.id);
              const hasEquippedSkin = Boolean(profile.equippedSkins?.[c.id]);
              return (
                <button
                  key={c.id}
                  className={`gal-card tier-${tier}` + (got ? '' : ' locked')}
                  style={{ ['--c' as string]: UNI[c.u].color }}
                  onClick={() => got && openDetail(c.id)}
                  aria-label={got ? `${lang === 'en' ? c.en : c.zh} (${tierLabel(tier, lang)})` : tr.locked}
                >
                  <span className={`gal-tier-badge tier-${tier}`}>{tierMeta.short} · {tierLabel(tier, lang)}</span>
                  {charSkins.length > 0 && (
                    <span className={`gal-skin-badge${hasEquippedSkin ? ' is-equipped' : ''}${highestSkinTier ? ` is-${highestSkinTier}` : ''}`}>
                      {hasEquippedSkin
                        ? lang === 'en'
                          ? '✦ Skin'
                          : '✦ 换装'
                        : lang === 'en'
                          ? `Skin ×${charSkins.length}`
                          : `皮肤 ×${charSkins.length}`}
                    </span>
                  )}
                  {animated && (
                    <span className={`gal-sprite-badge${unlocked ? ' is-unlocked' : ' is-locked'}`}>
                      {unlocked ? tr.badgeDynamic : `${TICKET_SYMBOL} ${cost}`}
                    </span>
                  )}
                  <div className="frame">
                    <Portrait id={c.id} className="art" />
                  </div>
                  <div className="cap">
                    {got ? (lang === 'en' ? c.en : c.zh) : (lang === 'en' ? '???' : '？？？')}
                    <i>{got ? (lang === 'en' ? UNI[c.u].en : c.en) : `${lang === 'en' ? UNI[c.u].en : UNI[c.u].zh} · ${universeLevelLabel(UNIVERSE_FIRST_LEVEL[c.u], lang)}`}</i>
                  </div>
                </button>
              );
            })}
          </div>
        )}
        {PLANNED_SKINS.length > 0 && tab === 'all' && tierFilter === 'all' && archFilter === 'all' && filter === 'all' && !query.trim() && (
          <section className="planned-skins-section" aria-label={en ? 'Upcoming Darkroom Skins' : '第二批暗房皮肤预告'}>
            <div className="planned-skins-head">
              <b>{en ? 'Batch 2 Darkroom Preview' : '第二批典藏皮肤 · 暗房预告'}</b>
              <span>{en ? `${PLANNED_SKINS.length} iconic editions developing` : `共 ${PLANNED_SKINS.length} 款稀有角色皮肤冲印中`}</span>
            </div>
            <div className="planned-skins-grid">
              {PLANNED_SKINS.map((ps) => {
                const ch = CHAR_MAP[ps.charId];
                if (!ch) return null;
                return (
                  <div key={ps.id} className={`planned-skin-card is-${ps.tier}`}>
                    <div className="planned-skin-thumb">
                      <Portrait id={ps.charId} className="planned-skin-img" />
                      <span className={`skin-tier-corner is-${ps.tier}`}>
                        {ps.tier === 'prestige' ? 'Ⅲ' : ps.tier === 'collector' ? 'Ⅱ' : 'Ⅰ'}
                      </span>
                    </div>
                    <div className="planned-skin-info">
                      <div className="planned-skin-top">
                        <span className={`skin-tier-pill is-${ps.tier}`}>{skinTierLabel(ps.tier, lang)}</span>
                        <span className="planned-skin-status">{en ? 'Developing' : '冲印中'}</span>
                      </div>
                      <b className="planned-skin-name">{en ? ch.en : ch.zh}</b>
                      <span className="planned-skin-title">{en ? ps.en : ps.name}</span>
                      <p className="planned-skin-note">{en ? ps.noteEn : ps.note}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
      {detail && (
        <CharacterDossierModal
          charId={detail}
          profile={profile}
          onProfile={onProfile}
          onClose={() => setDetail(null)}
          onSelectChar={(id) => openDetail(id)}
          allowRedeem
        />
      )}
        </>
      )}
    </div>
  );
}
