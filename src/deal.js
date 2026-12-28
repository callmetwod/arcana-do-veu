// A tiragem das cartas do desafio: embaralha, distribui e vira. Só na primeira visita do dia.
import { chord } from './audio.js';

const still = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// faces: [{ label, name, img, hero }]
export function deal(faces) {
  if (still()) return;
  const box = document.createElement('div');
  box.className = 'deal';
  box.innerHTML = `<p>O Véu embaralha o desafio de hoje</p>
    <ul>${faces
      .map(
        (f, i) =>
          `<li style="--i:${i}"><div class="flip"><span class="back"></span><span class="face${f.hero ? ' hero' : ''}"><small>${f.label}</small><img src="${f.img}" alt=""><b>${f.name}</b></span></div></li>`,
      )
      .join('')}</ul>
    <button>Pular</button>`;
  document.body.append(box);
  const button = box.querySelector('button');
  const timers = faces.map((_, i) => setTimeout(() => chord([330 + i * 55], 0.18), 1350 + i * 450));
  let done = false;
  const finish = () => {
    done = true;
    box.classList.add('done');
    button.textContent = 'Continuar';
  };
  timers.push(setTimeout(finish, 1900 + faces.length * 450));
  box.addEventListener('click', () => {
    timers.forEach(clearTimeout);
    if (done) box.remove();
    else finish();
  });
}
