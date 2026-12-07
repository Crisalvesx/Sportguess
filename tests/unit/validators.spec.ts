import { test } from '@japa/runner'
import { registerValidator, loginValidator } from '#validators/auth'
import { updateProfileValidator } from '#validators/profile'
import { videoAthleteValidator } from '#validators/video'

/** Roda o validador e devolve só as mensagens de erro (lista vazia se for válido). */
async function errorMessages(run: Promise<unknown>): Promise<string[]> {
  try {
    await run
    return []
  } catch (error: any) {
    return error.messages.map((m: { message: string }) => m.message)
  }
}

const validRegister = {
  fullName: 'Maria Souza',
  email: 'maria@exemplo.com',
  password: 'segredo123',
  password_confirmation: 'segredo123',
}

test.group('validação: cadastro', () => {
  test('aceita dados válidos e normaliza nome e e-mail', async ({ assert }) => {
    const data = await registerValidator.validate({
      ...validRegister,
      fullName: '  Maria Souza  ',
      email: '  MARIA@Exemplo.COM ',
    })
    assert.equal(data.fullName, 'Maria Souza')
    assert.equal(data.email, 'maria@exemplo.com')
  })

  test('exige o nome (campo vazio chega como null)', async ({ assert }) => {
    const messages = await errorMessages(
      registerValidator.validate({ ...validRegister, fullName: null })
    )
    assert.include(messages, 'Preencha o campo nome.')
  })

  test('recusa nome com menos de 2 letras', async ({ assert }) => {
    const messages = await errorMessages(
      registerValidator.validate({ ...validRegister, fullName: 'M' })
    )
    assert.include(messages, 'O campo nome precisa ter ao menos 2 caracteres.')
  })

  test('recusa e-mail inválido', async ({ assert }) => {
    const messages = await errorMessages(
      registerValidator.validate({ ...validRegister, email: 'isso-nao-e-email' })
    )
    assert.include(messages, 'Informe um e-mail válido.')
  })

  test('recusa senha curta', async ({ assert }) => {
    const messages = await errorMessages(
      registerValidator.validate({
        ...validRegister,
        password: '123',
        password_confirmation: '123',
      })
    )
    assert.include(messages, 'O campo senha precisa ter ao menos 8 caracteres.')
  })

  test('recusa confirmação de senha diferente', async ({ assert }) => {
    const messages = await errorMessages(
      registerValidator.validate({ ...validRegister, password_confirmation: 'outra-coisa' })
    )
    assert.include(messages, 'A confirmação da senha não confere.')
  })
})

test.group('validação: login', () => {
  test('aceita e-mail e senha', async ({ assert }) => {
    const data = await loginValidator.validate({ email: 'MARIA@exemplo.com', password: 'x' })
    assert.equal(data.email, 'maria@exemplo.com')
  })

  test('exige a senha', async ({ assert }) => {
    const messages = await errorMessages(loginValidator.validate({ email: 'maria@exemplo.com' }))
    assert.include(messages, 'Preencha o campo senha.')
  })
})

test.group('validação: editar perfil', () => {
  test('a troca de senha é opcional', async ({ assert }) => {
    const data = await updateProfileValidator.validate({
      fullName: 'Maria Souza',
      email: 'maria@exemplo.com',
      password: null,
      currentPassword: null,
    })
    assert.isUndefined(data.password)
  })

  test('nova senha exige confirmação igual', async ({ assert }) => {
    const messages = await errorMessages(
      updateProfileValidator.validate({
        fullName: 'Maria Souza',
        email: 'maria@exemplo.com',
        currentPassword: 'antiga123',
        password: 'novasenha123',
        password_confirmation: 'diferente123',
      })
    )
    assert.include(messages, 'A confirmação da senha não confere.')
  })
})

test.group('validação: atleta do vídeo', () => {
  test('aceita atleta vindo da API e converte a categoria para número', async ({ assert }) => {
    const data = await videoAthleteValidator.validate({
      categoryId: '3',
      externalId: '34215679',
      name: 'Alex Pereira',
      photoUrl: 'https://r2.thesportsdb.com/images/media/player/cutout/x.png',
    })
    assert.strictEqual(data.categoryId, 3)
    assert.equal(data.externalId, '34215679')
  })

  test('campos opcionais vazios (null) não dão erro', async ({ assert }) => {
    const data = await videoAthleteValidator.validate({
      categoryId: 2,
      athleteId: 7,
      externalId: null,
      name: null,
      photoUrl: null,
    })
    assert.strictEqual(data.athleteId, 7)
  })

  test('recusa categoria inválida', async ({ assert }) => {
    const messages = await errorMessages(videoAthleteValidator.validate({ categoryId: 0 }))
    assert.include(messages, 'Escolha uma opção válida em categoria.')
  })

  test('recusa foto que não é URL', async ({ assert }) => {
    const messages = await errorMessages(
      videoAthleteValidator.validate({ categoryId: 1, name: 'Fulano', photoUrl: 'nao-e-url' })
    )
    assert.include(messages, 'Informe uma URL válida.')
  })
})

test.group('validação: foto de perfil', () => {
  test('o checkbox "remover foto" marcado vira verdadeiro', async ({ assert }) => {
    const data = await updateProfileValidator.validate({
      fullName: 'Maria Souza',
      email: 'maria@exemplo.com',
      removeAvatar: 'on',
    })
    assert.isTrue(data.removeAvatar)
  })

  test('sem o checkbox o campo é opcional', async ({ assert }) => {
    const data = await updateProfileValidator.validate({
      fullName: 'Maria Souza',
      email: 'maria@exemplo.com',
    })
    assert.isUndefined(data.removeAvatar)
  })
})
