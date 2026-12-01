// Offline Web Audio synthesizer for chopping, mining, foraging, combat, crafting, and campfire ambience.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) {
      try {
        ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, endFreq, duration, type = 'triangle', gainVal = 0.08) {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  return {
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    unlock: ensureContext,
    chop() {
      tone(190, 75, 0.09, 'sawtooth', 0.09);
    },
    mine() {
      tone(780, 320, 0.11, 'square', 0.06);
    },
    forage() {
      tone(420, 660, 0.08, 'sine', 0.07);
    },
    swing() {
      tone(310, 110, 0.08, 'triangle', 0.06);
    },
    hit() {
      tone(150, 55, 0.12, 'sawtooth', 0.11);
    },
    hurt() {
      tone(220, 70, 0.18, 'sawtooth', 0.12);
    },
    craft() {
      tone(440, 880, 0.14, 'triangle', 0.08);
      setTimeout(() => tone(660, 990, 0.12, 'sine', 0.07), 55);
    },
    build() {
      tone(240, 360, 0.11, 'triangle', 0.09);
    },
    eat() {
      tone(330, 520, 0.1, 'sine', 0.07);
    },
  };
}
