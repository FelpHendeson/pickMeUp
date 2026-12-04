# Guia Canônico de Agentes

## Contexto

Ascensão dos Ecos é um RPG web single-player em Alpha 0.17.0, instalável como PWA.

Stack:

- Next.js + React + TypeScript;
- Zustand;
- localStorage como save principal;
- Prisma/PostgreSQL opcional; a API de cloud save está desativada até existir autenticação.

`master` é a referência canônica. A branch `migration/next-postgres` é histórica e não deve ser usada como base de novas features.

## Antes de alterar

1. Leia o arquivo atual e o fluxo relacionado.
2. Consulte `docs/estado-atual-e-roadmap.md` para saber onde o projeto parou.
3. Consulte o GDD/especificação para comportamento e intenção.
4. Classifique a mudança: UI, domínio, save, infraestrutura, balanceamento ou documentação.
5. Faça a menor mudança capaz de resolver o objetivo.

## Arquitetura obrigatória

- `src/game/`: regras puras de gameplay.
- `src/store/gameStore.ts`: ponte de mutações consumida pela UI.
- `app/components/`: apresentação React.
- `src/game/save/`: migration/validação de save.
- `localStorage`: precisa continuar funcionando sem banco.

Não mover regra de domínio para componente para ganhar velocidade momentânea.

## Save

Estado atual:

- `saveVersion: 1`;
- `schemaVersion: 12`.

Campo persistido novo exige avaliar:

- default;
- normalização;
- migration;
- regressão/importação.

Valores derivados devem preferir cálculo a persistência.

## UX/UI atual

Desde a 0.11 a interface é **mobile-first** e vive em `app/components/game/`:

- `GameApp.tsx`: shell (HUD, abas, bootstrap do save, narrativa);
- `nav.tsx`: rotas internas e pilha de navegação;
- a aba Guilda é o **hub**: sala 3D em tela cheia, sem tab bar; tocar num prédio abre o menu flutuante (`.bmenu`) com as ações dele; o dock inferior leva à Torre, Heróis, Altares e Mais. Novas ações de prédio entram em `roomContent()` do `BaseScreen`;
- `ui.tsx`: primitivos (`Crest`, `Bar`, `HpBar`, `Sheet`, `ScreenHead`, `Stars`...);
- `screens/`: uma tela por arquivo;
- `pwa.tsx`: instalação e registro do service worker.

Estilos ficam **só** em `app/styles/game.css`. Não crie outro design system nem CSS paralelo; estenda os tokens e classes existentes.

## Estado de produto relevante

Já existem: roster único, invocação sem duplicatas, onboarding 5+especial, readiness, Lobby Vivo, treino, proficiências, potencial, promoção 1★→5★ e Rota da Primeira Ascensão.

Não reimplemente esses sistemas sob outro nome.

Vice-Mestre, Forja e instalações ampliáveis existem desde a 0.12. Portal Diário (0.14), técnicas de treino, instrutor e Restaurante (0.15) existem. Câmara de Síntese, Gravação e promoções até 5★ existem desde a 0.16. Na 0.17 entraram: hub em tela cheia com menus flutuantes por prédio, Torre até o andar 100 (6 capítulos novos), missões de sobrevivência/escolta/altar, Alojamento (capacidade), trabalhos de apoio e o Poder de Interferência (nome da energia da conta).

## Validação

- TS/React: `npm run typecheck`.
- Domínio/save/balance: `npm test`.
- UI estrutural/Next: `npm run build`.
- Mudança grande: `npm run validate`.
- Prisma/PostgreSQL: `npm run validate:db` quando pertinente.

## Documentação

Hierarquia:

1. código/testes;
2. `GDD_Ascensao_dos_Ecos_Alpha_Atualizado.md`;
3. `docs/especificacao-funcional.md`;
4. `docs/estado-atual-e-roadmap.md`;
5. `docs/visao-lobby-vivo.md`.

`gdd_web_tower_gacha_mvp.md` é histórico.

Ao mudar gameplay, economia, save ou UI estrutural, sincronize GDD + especificação + estado/roadmap; atualize QA quando o fluxo testável mudar.

## Commits

- pequenos e por responsabilidade;
- documentação diretamente necessária para explicar a feature pode acompanhar a feature;
- limpeza documental ampla deve usar commit `docs:` separado;
- revise diff/status antes de finalizar.