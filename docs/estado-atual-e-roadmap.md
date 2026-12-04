# Estado Atual e Roadmap de Retomada

**Data:** 04/12/2026
**Versão:** 0.13.0
**Branch canônica:** `master`

## 0. Entrega 0.17 — Hub central e Fase 5 (fim do plano)

- **Hub da guilda**: a aba Guilda virou a tela principal em tela cheia (sem tab bar). Tocar num prédio centraliza a câmera nele e abre um menu flutuante com botões redondos (ações do prédio, Melhorar/Construir, Detalhes), no estilo Clash of Clans/SimCity. Dock inferior: botão grande da Torre + Registro, Heróis, Altares e Mais. A tab bar continua nas demais telas.
- **Torre até o andar 100** (`src/game/tower/upperTower.ts`): seis capítulos novos — Pântano dos Afogados (41–50), Cidadela de Gelo (51–60), Labirinto de Espelhos (61–70), Deserto do Tempo (71–80), Céu Partido (81–90) e Coração de Moebius (91–100) — com 30 inimigos novos, marcos a cada 5 andares e escala extra de 6% por andar acima do 40. Simulação (equipe 3★/4★/5★ por faixa, equipamento 3★, nível recomendado = andar/2): andares comuns 77–100%, chefes 22–77%.
- **Missões especiais** nos andares superiores (3º, 7º e 8º de cada capítulo): Sobrevivência (resistir 8 turnos com reforço inimigo), Escolta (o Peregrino não pode cair) e Altar (destruir o Altar Profano, que cura 6% dos inimigos por turno). Implementadas como `BattleModifiers.objective` no motor de combate.
- **Grupos**: o Portal Diário pode usar qualquer grupo salvo, liberando a formação principal para a Torre.
- **Alojamento** (Quartel): a guilda abriga 30/40/55/75 heróis; invocações pagas param no teto, com mensagem apontando Alojamento e Síntese.
- **Trabalhos de apoio** (Quartel → Trabalhos): até 6 heróis fora da formação produzem ouro (Coleta), essência (Pesquisa) ou fragmentos (Garimpo) por hora, até 12 h offline; entram no relatório de ausência.
- **Poder de Interferência**: nome da energia da conta na interface (a energia de combate dos heróis continua "energia").
- Save: `schemaVersion` 12 (`jobs`).

## 0.0 Entrega 0.16 — Fase 4: Síntese, ascensão até 5★ e Gravação

- **Câmara de Síntese** (`src/game/synthesis`, tela em Altares e "Mais"): abre ao vencer o andar 10. Três Ecos de Moebius da mesma raridade (1★–4★), fora do grupo de ataque e de expedição, viram um Eco de raridade +1 com metade do maior nível dos materiais. Custo: 300×R² ouro e 15×R essência. Heróis da obra nunca entram. Confirmação obrigatória; referências (Vice-Mestre, instrutor, enfermeiro, treino, presets) são limpas e os equipamentos voltam ao depósito.
- **Promoções reais até 5★**: 2★→3★ (600 ouro, 40 essência, 30 fragmentos), 3★→4★ (2000 ouro, 120 essência, 80 fragmentos, 6 fragmentos de eco), 4★→5★ (6000 ouro, 300 essência, 200 fragmentos, 20 fragmentos de eco). Requisitos de nível, potencial, proficiência, andar e moral continuam os mesmos da prévia.
- **Gravação** (3★+): marca um atributo com +4% por nível (até 3, custo 500×N ouro e 6×N fragmentos de eco). Trocar o atributo recomeça do nível 1. Entra em `getHeroEffectiveStats`.
- Save: `schemaVersion` 11 (campo opcional `hero.engraving`).

## 0.0 Entrega 0.15 — Fase 3 (parte 1): treino com efeito real, instrutor e Restaurante

- **Técnicas de treino** (`src/game/training/techniques.ts`): cada nível de foco dá +0,5% nos atributos ligados a ele (Linha de Frente: HP/DEF; Dano: ATK; Defesa: DEF; Suporte e Arcano: FOCO; Mobilidade: SPD; Disciplina: FOCO/SORTE; Sobrevivência: HP). Nível 5 libera a primeira técnica (+3%) e nível 10 a segunda (+5%) — nível 10 completo = +12,5%. Bônus somam todos os focos já treinados e entram em `getHeroEffectiveStats`, logo valem na Torre, no Portal Diário e no poder exibido.
- **Instrutor**: um herói nível 10+ pode instruir o Campo de Treino. Ele não treina enquanto instrui e só ensina quando está na base (fora da formação e de expedição). Alunos ganham +1 XP por bloco de 10 min, +2 quando o foco do aluno é a especialidade da classe do instrutor.
- **Restaurante** (anexo do Saguão, libera no andar 5 vencido): heróis fora de expedição recuperam 1 de moral a cada 15/10/6 min até 70/85/100, conforme o nível. Offline limitado a 8 h.
- Save: `schemaVersion` 10 (`training.instructorHeroId`, `infirmary.lastMealAt`).
- Pendente da Fase 3: Alojamento (capacidade) e trabalhos de apoio do Lobby — ficaram para depois porque um limite de capacidade exige regra de transição para rosters que já passam do teto.

## 0.0.1 Entrega 0.14 — Fase 2: portais e curva da Torre

- **Portal Diário** (`src/game/daily-dungeons`): abre ao vencer o andar 5. Três masmorras rotativas por dia da semana — Cofre Submerso (ouro, todo dia), Bosque das Essências (essência; seg/qua/sex/dom) e Mina de Ecos (fragmentos + cristais; ter/qui/sáb/dom). Tiers Baixo/Médio/Alto liberados nos andares 6/16/26. 3 entradas por dia compartilhadas, 4 de energia cada; derrota consome a entrada. Dá XP aos heróis, aplica lesão/moral e persiste HP como a Torre.
- **Portais de Exploração**: as expedições passaram a ser apresentadas como portais de exploração no Portão da Masmorra (mecânica preservada para não quebrar saves com grupos em campo).
- **Curva da Torre**: chefes dos andares 30 e 40 deixaram de ser muros. Avatar do Eclipse e Serpente Abissal tiveram atributos reduzidos; o andar 40 perdeu o modificador "Cura reduzida" e troca o Cavaleiro Acorrentado pelo Ceifador do Vazio. Simulação (equipe 5★ equipada, nível recomendado): andar 30 ≈ 67% de vitória, andar 40 ≈ 25% (≈ 88% com +5 níveis).
- Save: `schemaVersion` 9 (campo `dailyDungeon {dayKey, entries}`).

## 0.0.2 Entrega 0.13 — Fase 1: economia e altares

Plano de produção: documento "Pick Me Up — sistemas da obra para produzir no Ascensão dos Ecos" (5 fases). Decisões aceitas: sem dinheiro real, Ecos de Moebius para a maioria das invocações, síntese só de Ecos, Torre até 100 em lotes, morte permanente só no Hardcore.

- **Ecos de Moebius** (`src/game/summon/echoes.ts`): heróis gerados com nome único na guilda. O roster de autoria (Lendários) aparece com 40% de chance quando há um da raridade sorteada. Origem derivada de `definitionId`, sem campo novo.
- **Altar do Ouro** (1★–3★: 60/30/10) e **Altar de Cristais** (3★–5★: 85/13/2). Invocação 1x, 5x e 10x; 10x custa 9 e garante 2★ (ouro) ou 4★ (cristais). **Garantia**: 4★ após 30 invocações avançadas sem 4★+ (`summonPity`).
- **Altar da Moeda** (`src/game/shop/`): oferenda diária (30 cristais), câmbio 1.000 ouro → 20 cristais (5/dia), pacote do iniciante (único) e tributo semanal. Sem dinheiro real.
- Save **schema 8** (`summonPity`, `shop`).
- Removida a regra provisória que completava a missão de invocar com roster esgotado: invocar não esgota mais.

## 0.1 Entrega 0.12 — Sala de Espera no estilo Pick Me Up

O hub deixou de ser cartões e listas. A aba Guilda mostra a **Sala de Espera** em corte, como o Mestre observa a guilda no jogo do manhwa: Portal de Invocação no topo, Quartel e Enfermaria, Campo de Treino e Arsenal, e no térreo o Saguão e o Portão da Masmorra. Os heróis aparecem como figuras chibi (SVG) na sala da sua rotina do Lobby Vivo, com balões de estado (ferido, treinando, descansando, em cura). Tocar numa sala abre uma **janela de sistema** com colchetes; tocar num herói abre a ficha.

- Mensagens do jogo (toasts, missão principal, registro) usam o estilo de janela de sistema.
- **Instalações:** Enfermaria e Campo de Treino podem ser ampliadas até o nível 3 com cristais e ouro (`src/game/facilities/`). Enfermaria acelera a cura passiva (1% → 1,5% → 2%/min); Campo de Treino multiplica o XP do treino (1x → 2x → 3x). O nível usa `baseRooms`, sem migration.
- Código: `app/components/game/lobby/` (`LobbyScene`, `HeroFigure`).
- **Sala de espera 3D** (`Lobby3D.tsx`, three.js carregado só na aba Guilda): vista de cima com giro 360°, inclinação até a lateral e zoom por pinça (OrbitControls). Botões Topo/3D/Lateral/girar 90°. Heróis low-poly andam pela sala da sua rotina; toque curto numa sala ou herói abre a janela de sistema ou a ficha. Sem WebGL, cai para a versão 2D em corte.
- **Forja** (anexo do Arsenal, libera no andar 10): construída com cristais e ouro; aprimora equipamentos até +3 (Lv.1) ou +5 (Lv.2), +15% do bônus base por nível. Campo `enhanceLevel` no item, normalizado com padrão 0.
- **Vice-Mestre** (nomeado no Saguão): ao voltar após 30 min ou mais, recebe as expedições concluídas e entrega um **relatório de ausência** (energia, HP curado, treino, expedições). Persistência `viceMaster { heroId, lastSeenAt }`, **schema 7**.

## 0.2 Entrega 0.11 — rework mobile, integridade e PWA

Interface reconstruída do zero em `app/components/game/` (shell, navegação e 13 telas) com um único design system em `app/styles/game.css`. A interface antiga (`app/components/layout`, `heroes`, `tower`, `systems`, `progression`, `inventory`, `settings`, `globals.css`, `mobile.css`, `game-layout.tsx`, `primitives.tsx`) foi removida.

Correções de integridade:

- save ilegível ou de schema futuro é copiado para backup e a escrita fica bloqueada até importar ou recomeçar;
- cena de abertura aparece já na primeira visita;
- batalha não descarta a regeneração parcial de energia;
- Torre Instável e Caçada de Fragmentos aplicam ouro, drops e ATK inimigo na luta real, não só na prévia;
- promoção 1★→2★ recalcula atributos e informa o ganho (decisão: promoção aumenta atributos);
- herói único morto no Hardcore não volta ao portal;
- missão diária de invocação não trava com o roster esgotado;
- inimigos únicos não recebem número no nome;
- API de save na nuvem desativada (410) até existir autenticação;
- Next.js atualizado para 16.4.6 (alertas críticos do `npm audit` resolvidos).

Novo sistema: **Enfermaria** (`src/game/infirmary/`). HP volta 1% do máximo por minuto, inclusive offline (até 24 h). Um responsável livre soma 1,5%/min, ou 3%/min se for sacerdote. Quem está na formação ou em expedição não cuida da sala. Persistência: `infirmary { attendantHeroId, lastHealAt }`, **schema 6**.

PWA: `app/manifest.ts` (abre em `/jogar`), `public/sw.js` (navegação network-first com fallback offline; assets com hash cache-first) e ícones em `public/icons/`. A arte original fica em `design/` e a versão leve em `public/ArtPickMeUp.webp`.

Próximos passos sugeridos: rebalancear chefes dos andares 30 e 40, dar efeito real à Oficina e às demais salas (trabalhos do Lobby), e ligar a narrativa ao elenco.

## 1. Onde o projeto realmente parou

O projeto não parou em migração, nem no MVP, nem na criação dos primeiros sistemas de herói.

A sequência de desenvolvimento de 02–03/07/2026 avançou por:

1. marcos de Torre e readiness;
2. rotina idle do Lobby;
3. treino funcional;
4. proficiências e técnicas leves;
5. análise de potencial;
6. promoção 1★→2★;
7. balanceamento do início;
8. Rota da Primeira Ascensão;
9. visão enriquecida do Lobby Vivo;
10. Fase 1 do rework global de UX/UI;
11. **Fase 2: layout focado aplicado à Torre.**

Após a correção responsiva inicial, a navegabilidade mobile recebeu prioridade: a Base passou a ser o hub, a navegação foi reduzida a cinco destinos principais e as áreas secundárias foram agrupadas. O próximo aprofundamento continua sendo **Heróis em modo foco**.

## 2. Última entrega concluída

A entrega mobile consolidou a estrutura global de navegação sem alterar domínio ou save.

Implementado:

- HUD superior fixa com ouro, cristais, energia, andar e alertas;
- bottom navigation fixa com Base, Heróis, Torre, Expedições e Mais;
- menu Mais com destinos secundários agrupados;
- Base como hub de sete instalações;
- relatórios extensos do Lobby recolhidos por padrão;
- placeholders temáticos para Base, Torre, Invocação, Heróis e Expedições.

A Fase 2 anterior criou `app/components/ui/game-layout.tsx` e transformou a Torre no piloto da nova linguagem de interface.

Componentes disponíveis:

- `GamePage`;
- `GamePageHeader`;
- `CompactStatStrip`;
- `PrimaryActionPanel`;
- `FocusPanel`;
- `SecondaryInfoGrid`;
- `DetailDrawer`.

Na Torre:

- a primeira dobra mostra contexto, andar, preparo, risco, energia e ação principal;
- o mapa integral de 40 andares deixou de dominar a tela;
- mapa completo, readiness detalhado, inimigos, recompensas, modificadores e dificuldade ficam disponíveis sob demanda;
- nenhum contrato de domínio/save foi alterado nessa fase.

## 3. Matriz atual de sistemas

| Sistema | Estado | Observação |
|---|---|---|
| Next/React/TS/Zustand | Implementado | Stack operacional do `master` |
| localStorage | Implementado | Save principal |
| PostgreSQL/Prisma | Experimental | Snapshot manual/opcional |
| Migrations de save | Implementado | `schemaVersion` 5 |
| Roster único | Implementado | Legacy continua compatível |
| Invocação sem duplicata | Implementado | Pool finito, sem consumir no esgotamento |
| 5 tickets + especial | Implementado | Onboarding de nova jornada |
| Formação/presets | Implementado | 5 heróis, 2 na frente |
| Equipamento flexível | Implementado | Afinidade informa; não bloqueia por classe |
| Torre 1–40 | Implementado | 4 capítulos |
| Marcos/readiness | Implementado | Provas + chefes + diagnóstico |
| Combate/resultado/replay | Implementado | Fluxo jogável |
| Lobby Vivo derivado | Implementado | Cards/grupos/alertas por estado |
| Treino idle | Implementado | Focos técnicos persistidos |
| Proficiências | Implementado | Descoberta/ranks; impacto leve |
| Potencial | Implementado | Análise níveis 0–5 |
| Promoção 1★→2★ | Implementado | 150 ouro + 5 fragmentos |
| Promoções superiores | Pendente | Explicitamente bloqueadas |
| Rota da Primeira Ascensão | Implementado | Trilha derivada e não bloqueante |
| Expedições | Implementado | Temporizadas |
| Moral/ferimentos | Implementado | Consequências de herói |
| Afinidade/especializações | Implementado | Progressão existente |
| Relíquias/biblioteca | Implementado | Progressão/coleção |
| Layout focado — Torre | Concluído | Fase 2 |
| Navegação mobile game-like | Concluído | HUD fixa, bottom nav e menu Mais |
| Base como hub mobile | Concluído | Sete instalações e relatórios recolhíveis |
| Placeholders de arte | Implementado | Base, Torre, Heróis, Invocação e Expedições |
| Layout focado — Heróis | Próximo | Fase 3 |
| Cena visual rica do Lobby | Parcial/futuro | Estado atual usa representação por cards |
| Trabalhos do Lobby | Futuro | Ainda não tratar como implementado |
| Emoções adicionais | Futuro | Não duplicar moral/afinidade |
| Síntese | Futuro | Sem sacrificar heróis na primeira versão |
| Vice-Mestre/Assistente | Futuro | Conceitos de produto |

## 4. Próxima entrega — Fase 3: Heróis em modo foco

### Objetivo

Reduzir a densidade de `HeroRosterPanel.tsx` sem remover profundidade.

### Princípios

- reutilizar `game-layout.tsx`;
- manter um herói selecionado como foco principal;
- roster deve ser navegação/seleção, não competir visualmente com todos os detalhes;
- primeira dobra deve priorizar identidade, condição, função/desenvolvimento e uma ação relevante;
- treino, proficiências, potencial, ascensão, equipamentos e histórico devem ser organizados em seções/tabs/drawers coerentes;
- não alterar regras do domínio nesta fase;
- não criar nova migration;
- preservar mobile.

### Critérios de aceite

1. O jogador identifica rapidamente qual herói está selecionado e seu estado.
2. A ação primária é evidente.
3. Informações secundárias não ocupam permanentemente a primeira dobra.
4. Treino/proficiência/potencial/promoção continuam acessíveis.
5. Nenhuma regra de herói/save muda.
6. `typecheck`, testes e build continuam passando.

## 5. Fase seguinte — Base/Lobby

O primeiro ciclo da Base/Lobby foi antecipado e concluído como parte do rework mobile:

- a Base concentra os destinos principais em instalações visuais;
- `Lobby Vivo` e `Rota da Primeira Ascensão` foram preservados;
- relatórios detalhados ficam sob progressive disclosure;
- a composição está pronta para receber artes futuras sem introduzir RTS/pathfinding.

Depois de validar Heróis, revisar a Base apenas com feedback real de uso e com as artes finais disponíveis.

## 6. Depois do rework

Prioridade de produto recomendada:

1. aprofundar funções do Lobby e heróis sem criar sistemas redundantes;
2. evoluir promoção acima de 2★ por etapas;
3. aumentar variedade de expedições/Lobby;
4. enriquecer memória individual e biblioteca;
5. adicionar conteúdo de Torre somente quando houver necessidade real de retenção;
6. amadurecer cloud save/publicação quando uma demo externa virar objetivo.

## 7. Riscos atuais

- `GameShell.tsx`, `HeroRosterPanel.tsx` e `globals.css` já são grandes; refatorar incrementalmente, não reescrever tudo.
- Muitos sistemas existem; o maior risco de UX é complexidade invisível ou concorrente.
- Não transformar toda ideia do Lobby Vivo em estado persistido; prefira dados derivados.
- Não criar novo recurso/economia para resolver problemas que podem ser solucionados com recursos existentes.
- Cloud save continua experimental; localStorage deve permanecer resiliente.
- Qualquer novo estado persistido precisa de migration/normalização.

## 8. Definição de pronto para o ciclo de UX

O rework estará consolidado quando Torre, Heróis e Base compartilharem uma linguagem consistente de foco, hierarquia e progressive disclosure, com QA desktop/mobile e sem regressão do domínio. A navegação global mobile e a Base já atendem essa direção; Heróis segue como lacuna principal.

Até lá, **não é prioridade adicionar outra grande camada sistêmica**.
