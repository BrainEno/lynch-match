import { describe, expect, it } from 'vitest';
import { createElement as h } from 'react';
import { renderToString } from 'react-dom/server';
import { Dossier } from '../Dossier';
import { Memory } from '../Memory';
import { Quiz } from '../Quiz';
import { CaseBoard } from '../CaseBoard';
import { Gallery, LevelSelect, TitleScreen } from '../Screens';
import { Journal } from '../Journal';
import { HowTo } from '../HowTo';
import { SaveTools } from '../SaveTools';
import { Expedition } from '../Expedition';
import { StoryTapes } from '../StoryTapes';
import { SettingsPanel } from '../SettingsPanel';
import { ShareCard } from '../ShareCard';
import { SplashIntro } from '../SplashIntro';
import { AdminAnalytics } from '../AdminAnalytics';
import { CharacterDossierModal } from '../components/CharacterDossierModal';
import { defaultSave } from '../storage';
import { LEVELS } from '../levels';

const noop = () => {};
const zhSave = () => {
  const s = defaultSave();
  s.settings.lang = 'zh';
  return s;
};
const p = zhSave();

describe('smoke render（服务端渲染，验证组件树不会抛错）', () => {
  it('主菜单：四种玩法入口与每日行都在', () => {
    const html = renderToString(
      h(TitleScreen, {
        profile: p, onProfile: noop, savedRun: null, interacted: false,
        onContinue: noop, onStart: noop, onDaily: noop, onQuiz: noop, onQuizDaily: noop,
        onMemory: noop, onMemoryDaily: noop, onDossier: noop, onDossierDaily: noop,
        onExpedition: noop, onTapes: noop,
        onCase: noop, onGallery: noop, onJournal: noop, onReset: noop,
      }),
    );
    expect(html).toContain('一桩命案');
    expect(html).toContain('shelf-card');
    expect(html).toContain('今日');
  });

  it('一桩命案：介绍页有标题与两个模式', () => {
    const html = renderToString(h(Dossier, { profile: p, onProfile: noop, onBack: noop }));
    expect(html).toContain('三条证据');
    expect(html).toContain('长夜马拉松');
  });

  it('翻牌 / 指认 / 案件总览 / 关卡 / 收藏馆都能渲染', () => {
    expect(renderToString(h(Memory, { profile: p, onProfile: noop, onBack: noop }))).toContain('红房间翻牌');
    expect(renderToString(h(Quiz, { profile: p, onProfile: noop, onBack: noop }))).toContain('静默俱乐部');
    expect(renderToString(h(CaseBoard, { profile: p, onBack: noop }))).toContain('一桩命案');
    const levels = renderToString(h(LevelSelect, { profile: p, onBack: noop, onPlay: noop }));
    expect(levels).toContain('选择关卡');
    expect(levels).toContain('50'); // 第 50 关的卡片存在
    expect(levels).toContain('150'); // 星星总数 = 50 关 × 3
    expect(renderToString(h(Gallery, { profile: p, onBack: noop }))).toContain('收藏');
    expect(renderToString(h(Journal, { profile: p, onBack: noop, onReplayDaily: noop }))).toContain('梦境日志');
    expect(renderToString(h(HowTo, { onClose: noop }))).toContain('玩法说明');
    expect(renderToString(h(SaveTools, { profile: p, onImport: noop }))).toContain('导出存档');
  });

  it('关卡选择在解锁全部关卡后列出 50 关，新形状标签齐全', () => {
    const all = zhSave();
    all.unlocked = LEVELS.length;
    const html = renderToString(h(LevelSelect, { profile: all, onBack: noop, onPlay: noop }));
    for (const l of LEVELS) expect(html).toContain(l.zh);
    for (const tag of ['双翼', '金字塔', '拱门', '回旋']) expect(html).toContain(tag);
    expect(html).toContain('150'); // 星星总数 = 50 关 × 3
  });

  it('英文模式下主菜单与关卡选择页不包含任何中文字符', () => {
    const en = defaultSave();
    en.settings.lang = 'en';
    en.unlocked = LEVELS.length;
    const cjk = /[\u4e00-\u9fff]/;
    const titleHtml = renderToString(
      h(TitleScreen, {
        profile: en, onProfile: noop, savedRun: null, interacted: false,
        onContinue: noop, onStart: noop, onDaily: noop, onQuiz: noop, onQuizDaily: noop,
        onMemory: noop, onMemoryDaily: noop, onDossier: noop, onDossierDaily: noop,
        onExpedition: noop, onTapes: noop,
        onCase: noop, onGallery: noop, onJournal: noop, onReset: noop,
      }),
    );
    expect(cjk.test(titleHtml)).toBe(false);
    const levelsHtml = renderToString(h(LevelSelect, { profile: en, onBack: noop, onPlay: noop }));
    expect(cjk.test(levelsHtml)).toBe(false);
    for (const l of LEVELS) expect(levelsHtml).toContain(l.en.replace(/&/g, '&amp;'));
  });

  it('英文模式下所有子页面与弹窗均不包含中文字符', () => {
    const en = defaultSave();
    en.settings.lang = 'en';
    en.unlocked = LEVELS.length;
    en.seen = { cooper: 2, laura: 1 };
    const cjk = /[\u4e00-\u9fff]+/g;
    const screens: [string, string][] = [
      ['Memory', renderToString(h(Memory, { profile: en, onProfile: noop, onBack: noop }))],
      ['Quiz', renderToString(h(Quiz, { profile: en, onProfile: noop, onBack: noop }))],
      ['Dossier', renderToString(h(Dossier, { profile: en, onProfile: noop, onBack: noop }))],
      ['Expedition', renderToString(h(Expedition, { profile: en, onProfile: noop, onBack: noop }))],
      ['CaseBoard', renderToString(h(CaseBoard, { profile: en, onBack: noop }))],
      ['Gallery', renderToString(h(Gallery, { profile: en, onBack: noop }))],
      ['Journal', renderToString(h(Journal, { profile: en, onBack: noop, onReplayDaily: noop }))],
      ['StoryTapes', renderToString(h(StoryTapes, { profile: en, onProfile: noop, onBack: noop }))],
      ['HowTo', renderToString(h(HowTo, { lang: 'en', onClose: noop }))],
      ['SaveTools', renderToString(h(SaveTools, { profile: en, lang: 'en', onImport: noop }))],
      ['SettingsPanel', renderToString(h(SettingsPanel, { profile: en, onProfile: noop }))],
      ['ShareCard', renderToString(h(ShareCard, { info: { kind: 'link', title: 'Level 1', score: 1000, lines: ['10s left'], date: '2026-12-28' }, lang: 'en', onClose: noop }))],
      ['SplashIntro', renderToString(h(SplashIntro, { lang: 'en', onDone: noop }))],
      ['AdminAnalytics', renderToString(h(AdminAnalytics, { lang: 'en', onBack: noop }))],
      ['CharacterDossierModal', renderToString(h(CharacterDossierModal, { charId: 'cooper', profile: en, onClose: noop, onSelectChar: noop }))],
    ];
    const leaks: string[] = [];
    for (const [name, html] of screens) {
      // 语言切换按钮本身保留原生语言名「中文」是符合预期的
      const cleaned = name === 'SettingsPanel' ? html.replace(/>中文</g, '><') : html;
      const m = cleaned.match(cjk);
      if (m) leaks.push(`${name}: ${Array.from(new Set(m)).slice(0, 12).join(', ')}`);
    }
    expect(leaks).toEqual([]);
  });
});
