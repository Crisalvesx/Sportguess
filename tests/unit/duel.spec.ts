import { test } from '@japa/runner'
import {
  DUEL_TARGET,
  advanceScene,
  applyGuess,
  isLastChance,
  newDuel,
  type DuelState,
} from '#services/duel_service'
import { duelStartValidator } from '#validators/duel'

const fresh = (scenes = 9): DuelState =>
  newDuel({
    categoryId: 1,
    slug: 'nba',
    videoIds: Array.from({ length: scenes }, (_, i) => i + 1),
    names: ['Ana', 'Beto'],
  })

/** Joga uma lista de palpites (true = acerto) e passa de cena sozinho quando a cena termina. */
function play(start: DuelState, outcomes: boolean[]): DuelState {
  let state = start
  for (const correct of outcomes) {
    state = applyGuess(state, correct).state
    if (state.sceneDone && !state.finished) state = advanceScene(state)
  }
  return state
}

const HIT = true
const MISS = false

test.group('duelo: um turno', () => {
  test('começa com o jogador 1, zero a zero', ({ assert }) => {
    const state = fresh()
    assert.equal(state.turn, 0)
    assert.deepEqual(state.score, [0, 0])
    assert.isFalse(state.finished)
  })

  test('acerto vale 1 ponto, revela a cena e passa a vez', ({ assert }) => {
    const { state, by, event } = applyGuess(fresh(), HIT)
    assert.equal(by, 0)
    assert.equal(event, 'hit')
    assert.deepEqual(state.score, [1, 0])
    assert.isTrue(state.sceneDone)
    assert.equal(state.turn, 1)
  })

  test('erro mantém a mesma cena, não pontua e passa a vez', ({ assert }) => {
    const { state, event } = applyGuess(fresh(), MISS)
    assert.equal(event, 'miss')
    assert.deepEqual(state.score, [0, 0])
    assert.deepEqual(state.misses, [1, 0])
    assert.isFalse(state.sceneDone)
    assert.equal(state.index, 0)
    assert.equal(state.turn, 1)
  })

  test('não altera o estado original', ({ assert }) => {
    const original = fresh()
    applyGuess(original, HIT)
    assert.deepEqual(original.score, [0, 0])
    assert.equal(original.turn, 0)
  })

  test('com a cena revelada ou o jogo encerrado, o palpite é ignorado', ({ assert }) => {
    const revealed = applyGuess(fresh(), HIT).state
    assert.strictEqual(applyGuess(revealed, HIT).state, revealed)
  })
})

test.group('duelo: cenas', () => {
  test('3 erros de cada jogador revelam a cena sem pontuar', ({ assert }) => {
    let state = fresh()
    for (let i = 0; i < 5; i++) state = applyGuess(state, MISS).state
    assert.isFalse(state.sceneDone)
    state = applyGuess(state, MISS).state
    assert.isTrue(state.sceneDone)
    assert.deepEqual(state.score, [0, 0])
  })

  test('avançar zera os erros e troca o vídeo', ({ assert }) => {
    const revealed = applyGuess(fresh(), HIT).state
    const next = advanceScene(revealed)
    assert.equal(next.index, 1)
    assert.deepEqual(next.misses, [0, 0])
    assert.isFalse(next.sceneDone)
  })

  test('não avança enquanto a cena não foi revelada', ({ assert }) => {
    const state = fresh()
    assert.strictEqual(advanceScene(state), state)
  })
})

test.group('duelo: fim de jogo', () => {
  test('chegando a 3, o outro ainda tem a última chance', ({ assert }) => {
    // J1 acerta 3 cenas e J2 acerta 2: J1 chega a 3 no turno 5
    const state = play(fresh(), [HIT, HIT, HIT, HIT, HIT])
    assert.deepEqual(state.score, [3, 2])
    assert.isFalse(state.finished)
    assert.isTrue(isLastChance(state))
  })

  test('J2 erra a última chance: J1 vence', ({ assert }) => {
    const state = play(fresh(), [HIT, HIT, HIT, HIT, HIT, MISS])
    assert.isTrue(state.finished)
    assert.equal(state.winner, 0)
  })

  test('J2 acerta a última chance: empate em 3 x 3', ({ assert }) => {
    const state = play(fresh(), [HIT, HIT, HIT, HIT, HIT, HIT])
    assert.deepEqual(state.score, [DUEL_TARGET, DUEL_TARGET])
    assert.isTrue(state.finished)
    assert.equal(state.winner, 'draw')
  })

  test('J2 chega a 3 primeiro: o jogo acaba na hora, com rodada completa', ({ assert }) => {
    const state = play(fresh(), [MISS, HIT, MISS, HIT, MISS, HIT])
    assert.deepEqual(state.score, [0, 3])
    assert.isTrue(state.finished)
    assert.equal(state.winner, 1)
  })

  test('sem a última chance quando J1 ainda não chegou a 3', ({ assert }) => {
    assert.isFalse(isLastChance(play(fresh(), [HIT, HIT, HIT])))
  })

  test('cenas acabando, vence quem tem mais pontos', ({ assert }) => {
    // 2 cenas: J1 acerta a primeira; na segunda ninguém acerta
    let state = play(fresh(2), [HIT])
    for (let i = 0; i < 6; i++) {
      state = applyGuess(state, MISS).state
      if (state.sceneDone && !state.finished) state = advanceScene(state)
    }
    assert.isTrue(state.finished)
    assert.equal(state.winner, 0)
  })

  test('cenas acabando com o placar igual, é empate', ({ assert }) => {
    const state = play(fresh(2), [HIT, HIT])
    assert.isTrue(state.finished)
    assert.deepEqual(state.score, [1, 1])
    assert.equal(state.winner, 'draw')
  })
})

test.group('duelo: nomes dos jogadores', () => {
  test('os nomes são opcionais', async ({ assert }) => {
    const data = await duelStartValidator.validate({ p1: null, p2: null })
    assert.isUndefined(data.p1)
  })

  test('aceita nomes e tira os espaços', async ({ assert }) => {
    const data = await duelStartValidator.validate({ p1: '  Ana ', p2: 'Beto' })
    assert.equal(data.p1, 'Ana')
  })

  test('recusa nome muito grande', async ({ assert }) => {
    try {
      await duelStartValidator.validate({ p1: 'x'.repeat(21), p2: 'Beto' })
      assert.fail('deveria ter falhado')
    } catch (error: any) {
      assert.equal(
        error.messages[0].message,
        'O campo nome do jogador 1 pode ter no máximo 20 caracteres.'
      )
    }
  })
})
