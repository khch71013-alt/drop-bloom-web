// Sound (10-31): a hybrid. What the simulation does (drops, water, the held drop filling) is synthesised
// with Web Audio so every drop sounds a little different with its size and water; what the desk props
// do (tin tap, water jar, paper, tape, hair dryer) are short AI-generated samples in ./sfx (NOTICE.md).
// Wiring: core.on events drive the simulation sounds; game.js calls the ui.* methods for the props.
// Audio only starts after the first user gesture (browser rule); volume and mute are remembered.
const SAMPLES = { tin: 'tin.mp3', water: 'water.mp3', paper: 'paper.mp3', tape: 'tape.mp3', dryer: 'dryer-loop.mp3', dryerOff: 'dryer-off.mp3', brush: 'brush.mp3',
  drop: 'drop.mp3', dropWater: 'drop-water.mp3', dropBig: 'drop-big.mp3', salt: 'salt.mp3',
  // 12-19 Freesound CC0 recordings (NOTICE.md): dropper, mist bottle, a finger flick of water, a glass ding, a kalimba note, a pencil on paper, a knock on a table
  pipette: 'pipette.mp3', spray: 'spray.mp3', flick: 'flick.mp3', ding: 'ding.mp3', kalimba: 'kalimba.mp3', pencil: 'pencil.mp3', knock: 'knock.mp3' };   // the drops themselves are recordings-like samples too: pure sine sweeps sounded like lasers
const SIZE_PITCH = { small: 1.35, medium: 1, large: 0.78 };
// the sounds a player can set one by one (sound settings dialog); labels are i18n 'sfx.<key>'
export const MIX_KEYS = ['drop', 'water', 'fill', 'tin', 'jar', 'tick', 'dryer', 'brush', 'paper', 'tape', 'undo', 'effect', 'chime'];

export function createSound({ core, storage = localStorage, base = './sfx/' } = {}) {
  const read = (k, d) => { try { const v = storage.getItem(k); return v == null ? d : v; } catch { return d; } };
  const write = (k, v) => { try { storage.setItem(k, String(v)); } catch {} };
  const S = { ctx: null, master: null, buffers: {}, loops: {}, volume: +read('wc.vol', 0.7), muted: read('wc.mute', '0') === '1', played: [], loading: null, lastPad: 0, lastGain: {} };
  // per-sound levels (0..1, default 1), remembered as JSON in wc.mix; each key is one thing the player hears
  S.mix = {}; try { Object.assign(S.mix, JSON.parse(read('wc.mix', '{}')) || {}); } catch {}
  const mx = k => { const v = S.mix[k]; return v == null ? 1 : Math.min(1, Math.max(0, +v || 0)); };
  const log = (name, p = {}) => { S.played.push({ name, t: performance.now(), ...p }); if (S.played.length > 200) S.played.shift(); };

  // ---- context: created on the first gesture; samples decode once it exists
  function ensure() {
    if (S.ctx) { if (S.ctx.state === 'suspended') S.ctx.resume().catch(() => {}); return S.ctx; }
    const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return null;
    S.ctx = new Ctx({ latencyHint: 'interactive' });
    S.master = S.ctx.createGain(); S.master.gain.value = S.muted ? 0 : S.volume; S.master.connect(S.ctx.destination);
    S.loading = Promise.all(Object.entries(SAMPLES).map(async ([k, f]) => {
      try { const r = await fetch(base + f); if (!r.ok) throw new Error(r.status); S.buffers[k] = condition(await S.ctx.decodeAudioData(await r.arrayBuffer()), k === 'dryer', ONESHOT.has(k)); }
      catch (e) { console.warn('sfx', f, e); }
    }));
    return S.ctx;
  }
  // The generated samples come at wildly different levels (a tin tap peaking at 0.01, a dryer at 1.0), some
  // with a stray tick before the real sound and some starting mid-wave. Condition each once: normalise to
  // the same peak, cut everything before the first sample louder than a tenth of that peak (minus 3 ms),
  // and fade the first 4 ms in. Loops keep their start (they are faded in when played).
  // One-shots (the drops, the tin tap, the water jar) are also cut down to their first real event: the
  // generator likes to give two plops, or a faint tick a second before the plop. Onset = the first 10 ms
  // window whose loudness reaches a quarter of the loudest window; end = the first 80 ms of near-silence
  // after it (faded out over 30 ms). Multi-stroke samples (brush, paper, tape) keep their whole length.
  const ONESHOT = new Set(['drop', 'dropWater', 'dropBig', 'tin', 'water', 'pipette', 'ding', 'pencil', 'knock']);
  function condition(buf, isLoop, oneShot) {
    const ch = buf.numberOfChannels, n = buf.length, sr = buf.sampleRate;
    let peak = 0; for (let c = 0; c < ch; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(d[i])); }
    // 12-19: level by loudness, not by peak — a sharp tap and a long rustle with the same peak sounded far apart
    // in level (the "too loud / too quiet" complaint). Gain = target / RMS of the loudest 150 ms, capped so the peak stays below 0.9.
    let loud = 0; { const d0 = buf.getChannelData(0), w = Math.max(1, Math.round(sr * 0.15)), step = Math.round(sr * 0.01);
      for (let i = 0; i < n; i += step) { let a = 0, m = 0; for (let j = i; j < Math.min(n, i + w); j++, m++) a += d0[j] * d0[j]; if (m) loud = Math.max(loud, Math.sqrt(a / m)); } }
    const k = peak > 0 ? Math.min(0.9 / peak, loud > 0 ? 0.14 / loud : 1) : 1;
    let start = 0, end = n;
    if (!isLoop) {
      const win = Math.round(sr * 0.01), hop = Math.round(sr * 0.005), env = [];
      const d0 = buf.getChannelData(0);
      for (let i = 0; i + win <= n; i += hop) { let a = 0; for (let j = i; j < i + win; j++) a += d0[j] * d0[j]; env.push(Math.sqrt(a / win)); }
      const maxEnv = Math.max(...env);
      const on = env.findIndex(v => v >= maxEnv * 0.25);
      if (on > 0) start = Math.max(0, on * hop - Math.round(sr * 0.005));
      if (oneShot) {
        const quietRun = Math.round(0.08 / 0.005), from = on + Math.round(0.12 / 0.005);
        for (let i = from, run = 0; i < env.length; i++) { run = env[i] < maxEnv * 0.06 ? run + 1 : 0; if (run >= quietRun) { end = Math.min(n, (i - quietRun + 1) * hop + Math.round(sr * 0.03)); break; } }
      }
    }
    const len = end - start, out = S.ctx.createBuffer(ch, len, sr), fin = Math.round(sr * 0.004), fout = Math.round(sr * 0.03);
    for (let c = 0; c < ch; c++) { const s = buf.getChannelData(c), d = out.getChannelData(c); for (let i = 0; i < len; i++) d[i] = s[start + i] * k * (i < fin ? i / fin : 1) * (len - i < fout && end < n ? (len - i) / fout : 1); }
    return out;
  }
  const now = () => S.ctx.currentTime;
  const rnd = (a, b) => a + Math.random() * (b - a);

  // ---- synthesis: a water drop is a short pitch dive plus a tiny splash of noise; the water-only drop is
  // higher and thinner; the held drop "fills" with a slow rising tone; the mixing dish gives a tiny tick.
  let noiseBuf = null;
  function noise() {
    if (!noiseBuf) { noiseBuf = S.ctx.createBuffer(1, S.ctx.sampleRate * 0.5, S.ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const src = S.ctx.createBufferSource(); src.buffer = noiseBuf; return src;
  }
  // A drop is three things in a row: a soft, muted landing (a low sine falling, 12 ms attack — not a tick),
  // a "bloom" (a lower sine swelling in and fading as the paint settles) and a spreading tail (low-passed
  // noise sinking in pitch as the water soaks in). More water = longer bloom and tail; bigger drop = lower.
  // The drop: an AI sample of a real wet plop (three of them: paint, water, a heavy one), pitched a little
  // by drop size and randomly, with only the soak tail synthesised (low-passed noise — no tones, which
  // sounded electronic). Falls back to the all-synth version if the sample is not there.
  function drip({ pitch = 1, water = 0.6, gain = 0.5, wet = false }) {
    if (!ensure()) return;
    const name = wet ? 'dropWater' : pitch < 0.9 ? 'dropBig' : 'drop';
    if (S.buffers[name] || (S.loading && !S.buffers.__done)) {
      const base = name === 'dropBig' ? pitch / 0.78 : pitch;   // the heavy sample is already low
      play(name, { gain: gain * (wet ? 0.9 : name === 'dropBig' ? 1.7 : 1.1), rate: base * rnd(0.92, 1.08) });   // the heavy drop is an older, quieter recording
      return;   // 12-19: the synthesised soak hiss under it read as electronic; the new samples carry their own tail
    }
    synthDrip({ pitch, water, gain, wet });
  }
  function soak({ pitch = 1, water = 0.6, gain = 0.3 }) {
    const t = now(), n = noise(), g = S.ctx.createGain(), lp = S.ctx.createBiquadFilter(), dur = 0.25 + water * 0.55;
    lp.type = 'lowpass'; lp.Q.value = 0.6; lp.frequency.setValueAtTime(900 * pitch, t + 0.03); lp.frequency.exponentialRampToValueAtTime(220, t + 0.1 + dur);
    g.gain.setValueAtTime(0.0001, t + 0.03); g.gain.exponentialRampToValueAtTime(gain * 0.22 * (0.6 + water), t + 0.12); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12 + dur);
    n.connect(lp).connect(g).connect(S.master); n.start(t + 0.03); n.stop(t + 0.25 + dur);
  }
  function synthDrip({ pitch = 1, water = 0.6, gain = 0.5, wet = false }) {
    const t = now(), f0 = (wet ? 420 : 300) * pitch * rnd(0.94, 1.06);
    // landing
    { const o = S.ctx.createOscillator(), g = S.ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(f0 * 1.6, t); o.frequency.exponentialRampToValueAtTime(f0 * 0.7, t + 0.07);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain * 0.8, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2 + water * 0.15);
      o.connect(g).connect(S.master); o.start(t); o.stop(t + 0.5); }
    // bloom
    { const o = S.ctx.createOscillator(), g = S.ctx.createGain(), dur = 0.35 + water * 0.45;
      o.type = 'sine'; o.frequency.setValueAtTime(f0 * 0.5, t + 0.02); o.frequency.linearRampToValueAtTime(f0 * 0.56, t + 0.02 + dur);
      g.gain.setValueAtTime(0.0001, t + 0.02); g.gain.exponentialRampToValueAtTime(gain * (wet ? 0.35 : 0.55), t + 0.14); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14 + dur);
      o.connect(g).connect(S.master); o.start(t + 0.02); o.stop(t + 0.2 + dur); }
    // spreading tail
    { const n = noise(), g = S.ctx.createGain(), lp = S.ctx.createBiquadFilter(), dur = 0.3 + water * 0.5;
      lp.type = 'lowpass'; lp.Q.value = 0.7; lp.frequency.setValueAtTime(1100 * pitch, t); lp.frequency.exponentialRampToValueAtTime(260, t + 0.1 + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain * 0.22 * (0.6 + water), t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1 + dur);
      n.connect(lp).connect(g).connect(S.master); n.start(t); n.stop(t + 0.2 + dur); }
  }
  let fill = null;
  // the held drop filling: water-like — band-passed noise whose pitch creeps up as the drop grows (no tone)
  function fillStart() {
    if (!ensure() || fill) return;
    const t = now(), n = noise(), g = S.ctx.createGain(), bp = S.ctx.createBiquadFilter();
    const k = mx('fill'); S.lastGain.fill = 0.09 * k;
    n.loop = true; bp.type = 'bandpass'; bp.Q.value = 2.5; bp.frequency.setValueAtTime(260, t); bp.frequency.exponentialRampToValueAtTime(900, t + 1.7);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, 0.05 * k), t + 0.3); g.gain.linearRampToValueAtTime(Math.max(0.0002, 0.09 * k), t + 1.7);
    n.connect(bp).connect(g).connect(S.master); n.start(t); fill = { o: n, g };
  }
  function fillStop() {
    if (!fill) return; const t = now(); fill.g.gain.cancelScheduledValues(t); fill.g.gain.setValueAtTime(fill.g.gain.value, t); fill.g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08); fill.o.stop(t + 0.1); fill = null;
  }
  function tick(gain = 0.08) {
    if (!ensure()) return;
    gain *= mx('tick'); S.lastGain.tick = gain; if (gain <= 0) return;
    if (S.buffers.pencil) { play('pencil', { gain: gain * 1.6, rate: rnd(0.9, 1.1) }); return; }   // 12-19: a pencil touching paper, not a hiss click
    const t = now(), n = noise(), g = S.ctx.createGain(), hp = S.ctx.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = 3000;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
    n.connect(hp).connect(g).connect(S.master); n.start(t); n.stop(t + 0.05);
  }
  function whoosh() {   // undo: a short reversed swish
    if (!ensure()) return;
    const k = 0.18 * mx('undo'); S.lastGain.undo = k; if (k <= 0) return;
    if (S.buffers.paper) { play('paper', { gain: k * 1.2, rate: 1.3, dur: 0.22 }); return; }   // 12-19: a short paper slide
    const t = now(), n = noise(), g = S.ctx.createGain(), bp = S.ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.Q.value = 0.8; bp.frequency.setValueAtTime(600, t); bp.frequency.exponentialRampToValueAtTime(2400, t + 0.18);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(k, t + 0.12); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    n.connect(bp).connect(g).connect(S.master); n.start(t); n.stop(t + 0.25);
  }

  // ---- 12-19 명화 퍼즐의 소리, all synthesised (no new samples): the effects each sound like what they do, and a
  // soft bell when a part comes right and when a painting is done. 'effect' and 'chime' in the mix.
  // 12-19: every puzzle sound is a recording now (Freesound CC0 + the salt from ElevenLabs); the part and finish notes are
  // the glass ding and the kalimba tuned to a pentatonic step
  const STEP = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2, 9 / 4, 5 / 2];
  const later = (ms, fn) => setTimeout(() => { if (S.ctx) fn(); }, ms);
  const fx = (name, fn) => () => { log(name); const k = mx('effect'); S.lastGain.effect = k; if (k > 0 && ensure()) fn(k); };

  // ---- samples
  function play(name, { gain = 1, rate = 1, loop = false, dur = 0 } = {}) {
    if (!ensure()) return null;
    const b = S.buffers[name];
    if (!b) {   // still decoding (the first gesture both starts audio and plays): play it as soon as it lands, if that is soon
      if (S.loading && !S.buffers.__done) { const t0 = performance.now(); log(name, { deferred: true }); S.loading.then(() => { S.buffers.__done = true; if (S.buffers[name] && performance.now() - t0 < 2000) play(name, { gain, rate, loop }); }); return null; }
      log(name, { missing: true }); return null;
    }
    const src = S.ctx.createBufferSource(), g = S.ctx.createGain();
    src.buffer = b; src.loop = loop; src.playbackRate.value = rate * rnd(0.96, 1.04);
    const t = now(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + 0.006);   // no click at the start
    src.connect(g).connect(S.master); src.start(t);
    if (dur > 0) { g.gain.setValueAtTime(Math.max(0.0002, gain), t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); src.stop(t + dur + 0.02); }
    return { src, g };
  }
  function loopStart(name, gain) {
    if (S.loops[name]) return;
    const h = play(name, { gain: 0.0001, loop: true }); if (!h) return;
    h.g.gain.exponentialRampToValueAtTime(gain, now() + 0.25); S.loops[name] = h;
  }
  function loopStop(name) {
    const h = S.loops[name]; if (!h) return; delete S.loops[name];
    const t = now(); h.g.gain.cancelScheduledValues(t); h.g.gain.setValueAtTime(h.g.gain.value, t); h.g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2); h.src.stop(t + 0.25);
  }

  // ---- what the simulation does
  const onEvent = e => {
    switch (e.op) {
      case 'inject': log('drip', { size: e.size, water: e.water }); S.lastGain.drop = 0.3 * mx('drop'); if (mx('drop') > 0) drip({ pitch: SIZE_PITCH[e.size] ?? 1, water: e.water, gain: 0.3 * mx('drop'), wet: false }); break;
      case 'water': log('plip', { size: e.size, water: e.water }); S.lastGain.water = 0.31 * mx('water'); if (mx('water') > 0) drip({ pitch: (SIZE_PITCH[e.size] ?? 1) * 1.25, water: e.water, gain: 0.31 * mx('water'), wet: true }); break;
      case 'dry': if (e.on) { log('dryer'); S.lastGain.dryer = 0.32 * mx('dryer'); if (mx('dryer') > 0) loopStart('dryer', 0.32 * mx('dryer')); } else { log('dryerOff'); loopStop('dryer'); if (mx('dryer') > 0) play('dryerOff', { gain: 0.26 * mx('dryer') }); } break;
      case 'dampen': log('brush'); S.lastGain.brush = 0.32 * mx('brush'); if (mx('brush') > 0) play('brush', { gain: 0.32 * mx('brush') }); break;
      case 'paper': case 'clear': case 'open': log('paper'); S.lastGain.paper = 0.3 * mx('paper'); if (mx('paper') > 0) play('paper', { gain: 0.3 * mx('paper') }); break;
    }
  };
  // one representative sound per mix key, for the settings sliders
  const PREVIEW = {
    drop: () => onEvent({ op: 'inject', size: 'medium', water: 0.6 }), water: () => onEvent({ op: 'water', size: 'medium', water: 0.8 }),
    fill: () => { fillStart(); setTimeout(fillStop, 700); }, tin: () => ui.tin(), jar: () => ui.water(), tick: () => ui.size(),
    dryer: () => { onEvent({ op: 'dry', on: true }); setTimeout(() => onEvent({ op: 'dry', on: false }), 900); }, brush: () => onEvent({ op: 'dampen' }),
    paper: () => ui.paper(), tape: () => ui.tape(), undo: () => ui.undo(), effect: () => ui.salt(), chime: () => ui.done(true),
  };
  const off = core?.on?.(onEvent);

  // ---- what the player does with the props (game.js calls these)
  const ui = {
    tin: () => { log('tin'); S.lastGain.tin = 0.35 * mx('tin'); if (mx('tin') > 0) play('tin', { gain: 0.35 * mx('tin'), rate: rnd(0.95, 1.08) }); },
    water: () => { log('water'); S.lastGain.jar = 0.3 * mx('jar'); if (mx('jar') > 0) play('water', { gain: 0.3 * mx('jar') }); },
    pad: () => { const t = performance.now(); if (t - S.lastPad < 70) return; S.lastPad = t; log('tick'); tick(0.05); },
    hold: () => { log('fill'); fillStart(); },
    release: () => fillStop(),
    undo: () => { log('undo'); whoosh(); },
    paper: () => { log('paper'); S.lastGain.paper = 0.3 * mx('paper'); if (mx('paper') > 0) play('paper', { gain: 0.3 * mx('paper') }); },
    tape: () => { log('tape'); S.lastGain.tape = 0.32 * mx('tape'); if (mx('tape') > 0) play('tape', { gain: 0.32 * mx('tape') }); },
    size: () => { log('tick'); tick(0.06); },
    salt: fx('salt', k => play('salt', { gain: 0.3 * k })),   // a recorded pinch of salt (12-19)
        alcohol: fx('alcohol', k => { for (let i = 0; i < 3; i++) later(i * 120, () => play('pipette', { gain: 0.15 * k, rate: rnd(0.95, 1.15) })); }),   // three dropper drops
        spray: fx('spray', k => play('spray', { gain: 0.3 * k })),
        spatter: fx('spatter', k => { play('flick', { gain: 0.3 * k }); later(rnd(60, 90), () => play('flick', { gain: 0.18 * k, rate: rnd(1.15, 1.3) })); }),   // a flick of water
    // a part came right: the tin rings a step higher for each part right so far, so a painting climbs as it fills
        chime: (n = 0) => { log('chime'); const k = mx('chime'); S.lastGain.chime = 0.33 * k; if (k > 0 && ensure()) play('ding', { gain: 0.33 * k, rate: STEP[Math.min(STEP.length - 1, n)] }); },
    // the painting done: three rising rings when it reaches the line, one low ring when it does not
        done: (pass = true) => { log('done', { pass }); const k = mx('chime'); if (!(k > 0) || !ensure()) return; if (pass) [0, 2, 4].forEach((j, i) => later(i * 170, () => play('kalimba', { gain: 0.2 * k, rate: STEP[j] }))); else play('knock', { gain: 0.25 * k }); },
  };

  function applyGain() { if (S.master) S.master.gain.setTargetAtTime(S.muted ? 0 : S.volume, now(), 0.02); }
  return {
    ui, ensure,
    get volume() { return S.volume; }, set volume(v) { S.volume = Math.min(1, Math.max(0, +v || 0)); write('wc.vol', S.volume); applyGain(); },
    get muted() { return S.muted; }, set muted(m) { S.muted = !!m; write('wc.mute', S.muted ? '1' : '0'); applyGain(); },
    get played() { return S.played; },
    get lastGain() { return S.lastGain; },
    // per-sound levels: get/set one, reset all, preview one (plays it at its level)
    mix: {
      keys: MIX_KEYS,
      get: k => mx(k),
      set: (k, v) => { if (!MIX_KEYS.includes(k)) return; S.mix[k] = Math.min(1, Math.max(0, +v || 0)); write('wc.mix', JSON.stringify(S.mix)); },
      reset: () => { S.mix = {}; write('wc.mix', '{}'); },
      all: () => Object.fromEntries(MIX_KEYS.map(k => [k, mx(k)])),
    },
    preview: k => { if (!ensure()) return; PREVIEW[k]?.(); },
    get ready() { return !!S.ctx; },
    loaded: () => S.loading ?? Promise.resolve(),
    samples: () => Object.keys(S.buffers).filter(k => !k.startsWith('__')),
    dispose: () => { off?.(); for (const k of Object.keys(S.loops)) loopStop(k); },
  };
}
