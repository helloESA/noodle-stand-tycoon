// Noodle Stand Tycoon — tiny sound effects.
// One clear job: short WebAudio bleeps (coin, click, error). No audio
// files, no network: every sound is synthesized in code.

export function createAudio() {
  let ctx = null;
  function ensure() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  return {
    /** Play a short sine blip at `freq` Hz for `seconds`. */
    blip(freq, seconds) {
      const ac = ensure();
      if (!ac) return;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.12, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + seconds);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + seconds);
    },
    /** Two-note coin chime when a customer pays. */
    coin() {
      this.blip(880, 0.07);
      setTimeout(() => this.blip(1318, 0.1), 70);
    },
  };
}
