import { cuid } from '@adonisjs/core/helpers'
import app from '@adonisjs/core/services/app'
import { unlink } from 'node:fs/promises'
import type { MultipartFile } from '@adonisjs/core/bodyparser'

const DIR = 'uploads/avatars'

/** Regras da foto de perfil: imagem pequena, em formato comum. */
export const AVATAR_RULES = { size: '2mb', extnames: ['jpg', 'jpeg', 'png', 'webp'] }
export const AVATAR_ERROR = 'A foto precisa ser JPG, PNG ou WebP e ter até 2 MB.'

export default class AvatarStorage {
  /** Salva a foto em public/uploads/avatars e devolve o caminho público. */
  static async save(file: MultipartFile) {
    const name = `${cuid()}.${file.extname}`
    await file.move(app.makePath('public', DIR), { name })
    return `/${DIR}/${name}`
  }

  static async remove(publicPath: string) {
    try {
      await unlink(app.makePath('public', publicPath))
    } catch {
      // arquivo já não existe
    }
  }
}
