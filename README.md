# SportGuess (AdonisJS 6 + TypeScript + PostgreSQL)

Jogo de adivinhação sobre esporte: o jogador assiste a um vídeo bem borrado e tenta acertar o atleta.
A cada erro o vídeo fica mais nítido. Atletas e fotos vêm da API TheSportsDB; os vídeos são enviados pelo administrador.

## Perfis de acesso

| Perfil | O que faz |
|---|---|
| **Visitante** (sem conta) | Joga solo ou em 2 jogadores (`/jogar/futebol`, `/jogar/nba`, `/jogar/ufc`). Nada é salvo. |
| **Jogador** (cadastrado) | Joga e a pontuação é salva. Acessa `/ranking`, `/perfil` e `/perfil/editar`. |
| **Administrador** | Só administra: `/admin/videos`, `/admin/atletas`, `/admin/usuarios`. Não joga. |

## Como rodar

```bash
npm install
cp .env.example .env          # preencha o banco e gere a chave: node ace generate:key
# crie o banco no PostgreSQL (ex.: sportguess) e confira DB_* no .env
node ace migration:run
node ace db:seed              # cria as categorias e o admin de demonstração
npm run dev                   # http://localhost:3333
```

Admin de demonstração: `admin@sportguess.com` / `admin123` (apenas para testes).

Variável opcional: `SPORTSDB_KEY` (chave da TheSportsDB; a gratuita é `123`).

## Artefatos da disciplina

### Entrega parcial

| Artefato do professor | Como ficou no SportGuess | Onde |
|---|---|---|
| Cadastro | Cadastrar-se (jogador) | `/cadastro` |
| Listar Usuários (BO) | Listagem de usuários com busca e paginação | `/admin/usuarios` |
| Listar Vídeos (BO) | Listagem de vídeos com busca, filtro por categoria e paginação | `/admin/videos` |
| Buscar Vídeos | **Adaptado:** o sistema busca e sorteia os vídeos de uma categoria para a partida (Jogar Partida). A busca manual existe no BO, na lista de vídeos | `/jogar/:categoria` |
| Detalhar Vídeos | Detalhes do vídeo: player sem blur, atleta, categoria e data | `/admin/videos/:id` |
| Enviar Vídeo | Cadastrar Vídeo (upload mp4/webm), com atleta vindo da API | `/admin/videos/novo` |

### Entrega final

| Artefato do professor | Como ficou no SportGuess | Onde |
|---|---|---|
| Remover Vídeo | Remove o registro e o arquivo | botão em `/admin/videos` |
| Meu Perfil | Dados, pontos totais e últimas partidas | `/perfil` |
| Editar Perfil | Nome, e-mail e troca de senha (exige a senha atual) | `/perfil/editar` |
| Login | Login por sessão | `/login` |
| Extra 1 | **Paginação** (vídeos, atletas e usuários) | componente `pagination` |
| Extra 2 | **Testes** automatizados (51 testes) + pipeline de CI | `tests/unit`, `.github/workflows/ci.yml` |
| Extra 3 (opcional) | **Nova tela/caso de uso:** modo 2 Jogadores (duelo) | `/jogar/:categoria` → 2 Jogadores, `/duelo` |

Observação: *Listar Atletas* (`/admin/atletas`) continua existindo como tela adicional. Os atletas não são
cadastrados à mão: nascem sozinhos ao associar um vídeo a eles.

## Foto de perfil

Opcional. O jogador envia uma foto (JPG, PNG ou WebP, até 2 MB) em **Editar perfil**. Ela aparece no menu, na home, no perfil e no ranking.
Sem foto, aparece a inicial do nome. As fotos ficam em `public/uploads/avatars/` e o caminho vai para a coluna `users.avatar_path`.

## Vídeos

Use vídeos **horizontais (16:9), 1280×720, de 5 a 10 segundos**, em mp4 ou webm, com até 25 MB. Ao escolher o arquivo no formulário,
a tela mostra a resolução, a duração e o tamanho, com avisos. O quadro do jogo é 16:9, então o atleta não é cortado.
Para reduzir um vídeo: `ffmpeg -i entrada.mp4 -t 8 -vf "scale=1280:-2" -an -c:v libx264 -crf 28 -preset veryfast -movflags +faststart saida.mp4`

## Modo 2 Jogadores (duelo)

Depois de escolher a categoria, o jogador escolhe **Solo** ou **2 Jogadores**. No duelo, dois jogadores usam o mesmo computador:

- cada turno é um palpite, e a vez passa de um jogador para o outro;
- acerto: +1 ponto, a cena é revelada e a próxima começa com o outro jogador;
- erro: a mesma cena continua, **sem diminuir o blur**, e a vez passa;
- se cada jogador errar 3 vezes na mesma cena, ela é revelada e ninguém pontua;
- vence quem chegar a 3 pontos, e o placar só é conferido no fim de cada rodada completa. Por isso, quando o Jogador 1 chega a 3, o Jogador 2 tem a **última chance**, e o **3 x 3 é empate**;
- se as cenas acabarem antes, vence quem tem mais pontos (iguais = empate);
- precisa de pelo menos 3 vídeos na categoria; o duelo não entra no ranking.

As regras estão em `app/services/duel_service.ts` (funções puras, com testes em `tests/unit/duel.spec.ts`).

## Requisitos obrigatórios

- **Estilização:** Bootstrap 5.3 (tema escuro) + CSS próprio em `public/css/app.css`.
- **JavaScript no cliente:** `public/js/game.js` (partida, sugestões, blur) e `public/js/athlete-picker.js` (busca de atleta no admin).
- **Componentização e layout:** componentes Edge em `resources/views/components` (`layout.app`, `form.field`, `pagination`, `categoryGrid`, `categoryCard`, `avatar`, `flash`).
- **Autenticação e autorização:** sessão (`@adonisjs/auth`), middleware `role` para separar jogador e admin, e `user_context` para o visitante.
- **Validação dos dados:** VineJS em `app/validators`, com mensagens em português e erro por campo nas telas.
- **ORM:** Lucid (models em `app/models`, migrations em `database/migrations`).

## Qualidade

```bash
npm run typecheck   # TypeScript
npm run lint        # ESLint + Prettier
npm test            # testes unitários (Japa)
```

O GitHub Actions roda essas etapas, as migrations em um PostgreSQL temporário e o build a cada push e pull request.
