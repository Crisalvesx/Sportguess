import Athlete from '#models/athlete'
import Category from '#models/category'

export interface AthleteInput {
  athleteId?: number
  externalId?: string
  name?: string
  photoUrl?: string
  categoryId: number
}

/**
 * Descobre (ou cria) o atleta a partir do que o admin escolheu no formulário do vídeo.
 *  1) atleta que já está no banco (athleteId);
 *  2) atleta vindo da API (externalId): reaproveita se já existe, senão cria;
 *  3) nome digitado manualmente: reaproveita pelo nome na categoria, senão cria.
 * É assim que "Cadastrar Atleta" acontece sozinho dentro de "Cadastrar Vídeo".
 */
export default async function resolveAthlete(input: AthleteInput): Promise<Athlete | null> {
  if (input.athleteId) {
    const found = await Athlete.find(input.athleteId)
    if (found) return found
  }

  const category = await Category.find(input.categoryId)
  if (!category) return null

  const name = (input.name ?? '').trim()
  const externalId = (input.externalId ?? '').trim()
  const photo = (input.photoUrl ?? '').trim()
  const photoUrl = /^https?:\/\//i.test(photo) ? photo : null

  if (externalId) {
    const existing = await Athlete.findBy('external_id', externalId)
    if (existing) return existing
  }

  if (name.length < 2) return null

  if (!externalId) {
    const existing = await Athlete.query()
      .where('category_id', category.id)
      .whereRaw('lower(name) = ?', [name.toLowerCase()])
      .first()
    if (existing) return existing
  }

  return Athlete.create({
    name,
    categoryId: category.id,
    externalId: externalId || null,
    photoUrl,
  })
}
