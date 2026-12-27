# Roadmap

## Feito

- Nova interface: menu, partida e arcanos com ilustrações do tarô
- Trilha sonora para menu, partida e chefes
- Grimório com todos os combos, e aviso de combo em cada carta
- Tutorial da primeira partida
- Um ataque próprio para cada personagem
- Ranking geral com quadros por Noite e do modo infinito
- Modo leve para celulares modestos
- Balanceamento: até 6 arcanos por partida e modo infinito que aperta até vencer qualquer build
- Modo deitado em 16:9 no PC e no celular
- Tela de Novidades e barra de versão nos testes
- Os 22 arcanos maiores, com 16 combos
- 3 mapas com 3 fases, inimigos próprios e 9 chefes

## Agora: mecânicas

- [ ] Arcanos menores (o tarô tem 78 cartas), mantendo o limite por partida
- [ ] Afinar os 3 mapas e os chefes com o retorno de quem jogar

## Em seguida

- [ ] Mais personagens, entre elas a da oração, com um ataque de poder da fé
- [ ] Desafio diário
- [ ] Conquistas

## Depois: acabamento

- [ ] Identidade visual própria: o visual está simples. Variações em `lab/animacoes.html`
      (peças com mola, roda girando, morte em cubinhos, contorno, luz da noite), a escolher,
      sem deixar o jogo pesado
- [ ] Mascotes (gato, coruja, cobra): decidir como entram. Ideias: só enfeite, como as skins,
      ou um pequeno bônus cada (o gato busca itens, a coruja avisa perigo, a cobra envenena)
- [ ] Impacto: tremor de tela, partículas nos golpes e vibração
- [ ] Efeitos sonoros melhores
- [ ] Skins para as personagens
- [ ] Mais banhos
- [ ] Instalar como aplicativo (PWA) e jogar sem internet
- [ ] Dividir `game.js` entre partida e telas

O David achou a teste um pouco fácil (27/12). Medir a taxa de vitória com mais jogadores e
partidas antes de apertar.

## Ideias em aberto

- **Monetização:** skins a R$ 1, 2 ou 3, como forma de ganhar com o jogo; personagens pagas,
  talvez (a decidir). Antes disso é preciso um servidor que confirme o pagamento e guarde as
  compras, porque o progresso salvo no aparelho pode ser editado.

## Regras de equilíbrio

- O ataque de uma personagem não pode ser copiado por arcano.
- Build é escolha: poucas vagas, para não dar para ter tudo.
- Nenhuma build pode ser imortal.
