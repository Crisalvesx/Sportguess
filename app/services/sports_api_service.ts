import env from '#start/env'

export interface ApiAthlete {
  externalId: string
  name: string
  team: string | null
  sport: string | null
  photoUrl: string | null
}

/** Categoria do site -> esporte (strSport) na TheSportsDB. A API não filtra por esporte, então filtramos aqui. */
const SPORT_BY_SLUG: Record<string, string> = {
  futebol: 'Soccer',
  nba: 'Basketball',
  ufc: 'Fighting',
}

const TTL_MS = 10 * 60 * 1000
const cache = new Map<string, { at: number; data: ApiAthlete[] }>()

/**
 * Busca atletas na TheSportsDB (https://www.thesportsdb.com/documentation).
 * A chave fica no .env (SPORTSDB_KEY); a chave gratuita atual é "123".
 * No plano gratuito a busca devolve 1 resultado; no premium, até 10. O código serve para os dois.
 * As respostas ficam em cache por 10 minutos para poupar o limite de 30 requisições por minuto.
 */
export default class SportsApiService {
  async search(query: string, categorySlug?: string): Promise<ApiAthlete[]> {
    const q = query.trim().replace(/\s+/g, ' ')
    if (q.length < 2) return []

    const all = await this.fetchPlayers(q)
    const sport = categorySlug ? SPORT_BY_SLUG[categorySlug] : undefined
    return sport ? all.filter((p) => p.sport === sport) : all
  }

  private async fetchPlayers(q: string): Promise<ApiAthlete[]> {
    const cacheKey = q.toLowerCase()
    const hit = cache.get(cacheKey)
    if (hit && Date.now() - hit.at < TTL_MS) return hit.data

    const apiKey = env.get('SPORTSDB_KEY') || '123'
    const url = `https://www.thesportsdb.com/api/v1/json/${apiKey}/searchplayers.php?p=${encodeURIComponent(q.replace(/ /g, '_'))}`

    const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
    if (res.status === 429) throw new Error('RATE_LIMIT')
    if (!res.ok) throw new Error(`HTTP_${res.status}`)

    const data = (await res.json()) as { player: any[] | null }
    const list: ApiAthlete[] = (data.player ?? []).slice(0, 10).map((p) => ({
      externalId: String(p.idPlayer),
      name: p.strPlayer,
      team: p.strTeam ?? null,
      sport: p.strSport ?? null,
      photoUrl: p.strCutout || p.strThumb || null,
    }))

    if (cache.size > 500) cache.clear()
    cache.set(cacheKey, { at: Date.now(), data: list })
    return list
  }
}

export function describeApiError(error: unknown) {
  if (error instanceof Error && error.message === 'RATE_LIMIT') {
    return 'Muitas buscas em pouco tempo. Aguarde cerca de um minuto.'
  }
  return 'Não foi possível consultar a API agora.'
}
