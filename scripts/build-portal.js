// Pacote para portais de jogos: um zip que roda sozinho, sem pedir nada de fora.
import { execFileSync } from 'node:child_process';
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';

// `node scripts/build-portal.js <portal>` gera o pacote com o SDK daquele portal.
// Em todos os pacotes de portal o jogo abre em inglês; o seletor de idioma continua.
const PORTAL = process.argv[2] ?? '';
// Tags que precisam existir antes dos outros scripts da página.
const HEAD = {
  crazygames: '<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>',
  gamepix:
    "<script>window.GamePixConfig = { lifecycle: 'manual' };</script>\n    " +
    '<script src="https://integration.gamepix.com/sdk/v3/gamepix.sdk.js"></script>',
};
if (!['', 'y8', 'crazygames', 'gamepix', 'gamemonetize'].includes(PORTAL))
  throw new Error(`portal desconhecido: ${PORTAL}`);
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
swap(
  /<script type="importmap">/,
  "<script>window.ARCANA_API = ''; window.ARCANA_LANG = 'en';</script>\n    $&",
);
swap(/<html lang="pt-BR">/, '<html lang="en">');
swap(/<title>Arcana do Véu<\/title>/, '<title>Arcana of the Veil</title>');
if (HEAD[PORTAL]) swap(/<meta charset="utf-8" \/>/, `$&\n    ${HEAD[PORTAL]}`);
if (PORTAL) {
  const files = PORTAL === 'y8' ? [PORTAL] : ['common', PORTAL];
  for (const file of files) await cp(`portal/${file}.js`, `${OUT}/${file}.js`);
  swap(
    /<script type="module" src="src\/game.js"><\/script>/,
    `${files.map((file) => `<script src="${file}.js"></script>\n    `).join('')}$&`,
  );
}
await writeFile(`${OUT}/index.html`, html);

// O GameMonetize recusou o pacote apontando uma carta em .webp: para ele, as cartas vão em JPG.
if (PORTAL === 'gamemonetize') {
  const dir = `${OUT}/assets/arcanos`;
  for (const file of await readdir(dir)) {
    execFileSync('convert', [
      `${dir}/${file}`,
      '-quality',
      '90',
      `${dir}/${file.replace('.webp', '.jpg')}`,
    ]);
    await rm(`${dir}/${file}`);
  }
  const art = `${OUT}/src/grimoire.js`;
  const code = await readFile(art, 'utf8');
  if (!code.includes('.webp')) throw new Error('grimoire.js mudou: não achei as cartas em .webp');
  await writeFile(art, code.replace('.webp', '.jpg'));
}

await rm(`arcana-${NAME}.zip`, { force: true });
// Sem pastas soltas nem atributos do sistema: alguns portais recusam o zip por isso.
execFileSync('zip', ['-qrXD', `../arcana-${NAME}.zip`, '.'], { cwd: OUT });
console.log(`arcana-${NAME}.zip pronto`);
