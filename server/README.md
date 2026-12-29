# Ranking geral

Um Cloudflare Worker guarda os 10 melhores de cada Noite e do modo infinito.
O plano gratuito basta.

Ele também guarda o resumo das últimas 500 partidas em `/runs` (nome de jogo,
build, tempo, curva de nível e onde terminou), para equilibrar o jogo. As
partidas do endereço de teste entram marcadas como teste.

O desafio do dia tem ranking próprio em `/daily`, guardado por 7 dias.

## Publicar

1. No painel da Cloudflare: **Workers & Pages → Create application → Import a repository**.
2. Escolha este repositório. Nome do projeto: `arcana-ranking`. Root directory: `server`.
3. **Save and Deploy** e copie o endereço `https://arcana-ranking.<conta>.workers.dev`.
4. Coloque o endereço na constante `API` de `src/online.js`.

## Limites

As validações barram resultados impossíveis e envios em série, mas um jogo que
roda no navegador não consegue provar a pontuação. Os nomes são públicos.
