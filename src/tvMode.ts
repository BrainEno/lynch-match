/**
 * Android TV / 10-foot dedicated mode utilities & ultra-fast D-pad navigator.
 * Activates ONLY in TV mode (?tv=1, window.LynchTV.isTV()).
 * Leaves Web and Mobile/Phone builds completely untouched.
 */

interface LynchTvBridge {
  isTV?: () => boolean;
  exitApp?: () => void;
}

declare global {
  interface Window {
    LynchTV?: LynchTvBridge;
    __LYNCH_TV__?: boolean;
    __lynchTvKey?: (key: string, isRepeat?: boolean) => void;
    __lynchTvUnlockAudio?: () => void;
  }
}

export function isTvMode(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.__LYNCH_TV__) return true;
  if (window.LynchTV?.isTV?.()) return true;
  try {
    const sp = new URLSearchParams(window.location.search);
    if (sp.get('tv') === '1') return true;
  } catch {
    // ignore
  }
  return false;
}

export function exitTvApp(): void {
  if (typeof window === 'undefined') return;
  if (window.LynchTV?.exitApp) {
    window.LynchTV.exitApp();
    return;
  }
  window.close();
}

export function applyTvDocumentClass(): boolean {
  const tv = isTvMode();
  if (tv && typeof document !== 'undefined') {
    document.documentElement.classList.add('tv-mode');
  }
  return tv;
}

const FOCUSABLE_SELECTOR = [
  'button:not([disabled]):not([aria-hidden="true"])',
  '[role="button"]:not([aria-disabled="true"])',
  'a[href]',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

function isFastVisible(el: HTMLElement): boolean {
  return el.isConnected && el.offsetWidth > 2 && el.offsetHeight > 2;
}

function getActiveScope(): HTMLElement {
  const overlays = document.querySelectorAll<HTMLElement>('.overlay, [role="dialog"]');
  for (let i = overlays.length - 1; i >= 0; i--) {
    if (isFastVisible(overlays[i])) return overlays[i];
  }
  const screen = document.querySelector<HTMLElement>('.screen');
  return screen && isFastVisible(screen) ? screen : document.body;
}

function getFocusables(scope: HTMLElement): HTMLElement[] {
  const raw = scope.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
  const out: HTMLElement[] = [];
  for (let i = 0; i < raw.length; i++) {
    const el = raw[i];
    if (isFastVisible(el)) out.push(el);
  }
  return out;
}

type Dir = 'up' | 'down' | 'left' | 'right';

/**
 * Adjust an <input type="range"> element via D-pad Left/Right so React controlled
 * sliders (Music Volume, SFX Volume, etc.) respond smoothly on Android TV.
 */
function stepRangeInput(input: HTMLInputElement, deltaSign: -1 | 1): void {
  const min = input.min !== '' ? Number(input.min) : 0;
  const max = input.max !== '' ? Number(input.max) : 100;
  const rawStep = input.step && input.step !== 'any' ? Number(input.step) : (max - min) / 20;
  const step = max - min <= 2 ? Math.max(0.05, rawStep) : Math.max(1, rawStep);
  const cur = Number(input.value);
  const next = Math.min(max, Math.max(min, Math.round((cur + deltaSign * step) * 100) / 100));
  if (next === cur) return;

  const nativeSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  if (nativeSetter) {
    nativeSetter.call(input, String(next));
  } else {
    input.value = String(next);
  }
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

/**
 * Fast O(N) board-tile navigation using pre-computed data-tile-x/y coordinates.
 * Zero getComputedStyle / zero getBoundingClientRect reflows!
 */
function findNextBoardTile(current: HTMLElement, dir: Dir): HTMLElement | null {
  const board = current.closest('.board, .exp-board');
  if (!board) return null;
  const tiles = board.querySelectorAll<HTMLElement>('button.tile:not([disabled])');
  if (tiles.length === 0) return null;

  const cx = Number(current.dataset.tileX ?? current.offsetLeft);
  const cy = Number(current.dataset.tileY ?? current.offsetTop);

  let best: HTMLElement | null = null;
  let bestScore = Infinity;

  for (let i = 0; i < tiles.length; i++) {
    const el = tiles[i];
    if (el === current || !el.isConnected) continue;
    const x = Number(el.dataset.tileX ?? el.offsetLeft);
    const y = Number(el.dataset.tileY ?? el.offsetTop);
    const dx = x - cx;
    const dy = y - cy;

    let primary = 0;
    let cross = 0;
    if (dir === 'right') {
      if (dx <= 6) continue;
      primary = dx;
      cross = Math.abs(dy);
    } else if (dir === 'left') {
      if (dx >= -6) continue;
      primary = -dx;
      cross = Math.abs(dy);
    } else if (dir === 'down') {
      if (dy <= 6) continue;
      primary = dy;
      cross = Math.abs(dx);
    } else {
      if (dy >= -6) continue;
      primary = -dy;
      cross = Math.abs(dx);
    }

    const sameLine = cross < 18;
    const score = primary + cross * (sameLine ? 0.2 : 4.0);
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }
  return best;
}

function findNextInScope(current: HTMLElement, candidates: HTMLElement[], dir: Dir): HTMLElement | null {
  const cr = current.getBoundingClientRect();
  const ccx = cr.left + cr.width * 0.5;
  const ccy = cr.top + cr.height * 0.5;

  let best: HTMLElement | null = null;
  let bestScore = Infinity;

  for (let i = 0; i < candidates.length; i++) {
    const el = candidates[i];
    if (el === current) continue;
    const r = el.getBoundingClientRect();
    const dx = r.left + r.width * 0.5 - ccx;
    const dy = r.top + r.height * 0.5 - ccy;

    let primary = 0;
    let cross = 0;
    let overlap = false;

    if (dir === 'right') {
      if (dx <= 4) continue;
      primary = dx;
      cross = Math.abs(dy);
      overlap = r.bottom > cr.top + 2 && r.top < cr.bottom - 2;
    } else if (dir === 'left') {
      if (dx >= -4) continue;
      primary = -dx;
      cross = Math.abs(dy);
      overlap = r.bottom > cr.top + 2 && r.top < cr.bottom - 2;
    } else if (dir === 'down') {
      if (dy <= 4) continue;
      primary = dy;
      cross = Math.abs(dx);
      overlap = r.right > cr.left + 2 && r.left < cr.right - 2;
    } else {
      if (dy >= -4) continue;
      primary = -dy;
      cross = Math.abs(dx);
      overlap = r.right > cr.left + 2 && r.left < cr.right - 2;
    }

    const score = primary + cross * (overlap ? 0.35 : 2.2);
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }
  return best;
}

export function initTvNavigation(): () => void {
  if (!isTvMode() || typeof window === 'undefined') return () => {};

  let lastFocused: HTMLElement | null = null;
  let lastCoord: { x: number; y: number } | null = null;
  let lastWasTile = false;
  let lastScope: HTMLElement | null = null;

  const setFocus = (el: HTMLElement | null, scroll = true) => {
    if (!el || !isFastVisible(el)) return;
    if (lastFocused && lastFocused !== el) {
      lastFocused.classList.remove('tv-focused');
    }
    lastFocused = el;
    lastWasTile = el.classList.contains('tile');
    if (lastWasTile) {
      lastCoord = {
        x: Number(el.dataset.tileX ?? el.offsetLeft),
        y: Number(el.dataset.tileY ?? el.offsetTop),
      };
    }
    el.classList.add('tv-focused');
    el.focus({ preventScroll: true });
    if (scroll && !lastWasTile) {
      el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'auto' });
    }
  };

  const ensureValidFocus = () => {
    const scope = getActiveScope();
    const scopeChanged = scope !== lastScope;
    lastScope = scope;

    if (!scopeChanged && lastFocused && scope.contains(lastFocused) && isFastVisible(lastFocused)) {
      return;
    }

    // Fast path when a matched tile just disappeared from the board
    if (!scopeChanged && lastWasTile && lastCoord) {
      const boardTiles = scope.querySelectorAll<HTMLElement>('.board button.tile:not([disabled]), .exp-board button.tile:not([disabled])');
      if (boardTiles.length > 0) {
        let nearest = boardTiles[0];
        let minDist = Infinity;
        for (let i = 0; i < boardTiles.length; i++) {
          const t = boardTiles[i];
          const tx = Number(t.dataset.tileX ?? t.offsetLeft);
          const ty = Number(t.dataset.tileY ?? t.offsetTop);
          const d = Math.hypot(tx - lastCoord.x, ty - lastCoord.y);
          if (d < minDist) {
            minDist = d;
            nearest = t;
          }
        }
        setFocus(nearest, false);
        return;
      }
    }

    const focusables = getFocusables(scope);
    if (focusables.length === 0) return;

    const nonBack = focusables.filter((el) => {
      if (el.hasAttribute('data-tv-back') || el.classList.contains('back') || el.classList.contains('close')) return false;
      const txt = (el.textContent || '').trim();
      if (txt.startsWith('←') || txt === '返回' || txt === 'Back') return false;
      return true;
    });
    const pickFrom = nonBack.length > 0 ? nonBack : focusables;
    const preferred =
      pickFrom.find((el) => el.hasAttribute('data-tv-autofocus')) ||
      pickFrom.find((el) => el.classList.contains('tile')) ||
      pickFrom.find((el) => el.classList.contains('lv') && !el.classList.contains('lock')) ||
      pickFrom.find((el) => el.classList.contains('primary')) ||
      pickFrom[0];
    setFocus(preferred, false);
  };

  const handleBack = () => {
    const scope = getActiveScope();
    if (scope.classList.contains('overlay') || scope.getAttribute('role') === 'dialog') {
      const closeBtn = scope.querySelector<HTMLElement>('.close, [data-tv-back], button.primary');
      if (closeBtn && isFastVisible(closeBtn)) {
        closeBtn.click();
        return;
      }
    }
    if (document.querySelector('.screen.game, .game-screen')) {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      return;
    }
    const backBtn =
      document.querySelector<HTMLElement>('[data-tv-back], .hud .hud-back, .top .back, .topbar .back, button.back') ||
      Array.from(document.querySelectorAll<HTMLElement>('.topbar button, .top button')).find((b) => {
        const txt = (b.textContent || '').trim();
        return txt.startsWith('←') || txt === '返回' || txt === 'Back';
      });
    if (backBtn && isFastVisible(backBtn)) {
      backBtn.click();
      return;
    }
    const exitBtn = document.querySelector<HTMLElement>('[data-tv-exit]');
    if (exitBtn && isFastVisible(exitBtn)) {
      if (lastFocused === exitBtn) exitBtn.click();
      else setFocus(exitBtn, true);
    }
  };

  const handleTvAction = (key: string, isRepeat = false) => {
    // Unlock Web Audio on every remote key press if still suspended
    if (window.__lynchTvUnlockAudio) {
      try {
        window.__lynchTvUnlockAudio();
      } catch {
        // ignore
      }
    }

    ensureValidFocus();
    const scope = getActiveScope();
    const active = lastFocused && scope.contains(lastFocused) && isFastVisible(lastFocused) ? lastFocused : null;

    if (key === 'ArrowUp' || key === 'ArrowDown' || key === 'ArrowLeft' || key === 'ArrowRight') {
      const dir: Dir =
        key === 'ArrowUp' ? 'up' : key === 'ArrowDown' ? 'down' : key === 'ArrowLeft' ? 'left' : 'right';
      if (!active) {
        ensureValidFocus();
        return;
      }

      // Range slider (Music/SFX Volume): Left/Right directly adjusts value!
      if (active instanceof HTMLInputElement && active.type === 'range') {
        if (dir === 'left') {
          stepRangeInput(active, -1);
          return;
        }
        if (dir === 'right') {
          stepRangeInput(active, 1);
          return;
        }
      }

      // Ultra-fast board navigation:
      // - Fast gliding (isRepeat) stays 100% locked inside the board so you NEVER overshoot into dock/topbar.
      // - Deliberate single tap (!isRepeat) at bottom/top edge steps cleanly into dock / topbar so props & settings remain reachable!
      if (active.classList.contains('tile') && !scope.classList.contains('overlay')) {
        const nextTile = findNextBoardTile(active, dir);
        if (nextTile) {
          setFocus(nextTile, false);
          return;
        }
        if (isRepeat || dir === 'left' || dir === 'right') {
          return;
        }
        const targetContainer = dir === 'down' ? scope.querySelector<HTMLElement>('.dock') : scope.querySelector<HTMLElement>('.hud, .topbar');
        if (targetContainer) {
          const btns = getFocusables(targetContainer);
          if (btns.length > 0) {
            const next = findNextInScope(active, btns, dir) || btns[0];
            setFocus(next, false);
          }
        }
        return;
      }

      const focusables = getFocusables(scope);
      const next = findNextInScope(active, focusables, dir);
      if (next) setFocus(next, true);
      return;
    }

    if (key === 'Enter' || key === ' ' || key === 'Select') {
      if (active && isFastVisible(active)) {
        if (active instanceof HTMLInputElement && active.type === 'range') {
          stepRangeInput(active, 1);
        } else {
          active.click();
        }
      }
      return;
    }

    if (key === 'Backspace' || key === 'Escape' || key === 'GoBack' || key === 'BrowserBack') {
      handleBack();
      return;
    }

    if (key === 'Menu' || key === 'Info') {
      if (document.querySelector('.screen.game, .game-screen')) {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'h', bubbles: true }));
      }
    }
  };

  window.__lynchTvKey = (key: string, isRepeat = false) => {
    handleTvAction(key, !!isRepeat);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (tag === 'INPUT' && (e.target as HTMLInputElement).type !== 'range') return;
    const k = e.key;
    if (
      k === 'ArrowUp' ||
      k === 'ArrowDown' ||
      k === 'ArrowLeft' ||
      k === 'ArrowRight' ||
      k === 'Enter' ||
      k === ' ' ||
      k === 'Backspace' ||
      k === 'GoBack'
    ) {
      e.preventDefault();
      e.stopPropagation();
      handleTvAction(k, e.repeat);
    }
  };

  // Only re-check focus when DOM structure changes AND current focus is lost/invalid
  let rafPending = 0;
  const scheduleEnsure = () => {
    if (rafPending) return;
    rafPending = window.requestAnimationFrame(() => {
      rafPending = 0;
      const scope = getActiveScope();
      if (scope === lastScope && lastFocused && lastFocused.isConnected && scope.contains(lastFocused)) {
        return;
      }
      ensureValidFocus();
    });
  };

  const observer = new MutationObserver(scheduleEnsure);
  observer.observe(document.body, { childList: true, subtree: true });

  window.addEventListener('keydown', onKeyDown, true);
  scheduleEnsure();

  return () => {
    window.removeEventListener('keydown', onKeyDown, true);
    observer.disconnect();
    if (rafPending) cancelAnimationFrame(rafPending);
    delete window.__lynchTvKey;
  };
}
