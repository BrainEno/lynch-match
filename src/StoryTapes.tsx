import { useMemo, useState } from 'react';
import { Portrait } from './art/Sprite';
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
  const summary = useMemo(() => evaluateStoryTapes(profile), [profile]);
  const unlockedSet = useMemo(() => new Set(summary.unlockedIds), [summary.unlockedIds]);
  const readSet = useMemo(() => new Set(profile.readTapes ?? []), [profile.readTapes]);

  const [activeId, setActiveId] = useState<string | null>(() => summary.unlockedIds[0] ?? STORY_TAPES[0].id);
  const [inspectCharId, setInspectCharId] = useState<string | null>(null);

  const activeTape: StoryTape = useMemo(
    () => STORY_TAPES.find((t) => t.id === activeId) ?? STORY_TAPES[0],
    [activeId],
  );
  const activeUnlocked = unlockedSet.has(activeTape.id);
  const relChar = CHAR_MAP[activeTape.relatedCharId];

  const selectTape = (tape: StoryTape) => {
    setActiveId(tape.id);
    if (unlockedSet.has(tape.id) && !readSet.has(tape.id)) {
      onProfile((p) => markTapeRead(p, tape.id));
    }
  };

  return (
    <div className="screen tapes-screen">
      <div className="topbar">
        <button type="button" className="btn sm" onClick={onBack}>
          ← {lang === 'en' ? 'Back' : '返回'}
        </button>
        <div className="tapes-head-title">
          <div className="eyebrow">{lang === 'en' ? 'CROSS-MODE ARCHIVE' : '跨模式叙事档案'}</div>
          <h2>{lang === 'en' ? 'The Missing Tapes' : '失踪的磁带 · 红房间录音档'}</h2>
        </div>
        <div className="stat">
          {lang === 'en' ? 'DECODED' : '已解密'} <b>{summary.unlockedIds.length}</b> / {summary.total}
        </div>
      </div>

      <div className="tapes-progress-bar" aria-hidden="true">
        <div
          className="tapes-progress-fill"
          style={{ width: `${Math.round((summary.unlockedIds.length / Math.max(1, summary.total)) * 100)}%` }}
        />
      </div>

      <div className="tapes-layout">
        <div className="tapes-list" role="listbox" aria-label={lang === 'en' ? 'Story Tapes' : '录音磁带列表'}>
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
                  {unread && <span className="tape-new-pill">{lang === 'en' ? 'NEW' : '未读'}</span>}
                  {!unlocked && <span className="tape-lock-pill">LOCKED</span>}
                </div>
                <div className="tape-row-title">
                  {unlocked
                    ? lang === 'en'
                      ? tape.titleEn
                      : tape.titleZh
                    : lang === 'en'
                      ? 'Encrypted Signal'
                      : '未解密磁带信号'}
                </div>
                <div className="tape-row-hint">
                  {unlocked
                    ? lang === 'en'
                      ? tape.speakerEn
                      : tape.speakerZh
                    : lang === 'en'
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
              <span className={'tape-reel' + (activeUnlocked ? ' is-spinning' : '')} />
              <span className="tape-window" />
              <span className={'tape-reel' + (activeUnlocked ? ' is-spinning' : '')} />
            </div>
            <div className="tape-deck-meta">
              <div className="eyebrow">{activeTape.code} · {activeTape.recordedAt}</div>
              <h3>
                {activeUnlocked
                  ? lang === 'en'
                    ? activeTape.titleEn
                    : activeTape.titleZh
                  : lang === 'en'
                    ? 'Signal Encrypted'
                    : '磁带尚未解密'}
              </h3>
              <div className="tape-speaker">
                {activeUnlocked
                  ? lang === 'en'
                    ? activeTape.speakerEn
                    : activeTape.speakerZh
                  : lang === 'en'
                    ? `Unlock condition: ${activeTape.unlockHintEn}`
                    : `解锁条件：${activeTape.unlockHintZh}`}
              </div>
            </div>
          </div>

          {activeUnlocked ? (
            <>
              <div className="tape-transcript">
                {(lang === 'en' ? activeTape.bodyEn : activeTape.bodyZh).map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>
              {relChar && (
                <div className="tape-related-card" style={{ ['--c' as string]: UNI[relChar.u].color }}>
                  <div className="tape-related-thumb">
                    <Portrait id={relChar.id} className="art" />
                  </div>
                  <div className="tape-related-info">
                    <div className="eyebrow">{lang === 'en' ? 'ASSOCIATED FILE' : '关联人物档案'}</div>
                    <b>{lang === 'en' ? relChar.en : relChar.zh}</b>
                    <span>{charWork(relChar, lang)}</span>
                  </div>
                  <button
                    type="button"
                    className="btn sm"
                    onClick={() => setInspectCharId(relChar.id)}
                  >
                    {lang === 'en' ? 'Inspect Dossier' : '查看档案'}
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="tape-locked-state">
              <div className="tape-locked-sigil" aria-hidden="true">◎</div>
              <p>
                {lang === 'en'
                  ? 'This reel is still buried in magnetic static. Complete the milestone below across the game collection to decode it:'
                  : '这卷磁带仍埋在磁带底噪里。在合集各模式中完成下方里程碑即可自动解密：'}
              </p>
              <div className="tape-unlock-callout">
                {lang === 'en' ? activeTape.unlockHintEn : activeTape.unlockHintZh}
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
