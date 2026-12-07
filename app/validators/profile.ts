import vine from '@vinejs/vine'
import { ptMessagesProvider } from '#validators/messages'

/**
 * Editar perfil. A senha é opcional: se vier preenchida, exige confirmação
 * e o controller confere a senha atual antes de trocar.
 */
export const updateProfileValidator = vine.compile(
  vine.object({
    fullName: vine.string().trim().minLength(2).maxLength(80),
    email: vine.string().trim().toLowerCase().email().maxLength(254),
    currentPassword: vine.string().optional(),
    password: vine.string().minLength(8).maxLength(64).confirmed().optional(),
    // checkbox "Remover minha foto"
    removeAvatar: vine.boolean().optional(),
  })
)
updateProfileValidator.messagesProvider = ptMessagesProvider()
