import type { HttpContext } from '@adonisjs/core/http'
import User from '#models/user'

const PER_PAGE = 10

/** Listar Usuários (BO): usuários cadastrados, com busca e paginação. */
export default class AdminUsersController {
  async index({ view, request }: HttpContext) {
    const page = Math.max(1, Number(request.input('page', 1)) || 1)
    const busca = String(request.input('busca', '')).trim()

    const users = await User.query()
      .withCount('matches')
      .if(busca, (q) =>
        q.where((sub) =>
          sub.whereILike('full_name', `%${busca}%`).orWhereILike('email', `%${busca}%`)
        )
      )
      .orderBy('created_at', 'desc')
      .paginate(page, PER_PAGE)

    users.baseUrl('/admin/usuarios').queryString(busca ? { busca } : {})

    return view.render('pages/admin/users/index', { title: 'Usuários', users, busca })
  }
}
