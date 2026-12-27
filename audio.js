window.APEX_AUDIO = (function () {
  let ctx = null;
  let enabled = true;
  let engineOsc1 = null;
  let engineOsc2 = null;
  let engineGain = null;
  let turboOsc = null;
  let turboGain = null;
  let screechNoise = null;
  let screechFilter = null;
  let screechGain = null;
  let initialized = false;

  function init() {
    if (initialized) {
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();

      engineOsc1 = ctx.createOscillator();
      engineOsc2 = ctx.createOscillator();
      engineOsc1.type = 'sawtooth';
      engineOsc2.type = 'triangle';
      const engFilter = ctx.createBiquadFilter();
      engFilter.type = 'lowpass';
      engFilter.frequency.value = 620;

      engineGain = ctx.createGain();
      engineGain.gain.value = 0.0;
      engineOsc1.connect(engFilter);
      engineOsc2.connect(engFilter);
      engFilter.connect(engineGain);
      engineGain.connect(ctx.destination);
      engineOsc1.start();
      engineOsc2.start();

      // Turbo whine
      turboOsc = ctx.createOscillator();
      turboOsc.type = 'sine';
      turboGain = ctx.createGain();
      turboGain.gain.value = 0.0;
      turboOsc.connect(turboGain);
      turboGain.connect(ctx.destination);
      turboOsc.start();

      // Tire screech white noise
      const bufSize = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
      screechNoise = ctx.createBufferSource();
      screechNoise.buffer = buf;
      screechNoise.loop = true;
      screechFilter = ctx.createBiquadFilter();
      screechFilter.type = 'bandpass';
      screechFilter.frequency.value = 1350;
      screechFilter.Q.value = 6.5;
      screechGain = ctx.createGain();
      screechGain.gain.value = 0.0;
      screechNoise.connect(screechFilter);
      screechFilter.connect(screechGain);
      screechGain.connect(ctx.destination);
      screechNoise.start();

      initialized = true;
    } catch (e) {
      initialized = false;
    }
  }

  function updateEngine(rpmNorm, isDrifting, isNos, active) {
    if (!initialized || !ctx) return;
    if (!enabled || !active) {
      engineGain.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
      turboGain.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
      screechGain.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
      return;
    }
    const baseFreq = 58 + rpmNorm * 195 + (isNos ? 48 : 0);
    engineOsc1.frequency.setTargetAtTime(baseFreq, ctx.currentTime, 0.04);
    engineOsc2.frequency.setTargetAtTime(baseFreq * 1.98, ctx.currentTime, 0.04);
    engineGain.gain.setTargetAtTime(0.055 + rpmNorm * 0.055, ctx.currentTime, 0.05);

    const turboFreq = 900 + rpmNorm * 1400 + (isNos ? 600 : 0);
    turboOsc.frequency.setTargetAtTime(turboFreq, ctx.currentTime, 0.06);
    turboGain.gain.setTargetAtTime((rpmNorm > 0.45 ? (rpmNorm - 0.45) * 0.025 : 0) + (isNos ? 0.02 : 0), ctx.currentTime, 0.06);

    screechGain.gain.setTargetAtTime(isDrifting ? 0.045 : 0, ctx.currentTime, 0.05);
  }

  function playTone(freq, dur, type, vol) {
    if (!enabled || !initialized || !ctx) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    g.gain.value = vol || 0.08;
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start();
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.stop(ctx.currentTime + dur + 0.02);
  }

  function setEnabled(v) {
    enabled = !!v;
    if (!enabled && initialized) updateEngine(0, false, false, false);
  }

  return {
    init,
    updateEngine,
    setEnabled,
    click: () => playTone(620, 0.05, 'triangle', 0.05),
    cash: () => { playTone(880, 0.09, 'sine', 0.07); setTimeout(() => playTone(1180, 0.14, 'sine', 0.07), 70); },
    beep: (hi) => playTone(hi ? 980 : 520, hi ? 0.25 : 0.14, 'triangle', 0.09)
  };
})();
