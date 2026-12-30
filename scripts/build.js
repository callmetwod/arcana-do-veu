// Copia só o que o jogo precisa para dist/, que é o que vai ao ar.
import { cp, mkdir, rm } from 'node:fs/promises';

await rm('dist', { recursive: true, force: true });
await mkdir('dist');
for (const path of ['index.html', 'privacidade.html', 'style.css', 'src', 'assets']) {
  await cp(path, `dist/${path}`, { recursive: true });
}
