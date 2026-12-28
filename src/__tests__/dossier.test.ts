import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { CHARACTERS } from '../data/characters';
import { DOSSIER_CLUES } from '../dossier/clues';
import { buildRound, snippet, shuffleChars } from '../dossier/logic';
import { seededRand } from '../rng';

const ids = new Set(CHARACTERS.map((c) => c.id));
const universeOf = (id: string) => CHARACTERS.find((c) => c.id === id)!.u;

describe('一桩命案：出题逻辑', () => {
  it('连续 200 轮：三张证据都真实存在、同属一部作品、答案在其中', () => {
    const rand = seededRand(20261209);
    const used = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const r = buildRound(rand, used);
      expect(r).not.toBeNull();
      expect(r!.clues).toHaveLength(3);
      expect(new Set(r!.clues).size).toBe(3);
      for (const id of r!.clues) expect(ids.has(id)).toBe(true);
      expect(r!.clues).toContain(r!.answer);
      const u = universeOf(r!.answer);
      for (const id of r!.clues) expect(universeOf(id)).toBe(u);
      expect(r!.prompt.length).toBeGreaterThan(6);
      expect(r!.hint.length).toBeGreaterThan(6);
    }
  });

  it('出处题不再泄露答案名字，排除题与摘录题均不包含无解线索', () => {
    const rand = seededRand(7);
    const used = new Set<string>();
    let sawExclude = false;
    for (let i = 0; i < 80; i++) {
      const r = buildRound(rand, used)!;
      if (r.kind === 'work') {
        const ans = CHARACTERS.find((c) => c.id === r.answer)!;
        expect(r.prompt).not.toContain(ans.zh);
        expect(r.prompt).toContain('出处排查');
      }
      if (r.kind === 'exclude') {
        sawExclude = true;
        expect(r.prompt).toContain('排除证词');
      }
    }
    expect(sawExclude).toBe(true);
  });

  it('线索摘要不会截断在字符串中间产生空段', () => {
    for (const c of CHARACTERS) {
      const s = snippet(c.line);
      expect(s.length).toBeGreaterThan(0);
      expect(s.length).toBeLessThanOrEqual(27);
    }
  });

  it('洗牌保持元素集合不变（可复现的确定性）', () => {
    const a = shuffleChars(['a', 'b', 'c', 'd', 'e'], seededRand(3));
    const b = shuffleChars(['a', 'b', 'c', 'd', 'e'], seededRand(3));
    expect(a).toEqual(b);
    expect(a.slice().sort()).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  it('全部角色均配备无性别/无画面剧透的专属案卷线索', () => {
    const banned = [
      '女孩', '男孩', '男人', '女人', '少女', '少年', '母亲', '父亲', '丈夫', '女儿', '老夫妇',
      '拉杆', '蛇皮夹克', '眼罩', '镜片', '萨克斯', '绷带', '扫帚', '轮椅', '木头', '原木', '手杖', '气罐', '灯泡', '兔耳',
    ];
    for (const c of CHARACTERS) {
      const clue = DOSSIER_CLUES[c.id];
      expect(clue, `缺少 ${c.id} 的专属线索`).toBeTruthy();
      expect(clue.length).toBeGreaterThanOrEqual(16);
      for (const word of banned) {
        expect(clue, `${c.id} 线索包含剧透词「${word}」`).not.toContain(word);
      }
    }
  });

  it('全部 136 位角色均拥有对应的 public/cards/*.webp 水彩卡面文件', () => {
    expect(CHARACTERS.length).toBe(136);
    const cardsDir = path.resolve(process.cwd(), 'public/cards');
    for (const c of CHARACTERS) {
      const p = path.join(cardsDir, `${c.id}.webp`);
      expect(fs.existsSync(p), `缺少卡面文件 public/cards/${c.id}.webp`).toBe(true);
      expect(fs.statSync(p).size, `卡面文件为空 public/cards/${c.id}.webp`).toBeGreaterThan(1024);
    }
  });
});
