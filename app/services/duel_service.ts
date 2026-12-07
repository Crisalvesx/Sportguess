/**
 * Regras do modo 2 Jogadores (duelo no mesmo computador). Funções puras, sem banco nem sessão,
 * para ficarem fáceis de testar.
 *
 *  - Cada turno é um palpite e a vez passa para o outro jogador (J1, J2, J1, J2...).
 *  - Acerto: +1 ponto, a cena é revelada e a próxima começa com o outro jogador.
 *  - Erro: a mesma cena continua, com o MESMO blur (errar não ajuda ninguém) e a vez passa.
 *  - Se cada jogador errar 3 vezes na mesma cena, ela é revelada e ninguém pontua.
 *  - Vence quem chega a 3 pontos, mas só se confere o placar no fim de cada rodada completa
 *    (J1 e J2 jogaram o mesmo número de vezes). Por isso o J2 tem a "última chance" de
 *    empatar quando o J1 chega a 3, e o 3 x 3 é empate.
 *  - Se as cenas acabarem antes, vence quem tem mais pontos (iguais = empate).
 */
export const DUEL_TARGET = 3
export const DUEL_MISSES_PER_PLAYER = 3
export const DUEL_MAX_SCENES = 9
export const DUEL_MIN_VIDEOS = 3

export type PlayerIndex = 0 | 1
export type DuelWinner = PlayerIndex | 'draw'

export interface DuelState {
  categoryId: number
  slug: string
  videoIds: number[]
  names: [string, string]
  index: number
  turn: PlayerIndex
  score: [number, number]
  misses: [number, number]
  sceneDone: boolean
  turnsPlayed: number
  finished: boolean
  winner: DuelWinner | null
}

export function newDuel(input: {
  categoryId: number
  slug: string
  videoIds: number[]
  names: [string, string]
}): DuelState {
  return {
    ...input,
    index: 0,
    turn: 0,
    score: [0, 0],
    misses: [0, 0],
    sceneDone: false,
    turnsPlayed: 0,
    finished: false,
    winner: null,
  }
}

const other = (p: PlayerIndex): PlayerIndex => (p === 0 ? 1 : 0)

function finish(state: DuelState) {
  state.finished = true
  const [a, b] = state.score
  state.winner = a === b ? 'draw' : a > b ? 0 : 1
}

/** Aplica o palpite do jogador da vez. Devolve um novo estado (o original não muda). */
export function applyGuess(
  state: DuelState,
  correct: boolean
): { state: DuelState; by: PlayerIndex; event: 'hit' | 'miss' } {
  const by = state.turn
  if (state.finished || state.sceneDone) return { state, by, event: 'miss' }

  const next: DuelState = {
    ...state,
    score: [...state.score],
    misses: [...state.misses],
  }

  if (correct) {
    next.score[by]++
    next.sceneDone = true
  } else {
    next.misses[by]++
    if (next.misses[0] >= DUEL_MISSES_PER_PLAYER && next.misses[1] >= DUEL_MISSES_PER_PLAYER) {
      next.sceneDone = true
    }
  }

  next.turnsPlayed++
  next.turn = other(by)

  // rodada completa (os dois jogaram o mesmo número de vezes): confere se alguém chegou a 3
  if (next.turnsPlayed % 2 === 0 && Math.max(...next.score) >= DUEL_TARGET) finish(next)

  return { state: next, by, event: correct ? 'hit' : 'miss' }
}

/** Passa para a próxima cena (só depois que a atual foi revelada). */
export function advanceScene(state: DuelState): DuelState {
  if (state.finished || !state.sceneDone) return state

  const next: DuelState = { ...state, score: [...state.score], misses: [0, 0] }
  next.index++
  next.sceneDone = false
  if (next.index >= next.videoIds.length) finish(next)
  return next
}

/** O J2 está na última chance: o J1 já chegou a 3 e o jogo só termina depois da vez dele. */
export function isLastChance(state: DuelState) {
  return !state.finished && state.turn === 1 && state.score[0] >= DUEL_TARGET
}
