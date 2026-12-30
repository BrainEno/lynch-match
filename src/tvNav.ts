/**
 * TV 遥控器方向键 & 游戏手柄全局空间导航引擎（Android TV / 客厅大屏 / 桌面键盘通用）。
 *
 * 设计要点：
 * 1. 纯几何空间导航（findNextFocusTarget），优先同列/同行对齐，支持跨空位跳跃（适配连连看 / 四叶远征消除后的空洞棋盘）。
 * 2. 弹窗焦点隔离（getActiveFocusScope），有 .overlay / .splash-intro / [role="dialog"] 时焦点仅在最顶层弹层内移动。
 * 3. 消除后自动续焦：当已聚焦卡片被消除或禁用时，自动将光标吸附到最近的可聚焦元素，避免遥控器/手柄「丢焦」。
 * 4. 零打扰：仅在收到方向键或手柄输入后才添加 `html.tv-nav-active` 显示高亮光标；鼠标或触屏移动立即隐退。
 */

export type NavDir = 'up' | 'down' | 'left' | 'right';

export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export interface SpatialCandidate<T = HTMLElement> {
  item: T;
  rect: Rect;
}

export interface TvNavState {
  active: boolean;
  gamepadConnected: boolean;
  gamepadName: string;
}

export const TV_NAV_EVENT = 'lynch-tv-nav-change';

const FOCUSABLE_SELECTOR = [
  'button:not([disabled])',
  'a[href]',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[role="button"]:not([aria-disabled="true"])',
  '[tabindex]:not([tabindex="-1"]):not([disabled])',
].join(', ');

const OVERLAY_SELECTOR = '.splash-intro, .overlay, .modal, [role="dialog"]';

/** 计算矩形中心点 */
function centerOf(r: Rect): [number, number] {
  return [(r.left + r.right) * 0.5, (r.top + r.bottom) * 0.5];
}

/** 计算两个区间在正交轴上的重叠比例（0 ~ 1） */
function axisOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): number {
  const overlap = Math.min(aEnd, bEnd) - Math.max(aStart, bStart);
  if (overlap <= 0) return 0;
  const minSpan = Math.max(1, Math.min(aEnd - aStart, bEnd - bStart));
  return overlap / minSpan;
}

/**
 * 纯函数：根据当前焦点矩形与候选集合，找出指定方向上的最佳下一个焦点目标。
 * 优先同行/同列重叠元素（网格棋盘移动笔直不乱跳），若无直线目标则平滑跨越空位寻找最近元素。
 */
export function findNextFocusTarget<T>(
  currentRect: Rect,
  candidates: SpatialCandidate<T>[],
  dir: NavDir,
  exclude?: T,
): T | null {
  const [cx, cy] = centerOf(currentRect);
  let bestItem: T | null = null;
  let bestScore = Infinity;

  for (const cand of candidates) {
    if (exclude !== undefined && cand.item === exclude) continue;
    const r = cand.rect;
    if (r.width <= 0 || r.height <= 0) continue;

    const [tx, ty] = centerOf(r);
    let primary = 0;
    let ortho = 0;
    let overlap = 0;

    if (dir === 'right') {
      if (tx <= cx + 1) continue;
      primary = Math.max(0, r.left - currentRect.right) + (tx - cx) * 0.25;
      ortho = Math.abs(ty - cy);
      overlap = axisOverlap(currentRect.top, currentRect.bottom, r.top, r.bottom);
    } else if (dir === 'left') {
      if (tx >= cx - 1) continue;
      primary = Math.max(0, currentRect.left - r.right) + (cx - tx) * 0.25;
      ortho = Math.abs(ty - cy);
      overlap = axisOverlap(currentRect.top, currentRect.bottom, r.top, r.bottom);
    } else if (dir === 'down') {
      if (ty <= cy + 1) continue;
      primary = Math.max(0, r.top - currentRect.bottom) + (ty - cy) * 0.25;
      ortho = Math.abs(tx - cx);
      overlap = axisOverlap(currentRect.left, currentRect.right, r.left, r.right);
    } else {
      if (ty >= cy - 1) continue;
      primary = Math.max(0, currentRect.top - r.bottom) + (cy - ty) * 0.25;
      ortho = Math.abs(tx - cx);
      overlap = axisOverlap(currentRect.left, currentRect.right, r.left, r.right);
    }

    // 正交轴有重叠（同一行/同一列）时给予极低惩罚；无重叠（斜向邻居）时使用温和惩罚，确保残局空洞下仍能顺利跳到斜下方/斜上方卡片
    const orthoPenalty = overlap > 0.15 ? ortho * 0.9 : ortho * 1.85 + 24;
    const score = primary + orthoPenalty;

    if (score < bestScore) {
      bestScore = score;
      bestItem = cand.item;
    }
  }

  return bestItem;
}

/**
 * 纯函数：当在棋盘最右/最左/最上/最下边缘继续按方向键时，平滑循环回对侧边缘（例如最右列按右键跳回同一行最左列）。
 */
export function findWrapFocusTarget<T>(
  currentRect: Rect,
  candidates: SpatialCandidate<T>[],
  dir: NavDir,
  exclude?: T,
): T | null {
  const [cx, cy] = centerOf(currentRect);
  let bestItem: T | null = null;
  let bestScore = Infinity;

  for (const cand of candidates) {
    if (exclude !== undefined && cand.item === exclude) continue;
    const r = cand.rect;
    if (r.width <= 0 || r.height <= 0) continue;
    const [tx, ty] = centerOf(r);

    let score = Infinity;
    if (dir === 'right') {
      // 跳到最左侧、尽量同行
      score = tx + Math.abs(ty - cy) * 2.5;
    } else if (dir === 'left') {
      // 跳到最右侧、尽量同行
      score = -tx + Math.abs(ty - cy) * 2.5;
    } else if (dir === 'down') {
      // 跳到最上方、尽量同列
      score = ty + Math.abs(tx - cx) * 2.5;
    } else {
      // 跳到最下方、尽量同列
      score = -ty + Math.abs(tx - cx) * 2.5;
    }

    if (score < bestScore) {
      bestScore = score;
      bestItem = cand.item;
    }
  }

  return bestItem;
}

/**
 * 纯函数：当原聚焦卡片被消除或禁用时，寻找几何中心距离上次焦点最近的可用候选元素。
 */
export function findNearestCandidate<T>(
  anchorRect: Rect,
  candidates: SpatialCandidate<T>[],
): T | null {
  const [ax, ay] = centerOf(anchorRect);
  let bestItem: T | null = null;
  let bestDist = Infinity;

  for (const cand of candidates) {
    const r = cand.rect;
    if (r.width <= 0 || r.height <= 0) continue;
    const [tx, ty] = centerOf(r);
    const dist = Math.hypot(tx - ax, ty - ay);
    if (dist < bestDist) {
      bestDist = dist;
      bestItem = cand.item;
    }
  }

  return bestItem;
}

function toRect(el: HTMLElement): Rect {
  const r = el.getBoundingClientRect();
  return {
    left: r.left,
    top: r.top,
    right: r.right,
    bottom: r.bottom,
    width: r.width,
    height: r.height,
  };
}

function isElementVisible(el: HTMLElement): boolean {
  if (!el.isConnected) return false;
  if (el.hasAttribute('disabled') || el.getAttribute('aria-hidden') === 'true') return false;
  if (el.closest('[aria-hidden="true"], .hide')) return false;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || style.pointerEvents === 'none') return false;
  if (parseFloat(style.opacity || '1') <= 0.01) return false;
  const rect = el.getBoundingClientRect();
  return rect.width > 1 && rect.height > 1;
}

/** 找到当前最顶层的有效焦点作用域（弹窗优先，否则整个 document.body） */
export function getActiveFocusScope(root: ParentNode = document): HTMLElement {
  const overlays = Array.from(root.querySelectorAll<HTMLElement>(OVERLAY_SELECTOR)).filter(isElementVisible);
  if (overlays.length > 0) {
    return overlays[overlays.length - 1];
  }
  return document.body;
}

/** 收集当前作用域内所有可见可聚焦元素 */
export function getFocusableElements(scope: HTMLElement = getActiveFocusScope()): HTMLElement[] {
  const list: HTMLElement[] = [];
  if (scope.matches?.(FOCUSABLE_SELECTOR) && isElementVisible(scope)) {
    list.push(scope);
  }
  const nodes = scope.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
  for (const el of nodes) {
    if (isElementVisible(el)) list.push(el);
  }
  return list;
}

/** 判断某元素是否属于棋盘网格（优先选棋盘内第一个可操作卡片作为默认起点） */
function pickDefaultFocusElement(elements: HTMLElement[]): HTMLElement | null {
  if (elements.length === 0) return null;
  const primary = elements.find(
    (el) =>
      el.classList.contains('tile') ||
      el.classList.contains('mcard') ||
      el.classList.contains('btn-primary') ||
      el.classList.contains('splash-intro'),
  );
  return primary ?? elements[0];
}

function dispatchSyntheticKey(key: string): void {
  const active = document.activeElement;
  const target: EventTarget =
    active instanceof HTMLElement && active.isConnected ? active : window;
  const ev = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
  });
  target.dispatchEvent(ev);
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

/**
 * 启动全局 TV 方向键 + Web Gamepad API 空间导航。
 * 返回清理函数，供 React useEffect 卸载时调用。
 */
export function initTvGamepadNav(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  let active = false;
  let gamepadConnected = false;
  let gamepadName = '';
  let lastFocusedRect: Rect | null = null;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let rafId: number | null = null;
  let recoverRaf: number | null = null;

  // 手柄按键边沿检测与方向连发状态
  const prevButtons = new Map<number, boolean[]>();
  let heldDir: NavDir | null = null;
  let heldSince = 0;
  let lastRepeatAt = 0;

  const INITIAL_REPEAT_MS = 280;
  const REPEAT_INTERVAL_MS = 125;
  const STICK_DEADZONE = 0.45;

  const emitState = () => {
    window.dispatchEvent(
      new CustomEvent<TvNavState>(TV_NAV_EVENT, {
        detail: { active, gamepadConnected, gamepadName },
      }),
    );
  };

  const setActive = (next: boolean) => {
    if (active === next) return;
    active = next;
    document.documentElement.classList.toggle('tv-nav-active', next);
    emitState();
  };

  const focusEl = (el: HTMLElement | null) => {
    if (!el) return;
    try {
      el.focus({ preventScroll: true });
    } catch {
      el.focus();
    }
    // 固定棋盘内的卡片不做 scrollIntoView，避免电视端抖动与掉帧；其余页面居中滚动确保底部按钮不被裁切
    if (!el.closest('.board, .exp-board, .memory-board')) {
      el.scrollIntoView?.({ block: 'center', inline: 'nearest' });
    }
    lastFocusedRect = toRect(el);
  };

  const ensureFocusInScope = (): HTMLElement | null => {
    const scope = getActiveFocusScope();
    const elements = getFocusableElements(scope);
    if (elements.length === 0) return null;

    const current = document.activeElement;
    if (current instanceof HTMLElement && elements.includes(current)) {
      lastFocusedRect = toRect(current);
      return current;
    }

    // 优先吸附到上次焦点附近（例如刚消除一对卡片后）
    if (lastFocusedRect) {
      const candidates = elements.map((item) => ({ item, rect: toRect(item) }));
      const nearest = findNearestCandidate(lastFocusedRect, candidates);
      if (nearest) {
        focusEl(nearest);
        return nearest;
      }
    }

    const fallback = pickDefaultFocusElement(elements);
    focusEl(fallback);
    return fallback;
  };

  const moveFocus = (dir: NavDir) => {
    setActive(true);
    const scope = getActiveFocusScope();
    const elements = getFocusableElements(scope);
    if (elements.length === 0) return;

    const current = document.activeElement;
    if (!(current instanceof HTMLElement) || !elements.includes(current)) {
      ensureFocusInScope();
      return;
    }

    const currentRect = toRect(current);
    lastFocusedRect = currentRect;
    const board = current.closest('.board, .exp-board, .memory-board');
    if (board && (current.classList.contains('tile') || current.classList.contains('exp-tile') || current.classList.contains('mcard'))) {
      const boardTiles = elements.filter((el) => board.contains(el));
      const tileCandidates = boardTiles.map((item) => ({ item, rect: toRect(item) }));
      const direct = findNextFocusTarget(currentRect, tileCandidates, dir, current);
      if (direct) {
        focusEl(direct);
        return;
      }
      // 到达棋盘边缘时优先环绕到对侧（避免误跳到底部 cardSize 滑块导致画面忽大忽小）
      const wrapped = findWrapFocusTarget(currentRect, tileCandidates, dir, current);
      if (wrapped) {
        focusEl(wrapped);
        return;
      }
    }

    const candidates = elements.map((item) => ({ item, rect: toRect(item) }));
    const next = findNextFocusTarget(currentRect, candidates, dir, current);
    if (next) {
      focusEl(next);
    }
  };

  const activateFocused = () => {
    setActive(true);
    const el = ensureFocusInScope();
    if (!el) return;
    el.click();
  };

  // 键盘与 Android TV 遥控器事件
  const onKeyDown = (e: KeyboardEvent) => {
    if (isEditableTarget(e.target)) return;

    let dir: NavDir | null = null;
    if (e.key === 'ArrowUp' || e.key === 'DPadUp') dir = 'up';
    else if (e.key === 'ArrowDown' || e.key === 'DPadDown') dir = 'down';
    else if (e.key === 'ArrowLeft' || e.key === 'DPadLeft') dir = 'left';
    else if (e.key === 'ArrowRight' || e.key === 'DPadRight') dir = 'right';

    if (dir) {
      e.preventDefault();
      moveFocus(dir);
      return;
    }

    // Android TV 遥控器返回键（GoBack / BrowserBack / Backspace）统一转为 Escape
    if (e.key === 'GoBack' || e.key === 'BrowserBack' || e.key === 'Backspace') {
      e.preventDefault();
      setActive(true);
      dispatchSyntheticKey('Escape');
      return;
    }

    // Android TV 遥控器确认键（Select）或非原生 button 上的 Enter
    if (e.key === 'Select' || (e.key === 'Enter' && active)) {
      const cur = document.activeElement;
      if (e.key === 'Select') {
        e.preventDefault();
        activateFocused();
      } else if (cur instanceof HTMLElement && cur.tagName !== 'BUTTON' && cur.tagName !== 'A') {
        e.preventDefault();
        activateFocused();
      }
    }
  };

  // 鼠标大幅移动或触屏点击时退出 TV 光标态，避免干扰键鼠/触屏体验
  const onPointerMove = (e: PointerEvent) => {
    if (!active) return;
    if (e.pointerType === 'mouse') {
      if (Math.hypot(e.clientX - lastPointerX, e.clientY - lastPointerY) > 10) {
        setActive(false);
      }
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
    }
  };

  const onPointerDown = (e: PointerEvent) => {
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    if (active && (e.pointerType === 'mouse' || e.pointerType === 'touch')) {
      setActive(false);
    }
  };

  const onFocusIn = (e: FocusEvent) => {
    if (e.target instanceof HTMLElement && isElementVisible(e.target)) {
      lastFocusedRect = toRect(e.target);
    }
  };

  // DOM 变化后（切屏 / 消除卡片 / 弹窗打开），在 tv-nav-active 状态下自动续焦
  const scheduleRecover = () => {
    if (!active || recoverRaf !== null) return;
    // 快速路径：若当前聚焦的仍是有效棋盘卡片且无新弹窗出现，跳过昂贵的 getComputedStyle 全量扫描
    const curFast = document.activeElement;
    if (
      curFast instanceof HTMLElement &&
      curFast.isConnected &&
      !curFast.hasAttribute('disabled') &&
      (curFast.classList.contains('tile') || curFast.classList.contains('exp-tile') || curFast.classList.contains('mcard')) &&
      !document.querySelector(OVERLAY_SELECTOR)
    ) {
      return;
    }
    recoverRaf = window.requestAnimationFrame(() => {
      recoverRaf = null;
      if (!active) return;
      const scope = getActiveFocusScope();
      const cur = document.activeElement;
      if (!(cur instanceof HTMLElement) || !cur.isConnected || !scope.contains(cur) || !isElementVisible(cur)) {
        ensureFocusInScope();
      }
    });
  };

  const observer = new MutationObserver(scheduleRecover);
  observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled'] });

  // Web Gamepad API 轮询
  const syncGamepadConnection = () => {
    const pads = typeof navigator.getGamepads === 'function' ? navigator.getGamepads() : [];
    let found: Gamepad | null = null;
    for (const p of pads) {
      if (p && p.connected) {
        found = p;
        break;
      }
    }
    const nextConnected = found !== null;
    const nextName = found?.id ?? '';
    if (nextConnected !== gamepadConnected || nextName !== gamepadName) {
      gamepadConnected = nextConnected;
      gamepadName = nextName;
      if (nextConnected) {
        setActive(true);
        ensureFocusInScope();
      }
      emitState();
    }
  };

  const pollGamepads = (now: number) => {
    const pads = typeof navigator.getGamepads === 'function' ? navigator.getGamepads() : [];
    let activeDir: NavDir | null = null;

    for (const pad of pads) {
      if (!pad || !pad.connected) continue;
      if (!gamepadConnected) {
        gamepadConnected = true;
        gamepadName = pad.id;
        setActive(true);
        ensureFocusInScope();
        emitState();
      }

      let prev = prevButtons.get(pad.index);
      if (!prev || prev.length !== pad.buttons.length) {
        prev = new Array<boolean>(pad.buttons.length).fill(false);
        prevButtons.set(pad.index, prev);
      }
      const isPressed = (idx: number) => Boolean(pad.buttons[idx]?.pressed);
      const justPressed = (idx: number) => isPressed(idx) && !prev![idx];

      // 方向输入：D-Pad (12/13/14/15) 或左摇杆 (axes 0/1)
      const ax = pad.axes[0] ?? 0;
      const ay = pad.axes[1] ?? 0;
      if (isPressed(12) || ay < -STICK_DEADZONE) activeDir = 'up';
      else if (isPressed(13) || ay > STICK_DEADZONE) activeDir = 'down';
      else if (isPressed(14) || ax < -STICK_DEADZONE) activeDir = 'left';
      else if (isPressed(15) || ax > STICK_DEADZONE) activeDir = 'right';

      // 功能按键映射（标准 Xbox / PlayStation / Switch / Android TV 手柄布局）
      if (justPressed(0)) {
        // A / Cross：确认 / 翻牌 / 选牌
        activateFocused();
      } else if (justPressed(1)) {
        // B / Circle：取消选中 / 返回 / 关闭弹窗
        setActive(true);
        dispatchSyntheticKey('Escape');
      } else if (justPressed(2)) {
        // X / Square：翻牌中为「瞬时微光 (f)」，连连看/远征中为「提示 (h)」
        setActive(true);
        const inMemory = Boolean(document.querySelector('.memory-board'));
        dispatchSyntheticKey(inMemory ? 'f' : 'h');
      } else if (justPressed(3)) {
        // Y / Triangle：洗牌 (s)
        setActive(true);
        dispatchSyntheticKey('s');
      } else if (justPressed(4)) {
        // LB / L1：黑咖啡 (c)
        setActive(true);
        dispatchSyntheticKey('c');
      } else if (justPressed(9)) {
        // Start / Menu：暂停/继续 (p)
        setActive(true);
        dispatchSyntheticKey('p');
      }

      for (let i = 0; i < pad.buttons.length; i++) {
        prev[i] = Boolean(pad.buttons[i]?.pressed);
      }
    }

    // 方向连发处理
    if (activeDir) {
      if (activeDir !== heldDir) {
        heldDir = activeDir;
        heldSince = now;
        lastRepeatAt = now;
        moveFocus(activeDir);
      } else if (now - heldSince >= INITIAL_REPEAT_MS && now - lastRepeatAt >= REPEAT_INTERVAL_MS) {
        lastRepeatAt = now;
        moveFocus(activeDir);
      }
    } else {
      heldDir = null;
    }

    rafId = window.requestAnimationFrame(pollGamepads);
  };

  const onGamepadConnected = () => syncGamepadConnection();
  const onGamepadDisconnected = () => syncGamepadConnection();

  window.addEventListener('keydown', onKeyDown, true);
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerdown', onPointerDown, { passive: true });
  document.addEventListener('focusin', onFocusIn, true);
  window.addEventListener('gamepadconnected', onGamepadConnected);
  window.addEventListener('gamepaddisconnected', onGamepadDisconnected);

  syncGamepadConnection();
  rafId = window.requestAnimationFrame(pollGamepads);

  return () => {
    window.removeEventListener('keydown', onKeyDown, true);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerdown', onPointerDown);
    document.removeEventListener('focusin', onFocusIn, true);
    window.removeEventListener('gamepadconnected', onGamepadConnected);
    window.removeEventListener('gamepaddisconnected', onGamepadDisconnected);
    observer.disconnect();
    if (rafId !== null) window.cancelAnimationFrame(rafId);
    if (recoverRaf !== null) window.cancelAnimationFrame(recoverRaf);
    document.documentElement.classList.remove('tv-nav-active');
  };
}
