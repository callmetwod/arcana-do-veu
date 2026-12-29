// Pacote para portais de jogos: um zip que roda sozinho, sem pedir nada de fora.
import { execFileSync } from 'node:child_process';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';

// `node scripts/build-portal.js y8` gera o pacote com o SDK do Y8.
const PORTAL = process.argv[2] ?? '';
if (!['', 'y8'].includes(PORTAL)) throw new Error(`portal desconhecido: ${PORTAL}`);
const NAME = PORTAL || 'portal';
const OUT = `dist-${NAME}`;
await rm(OUT, { recursive: true, force: true });
await mkdir(`${OUT}/vendor`, { recursive: true });
for (const path of ['index.html', 'style.css', 'src', 'assets', 'CREDITS.md']) {
  await cp(path, `${OUT}/${path}`, { recursive: true });
}
await cp('node_modules/three/build/three.module.js', `${OUT}/vendor/three.module.js`);

let html = await readFile(`${OUT}/index.html`, 'utf8');
const swap = (from, to) => {
  if (!from.test(html)) throw new Error(`index.html mudou: não achei ${from}`);
  html = html.replace(from, to);
};
swap(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@[^"]+/, './vendor/three.module.js');
// Portais não aceitam servidor de fora: o ranking fica só no aparelho.
swap(/<script type="importmap">/, "<script>window.ARCANA_API = '';</script>\n    $&");
if (PORTAL) {
  await cp(`portal/${PORTAL}.js`, `${OUT}/${PORTAL}.js`);
  swap(
    /<script type="module" src="src\/game.js"><\/script>/,
    `<script src="${PORTAL}.js"></script>\n    $&`,
  );
}
await writeFile(`${OUT}/index.html`, html);

await rm(`arcana-${NAME}.zip`, { force: true });
execFileSync('zip', ['-qr', `../arcana-${NAME}.zip`, '.'], { cwd: OUT });
console.log(`arcana-${NAME}.zip pronto`);
