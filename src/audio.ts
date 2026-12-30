/* 完全由 Web Audio 实时合成的林奇式配乐：
   慢速的暗黑爵士和弦、颤音吉他、罗德斯电钢琴、低频嗡鸣、风声与偶发的电流。 */

interface Chord {
  bass: number;
  pad: number[];
  mel: number[];
}
export interface TrackDef {
  name: string;
  sub: string;
  root: number; // MIDI
  bpm: number;
  beatsPerChord: number;
  chords: Chord[];
  swing: boolean;
  brush: boolean;
  walk: boolean;
  guitar: number;
  rhodes: number;
  padAttack: number;
  clang: boolean;
  swell: boolean;
}

export const TRACKS: TrackDef[] = [
  {
    name: '黑暗森林',
    sub: 'Dark Woods',
    root: 52,
    bpm: 52,
    beatsPerChord: 8,
    chords: [
      { bass: -12, pad: [0, 3, 7, 10, 14], mel: [7, 10, 12, 14, 15, 19] },
      { bass: -16, pad: [-4, 0, 3, 7, 14], mel: [3, 7, 12, 14, 19] },
      { bass: -19, pad: [-7, -4, 0, 3, 7], mel: [0, 3, 7, 12, 15] },
      { bass: -17, pad: [-5, -2, 2, 5, 9], mel: [2, 5, 9, 12, 14] },
    ],
    swing: false,
    brush: false,
    walk: false,
    guitar: 0.34,
    rhodes: 0.22,
    padAttack: 2.4,
    clang: false,
    swell: false,
  },
  {
    name: '红房间',
    sub: 'The Red Room',
    root: 50,
    bpm: 40,
    beatsPerChord: 8,
    chords: [
      { bass: -12, pad: [0, 3, 7, 10, 14], mel: [7, 10, 14, 15, 19] },
      { bass: -16, pad: [-4, 0, 3, 7], mel: [3, 7, 10, 14, 19] },
      { bass: -19, pad: [-7, -4, 0, 3], mel: [0, 3, 7, 12, 15] },
      { bass: -17, pad: [-5, -1, 2, 5], mel: [2, 5, 9, 14, 17] },
    ],
    swing: false,
    brush: false,
    walk: false,
    guitar: 0.2,
    rhodes: 0.3,
    padAttack: 3.6,
    clang: false,
    swell: true,
  },
  {
    name: '路边酒吧',
    sub: 'Roadhouse',
    root: 57,
    bpm: 62,
    beatsPerChord: 8,
    chords: [
      { bass: -12, pad: [0, 3, 7, 10], mel: [3, 7, 10, 12, 15, 17] },
      { bass: -7, pad: [5, 9, 12, 15, 19], mel: [9, 12, 15, 17, 19] },
      { bass: -12, pad: [0, 3, 7, 10], mel: [0, 3, 7, 10, 12] },
      { bass: -5, pad: [7, 11, 14, 17], mel: [11, 14, 17, 19, 23] },
    ],
    swing: true,
    brush: true,
    walk: true,
    guitar: 0.5,
    rhodes: 0.28,
    padAttack: 1.4,
    clang: false,
    swell: false,
  },
  {
    name: '工厂的呼吸',
    sub: 'Industrial Breath',
    root: 48,
    bpm: 36,
    beatsPerChord: 8,
    chords: [
      { bass: -12, pad: [0, 3, 6, 13], mel: [6, 12, 13, 15] },
      { bass: -13, pad: [-1, 2, 6, 11], mel: [2, 6, 11, 14] },
      { bass: -12, pad: [0, 1, 7, 13], mel: [1, 7, 12, 13] },
      { bass: -18, pad: [-6, 0, 3, 6], mel: [0, 3, 6, 12] },
    ],
    swing: false,
    brush: false,
    walk: false,
    guitar: 0.08,
    rhodes: 0.16,
    padAttack: 4.2,
    clang: true,
    swell: true,
  },
];

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

export type AudioMood = 'calm' | 'flow' | 'lucid' | 'urgent' | 'blackout';

export class AudioEngine {
  ctx: AudioContext | null = null;
  private master!: GainNode;
  private musicBus!: GainNode;
  private moodFilter!: BiquadFilterNode;
  private humGain!: GainNode;
  private currentMood: AudioMood = 'calm';
  private tapeNoiseSrc: AudioBufferSourceNode | null = null;
  private tapeNoiseGain: GainNode | null = null;
  private sfxBus!: GainNode;
  private reverb?: ConvolverNode;
  private revIn!: GainNode;
  private delayIn!: GainNode;
  private noiseBuf!: AudioBuffer;
  private ambGain!: GainNode;
  private droneOscs: OscillatorNode[] = [];
  private timer: number | null = null;
  private nextTime = 0;
  private beat = 0;
  private trackIdx = 0;
  private musicVol = 0.6;
  private sfxVol = 0.7;
  musicOn = false;
  private silentUnlocked = false;
  private htmlAudioUnlocked = false;

  /**
   * iOS 17+ Safari 支持 navigator.audioSession：
   * 设为 'playback' 可将 Web Audio 路由到媒体播放通道，避免 iPhone 侧边静音键把游戏背景音与音效全部静音。
   */
  private configureAudioSession() {
    try {
      const nav = navigator as unknown as { audioSession?: { type: string } };
      if (nav.audioSession && nav.audioSession.type !== 'playback') {
        nav.audioSession.type = 'playback';
      }
    } catch {
      /* 非 iOS Safari 或旧版不支持 audioSession，静默跳过 */
    }
  }

  /**
   * iOS WebKit 经典同步解锁：在用户手势调用栈内立即播放一个 1 采样静音缓冲区，
   * 强制唤醒硬件音频管线；对于无 audioSession API 的旧版 iOS，再额外触发一次极短静音 <audio> 切至媒体通道。
   */
  private playSilentUnlock(ctx: AudioContext) {
    if (this.silentUnlocked && (ctx.state as string) === 'running') return;
    try {
      const buf = ctx.createBuffer(1, 1, ctx.sampleRate || 22050);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.onended = () => {
        try {
          src.disconnect();
        } catch {
          /* ignore */
        }
      };
      src.start(0);
      if ((ctx.state as string) === 'running') {
        this.silentUnlocked = true;
      }
    } catch {
      /* 静默忽略 */
    }
    if (!this.htmlAudioUnlocked && typeof Audio !== 'undefined' && !('audioSession' in navigator)) {
      this.htmlAudioUnlocked = true;
      try {
        // 44-byte minimal 1-sample silent PCM WAV (8kHz 8-bit mono)
        const el = new Audio('data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA');
        el.setAttribute('playsinline', '');
        const p = el.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch {
        /* 静默忽略 */
      }
    }
  }

  /** 当前 AudioContext 是否尚未创建或处于 suspended / interrupted（iOS 特有状态） */
  needsUnlock(): boolean {
    return !this.ctx || (this.ctx.state as string) !== 'running';
  }

  private init() {
    this.configureAudioSession();
    if (this.ctx) return;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    this.ctx = ctx;
    ctx.addEventListener?.('statechange', () => {
      if ((ctx.state as string) === 'running' && this.musicOn) {
        if (this.nextTime < ctx.currentTime) {
          this.nextTime = ctx.currentTime + 0.08;
        }
        this.musicBus.gain.cancelScheduledValues(ctx.currentTime);
        this.musicBus.gain.setTargetAtTime(this.musicVol, ctx.currentTime, 0.35);
      }
    });
    const isAndroid = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent);
    this.master = ctx.createGain();
    this.master.gain.value = 0.9;
    if (isAndroid) {
      // Android TV 低算力端直连输出，跳过 DynamicsCompressor 避免 MT5891 音频线程过载无声
      this.master.connect(ctx.destination);
    } else {
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 3;
      this.master.connect(comp).connect(ctx.destination);
    }

    this.musicBus = ctx.createGain();
    this.musicBus.gain.value = 0;
    this.moodFilter = ctx.createBiquadFilter();
    this.moodFilter.type = 'lowpass';
    this.moodFilter.frequency.value = 18000;
    this.moodFilter.Q.value = 0.7;
    this.musicBus.connect(this.moodFilter).connect(this.master);

    // 停电时的 60Hz 霓虹电流嗡鸣
    const humOsc = ctx.createOscillator();
    humOsc.type = 'sawtooth';
    humOsc.frequency.value = 60;
    const humLp = ctx.createBiquadFilter();
    humLp.type = 'lowpass';
    humLp.frequency.value = 190;
    this.humGain = ctx.createGain();
    this.humGain.gain.value = 0;
    humOsc.connect(humLp).connect(this.humGain).connect(this.master);
    humOsc.start();

    this.sfxBus = ctx.createGain();
    this.sfxBus.gain.value = this.sfxVol;
    this.sfxBus.connect(this.master);

    // 混响：Android TV / 低算力设备直接跳过 ConvolverNode，用极低开销的低通衰减节点替代，避免老芯片音频线程过载无声或卡顿
    const revOut = ctx.createGain();
    revOut.gain.value = isAndroid ? 0.22 : 0.9;
    this.revIn = ctx.createGain();
    this.revIn.gain.value = 1;
    if (isAndroid) {
      const liteLp = ctx.createBiquadFilter();
      liteLp.type = 'lowpass';
      liteLp.frequency.value = 1400;
      this.revIn.connect(liteLp).connect(revOut).connect(this.master);
    } else {
      const len = Math.floor(ctx.sampleRate * 4);
      const ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch);
        let prev = 0;
        for (let i = 0; i < len; i++) {
          const v = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
          prev = prev * 0.45 + v * 0.55;
          d[i] = prev;
        }
      }
      this.reverb = ctx.createConvolver();
      this.reverb.buffer = ir;
      this.reverb.connect(revOut).connect(this.master);
      this.revIn.connect(this.reverb);
    }

    // 回声
    const dly = ctx.createDelay(2);
    dly.delayTime.value = 0.46;
    const fb = ctx.createGain();
    fb.gain.value = 0.38;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1900;
    this.delayIn = ctx.createGain();
    this.delayIn.connect(dly);
    dly.connect(lp).connect(fb).connect(dly);
    const dOut = ctx.createGain();
    dOut.gain.value = 0.5;
    lp.connect(dOut);
    dOut.connect(this.master);
    dOut.connect(this.revIn);

    // 噪声
    this.noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const nd = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

    this.startAmbience();
  }

  private noiseSrc(loop = false) {
    const s = this.ctx!.createBufferSource();
    s.buffer = this.noiseBuf;
    s.loop = loop;
    return s;
  }

  private isLowPowerAndroid(): boolean {
    return typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent);
  }

  private startAmbience() {
    const ctx = this.ctx!;
    this.ambGain = ctx.createGain();
    this.ambGain.gain.value = 1;
    this.ambGain.connect(this.musicBus);
    const lite = this.isLowPowerAndroid();
    // 风（Android TV 低算力端跳过常驻噪声+双 LFO，避免 AudioFlinger 持续节流卡顿）
    if (!lite) {
      const wind = this.noiseSrc(true);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 520;
      bp.Q.value = 0.8;
      const wg = ctx.createGain();
      wg.gain.value = 0.035;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.06;
      const lg = ctx.createGain();
      lg.gain.value = 260;
      lfo.connect(lg).connect(bp.frequency);
      const lfo2 = ctx.createOscillator();
      lfo2.frequency.value = 0.09;
      const lg2 = ctx.createGain();
      lg2.gain.value = 0.02;
      lfo2.connect(lg2).connect(wg.gain);
      wind.connect(bp).connect(wg).connect(this.ambGain);
      wg.connect(this.revIn);
      wind.start();
      lfo.start();
      lfo2.start();
    }
    // 低频嗡鸣
    const hum = ctx.createOscillator();
    hum.frequency.value = 60;
    const hg = ctx.createGain();
    hg.gain.value = 0.012;
    hum.connect(hg);
    if (!lite) {
      const hum2 = ctx.createOscillator();
      hum2.frequency.value = 120.4;
      hum2.connect(hg);
      hum2.start();
    }
    hg.connect(this.ambGain);
    hum.start();
    // 次低音
    const t = TRACKS[this.trackIdx];
    for (const detune of lite ? [0] : [-5, 5]) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = mtof(t.root - 24);
      o.detune.value = detune;
      const g = ctx.createGain();
      g.gain.value = lite ? 0.08 : 0.06;
      o.connect(g).connect(this.ambGain);
      o.start();
      this.droneOscs.push(o);
    }
  }

  private out(node: AudioNode, wet = 0.4, dly = 0, bus: GainNode = this.musicBus) {
    const ctx = this.ctx!;
    node.connect(bus);
    if (this.isLowPowerAndroid()) return;
    if (wet > 0) {
      const g = ctx.createGain();
      g.gain.value = wet;
      node.connect(g).connect(this.revIn);
    }
    if (dly > 0) {
      const g = ctx.createGain();
      g.gain.value = dly;
      node.connect(g).connect(this.delayIn);
    }
  }

  /* ---------------- 乐器 ---------------- */
  private pad(freqs: number[], t: number, dur: number, vol: number, attack: number) {
    const ctx = this.ctx!;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(500, t);
    lp.frequency.linearRampToValueAtTime(1100, t + dur * 0.5);
    lp.frequency.linearRampToValueAtTime(420, t + dur);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(vol, t + attack);
    env.gain.setTargetAtTime(0.0001, t + dur - 0.2, 1.4);
    lp.connect(env);
    const lite = this.isLowPowerAndroid();
    freqs.forEach((f) => {
      const detunes = lite ? [0] : [-6, 6];
      for (const dt of detunes) {
        const o = ctx.createOscillator();
        o.type = lite ? 'sine' : 'triangle';
        o.frequency.value = f;
        o.detune.value = dt;
        const g = ctx.createGain();
        g.gain.value = 1 / freqs.length;
        o.connect(g).connect(lp);
        o.start(t);
        o.stop(t + dur + (lite ? 1.5 : 6));
        if (!lite) {
          const vib = ctx.createOscillator();
          vib.frequency.value = rnd(3.5, 5);
          const vg = ctx.createGain();
          vg.gain.value = 3;
          vib.connect(vg).connect(o.detune);
          vib.start(t);
          vib.stop(t + dur + 6);
        }
      }
    });
    this.out(env, lite ? 0.25 : 0.7, lite ? 0 : 0.1);
  }

  private bass(f: number, t: number, dur: number, vol: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = f;
    const o2 = ctx.createOscillator();
    o2.type = 'triangle';
    o2.frequency.value = f * 2;
    const g2 = ctx.createGain();
    g2.gain.value = 0.18;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(vol, t + 0.06);
    env.gain.exponentialRampToValueAtTime(vol * 0.55, t + dur * 0.5);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(env);
    o2.connect(g2).connect(env);
    o.start(t);
    o2.start(t);
    o.stop(t + dur + 0.1);
    o2.stop(t + dur + 0.1);
    this.out(env, 0.15, 0);
  }

  private rhodes(f: number, t: number, vol: number) {
    const ctx = this.ctx!;
    const car = ctx.createOscillator();
    car.frequency.value = f;
    const mod = ctx.createOscillator();
    mod.frequency.value = f * 4;
    const mg = ctx.createGain();
    mg.gain.setValueAtTime(f * 1.4, t);
    mg.gain.exponentialRampToValueAtTime(f * 0.05, t + 0.7);
    mod.connect(mg).connect(car.frequency);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(vol, t + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
    const trem = ctx.createOscillator();
    trem.frequency.value = 4.2;
    const tg = ctx.createGain();
    tg.gain.value = vol * 0.25;
    trem.connect(tg).connect(env.gain);
    car.connect(env);
    car.start(t);
    mod.start(t);
    trem.start(t);
    car.stop(t + 3.4);
    mod.stop(t + 3.4);
    trem.stop(t + 3.4);
    this.out(env, 0.65, 0.35);
  }

  private guitar(f: number, t: number, dur: number, vol: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f * 0.965, t);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.14);
    const vib = ctx.createOscillator();
    vib.frequency.value = 5.2;
    const vg = ctx.createGain();
    vg.gain.setValueAtTime(0, t);
    vg.gain.linearRampToValueAtTime(11, t + dur * 0.6);
    vib.connect(vg).connect(o.detune);
    const bp = ctx.createBiquadFilter();
    bp.type = 'lowpass';
    bp.frequency.value = 1500;
    bp.Q.value = 2.4;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(vol, t + 0.05);
    env.gain.setTargetAtTime(vol * 0.6, t + 0.2, 0.8);
    env.gain.setTargetAtTime(0.0001, t + dur, 0.9);
    // 吉他颤音（音量震荡）
    const trem = ctx.createOscillator();
    trem.frequency.value = 6.2;
    const tg = ctx.createGain();
    tg.gain.value = vol * 0.3;
    trem.connect(tg).connect(env.gain);
    o.connect(bp).connect(env);
    o.start(t);
    vib.start(t);
    trem.start(t);
    o.stop(t + dur + 5);
    vib.stop(t + dur + 5);
    trem.stop(t + dur + 5);
    this.out(env, 0.8, 0.7);
  }

  private brush(t: number, vol: number) {
    const ctx = this.ctx!;
    const s = this.noiseSrc();
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 3200;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    s.connect(hp).connect(g);
    s.start(t, rnd(0, 1.5), 0.4);
    this.out(g, 0.2, 0);
  }

  private clang(t: number) {
    const ctx = this.ctx!;
    const base = mtof(rnd(36, 48));
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(0.05, t + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 5);
    [1, 2.76, 5.4, 8.93].forEach((r, i) => {
      const o = ctx.createOscillator();
      o.frequency.value = base * r;
      const g = ctx.createGain();
      g.gain.value = 1 / (i + 1.5);
      o.connect(g).connect(env);
      o.start(t);
      o.stop(t + 5.2);
    });
    this.out(env, 0.9, 0.2);
  }

  private swell(t: number, dur: number) {
    const ctx = this.ctx!;
    const s = this.noiseSrc(true);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 3;
    bp.frequency.setValueAtTime(200, t);
    bp.frequency.exponentialRampToValueAtTime(2400, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.07, t + dur);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.25);
    s.connect(bp).connect(g);
    s.start(t);
    s.stop(t + dur + 0.4);
    this.out(g, 0.8, 0);
  }

  private buzz(t: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = pick([60, 120, 180]);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = rnd(300, 900);
    bp.Q.value = 6;
    const g = ctx.createGain();
    const d = rnd(0.15, 0.5);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.025, t + 0.02);
    g.gain.setValueAtTime(0.0001, t + 0.07);
    g.gain.linearRampToValueAtTime(0.02, t + 0.1);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(bp).connect(g);
    o.start(t);
    o.stop(t + d + 0.1);
    this.out(g, 0.4, 0);
  }

  /* ---------------- 调度 ---------------- */
  private schedBeat(beat: number, t: number) {
    const T = TRACKS[this.trackIdx];
    const spb = 60 / T.bpm;
    const cb = beat % T.beatsPerChord;
    const chord = T.chords[Math.floor(beat / T.beatsPerChord) % T.chords.length];
    const chordDur = spb * T.beatsPerChord;
    if (cb === 0) {
      this.pad(
        chord.pad.map((p) => mtof(T.root + p)),
        t,
        chordDur + 1.5,
        0.1,
        T.padAttack,
      );
      this.bass(mtof(T.root + chord.bass), t, spb * 6, 0.2);
      if (this.droneOscs.length)
        this.droneOscs.forEach((o) => o.frequency.setTargetAtTime(mtof(T.root + chord.bass - 12), t, 2));
    }
    if (T.walk && cb % 2 === 0 && cb !== 0) {
      const walkNotes = [0, 7, 12, 10, 7, 3, 5, 7];
      this.bass(mtof(T.root + chord.bass + walkNotes[cb]), t, spb * 1.6, 0.13);
    }
    if (T.brush && cb % 2 === 1) {
      this.brush(t, 0.09);
      if (T.swing) this.brush(t + spb * 0.66, 0.03);
    } else if (T.brush && cb % 2 === 0) {
      this.brush(t + spb * 0.66, 0.025);
    }
    if (T.swell && cb === T.beatsPerChord - 3) this.swell(t, spb * 2.6);
    if (Math.random() < T.rhodes) {
      const m = T.root + 12 + pick(chord.mel);
      this.rhodes(mtof(m), t + rnd(0, spb * 0.5) + (T.swing ? spb * 0.2 : 0), rnd(0.05, 0.1));
      if (Math.random() < 0.25) this.rhodes(mtof(m + 7), t + spb * 0.5, 0.04);
    }
    if (cb % 2 === 0 && Math.random() < T.guitar) {
      const m = T.root + 24 + pick(chord.mel) - (Math.random() < 0.3 ? 12 : 0);
      this.guitar(mtof(m), t + rnd(0.1, spb * 0.6), rnd(spb * 2, spb * 4.2), 0.045);
    }
    if (T.clang && Math.random() < 0.14) this.clang(t + rnd(0, spb));
    if (Math.random() < 0.05) this.buzz(t + rnd(0, spb));
  }

  private tick = () => {
    const ctx = this.ctx;
    if (!ctx || !this.musicOn || (ctx.state as string) !== 'running') return;
    const T = TRACKS[this.trackIdx];
    const spb = 60 / T.bpm;
    // 防止从 iOS 后台切回时 nextTime 落后过多导致瞬间爆出一堆音符
    if (this.nextTime < ctx.currentTime - 0.5) {
      this.nextTime = ctx.currentTime + 0.08;
    }
    while (this.nextTime < ctx.currentTime + 1.0) {
      this.schedBeat(this.beat, this.nextTime);
      this.nextTime += spb;
      this.beat++;
    }
  };

  /* ---------------- 控制 ---------------- */
  async start() {
    this.unlock();
    const ctx = this.ctx;
    if (!ctx) return;
    this.musicOn = true;
    this.musicBus.gain.cancelScheduledValues(ctx.currentTime);
    this.musicBus.gain.setTargetAtTime(this.musicVol, ctx.currentTime, 0.8);
    if (this.timer === null) {
      this.nextTime = ctx.currentTime + 0.15;
      this.beat = 0;
      this.timer = window.setInterval(this.tick, 250);
    }
    if ((ctx.state as string) !== 'running') {
      try {
        await ctx.resume();
      } catch {
        /* 等待下一次用户手势继续 unlock */
      }
    }
    if ((ctx.state as string) === 'running' && this.musicOn) {
      this.nextTime = Math.max(this.nextTime, ctx.currentTime + 0.08);
      this.tick();
    }
  }

  stop() {
    this.musicOn = false;
    if (this.ctx) {
      this.musicBus.gain.cancelScheduledValues(this.ctx.currentTime);
      this.musicBus.gain.setTargetAtTime(0, this.ctx.currentTime, 0.4);
    }
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  setTrack(i: number) {
    this.trackIdx = i;
    this.beat = 0;
    if (this.ctx) this.nextTime = this.ctx.currentTime + 0.3;
  }

  setMusicVol(v: number) {
    this.musicVol = v;
    if (this.ctx && this.musicOn) this.musicBus.gain.setTargetAtTime(v, this.ctx.currentTime, 0.1);
  }

  setSfxVol(v: number) {
    this.sfxVol = v;
    if (this.ctx) this.sfxBus.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
  }

  unlock() {
    this.configureAudioSession();
    this.init();
    const ctx = this.ctx;
    if (!ctx) return;
    if ((ctx.state as string) !== 'running') {
      this.playSilentUnlock(ctx);
      void ctx.resume().catch(() => {
        /* 某些非手势调用（如 pageshow）在 iOS 上可能被拒，下一次触摸会再次尝试 */
      });
    } else if (this.musicOn && this.nextTime < ctx.currentTime - 0.5) {
      this.nextTime = ctx.currentTime + 0.08;
    }
  }

  /* ---------------- 音效 ---------------- */
  private tone(type: OscillatorType, f: number, t: number, dur: number, vol: number, wet = 0.5, f2?: number) {
    const ctx = this.ctx!;
    if ((ctx.state as string) === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    o.onended = () => {
      try {
        o.disconnect();
        g.disconnect();
      } catch {
        /* ignore */
      }
    };
    o.start(t);
    o.stop(t + dur + 0.05);
    this.out(g, wet, 0, this.sfxBus);
  }

  select() {
    this.unlock();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sine', 740, t, 0.25, 0.14, 0.5);
    this.tone('triangle', 1480, t, 0.15, 0.04, 0.6);
  }

  /** 菜单与 UI 按钮轻触音效：短促的机械继电器咔哒 + 柔和低中频余韵 */
  uiClick() {
    this.unlock();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('triangle', 420, t, 0.06, 0.09, 0.25, 210);
    this.tone('sine', 1120, t + 0.008, 0.075, 0.045, 0.35, 840);
  }

  match(combo: number) {
    this.unlock();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const base = 330 * Math.pow(2, (Math.min(combo, 8) * 2) / 12);
    this.tone('sine', base, t, 1.1, 0.16, 0.8);
    this.tone('sine', base * 1.5, t + 0.06, 1.0, 0.12, 0.8);
    this.tone('triangle', base * 3, t + 0.12, 0.8, 0.05, 0.8);
    const s = this.noiseSrc();
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 4;
    bp.frequency.setValueAtTime(3000, t);
    bp.frequency.exponentialRampToValueAtTime(300, t + 0.22);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.16, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    s.connect(bp).connect(g);
    s.start(t, rnd(0, 1.5), 0.3);
    this.out(g, 0.3, 0, this.sfxBus);
  }

  fail() {
    this.unlock();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sawtooth', 95, t, 0.3, 0.12, 0.3, 70);
    this.tone('square', 47, t, 0.3, 0.08, 0.2);
  }

  shuffle() {
    this.unlock();
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const s = this.noiseSrc();
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(200, t);
    lp.frequency.exponentialRampToValueAtTime(4000, t + 0.7);
    lp.frequency.exponentialRampToValueAtTime(200, t + 1.1);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.2, t + 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    s.connect(lp).connect(g);
    s.start(t, 0, 1.3);
    this.out(g, 0.7, 0, this.sfxBus);
  }

  warn() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 6; i++) this.tone('square', i % 2 ? 330 : 220, t + i * 0.12, 0.1, 0.035, 0.3);
  }

  /** 倒计时关键节点（30s / 10s / 5s）清脆游戏提示铃声：干声突出、金属泛音清晰，不被背景音乐淹没 */
  milestoneBell(sec: 30 | 10 | 5) {
    if (this.sfxVol <= 0.001) return;
    this.unlock();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const strike = (freq: number, at: number, dur: number, vol: number) => {
      this.tone('sine', freq, at, dur, vol, 0.34);
      this.tone('triangle', freq * 2, at, dur * 0.65, vol * 0.42, 0.38);
      this.tone('sine', freq * 2.756, at, dur * 0.4, vol * 0.2, 0.42);
    };
    if (sec === 30) {
      // 清亮双铃：叮—咚（游戏常见倒计时提醒铃）
      strike(783.99, t, 0.62, 0.24);
      strike(1046.5, t + 0.16, 0.85, 0.26);
    } else if (sec === 10) {
      // 紧迫双连高铃
      strike(880, t, 0.48, 0.25);
      strike(1174.66, t + 0.13, 0.52, 0.26);
      strike(1318.51, t + 0.26, 0.72, 0.24);
    } else {
      // 最后 5 秒急促三连高铃
      strike(1046.5, t, 0.38, 0.26);
      strike(1318.51, t + 0.11, 0.4, 0.27);
      strike(1567.98, t + 0.22, 0.68, 0.28);
    }
  }

  /** 倒计时进入 30 秒提示音 */
  lowTimeCue() {
    this.milestoneBell(30);
  }

  /** 兼容旧调用签名：直接触发 30 秒提示铃声，不再使用合成人声 */
  lowTimeVoice(_text?: string, _lang?: 'zh' | 'en') {
    this.milestoneBell(30);
  }

  /** 限时腐化牌成功净化：明亮上扬的金色奖赏钟琴琶音 */
  rescue() {
    if (this.sfxVol <= 0.001) return;
    this.unlock();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((f, i) => {
      const at = t + i * 0.055;
      this.tone('sine', f, at, 0.58, 0.2, 0.45);
      this.tone('triangle', f * 2, at, 0.34, 0.08, 0.5);
    });
  }

  /** 限时腐化牌超时惩罚：沉重下行警报重击 */
  corruptExpire() {
    if (this.sfxVol <= 0.001) return;
    this.unlock();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sawtooth', 185, t, 0.32, 0.18, 0.32, 98);
    this.tone('square', 92.5, t + 0.06, 0.42, 0.14, 0.28, 55);
    this.tone('triangle', 277.18, t, 0.18, 0.12, 0.3, 146.83);
  }

  /** 最后 10 秒逐秒模拟钟摆 + 泛音脉冲（最后 5 秒与 3 秒逐级收紧） */
  countdownTick(sec: number) {
    if (!this.ctx || this.sfxVol <= 0.001) return;
    const t = this.ctx.currentTime;
    // 柔和木质机械轻敲底音
    this.tone('triangle', sec <= 3 ? 320 : 240, t, 0.045, sec <= 3 ? 0.075 : 0.05, 0.2, 140);
    // 逐级抬升的清透泛音脉冲
    const freq = sec <= 3 ? 880 : sec <= 5 ? 659.25 : 493.88;
    const gain = sec <= 3 ? 0.08 : sec <= 5 ? 0.058 : 0.042;
    this.tone('sine', freq, t + 0.01, sec <= 3 ? 0.18 : 0.12, gain, 0.55);
    if (sec <= 3) {
      this.tone('sine', 110, t, 0.22, 0.07, 0.45, 82.41);
    }
  }

  coffee() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [523, 659, 784].forEach((f, i) => this.tone('sine', f, t + i * 0.1, 1.2, 0.1, 0.8));
  }

  hint() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sine', 988, t, 0.7, 0.1, 0.9);
    this.tone('sine', 1319, t + 0.14, 0.9, 0.08, 0.9);
  }

  win() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [261.63, 329.63, 392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      const at = t + i * 0.11;
      this.tone('triangle', f, at, 1.8, 0.14, 0.65);
      if (i >= 3) this.tone('sine', f * 2, at, 0.9, 0.07, 0.7);
    });
    // 终章明亮和弦定音
    [523.25, 659.25, 783.99, 1046.5].forEach((f) => {
      this.tone('sine', f, t + 0.78, 2.2, 0.11, 0.75);
    });
  }

  /** 因果连锁音效：清澈上升的五度/九度泛音钟声 */
  causal(chain: number) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const root = 523.25 * Math.pow(2, (Math.min(chain, 6) * 2) / 12);
    this.tone('sine', root, t, 0.55, 0.14, 0.85);
    this.tone('triangle', root * 1.5, t + 0.055, 0.65, 0.1, 0.85);
    this.tone('sine', root * 2.25, t + 0.11, 0.75, 0.06, 0.9);
  }

  /** 清醒梦时刻开启音效：林奇式低沉反转共鸣和弦 */
  lucid() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [220, 277.18, 329.63, 440, 659.25].forEach((f, i) => {
      this.tone('triangle', f, t + i * 0.07, 1.9, 0.09, 0.92);
    });
    this.tone('sine', 110, t, 2.2, 0.14, 0.88, 165);
  }

  /** 红幕封印受阻音效：短促沉闷的锁扣撞击 */
  sealBlocked() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('triangle', 160, t, 0.14, 0.14, 0.35, 92);
    this.tone('sine', 310, t + 0.02, 0.1, 0.06, 0.3, 180);
  }

  lose() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sawtooth', 220, t, 2.2, 0.1, 0.8, 50);
    this.tone('sine', 110, t, 2.4, 0.16, 0.8, 38);
  }

  /** 动态情绪调度：随连击 / 清醒梦 / 停电 / 最后 15 秒残局无缝调整滤波与电流嗡鸣 */
  setMood(mood: AudioMood) {
    if (this.currentMood === mood) return;
    this.currentMood = mood;
    if (!this.ctx || !this.moodFilter || !this.humGain) return;
    const t = this.ctx.currentTime;
    const freqMap: Record<AudioMood, number> = {
      calm: 18000,
      flow: 14000,
      lucid: 1450,
      urgent: 3200,
      blackout: 720,
    };
    const qMap: Record<AudioMood, number> = {
      calm: 0.7,
      flow: 1.0,
      lucid: 3.2,
      urgent: 1.2,
      blackout: 1.6,
    };
    const humMap: Record<AudioMood, number> = {
      calm: 0,
      flow: 0,
      lucid: 0.012,
      urgent: 0.018,
      blackout: 0.055,
    };
    this.moodFilter.frequency.cancelScheduledValues(t);
    this.moodFilter.frequency.setTargetAtTime(freqMap[mood], t, 0.25);
    this.moodFilter.Q.setTargetAtTime(qMap[mood], t, 0.25);
    this.humGain.gain.cancelScheduledValues(t);
    const targetHum = this.musicOn ? humMap[mood] * Math.max(0.25, this.musicVol) : 0;
    this.humGain.gain.setTargetAtTime(targetHum, t, 0.22);
  }

  getMood(): AudioMood {
    return this.currentMood;
  }

  /** 宇宙共鸣音效：柔和泛音和弦，随连续共鸣次数抬升 */
  resonance(streak: number) {
    if (!this.ctx || this.sfxVol <= 0.001) return;
    const t = this.ctx.currentTime;
    const base = 392 * Math.pow(2, Math.min(streak - 2, 5) / 12);
    [1, 1.25, 1.5, 2].forEach((ratio, i) => {
      this.tone('sine', base * ratio, t + i * 0.04, 0.9, 0.085, 0.85);
    });
  }

  /** 磁带机物理按键咔哒声 */
  tapeClick() {
    if (this.sfxVol <= 0.001) return;
    this.unlock();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('triangle', 1400, t, 0.025, 0.14, 0.1, 320);
    this.tone('square', 220, t + 0.01, 0.03, 0.07, 0.12, 85);
  }

  /** 磁带倒带声 */
  tapeRewind() {
    if (this.sfxVol <= 0.001) return;
    this.unlock();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone('sawtooth', 980, t, 0.28, 0.05, 0.2, 260);
    this.tone('triangle', 480, t + 0.06, 0.22, 0.06, 0.2, 1180);
  }

  /** 开启极轻磁带白噪底音（播放失踪磁带时使用） */
  startTapeNoise() {
    if (this.tapeNoiseSrc) return;
    this.unlock();
    if (!this.ctx || !this.noiseBuf) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1850;
    bp.Q.value = 0.85;
    const g = ctx.createGain();
    g.gain.value = 0.0001;
    src.connect(bp).connect(g).connect(this.master);
    src.start();
    const vol = Math.max(0.012, this.sfxVol * 0.042);
    g.gain.setTargetAtTime(vol, ctx.currentTime, 0.18);
    this.tapeNoiseSrc = src;
    this.tapeNoiseGain = g;
  }

  /** 停止并彻底释放磁带白噪节点 */
  stopTapeNoise() {
    if (this.tapeNoiseGain && this.ctx) {
      try {
        this.tapeNoiseGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.tapeNoiseGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
      } catch {
        /* 静默 */
      }
    }
    const oldSrc = this.tapeNoiseSrc;
    this.tapeNoiseSrc = null;
    this.tapeNoiseGain = null;
    if (oldSrc) {
      window.setTimeout(() => {
        try {
          oldSrc.stop();
          oldSrc.disconnect();
        } catch {
          /* 静默 */
        }
      }, 160);
    }
  }
}

export const audio = new AudioEngine();
