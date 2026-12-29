import { useEffect, useMemo, useRef, useState } from 'react';
import { Portrait } from './art/Sprite';
import { audio } from './audio';
import { CharacterDossierModal } from './components/CharacterDossierModal';
import { CHAR_MAP, UNI } from './data/characters';
import { charWork } from './data/lines.en';
import { evaluateStoryTapes, STORY_TAPES, type StoryTape } from './data/storyTapes';
import { getLang } from './i18n';
import { markTapeRead, type Save } from './storage';

export function StoryTapes({
  profile,
  onProfile,
  onBack,
}: {
  profile: Save;
  onProfile: (f: (p: Save) => Save) => void;
  onBack: () => void;
}) {
  const lang = getLang(profile.settings.lang);
  const en = lang === 'en';
  const summary = useMemo(() => evaluateStoryTapes(profile), [profile]);
  const unlockedSet = useMemo(() => new Set(summary.unlockedIds), [summary.unlockedIds]);
  const readSet = useMemo(() => new Set(profile.readTapes ?? []), [profile.readTapes]);

  const [activeId, setActiveId] = useState<string | null>(() => summary.unlockedIds[0] ?? STORY_TAPES[0].id);
  const [inspectCharId, setInspectCharId] = useState<string | null>(null);

  // 磁带播放机状态
  const [playing, setPlaying] = useState(false);
  const [revealedChars, setRevealedChars] = useState<number>(Infinity);
  const timerRef = useRef<number | null>(null);

  const activeTape: StoryTape = useMemo(
    () => STORY_TAPES.find((t) => t.id === activeId) ?? STORY_TAPES[0],
    [activeId],
  );
  const activeUnlocked = unlockedSet.has(activeTape.id);
  const relChar = CHAR_MAP[activeTape.relatedCharId];

  const paragraphs = useMemo(
    () => (en ? activeTape.bodyEn : activeTape.bodyZh),
    [activeTape, en],
  );
  const totalChars = useMemo(
    () => paragraphs.reduce((acc, p) => acc + p.length, 0),
    [paragraphs],
  );
  const shownChars = Math.min(revealedChars, totalChars);
  const progressRatio = totalChars > 0 ? shownChars / totalChars : 1;

  const stopPlayback = (withClick = false) => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setPlaying(false);
    audio.stopTapeNoise();
    if (withClick) audio.tapeClick();
  };

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
      audio.stopTapeNoise();
    };
  }, []);

  useEffect(() => {
    if (!playing || !activeUnlocked) return;
    audio.startTapeNoise();
    const step = en ? 3 : 2;
    const id = window.setInterval(() => {
      setRevealedChars((prev) => {
        const cur = Number.isFinite(prev) ? prev : 0;
        const next = cur + step;
        if (next >= totalChars) {
          window.clearInterval(id);
          timerRef.current = null;
          setPlaying(false);
          audio.stopTapeNoise();
          return totalChars;
        }
        return next;
      });
    }, 65);
    timerRef.current = id;
    return () => {
      window.clearInterval(id);
      if (timerRef.current === id) timerRef.current = null;
    };
  }, [playing, activeUnlocked, en, totalChars]);

  const togglePlay = () => {
    if (!activeUnlocked) return;
    audio.tapeClick();
    if (playing) {
      stopPlayback(false);
    } else {
      if (shownChars >= totalChars) {
        setRevealedChars(0);
      }
      setPlaying(true);
    }
  };

  const rewindAndPlay = () => {
    if (!activeUnlocked) return;
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    audio.tapeRewind();
    setRevealedChars(0);
    setPlaying(true);
  };

  const revealAll = () => {
    if (shownChars >= totalChars) return;
    stopPlayback(false);
    setRevealedChars(totalChars);
  };

  const selectTape = (tape: StoryTape) => {
    stopPlayback(false);
    setActiveId(tape.id);
    setRevealedChars(Infinity);
    if (unlockedSet.has(tape.id) && !readSet.has(tape.id)) {
      onProfile((p) => markTapeRead(p, tape.id));
    }
  };

  // 按已显影字符数切分段落
  const renderedParagraphs = useMemo(() => {
    let remaining = shownChars;
    return paragraphs.map((p) => {
      if (remaining <= 0) return '';
      if (remaining >= p.length) {
        remaining -= p.length;
        return p;
      }
      const slice = p.slice(0, remaining);
      remaining = 0;
      return slice;
    });
  }, [paragraphs, shownChars]);

  const lastShownIdx = useMemo(() => {
    for (let i = renderedParagraphs.length - 1; i >= 0; i--) {
      if (renderedParagraphs[i].length > 0) return i;
    }
    return -1;
  }, [renderedParagraphs]);

  const formatTapeTime = (ratio: number) => {
    const totalSec = Math.max(12, Math.round(totalChars * (en ? 0.14 : 0.28)));
    const cur = Math.round(totalSec * ratio);
    const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    return `${fmt(cur)} / ${fmt(totalSec)}`;
  };

  return (
    <div className="screen tapes-screen">
      <div className="topbar">
        <button type="button" className="btn sm" onClick={() => { stopPlayback(false); onBack(); }}>
          ← {en ? 'Back' : '返回'}
        </button>
        <div className="tapes-head-title">
          <div className="eyebrow">{en ? 'CROSS-MODE ARCHIVE' : '跨模式叙事档案'}</div>
          <h2>{en ? 'The Missing Tapes' : '失踪的磁带 · 红房间录音档'}</h2>
        </div>
        <div className="stat">
          {en ? 'DECODED' : '已解密'} <b>{summary.unlockedIds.length}</b> / {summary.total}
        </div>
      </div>

      <div className="tapes-progress-bar" aria-hidden="true">
        <div
          className="tapes-progress-fill"
          style={{ width: `${Math.round((summary.unlockedIds.length / Math.max(1, summary.total)) * 100)}%` }}
        />
      </div>

      <div className="tapes-layout">
        <div className="tapes-list" role="listbox" aria-label={en ? 'Story Tapes' : '录音磁带列表'}>
          {STORY_TAPES.map((tape) => {
            const unlocked = unlockedSet.has(tape.id);
            const unread = unlocked && !readSet.has(tape.id);
            const selected = tape.id === activeTape.id;
            return (
              <button
                key={tape.id}
                type="button"
                role="option"
                aria-selected={selected}
                className={
                  'tape-row' +
                  (selected ? ' is-selected' : '') +
                  (unlocked ? ' is-unlocked' : ' is-locked')
                }
                onClick={() => selectTape(tape)}
              >
                <div className="tape-row-top">
                  <span className="tape-code">{tape.code}</span>
                  {unread && <span className="tape-new-pill">{en ? 'NEW' : '未读'}</span>}
                  {!unlocked && <span className="tape-lock-pill">LOCKED</span>}
                </div>
                <div className="tape-row-title">
                  {unlocked
                    ? en
                      ? tape.titleEn
                      : tape.titleZh
                    : en
                      ? 'Encrypted Signal'
                      : '未解密磁带信号'}
                </div>
                <div className="tape-row-hint">
                  {unlocked
                    ? en
                      ? tape.speakerEn
                      : tape.speakerZh
                    : en
                      ? tape.unlockHintEn
                      : tape.unlockHintZh}
                </div>
              </button>
            );
          })}
        </div>

        <div className="tape-reader">
          <div className="tape-deck-header">
            <div className="tape-reels" aria-hidden="true">
              <span className={'tape-reel' + (playing ? ' is-spinning' : '')} />
              <span className="tape-window" />
              <span className={'tape-reel' + (playing ? ' is-spinning' : '')} />
            </div>
            <div className="tape-deck-meta">
              <div className="eyebrow">{activeTape.code} · {activeTape.recordedAt}</div>
              <h3>
                {activeUnlocked
                  ? en
                    ? activeTape.titleEn
                    : activeTape.titleZh
                  : en
                    ? 'Signal Encrypted'
                    : '磁带尚未解密'}
              </h3>
              <div className="tape-speaker">
                {activeUnlocked
                  ? en
                    ? activeTape.speakerEn
                    : activeTape.speakerZh
                  : en
                    ? `Unlock condition: ${activeTape.unlockHintEn}`
                    : `解锁条件：${activeTape.unlockHintZh}`}
              </div>
            </div>
          </div>

          {activeUnlocked ? (
            <>
              <div className="tape-controls-bar">
                <button
                  type="button"
                  className={'btn sm' + (playing ? ' on' : ' primary')}
                  onClick={togglePlay}
                >
                  {playing ? (en ? '❚❚ Pause' : '❚❚ 暂停') : (en ? '▶ Play Tape' : '▶ 播放磁带')}
                </button>
                <button type="button" className="btn sm" onClick={rewindAndPlay}>
                  {en ? '↺ Rewind' : '↺ 倒带重听'}
                </button>
                <div className={'tape-vu' + (playing ? ' is-active' : '')} aria-hidden="true">
                  <i /><i /><i /><i /><i /><i />
                </div>
                <span className="tape-time tabular-nums">{formatTapeTime(progressRatio)}</span>
              </div>

              <div className="tape-seek-track" aria-hidden="true">
                <div className="tape-seek-fill" style={{ width: `${Math.round(progressRatio * 100)}%` }} />
              </div>

              <div
                className="tape-transcript is-clickable"
                onClick={revealAll}
                title={shownChars < totalChars ? (en ? 'Click to reveal full transcript' : '点击立即显示全文') : undefined}
              >
                {renderedParagraphs.map((para, idx) =>
                  para ? (
                    <p key={idx}>
                      {para}
                      {playing && idx === lastShownIdx && (
                        <span className="tape-cursor" aria-hidden="true">▌</span>
                      )}
                    </p>
                  ) : null,
                )}
                {shownChars < totalChars && (
                  <div className="tape-skip-hint">
                    {en ? 'Decoding audio · click transcript to show all' : '逐句显影中 · 点击正文立即显示全文'}
                  </div>
                )}
              </div>
              {relChar && (
                <div className="tape-related-card" style={{ ['--c' as string]: UNI[relChar.u].color }}>
                  <div className="tape-related-thumb">
                    <Portrait id={relChar.id} className="art" />
                  </div>
                  <div className="tape-related-info">
                    <div className="eyebrow">{en ? 'ASSOCIATED FILE' : '关联人物档案'}</div>
                    <b>{en ? relChar.en : relChar.zh}</b>
                    <span>{charWork(relChar, lang)}</span>
                  </div>
                  <button
                    type="button"
                    className="btn sm"
                    onClick={() => setInspectCharId(relChar.id)}
                  >
                    {en ? 'Inspect Dossier' : '查看档案'}
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="tape-locked-state">
              <div className="tape-locked-sigil" aria-hidden="true">◎</div>
              <p>
                {en
                  ? 'This reel is still buried in magnetic static. Complete the milestone below across the game collection to decode it:'
                  : '这卷磁带仍埋在磁带底噪里。在合集各模式中完成下方里程碑即可自动解密：'}
              </p>
              <div className="tape-unlock-callout">
                {en ? activeTape.unlockHintEn : activeTape.unlockHintZh}
              </div>
            </div>
          )}
        </div>
      </div>

      {inspectCharId && (
        <CharacterDossierModal
          charId={inspectCharId}
          profile={profile}
          onProfile={onProfile}
          onClose={() => setInspectCharId(null)}
          onSelectChar={(id) => setInspectCharId(id)}
          allowRedeem={false}
        />
      )}
    </div>
  );
}
