import vine from '@vinejs/vine'
import { ptMessagesProvider } from '#validators/messages'

/**
 * Campos do atleta no formulário de vídeo (o arquivo é validado à parte, no controller).
 * O atleta vem de uma destas formas: já cadastrado (athleteId), vindo da API (externalId)
 * ou digitado à mão (name).
 */
export const videoAthleteValidator = vine.compile(
  vine.object({
    categoryId: vine.number().min(1).withoutDecimals(),
    athleteId: vine.number().min(1).withoutDecimals().optional(),
    externalId: vine.string().trim().maxLength(30).optional(),
    name: vine.string().trim().minLength(2).maxLength(120).optional(),
    photoUrl: vine.string().trim().url().maxLength(500).optional(),
  })
)
videoAthleteValidator.messagesProvider = ptMessagesProvider()
