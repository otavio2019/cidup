import { test } from 'node:test'
import assert from 'node:assert/strict'
import { clearTestEmails, getTestEmails } from '../../src/email.js'
import { callApi, recoveryRequests, setupTestServer } from '../helpers/testServer.js'

// ===== TESTES: RECUPERAÇÃO DE SENHA SOMENTE POR E-MAIL =====
setupTestServer()

test('solicitação por e-mail envia link genérico e redefinição usa o token uma única vez', async () => {
  clearTestEmails()

  const response = await callApi('/api/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email: 'UM@EXAMPLE.TEST' }),
  })
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), {
    message: 'Se o e-mail estiver cadastrado, enviaremos as instruções de recuperação por e-mail.',
  })

  const email = getTestEmails()[0]
  assert.ok(email)
  assert.equal(email.to, 'um@example.test')
  const token = email.text.match(/recuperar-senha\/nova\?token=([a-f0-9]{64})/)?.[1]
  assert.ok(token)

  const reset = await callApi('/api/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ token, password: 'nova-senha-123' }),
  })
  assert.equal(reset.status, 200)

  const reuse = await callApi('/api/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ token, password: 'outra-senha-123' }),
  })
  assert.equal(reuse.status, 400)
})

test('e-mail inexistente recebe resposta genérica e não envia mensagem', async () => {
  clearTestEmails()

  const missing = await callApi('/api/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email: 'nao-existe@example.test' }),
  })
  const expected = {
    message: 'Se o e-mail estiver cadastrado, enviaremos as instruções de recuperação por e-mail.',
  }
  assert.equal(missing.status, 200)
  assert.deepEqual(await missing.json(), expected)
  assert.equal(getTestEmails().length, 0)
})

test('CPF não cria solicitação e não ativa o fluxo administrativo antigo', async () => {
  recoveryRequests.clear()
  const response = await callApi('/api/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ cpf: '529.982.247-25' }),
  })

  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), {
    message: 'Se o e-mail estiver cadastrado, enviaremos as instruções de recuperação por e-mail.',
  })
  assert.equal(recoveryRequests.size, 0)

  const adminRoute = await callApi('/api/admin/password-recovery-requests')
  assert.equal(adminRoute.status, 404)
})
