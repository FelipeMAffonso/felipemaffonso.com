/* The voice of each look. The site names a moment (a press, a panel that opens, a paper that closes), and the look that is on says how it
   sounds. The first look keeps cuelume (lib/sound.tsx).

   Each look has eleven files in public/looks/<look>/sfx, made by our own program (scripts/themes/sfx/make_sfx.py; check.py there refuses a bad one).
   They come after the visitor's first press, and only while the sound is on (`bring`). Until they are there, and for the few moments that have no file,
   the browser makes the sound here from tones and noise.

   Rules, checked by scripts/themes/sounds_check.py: a press is over in 0.4 seconds with its echo, nothing lasts longer than 1.4 seconds, nothing
   is louder than the rest, and no two looks sound alike. One action has one sound, and the next sound ends the one before (lib/sound.tsx); there is none
   on hover, while somebody scrolls or when a page has arrived, and no loop. */
import type { Cue, Speaker, Way } from "@/lib/sound";

type Tone = { f: number; to?: number; kind?: OscillatorType; at?: number; rise?: number; for: number; vol: number; shake?: [speed: number, cents: number] };
type Noise = { f: number; to?: number; band?: BiquadFilterType; q?: number; at?: number; rise?: number; for: number; vol: number };
type Kit = { tone(t: Tone): void; noise(n: Noise): void; wood(f: number, at?: number, vol?: number): void; glass(f: number, at?: number, vol?: number, long?: number): void };
type Voice = { through?: (ctx: BaseAudioContext, out: AudioNode) => AudioNode } & Partial<Record<Cue, (k: Kit) => void>>;

/** The instruments. `t0` is the moment from which every `at` counts. */
function kit(ctx: BaseAudioContext, out: AudioNode, t0: number): Kit {
  const swell = (at: number, rise: number, long: number, vol: number) => {
    const g = ctx.createGain();
    g.gain.value = 0; // a new volume stands at 1 until its first mark, and that mark can fall a part of a sample after the sound has begun
    g.gain.setValueAtTime(0.0001, t0 + at);
    g.gain.exponentialRampToValueAtTime(vol, t0 + at + rise);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + long);
    g.connect(out);
    return g;
  };
  const k: Kit = {
    tone({ f, to, kind = "sine", at = 0, rise = 0.004, for: long, vol, shake }) {
      const o = ctx.createOscillator();
      o.type = kind;
      o.frequency.setValueAtTime(f, t0 + at);
      if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + at + long);
      if (shake) {
        const l = ctx.createOscillator(), d = ctx.createGain();
        l.frequency.value = shake[0];
        d.gain.value = shake[1];
        l.connect(d).connect(o.detune);
        l.start(t0 + at);
        l.stop(t0 + at + long);
      }
      o.connect(swell(at, rise, long, vol));
      o.start(t0 + at);
      o.stop(t0 + at + long + 0.02);
    },
    noise({ f, to, band = "bandpass", q = 1, at = 0, rise = 0.003, for: long, vol }) {
      const n = Math.ceil(ctx.sampleRate * (long + 0.02)), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
      let seed = 1 + Math.round(f);
      for (let i = 0; i < n; i++) { seed = (seed * 16807) % 2147483647; d[i] = seed / 1073741823.5 - 1; }
      const s = ctx.createBufferSource(), p = ctx.createBiquadFilter();
      s.buffer = b;
      p.type = band;
      p.Q.value = q;
      p.frequency.setValueAtTime(f, t0 + at);
      if (to) p.frequency.exponentialRampToValueAtTime(to, t0 + at + long);
      s.connect(p).connect(swell(at, rise, long, vol));
      s.start(t0 + at);
    },
    // a bar of wood: its own tone, the high one of the strike, and the stick
    wood(f, at = 0, vol = 0.16) {
      k.tone({ f, at, for: 0.24, vol, rise: 0.002 });
      k.tone({ f: f * 3.93, at, for: 0.07, vol: vol * 0.32, rise: 0.001 });
      k.noise({ f: 2600, at, for: 0.018, vol: vol * 0.5, q: 0.8 });
    },
    // a glass that is touched: three tones that do not fit together, and it rings
    glass(f, at = 0, vol = 0.08, long = 0.7) {
      k.tone({ f, at, for: long, vol, rise: 0.003 });
      k.tone({ f: f * 2.76, at, for: long * 0.55, vol: vol * 0.4, rise: 0.002 });
      k.tone({ f: f * 5.4, at, for: long * 0.25, vol: vol * 0.18, rise: 0.001 });
    },
  };
  return k;
}

/** Notes by name, so that the tunes below can be read. */
const N = { A1: 55, E2: 82.4, A2: 110, C3: 130.8, E3: 164.8, G3: 196, A3: 220, C4: 261.6, D4: 293.7, E4: 329.6, F4: 349.2, G4: 392, A4: 440, C5: 523.3, D5: 587.3, E5: 659.3, G5: 784, A5: 880, C6: 1046.5, E6: 1318.5 };

const old = (ctx: BaseAudioContext, out: AudioNode) => { // the horn of an old gramophone: no deep, no high tones
  const low = ctx.createBiquadFilter(), high = ctx.createBiquadFilter(), horn = ctx.createBiquadFilter();
  low.type = "highpass"; low.frequency.value = 260;
  high.type = "lowpass"; high.frequency.value = 3400;
  horn.type = "peaking"; horn.frequency.value = 1300; horn.gain.value = 5; horn.Q.value = 0.8;
  low.connect(horn).connect(high).connect(out);
  return low;
};
const hall = (ctx: BaseAudioContext, out: AudioNode) => { // a stairwell of concrete: what is said comes back twice, darker
  const send = ctx.createGain(), wait = ctx.createDelay(0.5), back = ctx.createGain(), dark = ctx.createBiquadFilter();
  wait.delayTime.value = 0.11; back.gain.value = 0.34; dark.type = "lowpass"; dark.frequency.value = 900;
  send.connect(out);
  send.connect(wait); wait.connect(dark); dark.connect(back); back.connect(wait); back.connect(out);
  return send;
};

const warm = (ctx: BaseAudioContext, out: AudioNode) => { // the soft filter of an analog synthesizer, and a short echo behind it
  const low = ctx.createBiquadFilter(), wait = ctx.createDelay(0.5), back = ctx.createGain();
  low.type = "lowpass"; low.frequency.value = 1900; low.Q.value = 1.4;
  wait.delayTime.value = 0.14; back.gain.value = 0.22;
  low.connect(out); low.connect(wait); wait.connect(back); back.connect(out);
  return low;
};

const VOICES: Record<string, Voice> = {
  // round things of wood and rubber, on five notes that always fit together
  colorful: {
    press: (k) => k.tone({ f: 420, to: 190, for: 0.09, vol: 0.2 }),
    release: (k) => k.tone({ f: 300, to: 640, for: 0.1, vol: 0.16 }),
    tick: (k) => k.wood(N.G5, 0, 0.12),
    toggle: (k) => { k.wood(N.E5); k.wood(N.A5, 0.09); },
    bloom: (k) => { k.wood(N.C5); k.wood(N.E5, 0.07); k.wood(N.G5, 0.14); k.tone({ f: 260, to: 780, for: 0.22, vol: 0.06 }); },
    whisper: (k) => { k.wood(N.G5, 0, 0.12); k.wood(N.C5, 0.08, 0.12); },
    success: (k) => [N.C5, N.E5, N.G5, N.C6].forEach((f, i) => k.wood(f, i * 0.08)),
    look: (k) => [N.C5, N.D5, N.E5, N.G5, N.A5, N.C6].forEach((f, i) => k.wood(f, i * 0.06, 0.14)),
    step: (k) => k.tone({ f: 240, to: 130, for: 0.07, vol: 0.12 }),
    lift: (k) => k.tone({ f: 280, to: 760, for: 0.24, vol: 0.1, rise: 0.02 }),
    land: (k) => { k.tone({ f: 200, to: 90, for: 0.14, vol: 0.24 }); k.wood(N.C4, 0, 0.1); },
    right: (k) => { k.wood(N.G5); k.wood(N.C6, 0.1); },
  },
  // concrete, relays and lamps in a stairwell; the few notes are those of a cold synthesizer in a minor
  brutalism: {
    through: hall,
    press: (k) => { k.tone({ f: 92, to: 44, for: 0.12, vol: 0.34 }); k.noise({ f: 1500, for: 0.02, vol: 0.2, q: 0.7 }); },
    release: (k) => { k.noise({ f: 2300, for: 0.03, vol: 0.4, q: 3 }); k.noise({ f: 900, at: 0.035, for: 0.05, vol: 0.4, q: 2 }); },
    tick: (k) => k.noise({ f: 3400, for: 0.03, vol: 0.6, q: 5 }),
    toggle: (k) => { k.noise({ f: 1900, for: 0.025, vol: 0.5, q: 2 }); k.tone({ f: 100, kind: "square", at: 0.03, for: 0.24, vol: 0.06, rise: 0.02 }); k.tone({ f: 200, kind: "sawtooth", at: 0.03, for: 0.2, vol: 0.02, rise: 0.02 }); },
    bloom: (k) => { k.noise({ f: 170, to: 460, band: "lowpass", for: 0.42, vol: 0.4, rise: 0.12 }); k.tone({ f: 82, to: 36, at: 0.38, for: 0.2, vol: 0.34 }); },
    whisper: (k) => { k.noise({ f: 460, to: 160, band: "lowpass", for: 0.3, vol: 0.34, rise: 0.03 }); k.tone({ f: 70, to: 38, at: 0.24, for: 0.16, vol: 0.28 }); },
    success: (k) => { for (const [f, at] of [[N.A2, 0], [N.E3, 0.16], [N.A3, 0.32]]) { k.tone({ f, kind: "sawtooth", at, for: 0.34, vol: 0.08, rise: 0.01 }); k.tone({ f: f * 1.006, kind: "sawtooth", at, for: 0.34, vol: 0.08, rise: 0.01 }); } },
    look: (k) => { // two beats of a drum machine under one chord
      for (const at of [0, 0.44]) k.tone({ f: 130, to: 42, at, for: 0.16, vol: 0.36 });
      k.noise({ f: 1700, at: 0.22, for: 0.1, vol: 0.2, q: 0.6 });
      k.noise({ f: 1700, at: 0.66, for: 0.12, vol: 0.2, q: 0.6 });
      for (const f of [N.A2, N.C3, N.E3, N.A3]) k.tone({ f, kind: "sawtooth", for: 0.95, vol: 0.026, rise: 0.05 });
    },
    step: (k) => k.noise({ f: 260, band: "lowpass", for: 0.08, vol: 0.5 }),
    lift: (k) => k.tone({ f: 58, to: 116, kind: "sawtooth", for: 0.4, vol: 0.13, rise: 0.1 }),
    land: (k) => { k.tone({ f: 88, to: 32, for: 0.26, vol: 0.4 }); k.noise({ f: 300, band: "lowpass", for: 0.14, vol: 0.3 }); },
    right: (k) => { k.tone({ f: N.E3, kind: "sawtooth", for: 0.2, vol: 0.12 }); k.tone({ f: N.A3, kind: "sawtooth", at: 0.14, for: 0.34, vol: 0.12 }); },
  },
  // a warm synthesizer at night: two saws a little apart for each note, and the short buzz of a tube that starts
  neon: (() => {
    const saw = (k: Kit, f: number, at = 0, long = 0.3, vol = 0.07) => { k.tone({ f: f * 0.997, kind: "sawtooth", at, for: long, vol, rise: 0.012 }); k.tone({ f: f * 1.004, kind: "sawtooth", at, for: long, vol, rise: 0.012 }); k.tone({ f: f / 2, at, for: long, vol: vol * 1.3, rise: 0.01 }); };
    const buzz = (k: Kit, at: number, long: number, vol = 0.05) => k.tone({ f: 120, kind: "square", at, for: long, vol, rise: 0.004 });
    return {
      through: warm,
      press: (k) => k.tone({ f: N.A3, to: N.E3, kind: "triangle", for: 0.09, vol: 0.22 }),
      release: (k) => k.tone({ f: N.E4, kind: "triangle", for: 0.12, vol: 0.18, rise: 0.006 }),
      tick: (k) => k.tone({ f: N.E5, kind: "triangle", for: 0.05, vol: 0.14 }),
      toggle: (k) => { buzz(k, 0, 0.05); buzz(k, 0.12, 0.05); saw(k, N.A3, 0.2, 0.2, 0.05); },
      bloom: (k) => { saw(k, N.A3, 0, 0.24); saw(k, N.C4, 0.07, 0.24); saw(k, N.E4, 0.14, 0.3); },
      whisper: (k) => { saw(k, N.E4, 0, 0.18, 0.05); saw(k, N.A3, 0.08, 0.24, 0.05); },
      success: (k) => [N.A3, N.C4, N.E4, N.A4].forEach((f, i) => saw(k, f, i * 0.09, 0.32, 0.06)),
      look: (k) => { buzz(k, 0, 0.06); buzz(k, 0.15, 0.05); [N.A2, N.E3, N.A3, N.C4, N.E4].forEach((f, i) => saw(k, f, 0.32 + i * 0.05, 0.7, 0.034)); },
      step: (k) => k.tone({ f: N.A2, kind: "triangle", for: 0.08, vol: 0.2 }),
      lift: (k) => k.tone({ f: N.A2, to: N.A3, kind: "sawtooth", for: 0.34, vol: 0.09, rise: 0.05 }),
      land: (k) => { k.tone({ f: 130, to: 50, for: 0.2, vol: 0.34 }); saw(k, N.A2, 0.02, 0.24, 0.05); },
      right: (k) => { saw(k, N.E4, 0, 0.18, 0.06); saw(k, N.A4, 0.11, 0.34, 0.06); },
    } as Voice;
  })(),
  // each form has its own wave: the circle is a round tone and slow, the square a square one, the triangle a sharp one and fast
  bauhaus: {
    press: (k) => k.tone({ f: N.E4, kind: "square", for: 0.08, vol: 0.1 }),
    release: (k) => k.tone({ f: N.E5, kind: "triangle", for: 0.1, vol: 0.15 }),
    tick: (k) => k.tone({ f: N.A5, kind: "triangle", for: 0.04, vol: 0.13 }),
    toggle: (k) => { k.tone({ f: N.A3, for: 0.16, vol: 0.2 }); k.tone({ f: N.E4, kind: "square", at: 0.08, for: 0.1, vol: 0.05 }); },
    bloom: (k) => { k.tone({ f: N.C4, for: 0.5, vol: 0.18, rise: 0.02 }); k.tone({ f: N.G4, kind: "square", at: 0.12, for: 0.26, vol: 0.045 }); k.tone({ f: N.E5, kind: "triangle", at: 0.24, for: 0.18, vol: 0.13 }); },
    whisper: (k) => { k.tone({ f: N.E5, kind: "triangle", for: 0.1, vol: 0.12 }); k.tone({ f: N.G4, kind: "square", at: 0.07, for: 0.12, vol: 0.04 }); k.tone({ f: N.C4, at: 0.15, for: 0.24, vol: 0.16 }); },
    success: (k) => { for (const f of [N.C4, N.E4, N.G4]) k.tone({ f, for: 0.6, vol: 0.09, rise: 0.01 }); k.tone({ f: N.C6, kind: "triangle", at: 0.12, for: 0.3, vol: 0.08 }); },
    look: (k) => { // the three forms walk the same three notes, each at its own speed
      [N.C4, N.E4, N.G4].forEach((f, i) => k.tone({ f: f / 2, at: i * 0.3, for: 0.34, vol: 0.17, rise: 0.02 }));
      [N.C4, N.E4, N.G4, N.C4].forEach((f, i) => k.tone({ f, kind: "square", at: 0.15 + i * 0.18, for: 0.1, vol: 0.034 }));
      [N.C4, N.E4, N.G4, N.C5, N.G4, N.E4].forEach((f, i) => k.tone({ f: f * 2, kind: "triangle", at: 0.3 + i * 0.09, for: 0.08, vol: 0.08 }));
    },
    step: (k) => k.tone({ f: N.C4, kind: "square", for: 0.05, vol: 0.09 }),
    lift: (k) => k.tone({ f: N.C4, to: N.C5, kind: "triangle", for: 0.3, vol: 0.12, rise: 0.02 }),
    land: (k) => { k.tone({ f: N.G3, for: 0.3, vol: 0.18 }); k.tone({ f: N.C4, kind: "square", for: 0.07, vol: 0.07 }); k.tone({ f: N.C5, kind: "triangle", for: 0.05, vol: 0.08 }); },
    right: (k) => { k.tone({ f: N.G4, for: 0.16, vol: 0.16 }); k.tone({ f: N.C5, kind: "triangle", at: 0.12, for: 0.24, vol: 0.14 }); },
  },
  // a typewriter: types that hit paper, the shift key, the ratchet of the roller and the bell at the end of a line
  futura: (() => {
    const hit = (k: Kit, at = 0, vol = 0.3) => { k.noise({ f: 2900, at, for: 0.022, vol, q: 0.9 }); k.tone({ f: 210, to: 120, at, for: 0.045, vol: vol * 0.5 }); };
    const tooth = (k: Kit, at: number, f = 4200) => k.noise({ f, at, for: 0.016, vol: 0.4, q: 4 });
    const bell = (k: Kit, at = 0, vol = 0.09) => { k.tone({ f: 2093, at, for: 0.7, vol, rise: 0.001 }); k.tone({ f: 4270, at, for: 0.34, vol: vol * 0.35, rise: 0.001 }); };
    return {
      press: (k) => hit(k),
      release: (k) => k.noise({ f: 1300, for: 0.035, vol: 0.34, q: 1.4 }),
      tick: (k) => tooth(k, 0),
      toggle: (k) => { k.tone({ f: 150, to: 90, for: 0.06, vol: 0.26 }); hit(k, 0.08, 0.18); },
      bloom: (k) => { hit(k); for (let i = 0; i < 6; i++) tooth(k, 0.07 + i * 0.034, 3400 + i * 220); },
      whisper: (k) => { for (let i = 0; i < 5; i++) tooth(k, i * 0.034, 4500 - i * 260); k.tone({ f: 160, to: 90, at: 0.18, for: 0.07, vol: 0.2 }); },
      success: (k) => { hit(k); bell(k, 0.09); },
      look: (k) => { [0, 0.13, 0.24, 0.33, 0.41, 0.47].forEach((at, i) => hit(k, at, 0.2 + i * 0.02)); bell(k, 0.62); },
      step: (k) => hit(k, 0, 0.16),
      lift: (k) => { for (let i = 0; i < 7; i++) tooth(k, i * (0.05 - i * 0.004), 2600 + i * 300); },
      land: (k) => { hit(k, 0, 0.34); tooth(k, 0.04); tooth(k, 0.075, 3600); },
      right: (k) => bell(k),
    } as Voice;
  })(),
  // sand that is brushed, and glass
  grain: {
    press: (k) => k.noise({ f: 1100, to: 700, for: 0.09, vol: 0.4, q: 0.7, rise: 0.012 }),
    release: (k) => k.noise({ f: 1500, to: 2600, for: 0.1, vol: 0.3, q: 0.7, rise: 0.02 }),
    tick: (k) => k.noise({ f: 4600, for: 0.045, vol: 0.2, q: 3, rise: 0.008 }),
    toggle: (k) => k.glass(N.A5, 0, 0.1, 0.6),
    bloom: (k) => { k.noise({ f: 320, to: 2600, for: 0.52, vol: 0.24, q: 0.8, rise: 0.2 }); k.tone({ f: N.E4, for: 0.6, vol: 0.05, rise: 0.2 }); },
    whisper: (k) => k.noise({ f: 2400, to: 300, for: 0.4, vol: 0.22, q: 0.8, rise: 0.04 }),
    success: (k) => { k.glass(N.E5, 0, 0.09); k.glass(N.A5, 0.12, 0.08, 0.8); },
    look: (k) => { k.noise({ f: 240, to: 3600, for: 0.9, vol: 0.24, q: 0.7, rise: 0.4 }); k.glass(N.E5, 0.5, 0.07, 0.8); k.glass(N.C6, 0.66, 0.05, 0.7); },
    step: (k) => k.noise({ f: 760, for: 0.09, vol: 0.32, q: 0.6, rise: 0.02 }),
    lift: (k) => k.noise({ f: 500, to: 3000, for: 0.36, vol: 0.34, q: 1.2, rise: 0.12 }),
    land: (k) => k.noise({ f: 1300, to: 260, for: 0.3, vol: 0.44, q: 0.7, rise: 0.006 }),
    right: (k) => k.glass(N.C6, 0, 0.08, 0.7),
  },
  // a printer's bench: the knife in cherry wood, the round pad that rubs the paper, two clappers of hard wood, and a plucked string in five notes
  woodblock: (() => {
    const clap = (k: Kit, f: number, at = 0, vol = 0.2) => { k.tone({ f, to: f * 0.96, at, for: 0.06, vol, rise: 0.001 }); k.tone({ f: f * 2.71, at, for: 0.03, vol: vol * 0.5, rise: 0.001 }); k.noise({ f: 2600, at, for: 0.012, vol: vol * 0.9, q: 1.2 }); };
    const cut = (k: Kit, at = 0, long = 0.07, vol = 0.3) => k.noise({ f: 1700, to: 3600, at, for: long, vol, q: 1.6, rise: 0.008 });
    const rub = (k: Kit, at: number, long: number, vol = 0.24) => k.noise({ f: 520, to: 1100, band: "lowpass", at, for: long, vol, rise: long * 0.4 });
    const string = (k: Kit, f: number, at = 0, vol = 0.13) => { k.tone({ f, to: f * 0.994, kind: "triangle", at, for: 0.7, vol, rise: 0.002 }); k.tone({ f: f * 2.01, at, for: 0.3, vol: vol * 0.4, rise: 0.002 }); k.noise({ f: 2100, at, for: 0.014, vol: vol * 1.2, q: 2 }); };
    return {
      press: (k) => clap(k, 620, 0, 0.18),
      release: (k) => cut(k, 0, 0.05, 0.2),
      tick: (k) => clap(k, 980, 0, 0.09),
      toggle: (k) => { rub(k, 0, 0.2); clap(k, 420, 0.16, 0.16); },
      bloom: (k) => { cut(k, 0, 0.1); cut(k, 0.09, 0.12, 0.22); string(k, N.D4, 0.14); string(k, N.A4, 0.2, 0.08); },
      whisper: (k) => { rub(k, 0, 0.18, 0.18); clap(k, 460, 0.15, 0.12); },
      success: (k) => { string(k, N.D4); string(k, N.G4, 0.09); string(k, N.A4, 0.18); clap(k, 880, 0.34, 0.12); },
      look: (k) => { [0, 0.26, 0.46, 0.6, 0.7, 0.77].forEach((at, i) => clap(k, 760, at, 0.12 + i * 0.012)); string(k, N.D4, 0.9, 0.16); string(k, N.A4, 0.96, 0.1); },
      step: (k) => clap(k, 340, 0, 0.12),
      lift: (k) => rub(k, 0, 0.3, 0.2),
      land: (k) => { clap(k, 260, 0, 0.26); rub(k, 0.03, 0.14, 0.16); },
      right: (k) => { string(k, N.A4); string(k, N.D5, 0.12); },
    };
  })(),
  // a print shop: the letters are fat tubes of card, each with its own tone, and there are the roll of paper, the sticky roller of ink and the bed of the press
  overprint: (() => {
    const pipe = (k: Kit, f: number, at = 0, vol = 0.2, long = 0.2) => { k.tone({ f: f * 1.05, to: f, at, for: long, vol, rise: 0.004 }); k.tone({ f: f * 3.02, at, for: long * 0.45, vol: vol * 0.3, rise: 0.003 }); k.tone({ f: f * 5.05, at, for: long * 0.2, vol: vol * 0.14, rise: 0.002 }); k.noise({ f: 480, band: "lowpass", at, for: 0.035, vol: vol * 1.5 }); };
    const sheet = (k: Kit, at: number, long: number, vol = 0.12) => { k.noise({ f: 2600, to: 6200, band: "highpass", at, for: long, vol, rise: long * 0.6 }); k.noise({ f: 1300, to: 2400, at, for: long, vol: vol * 0.8, q: 2.4, rise: long * 0.5 }); };
    const ink = (k: Kit, at: number, n: number, up = 1) => { for (let i = 0; i < n; i++) k.noise({ f: 1150 * (1 + up * i * 0.09), at: at + i * 0.021, for: 0.017, vol: 0.26, q: 5 }); };
    const bed = (k: Kit, at = 0, vol = 0.3) => { k.tone({ f: 118, to: 58, at, for: 0.17, vol, rise: 0.005 }); k.noise({ f: 360, band: "lowpass", at, for: 0.09, vol: vol * 0.8 }); k.tone({ f: 680, to: 610, at: at + 0.012, for: 0.04, vol: vol * 0.22, rise: 0.002 }); };
    return {
      press: (k) => pipe(k, N.G3, 0, 0.22, 0.17),
      release: (k) => ink(k, 0, 4),
      tick: (k) => pipe(k, N.D5, 0, 0.12, 0.08),
      toggle: (k) => { sheet(k, 0, 0.16); pipe(k, N.D4, 0.14, 0.18); },
      bloom: (k) => { sheet(k, 0, 0.3, 0.1); pipe(k, N.G3, 0.05); pipe(k, N.C4 * 1.122, 0.15, 0.17); pipe(k, N.G4, 0.25, 0.15, 0.26); },
      whisper: (k) => { pipe(k, N.D4, 0, 0.16); pipe(k, N.G3, 0.09, 0.18); sheet(k, 0.1, 0.15, 0.08); },
      success: (k) => { ink(k, 0, 5); bed(k, 0.15); pipe(k, N.G4, 0.3, 0.16, 0.34); pipe(k, N.C5 * 1.26 / 1.122, 0.3, 0.1, 0.34); },
      look: (k) => { ink(k, 0, 10, 0.6); bed(k, 0.26, 0.28); [N.G3, N.C4 * 1.122, N.G4, N.A4 * 1.122].forEach((f, i) => pipe(k, f, 0.36 + i * 0.1, 0.17, 0.3)); bed(k, 0.78, 0.26); pipe(k, N.G3, 0.8, 0.13, 0.42); pipe(k, N.D5, 0.8, 0.09, 0.42); },
      step: (k) => pipe(k, N.C3 * 1.12, 0, 0.17, 0.12),
      lift: (k) => sheet(k, 0, 0.32, 0.13),
      land: (k) => bed(k),
      right: (k) => { pipe(k, N.G4, 0, 0.16); pipe(k, N.D5, 0.1, 0.15, 0.28); },
    } as Voice;
  })(),
  // the band of an old short: temple blocks, a xylophone, a slide whistle, a horn, all through the horn of a gramophone
  cartoon: (() => {
    const block = (k: Kit, f: number, at = 0, vol = 0.15) => { k.tone({ f, to: f * 0.92, at, for: 0.075, vol, rise: 0.001 }); k.tone({ f: f * 2.4, at, for: 0.03, vol: vol * 0.4, rise: 0.001 }); };
    const slide = (k: Kit, f: number, to: number, long: number, at = 0) => { k.tone({ f, to, at, for: long, vol: 0.16, rise: 0.03, shake: [7, 35] }); k.noise({ f: f * 2, to: to * 2, at, for: long, vol: 0.035, q: 3, rise: 0.03 }); };
    const horn = (k: Kit, f: number, at: number, long: number) => { for (const m of [1, 1.004, 2]) k.tone({ f: f * m, kind: "sawtooth", at, for: long, vol: m === 2 ? 0.02 : 0.042, rise: 0.025 }); };
    // a trumpet with its mute, which murmurs in place of words: each note opens and closes like a mouth, and its pitch slides as a voice does
    const murmur = (k: Kit, f: number, notes: [up: number, long: number][], at = 0, vol = 0.05) => { for (const [up, long] of notes) { k.tone({ f: f * up * 0.94, to: f * up * 1.06, kind: "sawtooth", at, for: long, vol, rise: long * 0.4, shake: [26, 60] }); k.tone({ f: f * up * 3, to: f * up * 3.3, at, for: long * 0.9, vol: vol * 0.7, rise: long * 0.45 }); at += long * 0.92; } };
    return {
      through: old,
      talk1: (k) => murmur(k, N.C5, [[1, 0.1], [1.26, 0.09], [1.12, 0.13], [1.5, 0.1], [1.19, 0.2]]),          // the pencil: quick and high
      talk2: (k) => murmur(k, N.G4, [[1, 0.14], [1.33, 0.12], [1.5, 0.2], [1.12, 0.12], [1.26, 0.22]]),         // the apple: round and merry
      talk3: (k) => murmur(k, N.C4, [[1.12, 0.2], [1, 0.16], [0.89, 0.18], [1, 0.32]], 0, 0.06),               // the book: low and slow
      talk4: (k) => murmur(k, N.E4, [[1, 0.09], [1, 0.09], [1.33, 0.16], [0.94, 0.1], [1.12, 0.11], [0.84, 0.18]]), // the eraser: it stumbles
      press: (k) => k.tone({ f: 900, to: 330, for: 0.06, vol: 0.17, rise: 0.002 }),                        // a cork
      release: (k) => k.tone({ f: 420, to: 760, for: 0.15, vol: 0.2, shake: [24, 130] }),                 // a spring
      tick: (k) => block(k, 1150, 0, 0.1),
      toggle: (k) => { block(k, 760); block(k, 1080, 0.1); },
      bloom: (k) => { slide(k, 480, 1350, 0.38); k.wood(N.C6 * 2, 0.38, 0.12); },
      whisper: (k) => { slide(k, 1200, 430, 0.32); block(k, 640, 0.31, 0.12); },
      success: (k) => [N.C5, N.E5, N.G5, N.A5, N.G5, N.C6].forEach((f, i) => k.wood(f * 2, i * 0.075, 0.13)),
      look: (k) => { for (let i = 0; i < 9; i++) k.noise({ f: 2400, at: 0.03 + ((i * 37) % 23) / 23, for: 0.008, vol: 0.12, q: 0.7 }); horn(k, N.G4, 0.1, 0.16); horn(k, N.G4, 0.3, 0.1); horn(k, N.C5, 0.42, 0.62); horn(k, N.E4, 0.42, 0.62); block(k, 700, 1.02, 0.12); },
      step: (k) => block(k, 520, 0, 0.1),
      lift: (k) => slide(k, 420, 1100, 0.34),
      land: (k) => { k.tone({ f: 330, to: 150, for: 0.16, vol: 0.24, rise: 0.002 }); block(k, 480, 0, 0.1); },
      right: (k) => { k.wood(N.G5 * 2, 0, 0.14); k.wood(N.C6 * 2, 0.1, 0.14); },
    } as Voice;
  })(),
  // the workshop of a printer: a knife through paper, the press that comes down, and a plucked bass
  comic: (() => {
    const cut = (k: Kit, at = 0, long = 0.11, vol = 0.34) => { k.noise({ f: 2100, to: 7600, band: "highpass", at, for: long, vol, rise: long * 0.55 }); k.noise({ f: 5200, at: at + long * 0.9, for: 0.02, vol: vol * 0.9, q: 2 }); };
    const stamp = (k: Kit, at = 0, vol = 0.34) => { k.tone({ f: 128, to: 52, at, for: 0.13, vol, rise: 0.003 }); k.noise({ f: 620, to: 240, band: "lowpass", at, for: 0.06, vol: vol * 0.9 }); };
    const bass = (k: Kit, f: number, at = 0, long = 0.3, vol = 0.2) => { k.tone({ f: f * 1.02, to: f, kind: "triangle", at, for: long, vol, rise: 0.004 }); k.tone({ f: f * 2, kind: "triangle", at, for: long * 0.4, vol: vol * 0.35, rise: 0.003 }); k.noise({ f: 1500, at, for: 0.012, vol: vol * 0.7, q: 1 }); };
    return {
      press: (k) => stamp(k, 0, 0.26),
      release: (k) => k.noise({ f: 1700, to: 3600, for: 0.07, vol: 0.3, q: 0.8, rise: 0.02 }),   // the paper comes off the plate
      toggle: (k) => { cut(k, 0, 0.07, 0.26); stamp(k, 0.09, 0.28); },
      bloom: (k) => { cut(k, 0, 0.12, 0.3); cut(k, 0.13, 0.1, 0.26); bass(k, N.E2 * 2, 0.24, 0.3); },
      whisper: (k) => { cut(k, 0, 0.09, 0.24); stamp(k, 0.1, 0.3); },
      success: (k) => { stamp(k); bass(k, N.A2, 0.1, 0.2); bass(k, N.E3, 0.24, 0.2); bass(k, N.A3, 0.38, 0.4); },
      look: (k) => { [N.A2, N.C3, N.E3, N.G3, N.A3].forEach((f, i) => bass(k, f, 0.12 + i * 0.13, 0.2, 0.19)); cut(k, 0, 0.12, 0.3); cut(k, 0.44, 0.09, 0.2); stamp(k, 0.82, 0.36); },
      land: (k) => { cut(k, 0, 0.05, 0.22); stamp(k, 0.05, 0.36); }, // the sheet goes in, the plate comes down
    } as Voice;
  })(),
};

/** Puts one moment of a look's voice onto `ctx`. Used by the site, and by the check, which writes it into a file instead. */
export function perform(look: string, cue: Cue, ctx: BaseAudioContext, at: number, out: AudioNode = ctx.destination): boolean {
  const voice = VOICES[look], play = voice?.[cue];
  if (!voice || !play) return false;
  const all = ctx.createGain();
  all.gain.value = 0.8;
  all.connect(out);
  play(kit(ctx, voice.through ? voice.through(ctx, all) : all, at));
  return true;
}

/* ---------- the files ---------- */
const FILES = ["press-1", "press-2", "press-3", "release", "bloom", "whisper", "day", "night", "look", "on", "success"] as const;
/** Moments for which only one theme has a file. */
const ONLY: Record<string, Cue[]> = { neon: ["right"] }; // his robot says hello
/** A moment without a file of its own takes one of these. The pupils of Cartoon keep what the browser makes. */
const LIKE: Partial<Record<Cue, string>> = { toggle: "on", tick: "press", step: "press", land: "press", lift: "release", right: "on" };
const LEVEL = 0.45; // the files are 7 dB louder than the voices that the browser makes
type Take = { sound: AudioBuffer; from: number };
const takes = new Map<string, Map<string, Take>>();
const coming = new Map<string, Promise<void>>();
/** Fetches a look's files, once, and is done when the sound with which the look opens is there. What does not come is not missed: the browser goes on making
    that sound itself. */
function bring(look: string) {
  const had = coming.get(look);
  if (had) return had;
  const here = new Map<string, Take>();
  takes.set(look, here);
  let reader: OfflineAudioContext;
  try { reader = new OfflineAudioContext(1, 1, 44100); } // it reads files without opening the computer's sound device
  catch { const none = Promise.resolve(); coming.set(look, none); return none; } // an old browser without one makes all sounds itself
  const one = async (name: string) => {
    try {
      const got = await fetch(`/looks/${look}/sfx/${name}.mp3`);
      if (!got.ok) return;
      const sound = await reader.decodeAudioData(await got.arrayBuffer()), x = sound.getChannelData(0);
      let i = 0;
      while (i < x.length && Math.abs(x[i]) < 0.012) i++; // some browsers keep the short rest that the format puts in front
      here.set(name, { sound, from: Math.max(0, i / sound.sampleRate - 0.003) });
    } catch { /* the browser makes this one */ }
  };
  const first = one("look");
  FILES.forEach((name) => name !== "look" && void one(name));
  ONLY[look]?.forEach((name) => void one(name));
  coming.set(look, first);
  return first;
}
let turn = 0;
function playFile(look: string, cue: Cue, ctx: AudioContext, out: AudioNode) {
  const name = cue.startsWith("talk") ? "" : ONLY[look]?.includes(cue) ? cue : LIKE[cue] ?? cue;
  const take = takes.get(look)?.get(name === "press" ? `press-${1 + (turn = (turn + 1) % 3)}` : name); // no press sounds like the one before
  if (!take) return false;
  const s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = take.sound;
  g.gain.value = LEVEL;
  s.connect(g).connect(out);
  s.start(0, take.from);
  return true;
}

let ears: AudioContext | null = null;
/** The voice of a look for lib/sound.tsx, or null when the look has none. It is asked to speak only when the sound device is open (lib/sound.tsx), so
    `ears` costs nothing. */
export const voiceOf = (look: string): Speaker | null => !VOICES[look] ? null : Object.assign((cue: Cue, way: Way) => {
  try {
    ears ??= new AudioContext();
    const ctx = ears, out = way(ctx), made = cue === "day" || cue === "night" || cue === "on" ? "toggle" : cue;
    const go = () => { if (!playFile(look, cue, ctx, out)) perform(look, made, ctx, ctx.currentTime + 0.005, out); };
    if (ctx.state === "running") go();
    else void ctx.resume().then(go).catch(() => {});
  } catch { /* a browser without sound stays silent */ }
}, { bring: () => bring(look) });
export const cuesOf = (look: string) => Object.keys(VOICES[look] ?? {}).filter((c) => c !== "through") as Cue[];
export const voiced = Object.keys(VOICES);
