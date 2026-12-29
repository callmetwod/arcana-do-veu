# Arcana do Véu

Roguelite místico em voxel, feito para jogar no celular ou no computador, em pé ou deitado (16:9). Você anda, as cartas
atacam sozinhas, e a sua build nasce das escolhas que faz.

**[Jogar agora](https://callmetwod.github.io/arcana-do-veu/)**

| Menu                   | Partida                      | Arcanos                      | Grimório                       |
| ---------------------- | ---------------------------- | ---------------------------- | ------------------------------ |
| ![Menu](docs/menu.jpg) | ![Partida](docs/partida.jpg) | ![Arcanos](docs/arcanos.jpg) | ![Grimório](docs/grimorio.jpg) |

## O que tem no jogo

Versão atual: **1.18**.

- 6 cartomantes, cada uma com seu ataque, e 5 orixás como proteção
- Os 22 arcanos maiores do tarô e os quatro Ases, ilustrados, com 24 combos
- Cada arcano segue o significado no tarô (o Enforcado congela, a Lua confunde)
- 7 mapas com 21 chefes inspirados em maldições e arcanos, mais o modo infinito
- 5 ervas que viram banhos, com 4 misturas especiais, e 5 cristais
- Desafio do dia com ranking próprio e 23 metas com prêmio em moedas
- Mascotes, skins das personagens e melhorias no Altar
- Ranking por mapa e no modo infinito, com [servidor opcional](server/README.md) para o ranking geral
- Português, inglês e espanhol
- Telas próprias para celular e computador, modo leve para aparelhos modestos e modo aracnofobia
- Tutorial, Grimório, trilha sonora e progresso salvo no navegador, com código para outro aparelho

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
