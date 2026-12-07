import type { HttpContext } from '@adonisjs/core/http'
import User from '#models/user'
import { loginValidator, registerValidator } from '#validators/auth'

export default class AuthController {
  showLogin({ view }: HttpContext) {
    return view.render('pages/auth/login', { title: 'Entrar' })
  }

  async login({ request, response, auth, session }: HttpContext) {
    // se os dados forem inválidos, o Adonis volta ao formulário com os erros de cada campo
    const { email, password } = await request.validateUsing(loginValidator)

    try {
      const user = await User.verifyCredentials(email, password)
      await auth.use('web').login(user)
      return response.redirect(user.role === 'admin' ? '/admin/videos' : '/')
    } catch {
      session.flash('error', 'E-mail ou senha inválidos.')
      session.flash('email', email)
      return response.redirect().back()
    }
  }

  showRegister({ view }: HttpContext) {
    return view.render('pages/auth/register', { title: 'Cadastrar-se' })
  }

  async register({ request, response, auth, session }: HttpContext) {
    const { fullName, email, password } = await request.validateUsing(registerValidator)

    if (await User.findBy('email', email)) {
      session.flash('error', 'Esse e-mail já está cadastrado.')
      session.flash('fullName', fullName)
      session.flash('email', email)
      return response.redirect().back()
    }

    // quem se cadastra pelo site é sempre jogador; o admin vem do seeder
    const user = await User.create({ fullName, email, password, role: 'player' })
    await auth.use('web').login(user)
    return response.redirect('/')
  }

  async logout({ auth, response }: HttpContext) {
    await auth.use('web').logout()
    return response.redirect('/')
  }
}
