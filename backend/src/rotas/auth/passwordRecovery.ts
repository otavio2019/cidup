import { randomBytes } from 'node:crypto'
import { notifySafely, sendPasswordResetEmail } from '../../email.js'
import { passwordResetRateLimit } from '../../intermediarios/rateLimits.js'
import { hashPassword, hashResetToken } from '../../utilitarios/auth/passwords.js'
import { handlePrismaError } from '../../utilitarios/database/prismaErrors.js'
import { isRecord } from '../../utilitarios/validation.js'
import type { RouteContext } from '../context.js'

// ===== AUTENTICAÇÃO: RECUPERAÇÃO DE SENHA POR E-MAIL =====
// Telas ligadas: frontend/src/pages/auth/ForgotPasswordPage.tsx e ResetPasswordPage.tsx.
// O fluxo não usa CPF, fila administrativa ou senha temporária.

function frontendUrl() {
  return (process.env.FRONTEND_URL ?? process.env.FRONTEND_ORIGINS ?? 'http://localhost:5173')
    .split(',')[0]!
    .trim()
    .replace(/\/$/, '')
}

const genericResponse = {
  message: 'Se o e-mail estiver cadastrado, enviaremos as instruções de recuperação por e-mail.',
}

export function registerPasswordRecoveryRoutes({ app, database }: RouteContext) {
  // Solicita recuperação por e-mail. A resposta é genérica para não revelar se a conta existe.
  app.post('/api/auth/forgot-password', passwordResetRateLimit, async (request, response) => {
    const body = isRecord(request.body) ? request.body : {}
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255) {
      response.json(genericResponse)
      return
    }

    try {
      const user = await database.usuario.findUnique({
        where: { email },
        select: { id_usuario: true, email: true },
      })

      if (user) {
        // Só o hash é persistido; o token em texto claro existe apenas no link do e-mail.
        await database.password_reset_token.deleteMany({ where: { id_usuario: user.id_usuario } })
        const rawToken = randomBytes(32).toString('hex')
        await database.password_reset_token.create({
          data: {
            token_hash: hashResetToken(rawToken),
            id_usuario: user.id_usuario,
            expires_at: new Date(Date.now() + 30 * 60 * 1000),
          },
        })
        const resetUrl = `${frontendUrl()}/recuperar-senha/nova?token=${encodeURIComponent(rawToken)}`
        await notifySafely(() => sendPasswordResetEmail(user.email, resetUrl))
      }

      response.json(genericResponse)
    } catch (error) {
      handlePrismaError(error, response, 'forgot-password')
    }
  })

  // Troca a senha com o token de uso único enviado por e-mail.
  app.post('/api/auth/reset-password', passwordResetRateLimit, async (request, response) => {
    const body = isRecord(request.body) ? request.body : {}
    const token = typeof body.token === 'string' ? body.token.trim() : ''
    const password = body.password

    if (!/^[a-f0-9]{64}$/i.test(token) || typeof password !== 'string' || password.length < 6 || password.length > 1024) {
      response.status(400).json({ error: 'O link de recuperação é inválido ou a senha não atende aos requisitos.' })
      return
    }

    try {
      const resetToken = await database.password_reset_token.findUnique({
        where: { token_hash: hashResetToken(token) },
      })
      if (!resetToken || resetToken.used_at || resetToken.expires_at <= new Date()) {
        response.status(400).json({ error: 'O link de recuperação é inválido ou expirou.' })
        return
      }

      // Reivindica o token e troca a senha na mesma transação.
      const result = await database.$transaction(async (transaction) => {
        const claimed = await transaction.password_reset_token.updateMany({
          where: { id: resetToken.id, used_at: null, expires_at: { gt: new Date() } },
          data: { used_at: new Date() },
        })
        if (claimed.count !== 1) return false
        await transaction.usuario.update({
          where: { id_usuario: resetToken.id_usuario },
          data: { senha: await hashPassword(password) },
        })
        return true
      })

      if (!result) {
        response.status(400).json({ error: 'O link de recuperação é inválido ou expirou.' })
        return
      }

      response.json({ message: 'Senha atualizada com sucesso. Você já pode entrar na sua conta.' })
    } catch (error) {
      handlePrismaError(error, response, 'reset-password')
    }
  })
}
