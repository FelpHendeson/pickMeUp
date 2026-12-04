# Especificação Funcional — Ascensão dos Ecos

**Versão:** 0.10.0  
**Sincronização:** 25/08/2026
**Baseline de origem:** `master@4cd38eb`

## 1. Objetivo

Este documento descreve o comportamento funcional da Alpha atual. Ideias futuras ficam em `visao-lobby-vivo.md` e não devem ser tratadas como implementadas.

## 2. Arquitetura funcional

### UI

- `app/` usa Next.js App Router.
- `app/components/` organiza painéis por domínio.
- `app/components/layout/GameShell.tsx` coordena navegação, HUD e composição.
- `app/components/ui/` concentra design system, feedback e layout focado.

### Domínio

- `src/game/` contém regras puras e dados de gameplay.
- componentes não devem implementar regra persistente de negócio.

### Estado

- `src/store/gameStore.ts` é a ponte de mutação consumida pela UI.
- mutações persistentes devem passar pelo store e pelas regras do domínio.

### Persistência

- localStorage é o save principal;
- PostgreSQL/Prisma é opcional e usado para snapshots experimentais;
- import/export e cloud snapshots são normalizados antes de uso.

## 3. Save

Configuração atual:

- chave: `ascensao-dos-ecos-save-v1`;
- `saveVersion`: 1;
- `schemaVersion`: 5.

`src/game/save/migrations.ts` migra schemas anteriores até a versão atual.

Fluxo de importação:

1. validar JSON/objeto;
2. identificar versão;
3. aplicar migrations sequenciais;
4. normalizar estado;
5. somente então aceitar o save.

Saves com versão de jogo/schema futura devem ser rejeitados com mensagem segura.

## 4. Estado inicial e economia

Valores relevantes da nova jornada:

- ouro: 250;
- cristais: 100;
- energia: 30/30;
- custo de tentativa da Torre: 5 energia;
- regeneração: 1 a cada 5 minutos;
- invocação comum paga: 100 ouro;
- superior: 100 cristais.

A primeira sessão recebe direitos de invocação adicionais descritos abaixo.

## 5. Heróis

### Identidade

O roster moderno usa definições únicas e estáveis. Heróis do roster possuem `definitionId`. Saves antigos podem conter heróis procedurais sem esse campo; eles continuam válidos como legacy.

Um herói legacy não deve ser automaticamente renomeado/substituído para caber no novo roster.

### Dados principais

- raridade;
- classe;
- nível/XP;
- HP e atributos;
- traço;
- equipamento;
- moral;
- ferimentos;
- especialização;
- estados de treino/proficiência/potencial quando existentes.

## 6. Invocação

### Sem duplicatas do roster

Invocação usa somente definições ainda não obtidas. A raridade rolada prioriza opções da mesma faixa e, quando necessário, a mais próxima disponível. A raridade final do herói segue sua definição.

Pool vazio não deve consumir recurso.

### Onboarding

Nova jornada recebe:

- 5 tickets de invocação comum;
- 1 invocação especial.

A especial oferece até 3 opções persistidas, priorizando heróis de raridade inicial relevante. A escolha encerra a especial.

Rituais pagos permanecem bloqueados até os tickets acabarem e a escolha especial ser concluída.

## 7. Recrutamento

Contratos são uma rota alternativa à invocação. A UI apresenta candidatos e permite decisão estratégica antes da contratação.

O sistema deve preservar a diferença conceitual:

- invocação = descoberta aleatória dentro do pool;
- contrato = escolha controlada entre candidatos.

## 8. Formação

- máximo de 5 heróis;
- 2 posições frontais;
- presets separados para Torre e expedição;
- herói indisponível não deve ser inserido incorretamente.

## 9. Equipamentos e compatibilidade

Equipamentos possuem slot, raridade e bônus efetivos.

A análise de equipamento deve permitir comparação com o item atual e indicar impacto/compatibilidade.

**Regra:** classe pouco afinada não implica bloqueio automático. A UI pode advertir baixa compatibilidade e ainda permitir equipar. Bloqueios são reservados para restrições técnicas reais, como slot incompatível ou conflito de equipamento.

## 10. Lobby Vivo

`src/game/lobby/routines.ts` deriva rotina/ocupação visual em blocos determinísticos de tempo.

`src/game/lobby/lobbyView.ts` produz a visão enriquecida:

- cards por herói;
- local atual;
- atividade/hint;
- marcadores de formação, expedição, ferimento, HP baixo, promoção, proficiência e potencial;
- resumo do Lobby;
- bloco de atenção;
- grupos por local em ordem estável.

Esses relatórios são derivados. Renderizar o Lobby não pode conceder recursos ou progresso automaticamente.

## 11. Treino

`src/game/training/` controla foco e progresso técnico.

Focos incluem especializações de treinamento como linha de frente, dano, defesa, suporte, mobilidade, arcano, disciplina e sobrevivência.

Regras centrais:

- progresso por tempo decorrido;
- persistência do foco/progresso;
- sem ganho direto de atributos brutos de combate nesta etapa;
- heróis indisponíveis/feridos/críticos podem não treinar;
- quando não houver foco explícito, o domínio pode usar recomendação de classe.

O bônus derivado de treino deve permanecer pequeno e explícito; não presumir integração com readiness se o domínio não a aplicar.

## 12. Proficiências

`src/game/proficiencies/` recebe progresso principalmente como desdobramento do treino.

Possui ranks de descoberta e técnicas leves. Exemplos de categorias incluem combate, defesa, arcano, cura, sobrevivência, disciplina, liderança, tática e oficina.

Regras:

- progresso principal + secundário conforme foco de treino;
- descoberta gradual;
- técnicas leves desbloqueadas por rank;
- não expor `hiddenAptitudeTags` crus;
- bônus de readiness de proficiência existe como cálculo isolado e não deve ser somado à Torre sem decisão explícita.

## 13. Potencial

`src/game/potential/` mantém análise por herói em níveis 0–5.

Progresso pode vir de:

- avanço de proficiências;
- rank-up/descoberta;
- ação manual de análise com custo em ouro.

`getHeroPotentialReport` revela insights progressivamente. Aptidões ocultas devem ser traduzidas em sinais/insights, não exibidas como tags internas.

A análise não altera automaticamente stats, classe, raridade ou combate.

## 14. Promoção

`src/game/promotion/` fornece preview e execução.

### 1★→2★

Implementada.

- custo: 150 ouro + 5 fragmentos;
- requisitos hard são validados pelo preview;
- recursos só são consumidos no sucesso;
- `rarity` e `maxLevel` são atualizados;
- preservar level, XP, stats, HP, equipamento, formação, treino, proficiências e potencial.

### 2★+

Ainda bloqueada. Não implementar por atalho sem especificar requisitos, economia e compatibilidade de save.

## 15. Rota da Primeira Ascensão

`src/game/early-game/` deriva uma trilha de objetivos do estado atual.

Estados:

- `locked`;
- `available`;
- `completed`.

Objetivos cobrem onboarding, formação, primeiros andares, fragmentos, treino, proficiência, potencial e primeira promoção.

A trilha não adiciona um quest state persistido pesado e não bloqueia sistemas.

## 16. Torre

### Estrutura

- 40 andares;
- 4 capítulos;
- marcos de bloco em 5/15/25/35;
- chefes em 10/20/30/40.

Marcos podem aplicar salto de dificuldade e recompensa, mas devem comunicar risco antes da tentativa.

### Readiness

`src/game/tower/readiness.ts` deriva:

- score;
- classificação;
- verificações;
- recomendações.

Considera, entre outros fatores:

- formação;
- poder e nível;
- HP;
- ferimentos;
- moral;
- heróis ocupados;
- energia;
- contexto/marco do andar.

Readiness não é hard gate.

### Dificuldade

Normal, Desafio e Hardcore alteram risco/recompensa segundo `src/game/difficulty/`.

Hardcore exige comunicação clara de risco de morte permanente.

### Eventos

Eventos de Torre podem ocorrer antes/depois do combate, exigir escolhas e produzir efeitos/recompensas.

## 17. Combate e resultado

`src/game/battle/` simula o combate automático.

A UI deve preservar:

- replay/log;
- feedback de energia/ações;
- resultado detalhado;
- recompensas;
- consequências;
- progressão do herói.

Após uma batalha, resultado recente pode ser o estado dominante da Torre até o jogador continuar.

## 18. Expedições

- temporizadas;
- até 3 heróis;
- heróis enviados ficam ocupados;
- timestamps preservam progresso após reload;
- recompensa escala segundo regras do domínio.

## 19. Moral, ferimentos, afinidade e especializações

Esses sistemas já existem e devem ser reutilizados antes de criar novas camadas psicológicas/progressivas.

- moral afeta condição/desempenho;
- ferimentos exigem tratamento e afetam disponibilidade/atributos conforme regra;
- afinidade registra vínculos entre pares;
- especializações fornecem evolução por classe.

## 20. Relíquias, missões e biblioteca

- relíquias: progressão permanente com Fragmentos de Eco;
- missões/conquistas: objetivos e recompensas;
- biblioteca: inimigos, chefes, capítulos, eventos, relíquias e memórias descobertas;
- narrativa: cenas curtas por gatilho e registro de cenas vistas.

## 21. UI e feedback

### Infraestrutura transversal

- toast in-app para feedback rápido;
- `UiModal` para conteúdo modal;
- confirmação para ações destrutivas/sobrescrita;
- design system em `app/components/ui/`.

### Layout focado

`game-layout.tsx` fornece a arquitetura preferida para telas densas:

- `GamePage`;
- `GamePageHeader`;
- `CompactStatStrip`;
- `PrimaryActionPanel`;
- `FocusPanel`;
- `SecondaryInfoGrid`;
- `DetailDrawer`.

Regra de UX: uma ação principal e um estado dominante por vez; detalhes extensos ficam sob demanda.

### Torre — estado atual

Já migrada para esse padrão:

- header/contexto;
- métricas essenciais;
- CTA dominante;
- faixa compacta de andares;
- mapa completo e diagnósticos em drawers.

### Heróis — próximo alvo

A próxima refatoração deve aplicar o mesmo padrão sem alterar gameplay/save.

### Navegação mobile

- HUD superior fixa com ouro, cristais, energia, andar atual e acesso contextual a alertas/missões;
- bottom navigation fixa com Base, Heróis, Torre, Expedições e Mais;
- o botão Mais abre as áreas secundárias agrupadas por Equipe, Progressão e Sistema;
- ao trocar de área, o menu é fechado e a nova tela inicia no topo;
- a navegação desktop agrupada continua disponível sem duplicar estado ou regras de domínio.

### Base como hub

A Base é a entrada padrão e apresenta instalações clicáveis de grande porte:

- Portal de Invocação;
- Quartel;
- Arsenal;
- Quadro de Missões;
- Expedições;
- Relíquias;
- Biblioteca.

Cada instalação mostra um resumo derivado do save e leva ao painel existente. Relatórios detalhados, rotina do Lobby, alertas e métricas permanecem acessíveis em uma seção recolhível, reduzindo a competição visual na primeira dobra.

### Placeholders visuais

O componente `GameArtPlaceholder` reserva o espaço das artes futuras sem introduzir assets definitivos. Existem placeholders para:

- banner e módulos da Base;
- header da Torre;
- header da Invocação;
- header de Heróis;
- header/rotas de Expedições.

Substituir o placeholder por arte final não deve alterar navegação, domínio ou save.

## 22. Responsividade

- evitar overflow horizontal;
- no mobile, usar HUD e bottom navigation fixas em vez da lista completa de tabs;
- destinos secundários ficam agrupados em Mais;
- grids densos devem empilhar;
- modais precisam ser roláveis;
- ações primárias devem permanecer acessíveis;
- informação secundária não deve dominar a primeira dobra.

## 23. Critérios de regressão obrigatórios

Uma mudança não pode quebrar:

- save antigo/importação;
- criação/carregamento de nova jornada;
- onboarding de invocação;
- roster único;
- formação;
- treino/proficiência/potencial;
- promoção 1★→2★;
- Torre/readiness/combate/resultado;
- expedições;
- localStorage sem banco;
- build Next.

Consulte `qa-local-checklist.md` para QA manual.

## Enfermaria e recuperação de HP (0.11)

- O HP perdido em combate persiste entre lutas.
- Todo herói recupera 1% do HP máximo por minuto, inclusive com o jogo fechado (limite de 24 h acumuladas).
- A enfermaria aceita um responsável. Livre (fora da formação e de expedições), ele soma 1,5%/min; se for sacerdote, 3%/min.
- Poção pequena de cura continua restaurando 35% na hora.
- Persistência: `infirmary.attendantHeroId` e `infirmary.lastHealAt` (schema 6, migration 5→6).

## Promoção 1★→2★ (0.11)

- A promoção eleva o limite de nível e recalcula os atributos pelo multiplicador de raridade, preservando a proporção de HP atual.
- A mensagem de sucesso informa o novo limite e os ganhos de atributo.

## Instalações da Sala de Espera (0.12)

| Instalação | Nv 1 | Nv 2 (◆100–120, ◈250–300) | Nv 3 (◆260–300, ◈800–900) |
| --- | --- | --- | --- |
| Enfermaria | 1% HP/min | 1,5% HP/min | 2% HP/min |
| Campo de Treino | 1 XP/10 min | 2 XP/10 min | 3 XP/10 min |

Custos exatos em `src/game/facilities/facilityRules.ts`. O nível fica em `baseRooms`.

## Forja (0.12)

- Construção: requer o andar 10 vencido (`baseRooms.workshop`). Lv.1 ◆200 ◈400, Lv.2 ◆400 ◈1200.
- Aprimorar item: custo ◈ 60 × próximo nível × raridade e 3 × próximo nível em fragmentos. Bônus = base × (1 + 0,15 × nível). Limite +3 (Lv.1) ou +5 (Lv.2).

## Vice-Mestre e relatório de ausência (0.12)

- Um herói pode ser nomeado Vice-Mestre no Saguão.
- Ausência de 30 min ou mais gera relatório ao voltar. Se houver Vice-Mestre fora de expedição, ele recebe as expedições concluídas.
- Persistência: `viceMaster.heroId` e `viceMaster.lastSeenAt` (schema 7, migration 6→7).

## Invocação e Altar da Moeda (0.13)

| Altar | Moeda | Raridades | 10x |
| --- | --- | --- | --- |
| Ouro | ouro | 1★ 60%, 2★ 30%, 3★ 10% | preço de 9, garante 2★+ |
| Cristais | cristais | 3★ 85%, 4★ 13%, 5★ 2% | preço de 9, garante 4★+ |

- Garantia: após 29 invocações avançadas sem 4★+, a 30ª é 4★.
- Herói de autoria só sai quando há um disponível da raridade sorteada, com 40% de chance; senão, Eco de Moebius.
- Altar da Moeda: oferenda diária 30 cristais (1/dia), câmbio 1.000 ouro → 20 cristais (5/dia), pacote do iniciante 2.000 ouro → 150 cristais + 20 fragmentos (1 vez), tributo semanal 6.000 ouro → 300 cristais (1/semana).


## Portal Diário (0.14)

- Desbloqueio: `towerFloor >= 6` (andar 5 vencido).
- Rotação por dia da semana local; masmorra fechada não aceita entrada.
- Tiers: Baixo (andar 6, inimigos ~8, +60 XP), Médio (andar 16, inimigos ~19, +160 XP), Alto (andar 26, inimigos ~29, +320 XP).
- Limite: 3 entradas/dia somadas entre masmorras, 4 de energia cada; reinicia na virada do dia local.
- Recompensa só na vitória; derrota consome energia e entrada.

## Técnicas, instrutor e Restaurante (0.15)

- Bônus de treino por foco: `(nível - 1) × 0,5%` + 3% no nível 5 + 5% no nível 10, aplicado aos atributos do foco; soma entre focos.
- Instrutor: nível mínimo 10; bônus +1 XP/bloco (+2 no foco da classe do instrutor); inativo na formação ou em expedição; não treina enquanto instrui.
- Restaurante: níveis 1–3, intervalo 15/10/6 min, teto de moral 70/85/100, ignora heróis em expedição, offline máx. 8 h.

## Síntese, promoções e Gravação (0.16)

- Síntese: 3 Ecos (sem `definitionId`), mesma raridade ≤ 4★, fora de formação/expedição; resultado Eco R+1, nível = ⌊maior nível × 0,5⌋; custo 300·R² ouro + 15·R essência; desbloqueio andar 11 alcançado.
- Promoção: todas as faixas 1★→5★ executáveis; custos em `PROMOTION_TIER_REQUIREMENTS`; recursos só são gastos se a promoção acontece.
- Gravação: a partir de 3★, um atributo, +4%/nível até 3; custo 500·N ouro + 6·N fragmentos de eco; trocar atributo volta ao nível 1.

## Hub, Torre superior, missões, Alojamento e trabalhos (0.17)

- Hub: rota `base` sem tab bar; seleção de prédio → `Lobby3D.selectedRoom` + menu `.bmenu` projetado acima do prédio; toque no vazio desmarca. Sem WebGL, cai no layout 2D com sheets.
- Torre: `GAME_CONFIG.towerMaxFloor = 100`; escala inimiga `+ max(0, andar − 40) × 0,06`; nível recomendado ⌈andar/2⌉.
- Missões: `survival` (8 turnos, +1 inimigo veloz), `escort` (Peregrino inerte, derrota se cair), `altar` (Altar inerte, HP 2,4× média, cura 6%/turno; vitória ao destruir).
- Alojamento: capacidade 30/40/55/75 por nível; bloqueia `summonHeroes` quando `heróis + lote > capacidade`.
- Trabalhos: máx. 6; produção/h = base + nível × perLevel (Coleta 20+2, Pesquisa 0,8+0,08, Garimpo 0,5+0,05); offline máx. 12 h; frações acumuladas em `jobs.carry`.
