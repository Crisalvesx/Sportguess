import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'

export default class RankingController {
  async ranking({ view }: HttpContext) {
    const result = await db
      .from('matches')
      .join('users', 'users.id', 'matches.user_id')
      .select('users.id', 'users.full_name', 'users.avatar_path')
      .sum('matches.score as total')
      .count('matches.id as partidas')
      .groupBy('users.id', 'users.full_name', 'users.avatar_path')
      .orderBy('total', 'desc')
      .limit(10)

    const rows = result.map((row) => ({
      ...row,
      initial: (row.full_name || '?').charAt(0).toUpperCase(),
    }))

    return view.render('pages/ranking', { title: 'Ranking', rows })
  }
}
