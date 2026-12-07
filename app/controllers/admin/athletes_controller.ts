import type { HttpContext } from '@adonisjs/core/http'
import Athlete from '#models/athlete'
import Category from '#models/category'
import SportsApiService, { describeApiError } from '#services/sports_api_service'

const PER_PAGE = 10

/**
 * Atletas não são cadastrados à mão: nascem sozinhos quando o admin associa um vídeo
 * (ver athlete_resolver). Aqui ficam a listagem e a busca usada pelo formulário do vídeo.
 */
export default class AdminAthletesController {
  async index({ view, request }: HttpContext) {
    const page = Math.max(1, Number(request.input('page', 1)) || 1)

    const athletes = await Athlete.query()
      .preload('category')
      .withCount('videos')
      .orderBy('name')
      .paginate(page, PER_PAGE)
    athletes.baseUrl('/admin/atletas')

    return view.render('pages/admin/athletes/index', { title: 'Atletas', athletes })
  }

  /** JSON para o autocomplete do formulário de vídeo: atletas já salvos + resultados da API. */
  async search({ request, response }: HttpContext) {
    const q = String(request.input('q', '')).trim()
    const slug = String(request.input('categoria', '')).trim()
    if (q.length < 2) return response.json({ results: [], error: null })

    const category = await Category.findBy('slug', slug)
    const local = category
      ? await Athlete.query()
          .where('category_id', category.id)
          .whereILike('name', `%${q}%`)
          .limit(5)
      : []

    const results: any[] = local.map((a) => ({
      athleteId: a.id,
      externalId: a.externalId,
      name: a.name,
      photoUrl: a.photoUrl,
      team: null,
    }))

    let error: string | null = null
    if (q.length >= 3) {
      try {
        const known = new Set(local.map((a) => a.externalId).filter(Boolean))
        for (const p of await new SportsApiService().search(q, slug)) {
          if (!known.has(p.externalId)) results.push({ athleteId: null, ...p })
        }
      } catch (e) {
        error = describeApiError(e)
      }
    }

    return response.json({ results, error })
  }
}
