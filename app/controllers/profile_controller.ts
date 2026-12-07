import type { HttpContext } from '@adonisjs/core/http'
import hash from '@adonisjs/core/services/hash'
import db from '@adonisjs/lucid/services/db'
import Match from '#models/match'
import User from '#models/user'
import AvatarStorage, { AVATAR_ERROR, AVATAR_RULES } from '#services/avatar_storage'
import { updateProfileValidator } from '#validators/profile'

/** Meu Perfil e Editar Perfil (só jogador cadastrado). */
export default class ProfileController {
  async show({ view, auth }: HttpContext) {
    const user = auth.getUserOrFail()
    const matches = await Match.query()
      .where('user_id', user.id)
      .preload('category')
      .orderBy('created_at', 'desc')
      .limit(10)

    const totals = await db
      .from('matches')
      .where('user_id', user.id)
      .sum('score as total')
      .count('id as partidas')
      .first()

    return view.render('pages/profile', {
      title: 'Perfil',
      matches,
      total: totals?.total ?? 0,
      count: totals?.partidas ?? 0,
    })
  }

  edit({ view }: HttpContext) {
    return view.render('pages/profile_edit', { title: 'Editar perfil' })
  }

  async update({ request, response, auth, session }: HttpContext) {
    const user = auth.getUserOrFail()
    const data = await request.validateUsing(updateProfileValidator)

    const avatar = request.file('avatar', AVATAR_RULES)
    if (avatar && !avatar.isValid) {
      session.flash('error', AVATAR_ERROR)
      return response.redirect().back()
    }

    const other = await User.findBy('email', data.email)
    if (other && other.id !== user.id) {
      session.flash('error', 'Esse e-mail já está em uso por outra conta.')
      return response.redirect().back()
    }

    if (data.password) {
      const confirmed = data.currentPassword
        ? await hash.verify(user.password, data.currentPassword)
        : false
      if (!confirmed) {
        session.flash('error', 'Para trocar a senha, informe corretamente a senha atual.')
        return response.redirect().back()
      }
      user.password = data.password
    }

    // foto de perfil (opcional): trocar ou remover
    if (avatar) {
      const oldPath = user.avatarPath
      user.avatarPath = await AvatarStorage.save(avatar)
      if (oldPath) await AvatarStorage.remove(oldPath)
    } else if (data.removeAvatar && user.avatarPath) {
      await AvatarStorage.remove(user.avatarPath)
      user.avatarPath = null
    }

    user.fullName = data.fullName
    user.email = data.email
    await user.save()

    session.flash('success', 'Perfil atualizado.')
    return response.redirect('/perfil')
  }
}
