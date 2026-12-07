import { test } from '@japa/runner'
import { blurFor, isCorrect, roundScore } from '#services/game_service'

test.group('game_service: palpite', () => {
  test('aceita nome completo, ignorando maiúsculas', ({ assert }) => {
    assert.isTrue(isCorrect('LIONEL MESSI', 'Lionel Messi'))
  })

  test('aceita só o sobrenome', ({ assert }) => {
    assert.isTrue(isCorrect('ronaldo', 'Cristiano Ronaldo'))
  })

  test('ignora acentos', ({ assert }) => {
    assert.isTrue(isCorrect('Pele', 'Pelé'))
  })

  test('recusa nome errado e palpite curto demais', ({ assert }) => {
    assert.isFalse(isCorrect('Neymar', 'Lionel Messi'))
    assert.isFalse(isCorrect('a', 'Lionel Messi'))
  })
})

test.group('game_service: pontuação e blur', () => {
  test('100 pontos de primeira, menos 25 por erro, mínimo de 10', ({ assert }) => {
    assert.equal(roundScore(1), 100)
    assert.equal(roundScore(2), 75)
    assert.equal(roundScore(3), 50)
    assert.equal(roundScore(4), 25)
    assert.equal(roundScore(5), 10)
  })

  test('o blur começa em 15px e cai 3px por erro', ({ assert }) => {
    assert.equal(blurFor(0, false), 15)
    assert.equal(blurFor(2, false), 9)
    assert.equal(blurFor(5, false), 0)
  })

  test('com a rodada encerrada o vídeo fica nítido', ({ assert }) => {
    assert.equal(blurFor(1, true), 0)
  })
})
