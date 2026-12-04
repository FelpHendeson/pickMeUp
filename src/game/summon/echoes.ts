import { generateHero, type RandomSource } from "../heroes/heroFactory";
import type { GameState, Hero } from "../types";

/**
 * Ecos de Moebius: heróis gerados por combinação de padrões, como o sistema
 * de invocação da obra. Nunca repetem nome dentro da mesma guilda.
 */
export const ECHO_TAG = "Eco de Moebius";

const ECHO_GIVEN_NAMES = [
  "Aldren", "Bastia", "Caelum", "Dorian", "Edda", "Fenrik", "Ganya", "Halvar", "Isolde", "Jarek",
  "Kaela", "Lucan", "Mirra", "Nestor", "Odela", "Petra", "Quill", "Raska", "Selene", "Tobin",
  "Ulric", "Vesna", "Wendel", "Xara", "Yorick", "Zelda", "Anya", "Brom", "Cerys", "Dante",
  "Elowen", "Faro", "Gisla", "Hakon", "Ilya", "Juno", "Korin", "Lysa", "Maren", "Niko",
] as const;

const ECHO_EPITHETS = [
  "do Eco Partido", "da Chama Velada", "do Portão Norte", "da Corrente Fria", "do Sino Rachado",
  "da Lâmina Torta", "do Lume Fraco", "da Trilha Perdida", "do Escudo Gasto", "da Névoa Baixa",
  "do Último Turno", "da Areia Rubra", "do Selo Quebrado", "da Ponte Caída", "do Juramento Novo",
  "da Vela Curta", "do Corvo Manso", "da Brasa Teimosa", "do Mapa Rasgado", "da Pedra Surda",
  "do Vento Avesso", "da Raiz Funda", "do Farol Apagado", "da Rosa de Ferro",
] as const;

const ROMAN = ["II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

function pick<T>(items: readonly T[], random: RandomSource): T {
  return items[Math.min(items.length - 1, Math.floor(random() * items.length))];
}

export function createEchoName(state: Pick<GameState, "heroes" | "deadHeroes">, random: RandomSource = Math.random): string {
  const taken = new Set<string>([
    ...state.heroes.map((hero) => hero.name),
    ...(Array.isArray(state.deadHeroes) ? state.deadHeroes : []).map((entry) => String((entry as { name?: unknown })?.name ?? "")),
  ]);
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const name = `${pick(ECHO_GIVEN_NAMES, random)} ${pick(ECHO_EPITHETS, random)}`;
    if (!taken.has(name)) return name;
  }
  const base = `${pick(ECHO_GIVEN_NAMES, random)} ${pick(ECHO_EPITHETS, random)}`;
  return `${base} ${ROMAN.find((numeral) => !taken.has(`${base} ${numeral}`)) ?? String(taken.size)}`;
}

export function createEchoHero(state: Pick<GameState, "heroes" | "deadHeroes">, rarity: number, random: RandomSource = Math.random): Hero {
  return generateHero({ rarity, random, name: createEchoName(state, random), recruitmentTag: ECHO_TAG });
}

export function isEchoHero(hero: Pick<Hero, "definitionId">): boolean {
  return !hero.definitionId;
}
