import vine from '@vinejs/vine'
import { ptMessagesProvider } from '#validators/messages'

/** Nomes opcionais dos dois jogadores no modo 2 Jogadores. */
export const duelStartValidator = vine.compile(
  vine.object({
    p1: vine.string().trim().maxLength(20).optional(),
    p2: vine.string().trim().maxLength(20).optional(),
  })
)
duelStartValidator.messagesProvider = ptMessagesProvider()
