import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { apiRequest } from '../../../../services/api'
import type { ResponsibleProfile } from '../types'
import { Info } from './PanelPrimitives'
import { ativarNotificacoesPush } from '../../../../services/pushNotifications'

// ===== RESPONSÁVEL: CONFIGURAÇÕES DA CONTA =====
// QUEM USA: ResponsiblePanelPage.tsx. DADOS: sessão autenticada em /api/auth/session.

// Apresenta os dados da conta autenticada do responsável.
export function SettingsSection({ profile, onProfileUpdated }: { profile: ResponsibleProfile | null, onProfileUpdated: (profile: ResponsibleProfile) => void }) {
  const [message, setMessage] = useState('')
  const [isActivating, setIsActivating] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [name, setName] = useState(profile?.name ?? '')
  const [email, setEmail] = useState(profile?.email ?? '')
  const [phone, setPhone] = useState(profile?.phone ?? '')
  const [isSaving, setIsSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')

  useEffect(() => {
    setName(profile?.name ?? '')
    setEmail(profile?.email ?? '')
    setPhone(profile?.phone ?? '')
  }, [profile])

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!profile?.id) {
      setSaveMessage('Não foi possível identificar seu usuário. Entre novamente.')
      return
    }
    setIsSaving(true)
    setSaveMessage('')
    try {
      const data = await apiRequest<{ user: ResponsibleProfile }>(`/api/responsibles/${profile.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ name: name.trim(), email: email.trim(), phone: phone.trim() }),
      })
      onProfileUpdated(data.user)
      localStorage.setItem('cidup-profile', JSON.stringify(data.user))
      setIsEditing(false)
      setSaveMessage('Perfil atualizado com sucesso.')
    } catch (error) {
      setSaveMessage(error instanceof Error ? error.message : 'Não foi possível salvar o perfil.')
    } finally {
      setIsSaving(false)
    }
  }

  async function enableNotifications() {
    setIsActivating(true)
    setMessage('Ativando notificações...')
    try {
      await ativarNotificacoesPush()
      setMessage('Notificações ativadas. Você receberá avisos mesmo com o painel fechado.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Não foi possível ativar as notificações.')
    } finally {
      setIsActivating(false)
    }
  }

  return (
    <>
      <div className="rp-page-heading"><div><h1>Configurações</h1><p>Dados da conta do responsável.</p></div></div>
      <div className="rp-settings-grid">
        <section className="rp-panel rp-settings-panel">
          <h2>Perfil responsável</h2>
          {isEditing ? (
            <form className="rp-profile-edit-form" onSubmit={saveProfile}>
              <label>Nome<input value={name} onChange={(event) => setName(event.target.value)} required /></label>
              <label>E-mail<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
              <label>Telefone<input value={phone} onChange={(event) => setPhone(event.target.value)} inputMode="tel" maxLength={20} required /></label>
              {saveMessage && <p className="rp-settings-feedback" role="status">{saveMessage}</p>}
              <div className="rp-profile-actions">
                <button className="primary-action" type="submit" disabled={isSaving}>{isSaving ? 'Salvando...' : 'Salvar alterações'}</button>
                <button className="secondary-action" type="button" onClick={() => { setIsEditing(false); setSaveMessage('') }}>Cancelar</button>
              </div>
            </form>
          ) : (
            <>
              <dl>
                <Info label="Nome" value={profile?.name ?? '—'} />
                <Info label="E-mail" value={profile?.email ?? '—'} />
                <Info label="Telefone" value={profile?.phone ?? '—'} />
                <Info label="Órgão" value={profile?.orgao?.nome ?? 'Não vinculado'} />
              </dl>
              {saveMessage && <p className="rp-settings-feedback" role="status">{saveMessage}</p>}
              <button className="primary-action" type="button" onClick={() => { setSaveMessage(''); setIsEditing(true) }}>Editar perfil</button>
            </>
          )}
        </section>
        <section className="rp-panel rp-settings-panel">
          <h2>Notificações do navegador</h2>
          <p>Receba avisos de novas denúncias e recuperações de senha mesmo quando o painel estiver fechado.</p>
          <button type="button" className="primary-action" onClick={() => void enableNotifications()} disabled={isActivating}>
            {isActivating ? 'Ativando...' : 'Ativar notificações'}
          </button>
          {message && <p role="status" className="rp-settings-feedback">{message}</p>}
        </section>
      </div>
    </>
  )
}
