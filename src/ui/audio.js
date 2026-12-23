// Procedural sound with WebAudio, no files. The context starts with the first key press or touch, as browsers demand.
const VOICES = {                                         // [wave, from Hz, to Hz, seconds, gain, minimum gap in s]
  hit: ['triangle', 520, 260, 0.05, 0.05, 0.05], crit: ['square', 780, 390, 0.08, 0.05, 0.06], kill: ['triangle', 260, 90, 0.12, 0.09, 0.05], playerHit: ['sawtooth', 150, 60, 0.18, 0.16, 0.12],
  gem: ['sine', 900, 1300, 0.07, 0.05, 0.04], heal: ['sine', 440, 880, 0.3, 0.12, 0], dash: ['triangle', 300, 900, 0.14, 0.09, 0], click: ['sine', 620, 700, 0.05, 0.08, 0.03], boss: ['sawtooth', 70, 45, 0.9, 0.16, 0],
  warn: ['square', 220, 220.1, 0.12, 0.05, 0.1], freeze: ['sine', 1400, 500, 0.5, 0.1, 0],
};
const TUNES = { level: [523, 784], orb: [587, 740, 880], tier: [392, 523, 659, 784], gear: [440, 554, 659], chest: [330, 440, 554, 740], over: [330, 262, 196], victory: [523, 659, 784, 1047, 1319] };

export function createAudio(bus) {
  let ctx = null, master = null, volume = 0.6, muted = false, lastLevel = 0;
  const lastAt = {}, heard = { hit: false, crit: false, kill: false }, gain = () => (muted ? 0 : volume);
  function unlock() {
    const Ctx = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctx) return;
    try {
      if (!ctx) { ctx = new Ctx(); master = ctx.createGain(); master.gain.value = gain(); master.connect(ctx.destination); }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    } catch { ctx = master = null; }                     // no sound device: the game goes on silently
  }
  function tone(wave, from, to, seconds, peak, delay = 0) {
    const t = ctx.currentTime + delay, osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = wave; osc.frequency.setValueAtTime(from, t); osc.frequency.exponentialRampToValueAtTime(to, t + seconds);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    osc.connect(g).connect(master); osc.start(t); osc.stop(t + seconds + 0.02);
  }
  const on = () => ctx !== null && ctx.state === 'running' && gain() > 0;
  function play(name) {
    if (!on()) return;
    const v = VOICES[name];
    if (ctx.currentTime - (lastAt[name] ?? -9) < v[5]) return;
    lastAt[name] = ctx.currentTime;
    tone(v[0], v[1] * (0.96 + Math.random() * 0.08), v[2], v[3], v[4]);
  }
  function tune(name, gap = 0.09, peak = 0.09) { if (on()) TUNES[name].forEach((f, i) => tone('triangle', f, f, 0.28, peak, i * gap)); }

  const hush = () => { if (ctx) (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {}); };
  addEventListener('pointerdown', unlock, true); addEventListener('keydown', unlock, true); document.addEventListener('visibilitychange', hush);
  /** For voices that come many times per frame: one try per frame, as reading the clock of the context creates garbage. */
  function once(name) { if (heard[name]) return; heard[name] = true; play(name); }
  const off = [
    bus.on('hit', (e) => once(e.crit ? 'crit' : 'hit')), bus.on('kill', () => once('kill')), bus.on('playerHit', () => play('playerHit')), bus.on('dash', () => play('dash')), bus.on('freeze', () => play('freeze')),
    bus.on('levelUp', () => { if (on() && ctx.currentTime - lastLevel > 0.6) { lastLevel = ctx.currentTime; tune('level', 0.06, 0.05); } }),
    bus.on('pickup', (e) => { if (e.kind === 'xp') play('gem'); else if (e.kind === 'heal') play('heal'); else if (e.kind === 'gear') tune('gear'); else if (e.kind !== 'chest') tune('orb', 0.06); }),
    bus.on('choiceOpen', (e) => tune(e.source === 'chest' ? 'chest' : 'tier')), bus.on('bossSpawn', () => play('boss')), bus.on('bossDead', () => tune('victory', 0.07)), bus.on('telegraph', () => play('warn')),
    bus.on('gameOver', () => tune('over', 0.18, 0.12)), bus.on('victory', () => tune('victory', 0.13, 0.12)),
    bus.on('options', (o) => { volume = o.volume; muted = o.muted; if (master) master.gain.setTargetAtTime(gain(), ctx.currentTime, 0.02); }),
  ];
  return {
    /** Called every frame. */
    sync() { heard.hit = heard.crit = heard.kill = false; },
    click: () => play('click'),
    state: () => ({ context: ctx?.state ?? 'none', gain: master?.gain.value ?? 0 }),
    dispose() {
      off.forEach((f) => f());
      removeEventListener('pointerdown', unlock, true); removeEventListener('keydown', unlock, true); document.removeEventListener('visibilitychange', hush);
      ctx?.close().catch(() => {}); ctx = null;
    },
  };
}
