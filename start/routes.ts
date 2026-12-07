import router from '@adonisjs/core/services/router'
import { middleware } from '#start/kernel'

const HomeController = () => import('#controllers/home_controller')
const AuthController = () => import('#controllers/auth_controller')
const GameController = () => import('#controllers/game_controller')
const RankingController = () => import('#controllers/ranking_controller')
const ProfileController = () => import('#controllers/profile_controller')
const DuelController = () => import('#controllers/duel_controller')
const AdminVideosController = () => import('#controllers/admin/videos_controller')
const AdminAthletesController = () => import('#controllers/admin/athletes_controller')
const AdminUsersController = () => import('#controllers/admin/users_controller')

// ---------- Público (visitante, jogador) ----------
router.get('/', [HomeController, 'index'])

router.get('/jogar', [GameController, 'categories'])
router.get('/jogar/partida', [GameController, 'play'])
router.get('/jogar/resultado', [GameController, 'result'])
router.get('/jogar/sugestoes', [GameController, 'suggest'])
router.post('/jogar/palpite', [GameController, 'guess'])
router.post('/jogar/proxima', [GameController, 'next'])
// 2 Jogadores (mesmo computador)
router.get('/duelo', [DuelController, 'play'])
router.get('/duelo/resultado', [DuelController, 'result'])
router.post('/duelo/palpite', [DuelController, 'guess'])
router.post('/duelo/proxima', [DuelController, 'next'])

// /jogar/futebol (escolher o modo), /jogar/futebol/solo e /jogar/futebol/duelo
router.get('/jogar/:slug', [GameController, 'mode'])
router.get('/jogar/:slug/solo', [GameController, 'start'])
router.post('/jogar/:slug/duelo', [DuelController, 'start'])

// ---------- Autenticação ----------
router.get('/login', [AuthController, 'showLogin']).use(middleware.guest())
router.post('/login', [AuthController, 'login']).use(middleware.guest())
router.get('/cadastro', [AuthController, 'showRegister']).use(middleware.guest())
router.post('/cadastro', [AuthController, 'register']).use(middleware.guest())
router.post('/logout', [AuthController, 'logout'])

// ---------- Só jogador cadastrado ----------
router
  .group(() => {
    router.get('/ranking', [RankingController, 'ranking'])
    router.get('/perfil', [ProfileController, 'show'])
    router.get('/perfil/editar', [ProfileController, 'edit'])
    router.post('/perfil', [ProfileController, 'update'])
  })
  .use([middleware.auth(), middleware.role({ role: 'player' })])

// ---------- Só administrador ----------
router
  .group(() => {
    router.get('/', async ({ response }) => response.redirect('/admin/videos'))

    router.get('/videos', [AdminVideosController, 'index'])
    router.get('/videos/novo', [AdminVideosController, 'create'])
    router.post('/videos', [AdminVideosController, 'store'])
    router.get('/videos/:id', [AdminVideosController, 'show'])
    router.get('/videos/:id/editar', [AdminVideosController, 'edit'])
    router.post('/videos/:id', [AdminVideosController, 'update'])
    router.post('/videos/:id/remover', [AdminVideosController, 'destroy'])

    router.get('/usuarios', [AdminUsersController, 'index'])

    router.get('/atletas', [AdminAthletesController, 'index'])
    router.get('/atletas/buscar', [AdminAthletesController, 'search'])
  })
  .prefix('/admin')
  .use([middleware.auth(), middleware.role({ role: 'admin' })])
