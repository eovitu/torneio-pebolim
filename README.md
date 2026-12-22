# Torneio Pebolim

![Torneio de Pebolim](apps/web/public/compartilhamento-pebolim-v3.jpg)

<p align="center">
  <a href="https://torneio-pebolim.vercel.app"><img src="docs/readme/no-ar.svg" height="44" alt="Ver no ar"></a>
  <a href="https://www.eovitu.com.br"><img src="docs/readme/portfolio.svg" height="44" alt="Portfólio"></a>
  <a href="https://www.linkedin.com/in/eovitu"><img src="docs/readme/linkedin.svg" height="44" alt="LinkedIn"></a>
</p>

[![Verify](https://github.com/eovitu/torneio-pebolim/actions/workflows/verify.yml/badge.svg)](https://github.com/eovitu/torneio-pebolim/actions/workflows/verify.yml)

Aplicação para organizar campeonatos de pebolim. O organizador cria o torneio,
monta as equipes e gera as partidas. Os gols são registrados durante o jogo, e
o sistema calcula placar, classificação, artilharia e chave do mata-mata a
partir desses registros.

Frontend em React e TypeScript, hospedado na Vercel. O backend é o Supabase
(PostgreSQL, Auth, Realtime, Storage e uma Edge Function).

<p align="center">
  <img src="docs/readme/1.svg" width="270" alt="Placar, tabela e artilharia ao vivo">
  <img src="docs/readme/2.svg" width="270" alt="154 testes só para as regras do jogo">
  <img src="docs/readme/3.svg" width="270" alt="3 formatos: grupos, mata-mata e copa">
</p>

As regras do campeonato ficam no pacote `packages/domain`, com testes para:

- valor dos gols (normal, de goleiro e contra) e remoção de gol;
- cronômetro, pausas, gol de ouro e término por meta de gols;
- classificação e desempate;
- mata-mata, eliminação dupla e final em melhor de 2;
- artilharia, estatísticas, formação de equipes e rodízio de quem joga sozinho.

## Estrutura

```
torneio-pebolim/
├── apps/web/           Aplicação React + TypeScript + Vite + Styled Components
├── packages/domain/    Regras do campeonato, sem React nem Supabase
├── supabase/           Migrations, políticas de acesso e Edge Function
└── project/            Protótipo de referência visual
```

## Como executar

Use Node.js 20.19 ou mais novo na linha 20, ou 22.12 em diante (o CI usa o 24).
Preencha as variáveis de ambiente (abaixo) antes de subir a aplicação.

```bash
npm install
npm run dev          # sobe a aplicação web
npm run verify       # typecheck + lint + testes em todos os workspaces
npm run build        # build de produção
```

## Variáveis de ambiente

Copie `.env.example` para `apps/web/.env.local` e preencha com os dados do seu
projeto Supabase. Sem elas a aplicação para ao abrir, com uma mensagem de
configuração ausente. Nenhum arquivo `.env` é versionado, e a *service role key* nunca deve
receber o prefixo `VITE_`.

<details>
<summary><b>Regras completas: fases, gols, desempate e sorteio</b></summary>

As regras oficiais são versionadas em
[`packages/domain/src/rules.ts`](packages/domain/src/rules.ts) (`RULES_VERSION`).
A página pública `/rules` renderiza a mesma fonte usada pelo domínio.

O organizador pode configurar fases de três tipos:

| Fase | Regras e progressão |
| --- | --- |
| Grupos (`GROUP`) | Empate permitido; 3/1/0 pontos por vitória/empate/derrota. Ao encerrar a última partida, a fase fecha e cria automaticamente uma fase de mata-mata. |
| Mata-mata (`KNOCKOUT`) | Empate vai a gol de ouro, com cronômetro progressivo sem limite. A chave é montada pela classificação; avançam as melhores equipes em quantidade igual à maior potência de 2 possível (2, 4, 8, 16 ou 32). Havendo semifinal, os perdedores disputam o bronze. A final é uma série melhor de 2 jogos; empate de vitórias leva a um terceiro jogo. |
| Copa (`DOUBLE_ELIMINATION`) | Cada equipe sai após duas derrotas. Quem perde na chave dos vencedores continua na chave dos perdedores. Se o campeão dos perdedores vencer a primeira final, uma segunda final decide o título. O administrador define a ordem inicial da chave. |

Outras regras implementadas:

- Partidas duram 180 segundos por padrão; o organizador pode escolher uma meta de gols antes do início.
- Gol normal vale 1, gol de goleiro vale 2 e gol contra vale 1 para o adversário. Gol contra desconta 1 da artilharia líquida do autor e não reduz o placar do próprio time.
- A classificação desempata por pontos, saldo e confronto direto. Empates restantes compartilham a posição.
- O sorteio exige pelo menos 2 inscritos. Forma duplas só quando há participantes suficientes para pelo menos duas duplas; com 2 ou 3 inscritos, todos jogam sozinhos. A partir daí, cada dupla tem até 2 pessoas, e uma equipe solo pode sobrar quando o total é ímpar. O rodízio após partidas encerradas evita que ela fique sozinha sempre.
- Qualquer conta pode se inscrever diretamente enquanto o torneio está em configuração. A inscrição sai antes do sorteio; depois, a pessoa não pode sair da equipe sorteada.
- Ouro e prata são definidos pela final. Bronze é concedido quando a disputa de terceiro lugar termina. O artilheiro recebe troféu só quando o torneio é encerrado; empates premiam todos.
- Operações de partida e alterações administrativas são autorizadas no banco por RLS e RPCs.

</details>

## Documentação

| Documento | Conteúdo |
| --- | --- |
| [`docs/FRONTEND.md`](docs/FRONTEND.md) | Design system, navegação, rotas, camada de dados, realtime e testes da web |
| [`docs/PERMISSOES.md`](docs/PERMISSOES.md) | Quem pode o quê, onde cada permissão é validada e as regras de inscrição e de aceite |
| `supabase/migrations/` | Modelo de dados, RLS e funções. Cada arquivo documenta a própria decisão |

<details>
<summary><b>Testes do banco e da Edge Function</b></summary>

Os comandos abaixo precisam do Docker em execução.

O projeto local do Supabase usa `project_id` e portas próprios, sem seed. Para
subir uma stack isolada, aplicar todas as migrations desde zero e executar a
suíte pgTAP:

```bash
npx --yes supabase@2.120.0 start
npx --yes supabase@2.120.0 db reset --local --no-seed
npm run test:db
npx --yes supabase@2.120.0 stop --no-backup
```

`npm run test:edge` executa os testes da Edge Function com Deno 2.9.6 pinado.
`npm run verify`, `npm run build` e `npm audit` cobrem os workspaces, o build
de produção e as dependências npm. A suíte SQL usa usuários fictícios em uma
transação revertida; ela cobre políticas representativas, não promete cobertura
total de RLS nem valida permissões instaladas em produção.

O CI roda tudo isso em cada pull request para a `develop`, incluindo os 50 testes do banco. O
`npm audit` ainda aponta o `zod` 3. A correção exige subir para o `zod` 4.

</details>

## Autor

Victor Hugo Araujo: [LinkedIn](https://www.linkedin.com/in/eovitu) · [Portfólio](https://eovitu.com.br)
