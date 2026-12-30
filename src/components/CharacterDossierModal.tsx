import { useEffect, useState } from 'react';
import { Portrait } from '../art/Sprite';
import { SpriteCameo } from '../art/SpriteCameo';
import { CHAR_MAP, UNI } from '../data/characters';
import { ARCHETYPES, getCharacterProfile, getConnectedCharacters } from '../data/characterProfiles';
import { getCompanionPerk } from '../data/companions';
import { getSpriteCost, isSpriteUnlocked, TICKET_SYMBOL } from '../data/economy';
import { CHARACTER_QUOTES } from '../data/quotes';
import { MAX_SHOWCASE_SKINS, getSkinsForChar, skinTierLabel, type CharacterSkin } from '../data/skins';
import { hasSprite, SPRITE_MAP } from '../data/sprites';
import { getCharacterTier, TIERS, UNIVERSE_FIRST_LEVEL } from '../data/tiers';
import { DOSSIER_CLUES } from '../dossier/clues';
import { DOSSIER_CLUES_EN } from '../dossier/clues.en';
import { charLine, charWork } from '../data/lines.en';
import { getLang, t, tierLabel, universeLevelLabel } from '../i18n';
import { equipSkin, redeemSprite, toggleShowcaseSkin, unlockSkin, type Save } from '../storage';
import { audio } from '../audio';

export interface CharacterDossierModalProps {
  charId: string;
  profile: Save;
  onProfile?: (f: (p: Save) => Save) => void;
  onClose: () => void;
  /** 允许在档案窗内点击关联角色直接跳转 */
  onSelectChar?: (id: string) => void;
  /** 是否允许在弹窗内直接兑换或切换同行者（图鉴页为 true，过关弹窗可为 false） */
  allowRedeem?: boolean;
}

export function CharacterDossierModal({
  charId,
  profile,
  onProfile,
  onClose,
  onSelectChar,
  allowRedeem = true,
}: CharacterDossierModalProps) {
  const [curtainOpen, setCurtainOpen] = useState(false);
  const [replayKey, setReplayKey] = useState(0);
  const [previewSkin, setPreviewSkin] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    setCurtainOpen(false);
    setReplayKey(0);
    setPreviewSkin(undefined);
  }, [charId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const dc = CHAR_MAP[charId];
  if (!dc) return null;

  const lang = getLang(profile.settings.lang);
  const tr = t(lang);
  const dTier = TIERS[getCharacterTier(dc.id)];
  const prof = getCharacterProfile(dc.id);
  const arch = prof ? ARCHETYPES[prof.archetype] : null;
  const quote = CHARACTER_QUOTES[dc.id];
  const clue = DOSSIER_CLUES[dc.id];
  const connected = getConnectedCharacters(dc.id);

  const dHasSprite = allowRedeem && hasSprite(dc.id);
  const dUnlocked = dHasSprite && isSpriteUnlocked(dc.id, profile.unlockedSprites);
  const dCost = dHasSprite ? getSpriteCost(dc.id) : 0;
  const dCanAfford = profile.credits >= dCost;

  const skins = getSkinsForChar(dc.id);
  const equippedSkinId = profile.equippedSkins?.[dc.id] ?? null;
  const activePreviewId = previewSkin === undefined ? equippedSkinId : previewSkin;
  const activePreviewSkin: CharacterSkin | null = activePreviewId
    ? skins.find((s) => s.id === activePreviewId) ?? null
    : null;
  const previewSkinUnlocked = activePreviewSkin ? profile.unlockedSkins.includes(activePreviewSkin.id) : true;
  const previewSkinEquipped = activePreviewSkin
    ? equippedSkinId === activePreviewSkin.id
    : equippedSkinId === null;
  const showcaseIds = profile.showcaseSkins ?? [];
  const previewSkinInShowcase = activePreviewSkin ? showcaseIds.includes(activePreviewSkin.id) : false;
  const showcaseFull = showcaseIds.length >= MAX_SHOWCASE_SKINS;

  const handleToggleShowcase = (skinId: string) => {
    if (!onProfile) return;
    onProfile((p) => toggleShowcaseSkin(p, skinId));
  };

  const handleUnlockSkin = (skin: CharacterSkin) => {
    if (!onProfile) return;
    if (profile.credits < skin.cost || profile.unlockedSkins.includes(skin.id)) return;
    audio.win();
    onProfile((p) => unlockSkin(p, skin.id));
    setPreviewSkin(skin.id);
  };

  const handleEquipSkin = (skinId: string | null) => {
    if (!onProfile) return;
    onProfile((p) => equipSkin(p, dc.id, skinId));
    setPreviewSkin(skinId);
  };

  const openCurtain = () => {
    setCurtainOpen(true);
    setReplayKey((k) => k + 1);
  };

  const handleRedeem = (id: string) => {
    if (!onProfile) return;
    const cost = getSpriteCost(id);
    if (profile.credits < cost || isSpriteUnlocked(id, profile.unlockedSprites)) return;
    audio.win();
    onProfile((p) => redeemSprite(p, id, cost));
    setCurtainOpen(true);
    setReplayKey((k) => k + 1);
  };

  const seenCount = profile.seen[dc.id] ?? 0;

  return (
    <div className="overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label={lang === 'en' ? dc.en : dc.zh}>
      <div
        className={`panel detail-panel tier-${dTier.id}`}
        style={{ maxWidth: 780, ['--accent' as string]: UNI[dc.u].color, ['--glow' as string]: UNI[dc.u].glow }}
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="close" onClick={onClose} aria-label={tr.close}>
          ✕
        </button>
        <div className="detail" style={{ ['--c' as string]: UNI[dc.u].color }}>
          <div className="big">
            <Portrait id={dc.id} className="art" skinId={previewSkin} />
          </div>
          <div className="info">
            <div className="detail-meta-row">
              <span className={`gal-tier-pill tier-${dTier.id}`}>
                {lang === 'en' ? `${dTier.short} · ${tierLabel(dTier.id, lang)}` : `${dTier.short} · ${tierLabel(dTier.id, lang)} / ${dTier.en}`}
              </span>
              {arch && (
                <span className="detail-arch-pill">
                  {arch.mark} {lang === 'en' ? arch.en : arch.zh}
                </span>
              )}
              <span className="detail-level-hint">{universeLevelLabel(UNIVERSE_FIRST_LEVEL[dc.u], lang)}</span>
            </div>

            <div className="work">{charWork(dc, lang)}</div>
            <h3>{lang === 'en' ? dc.en : dc.zh}</h3>
            {lang !== 'en' && <div className="en">{dc.en}</div>}

            {prof && (
              <div className="char-credits-strip">
                <span>
                  <b>{lang === 'en' ? 'Role' : '身份'}：</b>
                  {lang === 'en' ? prof.roleEn : prof.roleZh}
                </span>
                <span>·</span>
                <span>
                  <b>{lang === 'en' ? 'Portrayed by' : '饰演'}：</b>
                  {prof.actor}
                </span>
                <span>·</span>
                <span>
                  <b>{lang === 'en' ? 'Debut' : '首映'}：</b>
                  {prof.year}
                </span>
              </div>
            )}

            <p>{charLine(dc, lang)}</p>

            {quote && (
              <div className="char-quote-box">
                <p className="char-quote-en">“{quote.quoteEn}”</p>
                {lang !== 'en' && <p className="char-quote-zh">{quote.quoteZh}</p>}
                <div className="char-quote-src">
                  <span>{lang === 'en' ? quote.sceneEn : quote.sceneZh}</span>
                  <span>·</span>
                  <a href={quote.sourceUrl} target="_blank" rel="noreferrer">
                    {quote.sourceLabel} ↗
                  </a>
                </div>
              </div>
            )}

            {clue && clue !== dc.line && (
              <div className="char-clue-box">
                <b>{lang === 'en' ? 'Case Note: ' : '标志性事件 / 档案线索：'}</b>
                {lang === 'en' ? (DOSSIER_CLUES_EN[dc.id] ?? clue) : clue}
              </div>
            )}

            {connected.length > 0 && (
              <div className="char-connections">
                <div className="char-connections-label">
                  {lang === 'en' ? 'Connected Dossiers' : '关联人物档案'}
                </div>
                <div className="char-connections-list">
                  {connected.map((rel) => {
                    const relSeen = (profile.seen[rel.id] ?? 0) > 0;
                    const canJump = Boolean(onSelectChar && relSeen);
                    return (
                      <button
                        key={rel.id}
                        type="button"
                        className={'char-conn-chip' + (relSeen ? '' : ' is-locked')}
                        disabled={!canJump}
                        onClick={() => canJump && onSelectChar?.(rel.id)}
                        title={
                          relSeen
                            ? lang === 'en'
                              ? `Open ${rel.en}`
                              : `查看「${rel.zh}」档案`
                            : lang === 'en'
                              ? 'Not yet encountered'
                              : '尚未在关卡中收录'
                        }
                      >
                        <span className="char-conn-dot" style={{ background: UNI[rel.u].color }} />
                        <span>{relSeen ? (lang === 'en' ? rel.en : rel.zh) : '？？？'}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {seenCount > 0 && <div className="eyebrow">{tr.seenTimes(seenCount)}</div>}

            {skins.length > 0 && (
              <div className="detail-skins">
                <div className="detail-skins-head">
                  <span className="detail-cameo-eyebrow">
                    {lang === 'en' ? 'ALTERNATE SKINS · ALL MODES' : '典藏皮肤 · 解锁后全模式生效'}
                  </span>
                  <span className="detail-skins-wallet">
                    {TICKET_SYMBOL} {profile.credits}
                  </span>
                </div>
                <div className="skin-strip">
                  <button
                    type="button"
                    className={
                      'skin-chip' +
                      (activePreviewId === null ? ' is-selected' : '') +
                      (equippedSkinId === null ? ' is-equipped' : '')
                    }
                    onClick={() => setPreviewSkin(null)}
                  >
                    <div className="skin-thumb">
                      <Portrait id={dc.id} skinId={null} className="skin-thumb-img" />
                      {equippedSkinId === null && <span className="skin-badge is-on">✓</span>}
                    </div>
                    <span className="skin-chip-name">{lang === 'en' ? 'Original' : '原版立绘'}</span>
                  </button>
                  {skins.map((skin) => {
                    const owned = profile.unlockedSkins.includes(skin.id);
                    const isEq = equippedSkinId === skin.id;
                    const isSel = activePreviewId === skin.id;
                    return (
                      <button
                        key={skin.id}
                        type="button"
                        className={
                          'skin-chip' +
                          (isSel ? ' is-selected' : '') +
                          (isEq ? ' is-equipped' : '') +
                          (!owned ? ' is-locked' : '')
                        }
                        onClick={() => setPreviewSkin(skin.id)}
                      >
                        <div className="skin-thumb">
                          <Portrait id={dc.id} skinId={skin.id} className="skin-thumb-img" />
                          <span className={`skin-tier-corner is-${skin.tier}`}>
                            {skin.tier === 'prestige' ? 'Ⅲ' : skin.tier === 'collector' ? 'Ⅱ' : 'Ⅰ'}
                          </span>
                          {isEq ? (
                            <span className="skin-badge is-on">✓</span>
                          ) : !owned ? (
                            <span className="skin-badge is-lock">{TICKET_SYMBOL} {skin.cost}</span>
                          ) : null}
                        </div>
                        <span className="skin-chip-name">{lang === 'en' ? skin.en : skin.name}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="skin-detail-bar">
                  <div className="skin-detail-copy">
                    {activePreviewSkin ? (
                      <>
                        <div className="skin-detail-title">
                          <b>{lang === 'en' ? activePreviewSkin.en : activePreviewSkin.name}</b>
                          <span className={`skin-tier-pill is-${activePreviewSkin.tier}`}>
                            {skinTierLabel(activePreviewSkin.tier, lang)}
                          </span>
                          <span className="skin-era-tag">{lang === 'en' ? activePreviewSkin.eraEn : activePreviewSkin.era}</span>
                        </div>
                        <p className="skin-detail-note">{lang === 'en' ? activePreviewSkin.noteEn : activePreviewSkin.note}</p>
                      </>
                    ) : (
                      <>
                        <div className="skin-detail-title">
                          <b>{lang === 'en' ? 'Original Archival Portrait' : '原版档案立绘'}</b>
                        </div>
                        <p className="skin-detail-note">
                          {lang === 'en'
                            ? 'Classic Art Brut portrait used by default across all game modes.'
                            : '默认原生艺术肖像立绘，可在所有关卡与模式中随时切换回来。'}
                        </p>
                      </>
                    )}
                  </div>
                  {allowRedeem && onProfile && (
                    <div className="skin-detail-action">
                      {!activePreviewSkin ? (
                        previewSkinEquipped ? (
                          <span className="skin-status-pill">{lang === 'en' ? '✓ Active' : '✓ 当前使用中'}</span>
                        ) : (
                          <button type="button" className="btn sm" onClick={() => handleEquipSkin(null)}>
                            {lang === 'en' ? 'Use Original' : '恢复原版立绘'}
                          </button>
                        )
                      ) : previewSkinUnlocked ? (
                        <div className="skin-action-group">
                          {previewSkinEquipped ? (
                            <span className="skin-status-pill">{lang === 'en' ? '✓ Equipped' : '✓ 已装备 · 全模式生效'}</span>
                          ) : (
                            <button type="button" className="btn sm primary" onClick={() => handleEquipSkin(activePreviewSkin.id)}>
                              {lang === 'en' ? 'Equip Skin' : '装备此皮肤'}
                            </button>
                          )}
                          <button
                            type="button"
                            className={'btn sm' + (previewSkinInShowcase ? ' on' : '')}
                            disabled={!previewSkinInShowcase && showcaseFull}
                            onClick={() => handleToggleShowcase(activePreviewSkin.id)}
                            title={
                              !previewSkinInShowcase && showcaseFull
                                ? lang === 'en'
                                  ? `Showcase full (${MAX_SHOWCASE_SKINS}/${MAX_SHOWCASE_SKINS})`
                                  : `橱窗已满（${MAX_SHOWCASE_SKINS}/${MAX_SHOWCASE_SKINS}）`
                                : undefined
                            }
                          >
                            {previewSkinInShowcase
                              ? lang === 'en'
                                ? '★ In Showcase'
                                : '★ 撤下橱窗'
                              : showcaseFull
                                ? lang === 'en'
                                  ? `Showcase Full (${MAX_SHOWCASE_SKINS}/${MAX_SHOWCASE_SKINS})`
                                  : `橱窗已满 (${MAX_SHOWCASE_SKINS}/${MAX_SHOWCASE_SKINS})`
                                : lang === 'en'
                                  ? '☆ Pin to Showcase'
                                  : '☆ 放入橱窗'}
                          </button>
                        </div>
                      ) : profile.credits >= activePreviewSkin.cost ? (
                        <button type="button" className="btn sm primary" onClick={() => handleUnlockSkin(activePreviewSkin)}>
                          {lang === 'en'
                            ? `Unlock (${TICKET_SYMBOL} ${activePreviewSkin.cost})`
                            : `解锁并装备 (${TICKET_SYMBOL} ${activePreviewSkin.cost})`}
                        </button>
                      ) : (
                        <span className="ticket-shortfall">
                          {tr.ticketShortfall(TICKET_SYMBOL, activePreviewSkin.cost - profile.credits)}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {dHasSprite ? (
              <div className="detail-cameo">
                <button
                  type="button"
                  className={`detail-cameo-stage red-curtain-stage${dUnlocked && curtainOpen ? ' is-open' : ''}`}
                  onClick={() => {
                    if (!dUnlocked) {
                      if (dCanAfford) handleRedeem(dc.id);
                      return;
                    }
                    if (curtainOpen) setReplayKey((k) => k + 1);
                    else openCurtain();
                  }}
                  title={
                    !dUnlocked
                      ? dCanAfford
                        ? tr.redeemBtn(TICKET_SYMBOL, dCost)
                        : tr.ticketShortfall(TICKET_SYMBOL, dCost - profile.credits)
                      : curtainOpen
                        ? tr.replayAction
                        : tr.openCurtain
                  }
                  aria-label={tr.openCurtain}
                >
                  <SpriteCameo
                    id={dc.id}
                    variant="pose"
                    size={120}
                    playKey={replayKey}
                    loop
                    paused={!dUnlocked || !curtainOpen}
                    ariaLabel={`${lang === 'en' ? dc.en : dc.zh} · ${lang === 'en' ? SPRITE_MAP[dc.id].captionEn : SPRITE_MAP[dc.id].caption}`}
                  />
                  <span className="red-curtain-valance" aria-hidden="true" />
                  <span className="red-curtain-panel is-left" aria-hidden="true" />
                  <span className="red-curtain-panel is-right" aria-hidden="true" />
                  {!dUnlocked ? (
                    <span className="red-curtain-cue is-lock">{TICKET_SYMBOL} {dCost}</span>
                  ) : !curtainOpen ? (
                    <span className="red-curtain-cue">{tr.openCurtain}</span>
                  ) : null}
                </button>
                <div className="detail-cameo-meta">
                  <span className="detail-cameo-eyebrow">
                    {dUnlocked ? tr.unlockedAllModes : tr.lockedRedCurtain}
                  </span>
                  <span>{lang === 'en' ? SPRITE_MAP[dc.id].captionEn : SPRITE_MAP[dc.id].caption}</span>
                  {(() => {
                    const perk = getCompanionPerk(dc.id);
                    return perk ? (
                      <div className="companion-perk-tag">
                        {lang === 'en' ? (
                          <><b>✦ Companion Perk · {perk.titleEn}</b>: {perk.descEn}</>
                        ) : (
                          <><b>✦ 同行者天赋 · {perk.titleZh}</b>：{perk.descZh}</>
                        )}
                      </div>
                    ) : null;
                  })()}
                  <div className="detail-cameo-actions">
                    {!dUnlocked ? (
                      dCanAfford ? (
                        <button type="button" className="btn sm primary" onClick={() => handleRedeem(dc.id)}>
                          {tr.redeemBtn(TICKET_SYMBOL, dCost)}
                        </button>
                      ) : (
                        <span className="ticket-shortfall">
                          {tr.ticketShortfall(TICKET_SYMBOL, dCost - profile.credits)}
                        </span>
                      )
                    ) : (
                      <>
                        {curtainOpen ? (
                          <>
                            <button type="button" className="btn sm primary" onClick={() => setReplayKey((k) => k + 1)}>
                              {tr.replayAction}
                            </button>
                            <button type="button" className="btn sm" onClick={() => setCurtainOpen(false)}>
                              {tr.closeCurtain}
                            </button>
                          </>
                        ) : (
                          <button type="button" className="btn sm primary" onClick={openCurtain}>
                            {tr.openCurtain}
                          </button>
                        )}
                        {onProfile && (
                          <button
                            type="button"
                            className={'btn sm' + (profile.companion === dc.id ? ' on' : '')}
                            onClick={() =>
                              onProfile((p) => ({
                                ...p,
                                companion: p.companion === dc.id ? null : dc.id,
                              }))
                            }
                          >
                            {profile.companion === dc.id
                              ? lang === 'en'
                                ? '✓ Companion Active (Remove)'
                                : '✓ 正在同行（取消）'
                              : lang === 'en'
                                ? '✦ Set as Companion'
                                : '✦ 设为同行者'}
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            ) : allowRedeem && dTier.id === 'iconic' ? (
              <div className="detail-cameo detail-cameo-upcoming">
                <div className="detail-cameo-meta">
                  <span className="detail-cameo-eyebrow">{tr.upcomingEyebrow}</span>
                  <span>{tr.upcomingDesc}</span>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
