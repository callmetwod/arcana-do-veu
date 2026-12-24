// Efeitos sonoros sintetizados com WebAudio, sem arquivos de som.
let context;
let muted = () => false;

export function initAudio(isMuted) {
  muted = isMuted;
  addEventListener('pointerdown', () => {
    try {
      context ||= new (window.AudioContext || window.webkitAudioContext)();
      context.resume();
    } catch {
      // Sem áudio neste navegador: o jogo segue normalmente.
    }
  });
}

export function beep(freq, duration = 0.08, type = 'square', volume = 0.04, slide = 0) {
  if (muted() || !context) return;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const now = context.currentTime;
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(freq, now);
  if (slide)
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), now + duration);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(now);
  oscillator.stop(now + duration);
}

export const chord = (notes, duration = 0.25) =>
  notes.forEach((freq, i) => setTimeout(() => beep(freq, duration, 'triangle', 0.06), i * 70));
