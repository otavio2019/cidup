import { apiRequest } from './api'

// Centraliza o encerramento da sessão do cidadão para manter o comportamento do perfil consistente.
export async function logoutCitizen() {
  await apiRequest('/api/auth/logout', { method: 'POST' })
  localStorage.removeItem('cidup-role')
  localStorage.removeItem('cidup-user-id')
  localStorage.removeItem('cidup-complaints')
  localStorage.removeItem('cidup-profile')
  sessionStorage.removeItem('cidup-complaint-draft')
  sessionStorage.removeItem('cidup-complaint-confirmation')
  sessionStorage.removeItem('cidup-active-draft-id')
}
