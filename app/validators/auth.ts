import vine from '@vinejs/vine'
import { ptMessagesProvider } from '#validators/messages'

export const registerValidator = vine.compile(
  vine.object({
    fullName: vine.string().trim().minLength(2).maxLength(80),
    email: vine.string().trim().toLowerCase().email().maxLength(254),
    // exige o campo "password_confirmation" igual à senha
    password: vine.string().minLength(8).maxLength(64).confirmed(),
  })
)
registerValidator.messagesProvider = ptMessagesProvider()

export const loginValidator = vine.compile(
  vine.object({
    email: vine.string().trim().toLowerCase().email(),
    password: vine.string(),
  })
)
loginValidator.messagesProvider = ptMessagesProvider()
