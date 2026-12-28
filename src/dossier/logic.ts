import { CHARACTERS, type Character } from '../data/characters';
import { charLine, workTitleEn } from '../data/lines.en';
import type { Lang } from '../i18n';
import type { Rand } from '../rng';
import { DOSSIER_CLUES } from './clues';
import { DOSSIER_CLUES_EN } from './clues.en';

/**
 * 「一桩命案」的纯逻辑：抽题、生成线索。
 *
 * 单独放在这里是为了能直接测试——组件的渲染与计时不适合跑几百轮，
 * 但「三张证据是否同属一部作品」「答案是否在证据里」这类规则必须被反复验证。
 */

export type ClueKind = 'line' | 'work' | 'exclude';

/**
 * 决定一轮结束后是收工还是继续下一轮。
 * - 一桩命案（roundClock === 0）：由整局时钟与轮数上限（limit）决定收工，跟「命数」无关
 * - 长夜马拉松（roundClock > 0）：三次失误（lives 归零）也会收工
 * 返回是否结束。注意一桩命案里 lives 恒为 0，不能拿它当收工条件——否则第一轮就会结束。
 */
export function shouldFinishRound(opts: {
  roundClock: number;
  lives: number;
  roundsDone: number;
  limit: number;
}): boolean {
  if (opts.roundsDone >= opts.limit) return true;
  if (opts.roundClock > 0 && opts.lives <= 0) return true;
  return false;
}

export interface Round {
  clues: string[];
  answer: string;
  kind: ClueKind;
  prompt: string;
  hint: string;
}

export const SCENE_ZH: Record<string, string> = {
  lodge: '红房间',
  woods: '林间',
  velvet: '蓝丝绒房间',
  hwy: '公路',
  desert: '荒漠',
  mulholland: '好莱坞',
  industrial: '工业区',
  sepia: '旧照片',
  dune: '沙丘',
  field: '田野',
  empire: '内陆',
  roadhouse: '公路酒馆',
  giedi: '吉迪',
};

/** 稳定的字符串洗牌（传入种子随机数即可复现） */
export function shuffleChars<T>(arr: T[], rand: Rand): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** 取一句话里最有辨识度的短片段（用于摘录式线索） */
export function snippet(line: string, lang: Lang = 'zh'): string {
  if (lang === 'en') {
    const parts = line.split(/[.;—]/).map((p) => p.trim()).filter(Boolean);
    const pick = parts.find((p) => p.length >= 16) ?? parts[0] ?? line;
    if (pick.length <= 72) return pick;
    const cut = pick.slice(0, 72);
    const lastSpace = cut.lastIndexOf(' ');
    return (lastSpace > 40 ? cut.slice(0, lastSpace) : cut) + '…';
  }
  const parts = line.split(/[，。；、]/).map((p) => p.trim()).filter(Boolean);
  const pick = parts.find((p) => p.length >= 6) ?? parts[0] ?? line;
  return pick.length > 26 ? pick.slice(0, 26) + '…' : pick;
}

/** 按作品线分组：只有同一部作品的角色才能互为干扰项 */
function groups(): Character[][] {
  const m = new Map<string, Character[]>();
  for (const c of CHARACTERS) {
    const g = m.get(c.u) ?? [];
    g.push(c);
    m.set(c.u, g);
  }
  return [...m.values()].filter((g) => g.length >= 3);
}

const GROUPS = groups();

/** 把「双峰 / 双峰：回归」这类跨作品字段拆成作品名集合 */
export function workTitles(c: Character): string[] {
  return c.work
    .split('/')
    .map((t) => t.trim())
    .filter(Boolean);
}

/**
 * 为指定的答案与另外两张证据生成一条「能唯一锁定答案」的线索。
 *
 * 为什么必须唯一：三张卡同属一部作品线（同一宇宙），如果线索只写了作品线名或
 * 一个人人共有的场景，三张卡都符合——玩家只能瞎猜。
 * 所以这里逐项检查：答案的台词摘要 / 作品名 / 现场，必须在另外两张卡上都不成立；
 * 不满足就返回 null，由上层换一种线索或换一组三张卡。
 */
/** 优先取无剧透/去性别化的专属案卷线索，回退到原始简介 */
export function dossierLine(c: Character, lang: Lang = 'zh'): string {
  if (lang === 'en') return DOSSIER_CLUES_EN[c.id] ?? charLine(c, 'en');
  return DOSSIER_CLUES[c.id] ?? c.line;
}

export function makeClue(
  kind: ClueKind,
  answer: Character,
  others: Character[],
  lang: Lang = 'zh',
): { prompt: string; hint: string } | null {
  const en = lang === 'en';
  if (kind === 'line') {
    const line = dossierLine(answer, lang);
    const maxLen = en ? 110 : 36;
    const snip = line.length > maxLen ? snippet(line, lang) : line;
    const core = snip.replace(/…$/, '');
    if (core.length < (en ? 8 : 4)) return null;
    if (others.some((c) => dossierLine(c, lang).toLowerCase().includes(core.toLowerCase()))) return null;
    return {
      prompt: en
        ? `File excerpt: “${snip}” — who matches this file?`
        : `档案摘录：「${snip}」——这应该是谁？`,
      hint: en
        ? `Cooper’s intuition: points to ${answer.en} (${answer.work.split('/').map((t) => workTitleEn(t.trim())).join(' / ')}).`
        : `库珀的直觉：指向 ${answer.zh}（${answer.work}）。`,
    };
  }
  if (kind === 'work') {
    const otherTitles = new Set(others.flatMap((c) => workTitles(c)));
    const title = workTitles(answer).find((t) => !otherTitles.has(t) && !t.includes(answer.zh));
    if (!title) return null;
    const displayTitle = en ? workTitleEn(title) : title;
    return {
      prompt: en
        ? `Origin trace: Among these three files, only one is filed under “${displayTitle}” — identify the suspect.`
        : `出处排查：三份档案里，唯有这一份登记在《${title}》名下——请锁定嫌疑人。`,
      hint: en
        ? `Cooper’s intuition: ${answer.en}, from “${displayTitle}”.`
        : `库珀的直觉：答案是来自《${title}》的 ${answer.zh}。`,
    };
  }
  // 排除证词：给出另外两位嫌疑人的无剧透案卷特征，玩家需先认出并排除他们，才能锁定真凶
  if (others.length < 2) return null;
  const s0 = snippet(dossierLine(others[0], lang), lang);
  const s1 = snippet(dossierLine(others[1], lang), lang);
  const c0 = s0.replace(/…$/, '');
  const c1 = s1.replace(/…$/, '');
  const minLen = en ? 8 : 4;
  if (c0.length < minLen || c1.length < minLen) return null;
  const ansLine = dossierLine(answer, lang).toLowerCase();
  if (ansLine.includes(c0.toLowerCase()) || ansLine.includes(c1.toLowerCase())) return null;
  return {
    prompt: en
      ? `Elimination: Witnesses ruled out “${s0}” and “${s1}” — who remains?`
      : `排除证词：目击者排除了「${s0}」与「${s1}」——剩下的真凶是谁？`,
    hint: en
      ? `Cooper’s intuition: the two eliminated suspects are ${others[0].en} and ${others[1].en}.`
      : `库珀的直觉：被排除的是 ${others[0].zh} 与 ${others[1].zh}。`,
  };
}

const KINDS: ClueKind[] = ['line', 'exclude', 'work'];

export function buildRound(rand: Rand, used: Set<string>, lang: Lang = 'zh'): Round | null {
  if (!GROUPS.length) return null;
  // 优先挑还有「没考过的人」的作品线，保证长期玩不重样
  const fresh = GROUPS.filter((g) => g.some((c) => !used.has(c.id)));
  const pools = shuffleChars(fresh.length ? fresh : GROUPS, rand);
  for (const pool of pools) {
    for (let attempt = 0; attempt < 16; attempt++) {
      const three = shuffleChars(pool, rand).slice(0, 3);
      if (three.length < 3) break;
      const order = shuffleChars(three, rand);
      const answer = order.find((c) => !used.has(c.id)) ?? order[0];
      const others = three.filter((c) => c.id !== answer.id);
      for (const kind of shuffleChars(KINDS, rand)) {
        const clue = makeClue(kind, answer, others, lang);
        if (!clue) continue;
        used.add(answer.id);
        return { clues: three.map((c) => c.id), answer: answer.id, kind, prompt: clue.prompt, hint: clue.hint };
      }
    }
  }
  // 兜底：档案摘录对每个角色都是唯一的，正常情况下走不到这里
  const pool = pools[0];
  const three = shuffleChars(pool, rand).slice(0, 3);
  const answer = three[0];
  const others = three.slice(1);
  const clue = makeClue('line', answer, others, lang);
  if (!clue) return null;
  used.add(answer.id);
  return { clues: three.map((c) => c.id), answer: answer.id, kind: 'line', prompt: clue.prompt, hint: clue.hint };
}
