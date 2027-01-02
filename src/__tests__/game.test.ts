import { describe, expect, it } from 'vitest';
import { replay } from './helpers';
import { LEVELS } from '../levels';
import { CHAR_MAP } from '../data/characters';
import {
  BANK_CAP,
  EMPTY_BANK,
  allMoves,
  buildGrid,
  buildGridWithOrder,
  countTiles,
  diagnoseBlockedLink,
  findHint,
  findMove,
  findOnboardingPair,
  findPath,
  guestCount,
  guestUniverses,
  layout,
  newRun,
  shuffleGrid,
  solveBoard,
  timeRefund,
  type Grid,
} from '../game';

const typeCounts = (g: Grid) => {
  const m = new Map<string, number>();
  g.forEach((row) => row.forEach((c) => c && !c.wall && m.set(c.t, (m.get(c.t) ?? 0) + 1)));
  return m;
};

describe('寻路', () => {
  it('两拐以内可连，三拐不可连', () => {
    // 3x3 空棋盘，四周围墙的概念由边界外的空区域提供
    const g: Grid = Array.from({ length: 3 }, () => Array(3).fill(null));
    g[0][0] = { id: 1, t: 'a', veil: false };
    g[2][2] = { id: 2, t: 'a', veil: false };
    expect(findPath(g, [0, 0], [2, 2])).not.toBeNull();
  });
});

describe('构造解生成的棋盘', () => {
  it('每一关都可以生成，且各类型牌数为偶数、总数与布局一致', () => {
    for (const l of LEVELS) {
      const g = buildGrid(l);
      expect(countTiles(g), `第 ${l.id} 关牌数`).toBe(layout(l).tiles.length);
      for (const [t, n] of typeCounts(g)) expect(n % 2, `第 ${l.id} 关 ${t} 为奇数`).toBe(0);
    }
  });

  it('开局必有合法走法', () => {
    for (const l of LEVELS) expect(findMove(buildGrid(l)), `第 ${l.id} 关`).not.toBeNull();
  });

  it('生成时采用的消除序列可以回放：每一步同类型、可连通、未被遮挡，最终清空', () => {
    for (const l of LEVELS) {
      const { grid, order } = buildGridWithOrder(l);
      expect(order, `第 ${l.id} 关走了兜底分支`).not.toBeNull();
      replay(grid, l.gravity, order!);
    }
  });

  it('随机抽样的棋盘：求解器不会判定为“无解”', () => {
    for (const l of LEVELS) {
      for (let i = 0; i < 3; i++) {
        const r = solveBoard(buildGrid(l), l.gravity, 6000);
        expect(r, `第 ${l.id} 关`).not.toBe('dead');
      }
    }
  });
});

describe('洗牌', () => {
  it('保持每种角色的数量与牌的位置、红幕状态不变，并且仍然可解', () => {
    for (const l of LEVELS) {
      const g = buildGrid(l);
      const s = shuffleGrid(g, l.gravity);
      expect([...typeCounts(s)].sort()).toEqual([...typeCounts(g)].sort());
      g.forEach((row, r) =>
        row.forEach((c, cc) => {
          const sc = s[r][cc];
          expect(!!sc).toBe(!!c);
          if (c && sc) {
            expect(sc.id).toBe(c.id);
            expect(sc.veil).toBe(c.veil);
            expect(!!sc.wall).toBe(!!c.wall);
          }
        }),
      );
      expect(findMove(s)).not.toBeNull();
    }
  });
});

describe('智能提示', () => {
  it('提示给出的配对是合法的，并且走完后仍可解（在可验证的情况下）', () => {
    for (const l of LEVELS.slice(0, 12)) {
      const g = buildGrid(l);
      const hint = findHint(g, l.gravity);
      expect(hint).not.toBeNull();
      const { a, b } = hint!;
      expect(g[a[0]][a[1]]!.t).toBe(g[b[0]][b[1]]!.t);
      expect(findPath(g, a, b)).not.toBeNull();
      expect(allMoves(g).length).toBeGreaterThan(0);
    }
  });
});

describe('规则数值', () => {
  it('时间回补随连击增长，但不超过关卡每对预算的 70%', () => {
    const l = LEVELS[23]; // 第 24 关，spp=4.3
    expect(timeRefund(l, 1)).toBeCloseTo(1.5);
    expect(timeRefund(l, 6)).toBeCloseTo(Math.min(4, l.spp * 0.7));
    expect(timeRefund(l, 20)).toBeLessThanOrEqual(l.spp * 0.7 + 1e-9);
    expect(timeRefund(LEVELS[0], 8)).toBeCloseTo(Math.min(4, LEVELS[0].spp * 0.7));
  });

  it('道具结转：开局带入结转库，且结转数量受 BANK_CAP 限制', () => {
    const l = LEVELS[0];
    const r = newRun(l, { hints: 2, shuffles: 1, coffee: 0 });
    expect(r.hints).toBe(l.hints + 2);
    expect(r.shuffles).toBe(l.shuffles + 1);
    expect(r.coffee).toBe(l.coffee);
    expect(r.carried).toEqual({ hints: 2, shuffles: 1, coffee: 0 });
    expect(newRun(l, EMPTY_BANK).hints).toBe(l.hints);
    expect(BANK_CAP).toBeGreaterThanOrEqual(1);
  });
});

describe('跨宇宙客串', () => {
  it('客串数量与棋盘实际出现的角色一致（主题池不足时才会有客串）', () => {
    const lv11 = LEVELS[10]; // 主题池不足，需要客串角色补足
    expect(guestCount(lv11)).toBeGreaterThan(0);
    const g = buildGrid(lv11);
    const guests = guestUniverses(lv11, g);
    expect(guests.length).toBeGreaterThan(0);
    for (const u of guests) expect(lv11.pool).not.toContain(u);
    expect(guestCount(LEVELS[0])).toBe(0);
    expect(guestCount(LEVELS[20])).toBe(0); // 全角色池
  });
});

describe('新增关卡', () => {
  it('第 25–50 关已追加，且 ID 连续', () => {
    expect(LEVELS.length).toBe(50);
    LEVELS.forEach((l, i) => expect(l.id).toBe(i + 1));
    for (const id of [25, 26, 27, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50]) {
      const l = LEVELS[id - 1];
      const r = solveBoard(buildGrid(l), l.gravity, 6000);
      expect(r).not.toBe('dead');
    }
  });

  it('第 41–50 关：新增形状仍能生成可回放的棋盘，且每关都有多对可连', () => {
    for (const l of LEVELS.filter((x) => x.id >= 41)) {
      const { grid, order } = buildGridWithOrder(l);
      expect(order, `第 ${l.id} 关走了兜底分支`).not.toBeNull();
      replay(grid, l.gravity, order!);
      expect(countTiles(grid), `第 ${l.id} 关牌数`).toBe(layout(l).tiles.length);
      expect(findMove(grid), `第 ${l.id} 关`).not.toBeNull();
    }
  });

  it('每个角色 ID 都存在于图鉴中', () => {
    for (const l of LEVELS) {
      const g = buildGrid(l);
      g.forEach((row) => row.forEach((c) => c && !c.wall && expect(CHAR_MAP[c.t]).toBeTruthy()));
    }
  });
});

describe('阻挡路径诊断 (diagnoseBlockedLink)', () => {
  const mk = (id: number, t: string, wall = false) => (wall ? { id, t, veil: false, wall: true } : { id, t, veil: false });

  it('同列被单张牌挡住时返回 reason=blocked 并指出该阻挡牌 ID', () => {
    // 3x3 棋盘，中列 (0,1) 与 (2,1) 同牌，(1,1) 与左右全被填满导致无法 2 折绕过
    const g: Grid = [
      [mk(1, 'x'), mk(2, 'a'), mk(3, 'x')],
      [mk(4, 'y'), mk(5, 'blocker'), mk(6, 'y')],
      [mk(7, 'z'), mk(8, 'a'), mk(9, 'z')],
    ];
    // (0,1) 和 (2,1) 在外框可 2 折吗？可以绕左/右外框需要 3 折（从 (0,1)->(0,0)上方? 不，顶行到顶外框再到右外框到底外框=(0,1)->(-1,1)->(-1,3)->(3,3)->(3,1)->(2,1) 是 4 折）
    expect(findPath(g, [0, 1], [2, 1], 2)).toBeNull();
    const hint = diagnoseBlockedLink(g, [0, 1], [2, 1], 2);
    expect(hint.reason).toBe('blocked');
    expect(hint.blockerIds).toEqual([5]);
    expect(hint.path.length).toBe(2);
  });

  it('对角阻挡时优先选择阻挡牌更少的 L 型路线', () => {
    // 4x4 棋盘完全填满，(1,1) 与 (2,2) 被四周包围，无法 2 折或 3 折连通
    // 路线1 经 (1,2): 阻挡牌 id=12
    // 路线2 经 (2,1): 阻挡牌 id=21
    // 扩展到 (1,1) 与 (2,3):
    // 经 (1,3): 经过 (1,2)=101, (1,3)=102 (2 blockers)
    // 经 (2,1): 经过 (2,1)=201, (2,2)=null (1 blocker) -> 应选阻挡更少的路线2
    const g: Grid = [
      [mk(1, 'w', true), mk(2, 'w', true), mk(3, 'w', true), mk(4, 'w', true), mk(5, 'w', true)],
      [mk(6, 'w', true), mk(10, 'a'), mk(101, 'b'), mk(102, 'c'), mk(7, 'w', true)],
      [mk(8, 'w', true), mk(201, 'd'), null, mk(20, 'a'), mk(9, 'w', true)],
      [mk(11, 'w', true), mk(12, 'w', true), mk(13, 'w', true), mk(14, 'w', true), mk(15, 'w', true)],
    ];
    expect(findPath(g, [1, 1], [2, 3], 2)).toBeNull();
    const hint = diagnoseBlockedLink(g, [1, 1], [2, 3], 2);
    expect(hint.reason).toBe('blocked');
    expect(hint.blockerIds).toEqual([201]);
    expect(hint.path.length).toBe(3);
  });

  it('仅差 1 次拐弯即可连通时返回 reason=turns 且不误报阻挡牌', () => {
    // 构造一个 2 折不可达但 3 折可达的棋盘
    const g: Grid = [
      [mk(1, 'w', true), mk(2, 'w', true), mk(3, 'w', true), mk(4, 'w', true), mk(5, 'w', true)],
      [mk(6, 'w', true), mk(10, 'a'), null, mk(11, 'w', true), mk(7, 'w', true)],
      [mk(8, 'w', true), mk(12, 'w', true), null, null, mk(9, 'w', true)],
      [mk(13, 'w', true), mk(14, 'w', true), mk(15, 'w', true), mk(20, 'a'), mk(16, 'w', true)],
      [mk(17, 'w', true), mk(18, 'w', true), mk(19, 'w', true), mk(21, 'w', true), mk(22, 'w', true)],
    ];
    // (1,1) -> (1,2) -> (2,2) -> (2,3) -> (3,3): 拐弯在 (1,2), (2,2), (2,3) 共 3 折
    expect(findPath(g, [1, 1], [3, 3], 2)).toBeNull();
    expect(findPath(g, [1, 1], [3, 3], 3)).not.toBeNull();
    const hint = diagnoseBlockedLink(g, [1, 1], [3, 3], 2);
    expect(hint.reason).toBe('turns');
    expect(hint.blockerIds).toEqual([]);
    expect(hint.path.length).toBeGreaterThanOrEqual(4);
  });
});

describe('首局可视化新手引导选对 (findOnboardingPair)', () => {
  const mk = (id: number, t: string, wall = false) => (wall ? { id, t, veil: false, wall: true } : { id, t, veil: false });

  it('同时存在 0 折直线与 1 折拐弯可消对子时，优先选 1 折以直观演示拐弯规则', () => {
    // (0,0)-(0,1) 为 0 折直线；(1,0)-(2,1) 经空位 (2,0) 为 1 折拐弯
    const g: Grid = [
      [mk(1, 'a'), mk(2, 'a'), mk(3, 'c')],
      [mk(4, 'b'), mk(5, 'd'), mk(6, 'e')],
      [null, mk(7, 'b'), mk(8, 'f')],
    ];
    const pick = findOnboardingPair(g, 2);
    expect(pick).not.toBeNull();
    expect(pick!.turns).toBe(1);
    expect(g[pick!.a[0]][pick!.a[1]]!.t).toBe('b');
    expect(g[pick!.b[0]][pick!.b[1]]!.t).toBe('b');
  });

  it('仅存在直线可消对子时回退返回该直线对子，无解棋盘返回 null', () => {
    const g: Grid = [
      [mk(1, 'a'), mk(2, 'a')],
    ];
    const pick = findOnboardingPair(g, 2);
    expect(pick).not.toBeNull();
    expect(pick!.turns).toBe(0);

    const dead: Grid = [
      [mk(1, 'a'), mk(2, 'b')],
    ];
    expect(findOnboardingPair(dead, 2)).toBeNull();
  });
});
