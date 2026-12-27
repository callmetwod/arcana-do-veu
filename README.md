# Arcana do Véu

Roguelite místico em voxel, feito para jogar no celular ou no computador, em pé ou deitado (16:9). Você anda, as cartas
atacam sozinhas, e a sua build nasce das escolhas que faz.

**[Jogar agora](https://callmetwod.github.io/arcana-do-veu/)**

| Menu                   | Partida                      | Arcanos                      | Grimório                       |
| ---------------------- | ---------------------------- | ---------------------------- | ------------------------------ |
| ![Menu](docs/menu.jpg) | ![Partida](docs/partida.jpg) | ![Arcanos](docs/arcanos.jpg) | ![Grimório](docs/grimorio.jpg) |

## O que tem no jogo

- 5 cartomantes (4 para desbloquear) e 5 orixás (3 para desbloquear), escolhidos ou sorteados
- 5 ataques automáticos, um por personagem
- Os 22 arcanos maiores do tarô, ilustrados, com 16 combos (até 9 por partida)
- Tutorial que pausa para explicar e Grimório com tudo o que combina
- 3 mapas de 3 fases, com 9 chefes inspirados em maldições e arcanos invertidos; cada mapa abre ao vencer o anterior, e o modo infinito depois dos três
- Ranking por mapa e no modo infinito, com [servidor opcional](server/README.md) para o ranking geral
- Cada arcano segue o significado no tarô (o Enforcado congela, a Lua confunde)
- Modo leve automático para celulares modestos, também nos Ajustes
- Trilha sonora para menu, partida e chefes
- 5 ervas que viram banhos, com 4 misturas especiais
- 5 cristais, 2 chefes, melhorias permanentes e 5 níveis de dificuldade
- Progresso salvo no navegador, com código para levar a outro aparelho

## Como jogar

Arraste o dedo em qualquer lugar (ou use WASD / setas) para andar. Os botões aparecem quando
dá para preparar um banho ou ajudar uma alma.

## Rodando localmente

Precisa de Node.js 22 ou mais novo.

```bash
npm ci
npm start                          # http://localhost:4173
npx playwright install chromium    # só na primeira vez
npm run check                      # formatação, lint e todos os testes
```

## Estrutura

| Caminho                          | Responsabilidade                                                      |
| -------------------------------- | --------------------------------------------------------------------- |
| `src/data.js`                    | Conteúdo: personagens, arcanos, ervas, cristais                       |
| `src/rules.js`                   | Regras puras (atributos, banhos, sorteio, prêmios)                    |
| `src/save.js`                    | Progresso, validação e código de save                                 |
| `src/game.js`                    | Partida, combate e telas                                              |
| `src/grimoire.js`                | Textos do Grimório e dicas de combo                                   |
| `src/tutorial.js`                | Passos do tutorial                                                    |
| `src/history.js`                 | Resumo das partidas, para o balanceamento                             |
| `src/ranking.js`                 | Ranking por mapa e do modo infinito                                   |
| `src/maps.js`                    | Mapas, fases, chefes e ondas                                          |
| `src/destination.js`             | Tela de escolha do mapa e do Infinito                                 |
| `src/foes.js`                    | Comportamento dos inimigos e chefes                                   |
| `src/online.js`                  | Envio e leitura do ranking geral                                      |
| `src/places.js`                  | Altares, encruzilhadas e o pico final                                 |
| `src/puppet.js`                  | Personagem em peças, com passos e chapéu                              |
| `src/anim.js`                    | Jeito de andar dos espíritos                                          |
| `src/rigs.js`                    | Os nove chefes em peças, cada um com micro animações e cara de ataque |
| `src/shots.js` / `src/ground.js` | Projéteis e estragos no chão de cada chefe                            |
| `src/intros.js` / `src/bugs.js`  | Chegada de cada chefe; aranhas e moscas                               |
| `src/arena.js`                   | Arena de testes: chefe, horda, cartomante e cartas                    |
| `src/looks.js`                   | Contorno e brilhos da noite                                           |
| `server/worker.js`               | Servidor do ranking (Cloudflare Worker)                               |
| `src/music.js`                   | Trilha sonora                                                         |
| `scripts/balance.js`             | Mede a dificuldade jogando partidas sozinho                           |
| `src/models.js`                  | Modelos voxel gerados por código                                      |
| `src/world.js`                   | Cena 3D e cenário                                                     |
| `src/effects.js`                 | Partículas e números de dano                                          |
| `tests/`                         | Testes unitários (Node) e de navegador (Playwright)                   |

Feito com JavaScript puro, [Three.js](https://threejs.org) e WebAudio, sem etapa de
compilação. Desenvolvido com ajuda de IA (Claude).

## Fluxo de trabalho

A `main` é o que está publicado. Mudanças entram numa branch, passam pelos testes no
pull request e só vão para a `main` depois de jogadas e aprovadas.

## Próximos passos

Veja o [ROADMAP](ROADMAP.md). Música e ilustrações estão creditadas em [CREDITS](CREDITS.md).
