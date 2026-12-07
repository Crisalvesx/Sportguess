import type { HttpContext } from '@adonisjs/core/http'
import Category from '#models/category'
import Video from '#models/video'
import VideoStorage from '#services/video_storage'
import resolveAthlete from '#services/athlete_resolver'
import { videoAthleteValidator } from '#validators/video'

const FILE_RULES = { size: '25mb', extnames: ['mp4', 'webm'] }
const PER_PAGE = 8
const VIDEO_ERROR = 'O vídeo precisa ser mp4 ou webm e ter até 25 MB.'

export default class AdminVideosController {
  /** Listar Vídeos (BO): com busca por atleta, filtro por categoria e paginação. */
  async index({ view, request }: HttpContext) {
    const page = Math.max(1, Number(request.input('page', 1)) || 1)
    const busca = String(request.input('busca', '')).trim()
    const categoria = String(request.input('categoria', '')).trim()

    const videos = await Video.query()
      .preload('athlete', (q) => q.preload('category'))
      .if(busca, (q) => q.whereHas('athlete', (a) => a.whereILike('name', `%${busca}%`)))
      .if(categoria, (q) =>
        q.whereHas('athlete', (a) => a.whereHas('category', (c) => c.where('slug', categoria)))
      )
      .orderBy('id', 'desc')
      .paginate(page, PER_PAGE)

    videos.baseUrl('/admin/videos').queryString({
      ...(busca ? { busca } : {}),
      ...(categoria ? { categoria } : {}),
    })

    const categories = await Category.query().orderBy('id')
    return view.render('pages/admin/videos/index', {
      title: 'Gerenciar vídeos',
      videos,
      categories,
      busca,
      categoria,
    })
  }

  /** Detalhar Vídeo (BO): vídeo sem blur, atleta, categoria e data de envio. */
  async show({ params, view }: HttpContext) {
    const video = await Video.query()
      .where('id', params.id)
      .preload('athlete', (q) => q.preload('category'))
      .firstOrFail()

    return view.render('pages/admin/videos/show', { title: 'Detalhes do vídeo', video })
  }

  async create({ view }: HttpContext) {
    const categories = await Category.query().orderBy('id')
    return view.render('pages/admin/videos/form', { title: 'Novo vídeo', video: null, categories })
  }

  async store({ request, response, session }: HttpContext) {
    const data = await request.validateUsing(videoAthleteValidator)

    const file = request.file('video', FILE_RULES)
    if (!file) return this.fail(session, response, 'Envie o arquivo do vídeo (mp4 ou webm).')
    if (!file.isValid) {
      return this.fail(session, response, VIDEO_ERROR)
    }

    const athlete = await resolveAthlete(data)
    if (!athlete) return this.fail(session, response, 'Escolha o atleta na lista ou digite o nome.')

    const filePath = await VideoStorage.save(file)
    await Video.create({ athleteId: athlete.id, filePath })

    session.flash('success', `Vídeo de ${athlete.name} cadastrado.`)
    return response.redirect('/admin/videos')
  }

  async edit({ params, view }: HttpContext) {
    const video = await Video.query().where('id', params.id).preload('athlete').firstOrFail()
    const categories = await Category.query().orderBy('id')
    return view.render('pages/admin/videos/form', { title: 'Editar vídeo', video, categories })
  }

  async update({ params, request, response, session }: HttpContext) {
    const video = await Video.findOrFail(params.id)
    const data = await request.validateUsing(videoAthleteValidator)
    const file = request.file('video', FILE_RULES)

    if (file && !file.isValid) {
      return this.fail(session, response, VIDEO_ERROR)
    }

    const athlete = await resolveAthlete(data)
    if (!athlete) return this.fail(session, response, 'Escolha o atleta na lista ou digite o nome.')

    if (file) {
      const oldPath = video.filePath
      video.filePath = await VideoStorage.save(file)
      await VideoStorage.remove(oldPath)
    }
    video.athleteId = athlete.id
    await video.save()

    session.flash('success', 'Vídeo atualizado.')
    return response.redirect('/admin/videos')
  }

  async destroy({ params, response, session }: HttpContext) {
    const video = await Video.findOrFail(params.id)
    await VideoStorage.remove(video.filePath)
    await video.delete()

    session.flash('success', 'Vídeo removido.')
    return response.redirect('/admin/videos')
  }

  private fail(session: HttpContext['session'], response: HttpContext['response'], msg: string) {
    session.flash('error', msg)
    return response.redirect().back()
  }
}
