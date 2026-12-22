# Torneio Pebolim

No ar em <https://torneio-pebolim.vercel.app>.

Aplicação para organizar campeonatos de pebolim. O organizador cria o torneio,
monta as equipes e gera as partidas. Os gols são registrados durante o jogo, e
o sistema calcula placar, classificação, artilharia e chave do mata-mata a
partir desses registros.

Frontend em React e TypeScript, hospedado na Vercel. O backend é o Supabase
(PostgreSQL, Auth, Realtime, Storage e uma Edge Function).

As regras do campeonato ficam no pacote `packages/domain`, com testes para:

- valor dos gols (normal, de goleiro e contra) e remoção de gol;
- cronômetro, pausas, gol de ouro e término por meta de gols;
- classificação e desempate;
- mata-mata, eliminação dupla e final em melhor de 2;
- artilharia, estatísticas, formação de equipes e rodízio de quem joga sozinho.

---

## Estrutura

```
torneio-pebolim/
├── apps/web/           Aplicação React + TypeScript + Vite + Styled Components
├── packages/domain/    Regras do campeonato, sem React nem Supabase
├── supabase/           Migrations, políticas de acesso e Edge Function
└── project/            Protótipo de referência visual
```

## Requisitos

- Node.js 20.19 ou mais novo na linha 20, ou 22.12 em diante (o CI usa o 24)

## Instalação

```bash
npm install
```

## Desenvolvimento

Preencha as variáveis de ambiente (abaixo) antes de subir a aplicação.

```bash
npm run dev          # sobe a aplicação web
npm run verify       # typecheck + lint + testes em todos os workspaces
npm run build        # build de produção
```

## Variáveis de ambiente

Copie `.env.example` para `apps/web/.env.local` e preencha com os dados do seu
projeto Supabase. Sem elas a aplicação para ao abrir, com uma mensagem de
configuração ausente. Nenhum arquivo `.env` é versionado, e a *service role key* nunca deve
receber o prefixo `VITE_`.

## Regras do campeonato

As regras oficiais são versionadas em
[`packages/domain/src/rules.ts`](packages/domain/src/rules.ts) (`RULES_VERSION`).
A página de regras e o aceite no cadastro renderizam a partir dessa mesma
fonte, de modo que o texto exibido e o comportamento do sistema nunca divergem.

Resumo do que o domínio garante:

| Regra | Valor |
| --- | --- |
| Duração da partida | 180 segundos, ou uma meta de gols se o organizador escolher |
| Gol normal | 1 |
| Gol de goleiro | 2 |
| Gol contra | 1 (credita o adversário; nunca vale 2) |
| Vitória / empate / derrota | 3 / 1 / 0 pontos |
| Empate no mata-mata | Gol de ouro, cronômetro progressivo, sem limite |
| Desempate na tabela | Pontos, saldo de gols, confronto direto |
| Fim da fase de grupos | Automático: a última partida encerrada fecha a fase e monta a chave |
| Corte para o mata-mata | As N melhores, N = maior potência de 2 ≤ número de equipes |
| Semeadura da chave | 1º × último, 2º × penúltimo |
| Disputa de 3º lugar | Entre os perdedores da semifinal, quando ela existe |
| Grande final | Melhor de 2 jogos; 1×1 leva a um terceiro jogo |
| Pódio | Ouro, prata e bronze na equipe e no perfil de cada jogador, cada posição premiada assim que é decidida |
| Artilheiro | Troféu próprio, concedido só no encerramento do torneio; empate premia todos |

## Documentação

| Documento | Conteúdo |
| --- | --- |
| [`docs/FRONTEND.md`](docs/FRONTEND.md) | Design system, navegação, rotas, camada de dados, realtime e testes da web |
| [`docs/PERMISSOES.md`](docs/PERMISSOES.md) | Quem pode o quê, onde cada permissão é validada e as regras de inscrição e de aceite |
| `supabase/migrations/` | Modelo de dados, RLS e funções. Cada arquivo documenta a própria decisão |

Ainda não escritos: `ARCHITECTURE.md`, `DATABASE.md`, `SECURITY.md`,
`CONTRIBUTING.md`, `CHANGELOG.md`, `IMPLEMENTATION_STATUS.md`.

## Estado da implementação

| Área | Situação |
| --- | --- |
| Domínio das regras | coberto por `npm run verify` (a contagem é apresentada pelo Vitest) |
| Schema, RLS, funções e auditoria | no ar |
| Auth, perfis e Storage de avatares | no ar |
| Realtime da partida | no ar |
| Frontend: navegação, Home, torneios, times, partidas, perfis, admin | no ar |
| Autoinscrição em torneio | no ar |
| Aceite obrigatório das regras por sessão | no ar |

## Verificação local de segurança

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

Última verificação em **21/12/2026**: `npm run verify` passou (154 testes de
domínio e 30 web), `npm run build` passou e os testes da Edge Function passaram
(9). O `npm audit` aponta vulnerabilidades altas no `zod` 3 e no `jsdom` (usado
só nos testes). As duas correções exigem subir de versão principal. `npm run
test:db` não foi executado nesta data. A última execução registrada é de
08/10/2026, com 43 testes aprovados no CI.

---

## Autoria

**Victor Hugo**, [@eovitu](https://github.com/eovitu)

Repositório: <https://github.com/eovitu/torneio-pebolim>

Copyright © Victor Hugo (eovitu)
