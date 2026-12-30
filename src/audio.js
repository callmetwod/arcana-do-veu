// Efeitos sonoros sintetizados com WebAudio, sem arquivos de som.
let context;
let muted = () => false;
let master;
let level = () => 1;

// Todos os efeitos passam por aqui: um reforço, com um limite para não estourar.
function output() {
  if (!master) {
    master = context.createGain();
    master.gain.value = 2.4;
    const limit = context.createDynamicsCompressor();
    limit.threshold.value = -8;
    limit.ratio.value = 8;
    master.connect(limit).connect(context.destination);
  }
  master.gain.value = 2.4 * level();
  return master;
}

export function initAudio(isMuted, volume = () => 1) {
  level = volume;
  let held = false;
  let off = false;
  muted = () => held || off || isMuted();
  // Portal com o som desligado: fica mudo sem pausar.
  addEventListener('arcana:mute', (e) => (off = e.detail));
  // Anúncio de portal ou janela sem foco: silêncio até voltar.
  addEventListener('arcana:hold', (e) => {
    held = e.detail;
    if (held) context?.suspend();
    else context?.resume();
  });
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
  oscillator.connect(gain).connect(output());
  oscillator.start(now);
  oscillator.stop(now + duration);
}

// Estalo de ruído: o corpo de uma batida. `tone` corta os agudos (menor = mais abafado).
let grain;
export function noise(duration = 0.08, volume = 0.05, tone = 1500) {
  if (muted() || !context) return;
  if (!grain) {
    grain = context.createBuffer(1, context.sampleRate / 2, context.sampleRate);
    const data = grain.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  const now = context.currentTime;
  source.buffer = grain;
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(tone, now);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  source.connect(filter).connect(gain).connect(output());
  source.start(now, Math.random() * 0.1);
  source.stop(now + duration);
}

export const chord = (notes, duration = 0.25) =>
  notes.forEach((freq, i) => setTimeout(() => beep(freq, duration, 'triangle', 0.06), i * 70));
