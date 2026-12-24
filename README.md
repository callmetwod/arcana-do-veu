# Arcana do Véu

Roguelite místico em voxel, feito para jogar no celular, na vertical. Você anda, as cartas
atacam sozinhas, e a sua build nasce das escolhas que faz.

**[Jogar agora](https://callmetwod.github.io/arcana-do-veu/)**

| Menu                   | Partida                      | Arcanos                      |
| ---------------------- | ---------------------------- | ---------------------------- |
| ![Menu](docs/menu.jpg) | ![Partida](docs/partida.jpg) | ![Arcanos](docs/arcanos.jpg) |

## O que tem no jogo

- 5 cartomantes (4 para desbloquear) e 5 entidades, escolhidas ou sorteadas
- 18 arcanos com 5 combos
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

| Caminho          | Responsabilidade                                    |
| ---------------- | --------------------------------------------------- |
| `src/data.js`    | Conteúdo: personagens, arcanos, ervas, cristais     |
| `src/rules.js`   | Regras puras (atributos, banhos, sorteio, prêmios)  |
| `src/save.js`    | Progresso, validação e código de save               |
| `src/game.js`    | Partida, combate e telas                            |
| `src/models.js`  | Modelos voxel gerados por código                    |
| `src/world.js`   | Cena 3D e cenário                                   |
| `src/effects.js` | Partículas e números de dano                        |
| `tests/`         | Testes unitários (Node) e de navegador (Playwright) |

Feito com JavaScript puro, [Three.js](https://threejs.org) e WebAudio, sem etapa de
compilação. Desenvolvido com ajuda de IA (Claude).

## Próximos passos

- Separar partida e telas, que ainda dividem `game.js`
- Equilibrar a dificuldade com pessoas jogando
- Trilha sonora e mais regiões
