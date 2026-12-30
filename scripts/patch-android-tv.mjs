// 为 Tauri 生成的 Android 工程注入 Android TV (Leanback) 支持：
// 1. AndroidManifest.xml 添加 LEANBACK_LAUNCHER、touchscreen=false、leanback=false、android:banner
// 2. 使用纯 Node（zlib）生成 320x180 红房间主题 tv_banner.png 到 drawable-xhdpi/
// 用法：node scripts/patch-android-tv.mjs [android工程目录=src-tauri/gen/android]

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

/**
 * 纯函数：为 AndroidManifest.xml 幂等注入 Android TV Leanback 声明与 banner 属性。
 */
export function patchAndroidManifestXml(xml) {
  let out = xml;

  // 1. 声明非必需触摸屏与可选 Leanback，确保手机与 Android TV 均可安装
  const features = [
    '<uses-feature android:name="android.hardware.touchscreen" android:required="false" />',
    '<uses-feature android:name="android.software.leanback" android:required="false" />',
  ];
  const missingFeatures = features.filter((tag) => {
    const nameMatch = tag.match(/android:name="([^"]+)"/);
    return nameMatch && !out.includes(nameMatch[1]);
  });
  if (missingFeatures.length > 0) {
    out = out.replace(
      /(<manifest\b[^>]*>)/,
      `$1\n    ${missingFeatures.join('\n    ')}`,
    );
  }

  // 2. 为 <application> 补上 android:banner="@drawable/tv_banner"
  if (!/android:banner=/.test(out)) {
    out = out.replace(
      /<application\b/,
      '<application android:banner="@drawable/tv_banner"',
    );
  }

  // 3. 在 MAIN 启动器的 <intent-filter> 中补上 LEANBACK_LAUNCHER，让图标显示在电视桌面
  if (!out.includes('android.intent.category.LEANBACK_LAUNCHER')) {
    out = out.replace(
      /(<intent-filter>[\s\S]*?android\.intent\.action\.MAIN[\s\S]*?)(<\/intent-filter>)/,
      '$1    <category android:name="android.intent.category.LEANBACK_LAUNCHER" />\n            $2',
    );
  }

  return out;
}

/**
 * 纯 Node 生成 320x180 Android TV Banner（红房间帷幕 + 黑白人字纹地板 + 发光闪电纹章）。
 */
export function generateTvBannerPng(W = 320, H = 180) {
  const px = new Float32Array(W * H * 4);
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const rgb = (hex) => [
    parseInt(hex.slice(1, 3), 16) / 255,
    parseInt(hex.slice(3, 5), 16) / 255,
    parseInt(hex.slice(5, 7), 16) / 255,
  ];
  const blend = (x, y, col, alpha) => {
    const i = (y * W + x) * 4;
    px[i] = mix(px[i], col[0], alpha);
    px[i + 1] = mix(px[i + 1], col[1], alpha);
    px[i + 2] = mix(px[i + 2], col[2], alpha);
    px[i + 3] = 1;
  };
  const segDist = (x, y, ax, ay, bx, by) => {
    const dx = bx - ax;
    const dy = by - ay;
    const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy));
    return Math.hypot(x - (ax + dx * t), y - (ay + dy * t));
  };

  // 红房间帷幕竖纹 + 中心暗角
  const darkRed = rgb('#3a040a');
  const brightRed = rgb('#7c0f1b');
  const gold = rgb('#ffd27d');
  const ivory = rgb('#f4e8d4');
  const obsidian = rgb('#0b0708');

  for (let y = 0; y < H; y++) {
    const ny = y / H;
    for (let x = 0; x < W; x++) {
      const nx = x / W;
      const curtain = 0.5 + 0.5 * Math.sin(nx * Math.PI * 18);
      const vig = clamp(1 - Math.hypot((nx - 0.5) * 1.1, (ny - 0.44) * 1.25) * 0.72);
      const i = (y * W + x) * 4;
      px[i] = mix(darkRed[0], brightRed[0], curtain * vig);
      px[i + 1] = mix(darkRed[1], brightRed[1], curtain * vig);
      px[i + 2] = mix(darkRed[2], brightRed[2], curtain * vig);
      px[i + 3] = 1;

      // 底部黑白人字纹地板（Black Lodge Chevron）
      if (ny > 0.72) {
        const fy = (ny - 0.72) / 0.28;
        const zig = Math.abs(((nx * 10) % 1) - 0.5) * 2;
        const band = Math.floor(fy * 4.5 + zig * 0.9) % 2 === 0;
        blend(x, y, band ? ivory : obsidian, 0.88);
      }

      // 精致金边画框
      const border = x < 6 || x >= W - 6 || y < 6 || y >= H - 6;
      const innerLine = (x === 10 || x === W - 11) && y >= 10 && y < H - 10 ||
        (y === 10 || y === H - 11) && x >= 10 && x < W - 10;
      if (border) blend(x, y, obsidian, 0.7);
      if (innerLine) blend(x, y, gold, 0.55);
    }
  }

  // 居中发光闪电连线纹章
  const pts = [
    [0.37, 0.22],
    [0.52, 0.22],
    [0.44, 0.43],
    [0.61, 0.43],
    [0.48, 0.65],
  ].map(([a, b]) => [a * W, b * H]);

  const drawBolt = (w, col, alpha) => {
    for (let y = 16; y < Math.floor(H * 0.74); y++) {
      for (let x = Math.floor(W * 0.28); x < Math.floor(W * 0.72); x++) {
        let minD = Infinity;
        for (let k = 0; k < pts.length - 1; k++) {
          const d = segDist(x, y, pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1]);
          if (d < minD) minD = d;
        }
        const v = clamp(1 - (minD - w) / 1.8);
        if (v > 0) blend(x, y, col, v * alpha);
      }
    }
  };
  drawBolt(6.5, rgb('#ff4d5a'), 0.42);
  drawBolt(2.6, gold, 0.85);
  drawBolt(1.4, ivory, 1.0);

  // PNG 编码
  const crcTable = new Uint32Array(256).map((_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc32 = (buf) => {
    let c = 0xffffffff;
    for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(td));
    return Buffer.concat([len, td, crc]);
  };
  const raw = Buffer.alloc((W * 4 + 1) * H);
  for (let y = 0; y < H; y++) {
    raw[y * (W * 4 + 1)] = 0;
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const o = y * (W * 4 + 1) + 1 + x * 4;
      raw[o] = Math.round(clamp(px[i]) * 255);
      raw[o + 1] = Math.round(clamp(px[i + 1]) * 255);
      raw[o + 2] = Math.round(clamp(px[i + 2]) * 255);
      raw[o + 3] = 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

export function patchAndroidTvProject(androidDir) {
  const root = resolve(androidDir);
  const manifestPath = join(root, 'app/src/main/AndroidManifest.xml');
  if (!existsSync(manifestPath)) {
    throw new Error(`AndroidManifest.xml not found at: ${manifestPath}`);
  }

  const original = readFileSync(manifestPath, 'utf8');
  const patched = patchAndroidManifestXml(original);
  writeFileSync(manifestPath, patched, 'utf8');

  const drawableDir = join(root, 'app/src/main/res/drawable-xhdpi');
  mkdirSync(drawableDir, { recursive: true });
  const bannerPath = join(drawableDir, 'tv_banner.png');
  writeFileSync(bannerPath, generateTvBannerPng(320, 180));

  return { manifestPath, bannerPath };
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const targetDir = process.argv[2] ?? 'src-tauri/gen/android';
  const res = patchAndroidTvProject(targetDir);
  console.log(`[patch-android-tv] Patched manifest: ${res.manifestPath}`);
  console.log(`[patch-android-tv] Generated TV banner: ${res.bannerPath}`);
}
