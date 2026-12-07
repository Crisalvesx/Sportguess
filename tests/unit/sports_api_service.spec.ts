import { test } from '@japa/runner'
import SportsApiService, { describeApiError } from '#services/sports_api_service'

type Player = Record<string, string | null>

const player = (over: Player = {}): Player => ({
  idPlayer: '1',
  strPlayer: 'Fulano',
  strTeam: 'Time',
  strSport: 'Soccer',
  strThumb: null,
  strCutout: null,
  ...over,
})

/** Troca o fetch global por uma resposta de mentira e devolve a lista de URLs chamadas. */
function mockFetch(cleanup: (fn: () => void) => void, body: unknown, status = 200): string[] {
  const calls: string[] = []
  const original = globalThis.fetch
  globalThis.fetch = (async (url: string) => {
    calls.push(String(url))
    return new Response(JSON.stringify(body), { status })
  }) as typeof fetch
  cleanup(() => {
    globalThis.fetch = original
  })
  return calls
}

// Cada teste usa um nome diferente porque o serviço guarda respostas em cache por 10 minutos.
test.group('SportsApiService', () => {
  test('monta a URL com o nome separado por underscore', async ({ assert, cleanup }) => {
    const calls = mockFetch(cleanup, { player: [player({ strSport: 'Fighting' })] })
    await new SportsApiService().search('  Anderson   Silva ', 'ufc')
    assert.lengthOf(calls, 1)
    assert.include(calls[0], 'searchplayers.php?p=Anderson_Silva')
  })

  test('filtra pelo esporte da categoria', async ({ assert, cleanup }) => {
    mockFetch(cleanup, {
      player: [
        player({ idPlayer: '10', strPlayer: 'Jogador de Futebol', strSport: 'Soccer' }),
        player({ idPlayer: '20', strPlayer: 'Lutador', strSport: 'Fighting' }),
      ],
    })
    const ufc = await new SportsApiService().search('filtro esporte', 'ufc')
    assert.deepEqual(
      ufc.map((p) => p.name),
      ['Lutador']
    )
  })

  test('sem categoria devolve todos os esportes', async ({ assert, cleanup }) => {
    mockFetch(cleanup, {
      player: [player({ strSport: 'Soccer' }), player({ idPlayer: '2', strSport: 'Basketball' })],
    })
    const all = await new SportsApiService().search('sem categoria')
    assert.lengthOf(all, 2)
  })

  test('converte os campos e prefere o recorte à miniatura', async ({ assert, cleanup }) => {
    mockFetch(cleanup, {
      player: [
        player({
          idPlayer: '34215679',
          strPlayer: 'Alex Pereira',
          strTeam: 'UFC Heavyweight',
          strSport: 'Fighting',
          strThumb: 'https://x/thumb.jpg',
          strCutout: 'https://x/cutout.png',
        }),
      ],
    })
    const [athlete] = await new SportsApiService().search('mapeamento', 'ufc')
    assert.deepEqual(athlete, {
      externalId: '34215679',
      name: 'Alex Pereira',
      team: 'UFC Heavyweight',
      sport: 'Fighting',
      photoUrl: 'https://x/cutout.png',
    })
  })

  test('a foto é opcional', async ({ assert, cleanup }) => {
    mockFetch(cleanup, { player: [player({ strSport: 'Fighting' })] })
    const [athlete] = await new SportsApiService().search('sem foto', 'ufc')
    assert.isNull(athlete.photoUrl)
  })

  test('resposta sem jogadores vira lista vazia', async ({ assert, cleanup }) => {
    mockFetch(cleanup, { player: null })
    assert.deepEqual(await new SportsApiService().search('ninguem aqui'), [])
  })

  test('busca curta demais não chama a API', async ({ assert, cleanup }) => {
    const calls = mockFetch(cleanup, { player: [] })
    assert.deepEqual(await new SportsApiService().search('a'), [])
    assert.lengthOf(calls, 0)
  })

  test('repetir a mesma busca usa o cache', async ({ assert, cleanup }) => {
    const calls = mockFetch(cleanup, { player: [player()] })
    const service = new SportsApiService()
    await service.search('busca repetida')
    await service.search('Busca Repetida')
    assert.lengthOf(calls, 1)
  })

  test('limite de requisições da API vira um erro amigável', async ({ assert, cleanup }) => {
    mockFetch(cleanup, {}, 429)
    try {
      await new SportsApiService().search('limite estourado')
      assert.fail('deveria ter lançado erro')
    } catch (error) {
      assert.include(describeApiError(error), 'Aguarde')
    }
  })

  test('outros erros viram uma mensagem genérica', ({ assert }) => {
    assert.equal(describeApiError(new Error('HTTP_500')), 'Não foi possível consultar a API agora.')
  })
})
