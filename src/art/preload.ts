import { getEquippedSkin } from '../data/skins';
import type { Grid } from '../game';

const BASE = import.meta.env.BASE_URL || './';

/** 已完成加载并解码的图片 URL 集合（跨关卡持久化，二次进入零等待） */
const decodedCache = new Set<string>();
const inFlight = new Map<string, Promise<void>>();

export function portraitSrc(id: string, equippedSkins?: Record<string, string>): string {
  const skin = equippedSkins ? getEquippedSkin(id, equippedSkins) : undefined;
  return skin ? `${BASE}${skin.image}` : `${BASE}cards/${id}.webp`;
}

export function isPortraitReady(src: string): boolean {
  return decodedCache.has(src);
}

export function markPortraitReady(src: string): void {
  decodedCache.add(src);
}

/** 预加载并解码单张角色立绘（去重、失败不抛异常） */
export function preloadSrc(src: string): Promise<void> {
  if (
    typeof window === 'undefined' ||
    typeof Image === 'undefined' ||
    (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent))
  ) {
    decodedCache.add(src);
    return Promise.resolve();
  }
  if (decodedCache.has(src)) return Promise.resolve();
  const existing = inFlight.get(src);
  if (existing) return existing;

  const p = new Promise<void>((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    let settled = false;
    const done = (ok: boolean) => {
      if (settled) return;
      settled = true;
      if (ok) decodedCache.add(src);
      inFlight.delete(src);
      resolve();
    };
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(() => done(true), () => done(true));
      } else {
        done(true);
      }
    };
    img.onerror = () => done(false);
    img.src = src;
    if (img.complete && img.naturalWidth > 0) {
      if (typeof img.decode === 'function') {
        img.decode().then(() => done(true), () => done(true));
      } else {
        done(true);
      }
    }
  });

  inFlight.set(src, p);
  return p;
}

/** 批量预加载一组角色 ID 对应的立绘 */
export function preloadCharacterIds(ids: Iterable<string>, equippedSkins?: Record<string, string>): Promise<void> {
  const urls = new Set<string>();
  for (const id of ids) {
    if (!id) continue;
    urls.add(portraitSrc(id, equippedSkins));
  }
  if (urls.size === 0) return Promise.resolve();
  return Promise.all([...urls].map((u) => preloadSrc(u))).then(() => undefined);
}

/** 提取棋盘中所有不重复的角色 ID 并并行预加载（含可选的同行者或额外角色） */
export function preloadBoardGrid(
  grid: Grid,
  equippedSkins?: Record<string, string>,
  extraIds?: string[],
): Promise<void> {
  const ids = new Set<string>();
  for (const row of grid) {
    for (const tile of row) {
      if (tile && !tile.wall && tile.t) ids.add(tile.t);
    }
  }
  if (extraIds) {
    for (const id of extraIds) {
      if (id) ids.add(id);
    }
  }
  return preloadCharacterIds(ids, equippedSkins);
}

/** 带超时保护的预加载等待：避免极端弱网或离线异常卡住开局 */
export function preloadWithTimeout(task: Promise<void>, timeoutMs = 2000): Promise<void> {
  let timer: number | undefined;
  return Promise.race([
    task.finally(() => {
      if (timer !== undefined) window.clearTimeout(timer);
    }),
    new Promise<void>((resolve) => {
      timer = window.setTimeout(resolve, timeoutMs);
    }),
  ]);
}

/** 空闲时段低优先级分批预热全部角色立绘到浏览器内存与 SW 缓存 */
export function warmPortraitsInBackground(
  ids: string[],
  equippedSkins?: Record<string, string>,
  batchSize = 6,
): () => void {
  if (typeof window === 'undefined' || typeof Image === 'undefined') return () => {};
  let cancelled = false;
  let timer: number | undefined;
  const queue = ids.map((id) => portraitSrc(id, equippedSkins)).filter((u) => !decodedCache.has(u));
  let idx = 0;

  const scheduleNext = () => {
    if (cancelled || idx >= queue.length) return;
    const runBatch = () => {
      if (cancelled) return;
      const slice = queue.slice(idx, idx + batchSize);
      idx += batchSize;
      void Promise.all(slice.map((u) => preloadSrc(u))).then(() => {
        if (!cancelled && idx < queue.length) {
          timer = window.setTimeout(scheduleNext, 180);
        }
      });
    };
    const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number })
      .requestIdleCallback;
    if (typeof ric === 'function') {
      ric(runBatch, { timeout: 1200 });
    } else {
      timer = window.setTimeout(runBatch, 160);
    }
  };

  timer = window.setTimeout(scheduleNext, 1400);
  return () => {
    cancelled = true;
    if (timer !== undefined) window.clearTimeout(timer);
  };
}
