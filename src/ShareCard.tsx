import { useEffect, useRef, useState } from 'react';
import { drawShareCard, shareOrDownload, type ShareInfo } from './share';
import type { Lang } from './i18n';

/**
 * 战绩分享：预览 + 保存/分享。
 */
export function ShareCard({
  info,
  onClose,
  lang = 'zh',
}: {
  info: ShareInfo;
  onClose: () => void;
  lang?: Lang;
}) {
  const en = lang === 'en';
  const infoKey = `${info.kind}|${info.title}|${info.subtitle ?? ''}|${info.score ?? ''}|${info.stars ?? ''}|${info.date}|${(info.lines ?? []).join('|')}`;
  const [url, setUrl] = useState<string>(() => (typeof document === 'undefined' ? '' : drawShareCard(info)));
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'copied' | 'fail'>('idle');
  const lastRef = useRef(0);

  useEffect(() => {
    const now = Date.now();
    if (now - lastRef.current > 200) lastRef.current = now;
    setUrl(drawShareCard(info));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [infoKey]);

  const copyFallback = (text: string) => {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    if (!ok) throw new Error('Copy failed');
  };

  const shareChallenge = async () => {
    if (!info.shareText) return;
    try {
      if (navigator.share) {
        await navigator.share({ title: info.title, text: info.shareText });
        setState('done');
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(info.shareText);
        setState('copied');
      } else {
        copyFallback(info.shareText);
        setState('copied');
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      try {
        copyFallback(info.shareText);
        setState('copied');
      } catch {
        setState('fail');
      }
    }
    window.setTimeout(() => setState('idle'), 2200);
  };

  const go = async () => {
    if (!url || state === 'busy') return;
    setState('busy');
    const r = await shareOrDownload(url, info);
    setState(r === 'failed' ? 'fail' : 'done');
    window.setTimeout(() => setState('idle'), 2200);
  };

  return (
    <div className="overlay" onClick={onClose}>
      <div className="panel share-panel" onClick={(e) => e.stopPropagation()}>
        <button className="close" onClick={onClose} aria-label={en ? 'Close' : '关闭'}>
          ✕
        </button>
        <div className="eyebrow">{en ? 'SHARE · RESULT CARD' : 'SHARE · 战绩卡'}</div>
        <h2>{en ? 'One for the Archives' : '这一局，值得留档'}</h2>
        <div className="share-preview">
          {url ? <img src={url} alt={en ? 'Result share card preview' : '战绩分享卡预览'} /> : <div className="share-loading">{en ? 'Developing…' : '正在冲印…'}</div>}
        </div>
        <div className="row">
          <button className="btn" onClick={onClose}>
            {en ? 'Not Now' : '先不分享'}
          </button>
          {info.shareText && (
            <button className="btn" onClick={shareChallenge}>
              {en ? 'Copy Challenge' : '分享挑战码'}
            </button>
          )}
          <button className="btn primary" onClick={go} disabled={state === 'busy'}>
            {state === 'busy'
              ? en ? 'Preparing…' : '正在准备…'
              : state === 'copied'
                ? en ? 'Challenge Copied' : '已复制挑战码'
                : state === 'done'
                  ? en ? 'Saved / Shared' : '已保存 / 已分享'
                  : state === 'fail'
                    ? en ? 'Failed — long-press image' : '保存失败，可长按图片'
                    : en ? 'Save / Share Image' : '保存 / 分享图片'}
          </button>
        </div>
        <p className="share-tip">
          {en ? 'Share directly on mobile; saves as a PNG on desktop.' : '手机上可以直接分享到相册、微信或 X；桌面端会下载成 PNG。'}
        </p>
      </div>
    </div>
  );
}
