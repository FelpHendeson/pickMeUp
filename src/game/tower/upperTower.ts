/**
 * Torre superior (andares 41–100). Dados puros: capítulos, arquétipos de
 * inimigos, andares gerados por padrão e marcos. Os módulos chapters/floors/
 * enemies/milestones concatenam estes dados aos da campanha original.
 */
import type { Stats, TowerEventPhase } from "../types";

type ArchetypeRole = "tanque" | "veloz" | "dano" | "suporte" | "chefe";

export const UPPER_ENEMY_ARCHETYPES: Record<string, { name: string; role: ArchetypeRole; stats: Stats }> = {
  // Pântano dos Afogados (41–50)
  bogLurker: { name: "Espreitador do Lodo", role: "tanque", stats: { hp: 140, atk: 24, def: 17, spd: 6, focus: 8, luck: 5 } },
  drownedSoldier: { name: "Soldado Afogado", role: "dano", stats: { hp: 112, atk: 30, def: 12, spd: 9, focus: 10, luck: 7 } },
  leechSwarm: { name: "Enxame de Sanguessugas", role: "veloz", stats: { hp: 78, atk: 23, def: 6, spd: 16, focus: 9, luck: 12 } },
  mireWitch: { name: "Feiticeira do Brejo", role: "suporte", stats: { hp: 92, atk: 22, def: 9, spd: 11, focus: 20, luck: 9 } },
  mireQueen: { name: "Rainha do Lodo", role: "chefe", stats: { hp: 250, atk: 21, def: 14, spd: 10, focus: 15, luck: 11 } },
  // Cidadela de Gelo (51–60)
  frostSentinel: { name: "Sentinela de Gelo", role: "tanque", stats: { hp: 145, atk: 24, def: 18, spd: 6, focus: 8, luck: 5 } },
  iceArcher: { name: "Arqueiro Glacial", role: "dano", stats: { hp: 104, atk: 31, def: 10, spd: 11, focus: 11, luck: 9 } },
  snowWraith: { name: "Espectro da Nevasca", role: "veloz", stats: { hp: 80, atk: 24, def: 7, spd: 17, focus: 10, luck: 12 } },
  rimeSage: { name: "Sábio da Geada", role: "suporte", stats: { hp: 94, atk: 22, def: 9, spd: 10, focus: 21, luck: 9 } },
  winterDrake: { name: "Draco do Inverno", role: "chefe", stats: { hp: 255, atk: 22, def: 15, spd: 10, focus: 14, luck: 10 } },
  // Labirinto de Espelhos (61–70)
  mirrorKnight: { name: "Cavaleiro de Espelho", role: "tanque", stats: { hp: 142, atk: 25, def: 18, spd: 7, focus: 9, luck: 6 } },
  shardHound: { name: "Cão de Estilhaços", role: "veloz", stats: { hp: 82, atk: 25, def: 7, spd: 17, focus: 9, luck: 12 } },
  glassDancer: { name: "Dançarina de Vidro", role: "dano", stats: { hp: 100, atk: 32, def: 9, spd: 13, focus: 11, luck: 11 } },
  prismMage: { name: "Mago Prismático", role: "suporte", stats: { hp: 92, atk: 23, def: 9, spd: 10, focus: 22, luck: 9 } },
  masterReflection: { name: "Reflexo do Mestre", role: "chefe", stats: { hp: 250, atk: 22, def: 15, spd: 12, focus: 15, luck: 12 } },
  // Deserto do Tempo (71–80)
  sandGolem: { name: "Golem de Areia", role: "tanque", stats: { hp: 150, atk: 24, def: 18, spd: 5, focus: 8, luck: 5 } },
  dustRaider: { name: "Saqueador da Poeira", role: "dano", stats: { hp: 108, atk: 31, def: 11, spd: 11, focus: 10, luck: 9 } },
  scarabSwarm: { name: "Enxame de Escaravelhos", role: "veloz", stats: { hp: 80, atk: 24, def: 8, spd: 16, focus: 9, luck: 12 } },
  hourglassSeer: { name: "Vidente da Ampulheta", role: "suporte", stats: { hp: 94, atk: 22, def: 9, spd: 11, focus: 22, luck: 10 } },
  namelessPharaoh: { name: "Faraó Sem Nome", role: "chefe", stats: { hp: 260, atk: 22, def: 15, spd: 10, focus: 15, luck: 10 } },
  // Céu Partido (81–90)
  stormTitan: { name: "Titã da Tormenta", role: "tanque", stats: { hp: 152, atk: 25, def: 18, spd: 6, focus: 9, luck: 5 } },
  skyLancer: { name: "Lanceiro Celeste", role: "dano", stats: { hp: 106, atk: 32, def: 11, spd: 12, focus: 10, luck: 9 } },
  galeSpirit: { name: "Espírito do Vendaval", role: "veloz", stats: { hp: 80, atk: 25, def: 7, spd: 18, focus: 10, luck: 13 } },
  thunderPriest: { name: "Sacerdote do Trovão", role: "suporte", stats: { hp: 96, atk: 23, def: 9, spd: 11, focus: 22, luck: 10 } },
  stormHerald: { name: "Arauto da Tempestade", role: "chefe", stats: { hp: 262, atk: 23, def: 15, spd: 12, focus: 15, luck: 11 } },
  // Coração de Moebius (91–100)
  echoWarden: { name: "Guardião do Eco", role: "tanque", stats: { hp: 155, atk: 25, def: 19, spd: 7, focus: 10, luck: 6 } },
  voidKnight: { name: "Cavaleiro do Nada", role: "dano", stats: { hp: 110, atk: 33, def: 12, spd: 11, focus: 11, luck: 9 } },
  nullShade: { name: "Sombra Nula", role: "veloz", stats: { hp: 82, atk: 26, def: 8, spd: 18, focus: 10, luck: 13 } },
  fateWeaver: { name: "Tecelã do Destino", role: "suporte", stats: { hp: 98, atk: 23, def: 10, spd: 11, focus: 23, luck: 11 } },
  moebius: { name: "Moebius", role: "chefe", stats: { hp: 270, atk: 23, def: 16, spd: 12, focus: 16, luck: 12 } },
};

type UpperChapterSeed = {
  id: string;
  name: string;
  description: string;
  theme: string;
  tone: string;
  tank: string;
  dps: string;
  fast: string;
  support: string;
  boss: string;
  titles: string[];
  regional: { label: string; description: string } & Record<string, number | string>;
  eventKeys: Record<TowerEventPhase, string[]>;
  bossHint: string;
};

const SEEDS: UpperChapterSeed[] = [
  {
    id: "drowned_marsh",
    name: "Pântano dos Afogados",
    description: "A Torre transborda: água parada, névoa e soldados que não lembram que morreram.",
    theme: "Lodo, névoa e ruínas submersas",
    tone: "marsh",
    tank: "bogLurker",
    dps: "drownedSoldier",
    fast: "leechSwarm",
    support: "mireWitch",
    boss: "mireQueen",
    titles: ["Margem Podre", "Passarela Afundada", "Ninho das Sanguessugas", "Capela Alagada", "Prova da Maré Parada", "Vau dos Soldados", "Ilha de Junco", "Coro das Feiticeiras", "Limiar do Lodo", "Trono do Pântano"],
    regional: { label: "Névoa densa", description: "SPD inimiga +5% e curas -5%", enemySpeedMultiplier: 1.05, healingDoneMultiplier: 0.95 },
    eventKeys: { pre: ["trap", "prisoner", "healingFountain", "mysteryChest"], post: ["prisoner", "healingFountain", "lostMerchant"] },
    bossHint: "Chefe: a Rainha arrasta a equipe para o lodo",
  },
  {
    id: "frost_citadel",
    name: "Cidadela de Gelo",
    description: "Muralhas brancas e corredores onde o frio rouba o fôlego dos heróis.",
    theme: "Gelo, ventos cortantes e fortalezas",
    tone: "frost",
    tank: "frostSentinel",
    dps: "iceArcher",
    fast: "snowWraith",
    support: "rimeSage",
    boss: "winterDrake",
    titles: ["Portão Congelado", "Escadaria de Neve", "Ameias dos Arqueiros", "Salão da Geada", "Prova do Inverno", "Corredor dos Espectros", "Forja Fria", "Biblioteca de Gelo", "Limiar Branco", "Ninho do Draco"],
    regional: { label: "Frio cortante", description: "equipe com -10 energia inicial", playerInitialEnergyPenalty: 10 },
    eventKeys: { pre: ["trap", "mysteryChest", "darkAltar", "healingFountain"], post: ["mysteryChest", "healingFountain", "lostMerchant"] },
    bossHint: "Chefe: o Draco congela a linha de frente",
  },
  {
    id: "mirror_maze",
    name: "Labirinto de Espelhos",
    description: "Cada reflexo é um inimigo. A Torre copia a guilda e devolve seus golpes.",
    theme: "Vidro, reflexos e caminhos falsos",
    tone: "mirror",
    tank: "mirrorKnight",
    dps: "glassDancer",
    fast: "shardHound",
    support: "prismMage",
    boss: "masterReflection",
    titles: ["Galeria Refletida", "Salão dos Ecos Falsos", "Corredor Partido", "Câmara Prismática", "Prova do Reflexo", "Pátio das Dançarinas", "Matilha de Cacos", "Torre Invertida", "Limiar Espelhado", "O Outro Mestre"],
    regional: { label: "Reflexo hostil", description: "equipe recebe +6% dano", playerDamageTakenMultiplier: 1.06 },
    eventKeys: { pre: ["darkAltar", "mysteryChest", "trap", "prisoner"], post: ["darkAltar", "mysteryChest", "prisoner"] },
    bossHint: "Chefe: o Reflexo luta como um Mestre",
  },
  {
    id: "time_desert",
    name: "Deserto do Tempo",
    description: "Dunas onde as horas escorrem ao contrário e reis esquecidos ainda reinam.",
    theme: "Areia, ampulhetas e tumbas reais",
    tone: "desert",
    tank: "sandGolem",
    dps: "dustRaider",
    fast: "scarabSwarm",
    support: "hourglassSeer",
    boss: "namelessPharaoh",
    titles: ["Duna Silenciosa", "Oásis Seco", "Ninho de Escaravelhos", "Observatório da Ampulheta", "Prova das Areias", "Caravana Perdida", "Câmara do Sol", "Tumba Selada", "Limiar Dourado", "Trono Sem Nome"],
    regional: { label: "Calor do deserto", description: "ATK inimigo +6%", enemyAtkMultiplier: 1.06 },
    eventKeys: { pre: ["lostMerchant", "trap", "mysteryChest", "healingFountain"], post: ["lostMerchant", "mysteryChest", "healingFountain"] },
    bossHint: "Chefe: o Faraó manipula o tempo do combate",
  },
  {
    id: "broken_sky",
    name: "Céu Partido",
    description: "Plataformas flutuantes sobre o nada. Um passo em falso e a Torre esquece você.",
    theme: "Nuvens, raios e plataformas no vazio",
    tone: "sky",
    tank: "stormTitan",
    dps: "skyLancer",
    fast: "galeSpirit",
    support: "thunderPriest",
    boss: "stormHerald",
    titles: ["Ponte de Nuvens", "Plataforma Rachada", "Corrente de Vento", "Templo do Trovão", "Prova da Tempestade", "Arena Suspensa", "Ninho dos Lanceiros", "Olho do Furacão", "Limiar Celeste", "Coroa da Tempestade"],
    regional: { label: "Ventos violentos", description: "SPD inimiga +8%", enemySpeedMultiplier: 1.08 },
    eventKeys: { pre: ["trap", "darkAltar", "mysteryChest", "prisoner"], post: ["darkAltar", "mysteryChest", "healingFountain"] },
    bossHint: "Chefe: o Arauto atinge toda a equipe com raios",
  },
  {
    id: "moebius_heart",
    name: "Coração de Moebius",
    description: "O topo da Torre. Aqui o Sistema observa o Mestre de perto — e decide se ele merece sair.",
    theme: "Ecos, código e o fim do jogo",
    tone: "moebius",
    tank: "echoWarden",
    dps: "voidKnight",
    fast: "nullShade",
    support: "fateWeaver",
    boss: "moebius",
    titles: ["Sala de Espera Vazia", "Arquivo dos Ecos", "Corredor Nulo", "Tear do Destino", "Prova do Sistema", "Memória dos Caídos", "Câmara dos Mestres", "Último Portal", "Limiar de Moebius", "Moebius"],
    regional: { label: "Olhar do Sistema", description: "HP inimigo +6% e curas -6%", enemyHpMultiplier: 1.06, healingDoneMultiplier: 0.94 },
    eventKeys: { pre: ["darkAltar", "healingFountain", "mysteryChest", "trap"], post: ["darkAltar", "healingFountain", "mysteryChest"] },
    bossHint: "Chefe final: Moebius",
  },
];

const MOD_ROTATION: string[][] = [
  ["fastEnemies"],
  ["exposedTeam"],
  ["reducedHealing"],
  ["drainedStart"],
  ["exposedTeam", "drainedStart"],
  ["reducedHealing", "fastEnemies"],
  ["exposedTeam"],
  ["reducedHealing", "drainedStart"],
  ["fastEnemies", "exposedTeam", "reducedHealing"],
  ["drainedStart", "exposedTeam"],
];

const MISSIONS: Record<number, "survival" | "escort" | "altar"> = { 2: "survival", 6: "escort", 7: "altar" };

const MECHANICS = ["Pressão inicial", "Dano focado", "Enxame veloz", "Suporte inimigo", "Teste de bloco", "Linha dupla", "Retaguarda exposta", "Cura pressionada", "Teste final", "Chefe"];
const REWARD_HINTS = ["Ouro e XP", "Cristais", "Essência", "Fragmentos", "Equipamento garantido e bônus de marco", "Cristais", "XP alto", "Ouro alto", "Chance muito alta de equipamento", "Grande recompensa de capítulo"];

export function getUpperChapterSeeds(): UpperChapterSeed[] {
  return SEEDS;
}

export const UPPER_START_FLOOR = 41;
export const UPPER_END_FLOOR = 100;

export function buildUpperChapters() {
  return SEEDS.map((seed, index) => {
    const startFloor = UPPER_START_FLOOR + index * 10;
    const { label, description, ...multipliers } = seed.regional;
    const tier = index + 5;
    return {
      id: seed.id,
      number: tier,
      name: seed.name,
      description: seed.description,
      theme: seed.theme,
      tone: seed.tone,
      startFloor,
      endFloor: startFloor + 9,
      predominantEnemies: [seed.tank, seed.dps, seed.fast, seed.support].map((key) => UPPER_ENEMY_ARCHETYPES[key].name),
      specificEvents: ["Altar sombrio", "Bau misterioso", "Mercador perdido"],
      eventKeys: seed.eventKeys,
      finalBoss: UPPER_ENEMY_ARCHETYPES[seed.boss].name,
      regionalModifier: { label, description, ...(multipliers as Record<string, number>) },
      completionReward: {
        gold: 1600 + (tier - 4) * 600,
        crystals: 180 + (tier - 4) * 50,
        essence: 100 + (tier - 4) * 40,
        fragments: 100 + (tier - 4) * 40,
        echoFragments: 34 + (tier - 4) * 10,
        heroContracts: 1,
      },
    };
  });
}

export function buildUpperFloors() {
  return SEEDS.flatMap((seed, chapterIndex) =>
    seed.titles.map((title, i) => {
      const floor = UPPER_START_FLOOR + chapterIndex * 10 + i;
      const { tank, dps, fast, support, boss } = seed;
      const lineups: string[][] = [
        [fast, fast, tank],
        [dps, fast, fast],
        [support, tank, fast],
        [tank, tank, support],
        [dps, dps, tank],
        [support, fast, dps, fast],
        [dps, tank, dps],
        [support, dps, tank, fast],
        [fast, dps, support, tank],
        [boss, support, dps],
      ];
      return {
        floor,
        title,
        recommendedLevel: Math.ceil(floor / 2),
        mechanic: i === 9 ? seed.bossHint : MECHANICS[i],
        enemyKeys: lineups[i],
        modifierKeys: MOD_ROTATION[i],
        rewardHint: REWARD_HINTS[i],
        ...(MISSIONS[i] ? { mission: MISSIONS[i] } : {}),
      };
    }),
  );
}

export function buildUpperMilestones() {
  const result: Record<number, { type: "block-test" | "chapter-boss"; title: string; description: string; warning: string; preparationHint: string; enemyPowerMultiplier: number; rewardMultiplier: number }> = {};
  SEEDS.forEach((seed, index) => {
    const start = UPPER_START_FLOOR + index * 10;
    result[start + 4] = {
      type: "block-test",
      title: seed.titles[4],
      description: `As elites de ${seed.name} testam a guilda no meio da região.`,
      warning: "Salto de dificuldade: patrulha reforçada.",
      preparationHint: "Revise formação, HP, moral e equipamentos antes de avançar.",
      enemyPowerMultiplier: 1.1,
      rewardMultiplier: 1.08,
    };
    result[start + 9] = {
      type: "chapter-boss",
      title: seed.titles[9],
      description: `${UPPER_ENEMY_ARCHETYPES[seed.boss].name} guarda o fim de ${seed.name}.`,
      warning: index === SEEDS.length - 1 ? "Chefe final: o topo da Torre." : "Chefe de capítulo: ameaça muito acima dos andares anteriores.",
      preparationHint: "Use sua melhor formação, recupere a equipe e confirme os equipamentos.",
      enemyPowerMultiplier: 1.18,
      rewardMultiplier: 1.15,
    };
  });
  return result;
}
