import type { HttpContext } from '@adonisjs/core/http'
import Category from '#models/category'
import Video from '#models/video'
import { isCorrect, START_BLUR, shuffle } from '#services/game_service'
import {
  DUEL_MAX_SCENES,
  DUEL_MIN_VIDEOS,
  DUEL_MISSES_PER_PLAYER,
  DUEL_TARGET,
  advanceScene,
  applyGuess,
  isLastChance,
  newDuel,
  type DuelState,
} from '#services/duel_service'
import { duelStartValidator } from '#validators/duel'

/**
 * Modo 2 Jogadores: os dois jogam no mesmo computador, na mesma tela.
 * O estado do duelo fica na sessão e a resposta só sai do servidor quando a cena é revelada.
 * Nada é salvo no ranking.
 */
export default class DuelController {
  async start({ params, request, response, session }: HttpContext) {
    const category = await Category.findBy('slug', params.slug)
    if (!category) return response.redirect('/jogar')

    const { p1, p2 } = await request.validateUsing(duelStartValidator)

    const videos = await Video.query().whereHas('athlete', (q) =>
      q.where('category_id', category.id)
    )
    if (videos.length < DUEL_MIN_VIDEOS) {
      session.flash(
        'error',
        `O modo 2 Jogadores precisa de pelo menos ${DUEL_MIN_VIDEOS} vídeos na categoria (há ${videos.length}).`
      )
      return response.redirect(`/jogar/${category.slug}`)
    }

    const duel = newDuel({
      categoryId: category.id,
      slug: category.slug,
      videoIds: shuffle(videos.map((v) => v.id)).slice(0, DUEL_MAX_SCENES),
      names: [p1 || 'Jogador 1', p2 || 'Jogador 2'],
    })
    session.put('duel', duel)
    return response.redirect('/duelo')
  }

  async play({ view, response, session }: HttpContext) {
    const duel = session.get('duel') as DuelState | undefined
    if (!duel) return response.redirect('/jogar')
    if (duel.finished) return response.redirect('/duelo/resultado')

    const [video, category] = await Promise.all([
      this.currentVideo(duel),
      Category.findOrFail(duel.categoryId),
    ])

    return view.render('pages/game/duel', {
      title: 'Duelo',
      category,
      names: duel.names,
      score: duel.score,
      misses: duel.misses,
      turn: duel.turn,
      scene: duel.index + 1,
      sceneDone: duel.sceneDone,
      lastChance: isLastChance(duel),
      target: DUEL_TARGET,
      maxMisses: DUEL_MISSES_PER_PLAYER,
      blur: duel.sceneDone ? 0 : START_BLUR,
      videoUrl: video.filePath,
      athlete: duel.sceneDone ? this.athleteOf(video) : null,
      stateJson: JSON.stringify(this.publicState(duel)),
    })
  }

  async guess({ request, response, session }: HttpContext) {
    const duel = session.get('duel') as DuelState | undefined
    if (!duel || duel.finished) {
      return response.status(409).json({ error: 'Nenhum duelo em andamento.' })
    }
    if (duel.sceneDone) {
      return response.status(409).json({ error: 'Passe para a próxima cena.' })
    }

    const guess = String(request.input('guess', '')).trim()
    if (guess.length < 2) {
      return response.status(422).json({ error: 'Digite pelo menos 2 letras.' })
    }

    const video = await this.currentVideo(duel)
    const pickedId = String(request.input('externalId', '')).trim()
    const correct =
      (pickedId !== '' && video.athlete.externalId === pickedId) ||
      isCorrect(guess, video.athlete.name)

    const { state, by, event } = applyGuess(duel, correct)
    session.put('duel', state)

    const reveal = state.sceneDone || state.finished
    return response.json({
      ...this.publicState(state),
      by,
      event,
      blur: reveal ? 0 : START_BLUR,
      athlete: reveal ? this.athleteOf(video) : null,
    })
  }

  async next({ response, session }: HttpContext) {
    const duel = session.get('duel') as DuelState | undefined
    if (!duel) return response.status(409).json({ error: 'Nenhum duelo em andamento.' })

    if (duel.finished) return response.json({ finished: true, redirect: '/duelo/resultado' })
    if (!duel.sceneDone) return response.status(409).json({ error: 'A cena ainda não terminou.' })

    const state = advanceScene(duel)
    session.put('duel', state)
    if (state.finished) return response.json({ finished: true, redirect: '/duelo/resultado' })

    const video = await this.currentVideo(state)
    return response.json({
      ...this.publicState(state),
      finished: false,
      videoUrl: video.filePath,
      blur: START_BLUR,
    })
  }

  async result({ view, response, session }: HttpContext) {
    const duel = session.get('duel') as DuelState | undefined
    if (!duel || !duel.finished) return response.redirect('/jogar')

    const winnerName =
      duel.winner === 'draw' || duel.winner === null ? null : duel.names[duel.winner]
    return view.render('pages/game/duel_result', {
      title: 'Resultado do duelo',
      names: duel.names,
      score: duel.score,
      draw: duel.winner === 'draw',
      winnerName,
      slug: duel.slug,
      target: DUEL_TARGET,
    })
  }

  /** O que a página pode saber: nunca inclui o atleta da cena em andamento. */
  private publicState(duel: DuelState) {
    return {
      names: duel.names,
      score: duel.score,
      misses: duel.misses,
      turn: duel.turn,
      scene: duel.index + 1,
      sceneDone: duel.sceneDone,
      finished: duel.finished,
      winner: duel.winner,
      lastChance: isLastChance(duel),
      target: DUEL_TARGET,
      maxMisses: DUEL_MISSES_PER_PLAYER,
    }
  }

  private athleteOf(video: Video) {
    return { name: video.athlete.name, photoUrl: video.athlete.photoUrl }
  }

  private currentVideo(duel: DuelState) {
    return Video.query().where('id', duel.videoIds[duel.index]).preload('athlete').firstOrFail()
  }
}
