import { getEquippedSkin } from '../data/skins';
import type { Grid } from '../game';

const BASE = import.meta.env.BASE_URL || './';

/** 已完成加载并解码的图片 URL 集合（跨关卡持久化，二次进入零等待） */
const decodedCache = new Set<string>();
const inFlight = new Map<string, Promise<void>>();
/**
 * 保留已解码 HTMLImageElement 的强引用，防止移动端浏览器在预加载结束到
 * 实际棋盘 <Portrait> 挂载之间回收解码位图，确保进入棋盘瞬间秒出所有卡片。
 */
const retainedImages = new Map<string, HTMLImageElement>();
const MAX_RETAINED_IMAGES = 180;

function retainImage(src: string, img: HTMLImageElement): void {
  if (retainedImages.has(src)) {
    retainedImages.delete(src);
  }
  retainedImages.set(src, img);
  while (retainedImages.size > MAX_RETAINED_IMAGES) {
    const oldest = retainedImages.keys().next().value;
    if (!oldest) break;
    retainedImages.delete(oldest);
  }
}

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

/** 预加载并解码单张角色立绘（去重、强引用保活、单张超时保护、失败不抛异常） */
export function preloadSrc(src: string, perImageTimeoutMs = 10000): Promise<void> {
  if (
    typeof window === 'undefined' ||
    typeof Image === 'undefined' ||
    (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent))
  ) {
    decodedCache.add(src);
    return Promise.resolve();
  }
  if (decodedCache.has(src) && retainedImages.has(src)) return Promise.resolve();
  const existing = inFlight.get(src);
  if (existing) return existing;

  const p = new Promise<void>((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    let settled = false;
    const timer = window.setTimeout(() => done(false), perImageTimeoutMs);
    const done = (ok: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      if (ok) {
        decodedCache.add(src);
        retainImage(src, img);
      }
      inFlight.delete(src);
      resolve();
    };
    const finishDecode = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(() => done(true), () => done(true));
      } else {
        done(true);
      }
    };
    img.onload = finishDecode;
    img.onerror = () => done(false);
    img.src = src;
    if (img.complete && img.naturalWidth > 0) {
      finishDecode();
    }
  });

  inFlight.set(src, p);
  return p;
}

/** 批量预加载一组角色 ID 对应的立绘，支持逐张进度回调 */
export function preloadCharacterIds(
  ids: Iterable<string>,
  equippedSkins?: Record<string, string>,
  onProgress?: (loaded: number, total: number) => void,
): Promise<void> {
  const urls = new Set<string>();
  for (const id of ids) {
    if (!id) continue;
    urls.add(portraitSrc(id, equippedSkins));
  }
  const total = urls.size;
  if (total === 0) {
    onProgress?.(0, 0);
    return Promise.resolve();
  }
  let loaded = 0;
  onProgress?.(0, total);
  return Promise.all(
    [...urls].map((u) =>
      preloadSrc(u).finally(() => {
        loaded += 1;
        onProgress?.(loaded, total);
      }),
    ),
  ).then(() => undefined);
}

/** 提取棋盘中所有不重复的角色 ID 并并行预加载（含可选的同行者或额外角色） */
export function preloadBoardGrid(
  grid: Grid,
  equippedSkins?: Record<string, string>,
  extraIds?: string[],
  onProgress?: (loaded: number, total: number) => void,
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
  return preloadCharacterIds(ids, equippedSkins, onProgress);
}

/** 带超时保护的预加载等待：默认 15s，确保移动弱网也能完整加载全部卡面再入场 */
export function preloadWithTimeout(task: Promise<void>, timeoutMs = 15000): Promise<void> {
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
