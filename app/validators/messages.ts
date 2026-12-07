import { SimpleMessagesProvider } from '@vinejs/vine'

/**
 * Mensagens de validação em português, usadas por todos os validadores.
 * O VineJS troca {{ field }} pelo nome amigável definido em `fields`.
 */
const messages = {
  required: 'Preencha o campo {{ field }}.',
  string: 'O campo {{ field }} precisa ser um texto.',
  email: 'Informe um e-mail válido.',
  minLength: 'O campo {{ field }} precisa ter ao menos {{ min }} caracteres.',
  maxLength: 'O campo {{ field }} pode ter no máximo {{ max }} caracteres.',
  confirmed: 'A confirmação da senha não confere.',
  number: 'O campo {{ field }} precisa ser um número.',
  min: 'Escolha uma opção válida em {{ field }}.',
  url: 'Informe uma URL válida.',
  boolean: 'O campo {{ field }} é inválido.',
}

const fields = {
  fullName: 'nome',
  email: 'e-mail',
  password: 'senha',
  password_confirmation: 'confirmação da senha',
  currentPassword: 'senha atual',
  categoryId: 'categoria',
  name: 'nome do atleta',
  photoUrl: 'foto',
  removeAvatar: 'remover foto',
  p1: 'nome do jogador 1',
  p2: 'nome do jogador 2',
}

export function ptMessagesProvider() {
  return new SimpleMessagesProvider(messages, fields)
}
