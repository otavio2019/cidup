import { useEffect, useState, useSyncExternalStore } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { NotificationBell } from '../../pages/admin/responsavel/components/NotificationBell'
import { apiRequest } from '../../services/api'

type CitizenSection = 'home' | 'create' | 'complaints' | 'map' | 'profile'

// Em celulares até 680px, usa o cabeçalho compacto; tablets mantêm a navegação de desktop.
const COMPACT_HEADER_QUERY = '(max-width: 680px)'

function subscribeCompactHeader(onChange: () => void) {
  if (typeof window.matchMedia !== 'function') return () => undefined
  const media = window.matchMedia(COMPACT_HEADER_QUERY)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

function getCompactHeader() {
  return typeof window.matchMedia === 'function' && window.matchMedia(COMPACT_HEADER_QUERY).matches
}

// Renderiza a navegação principal do cidadão e destaca a seção em que ele está.
function CitizenHeader({ active }: { active: CitizenSection }) {
  // Ativa o cabeçalho compacto somente em celulares.
  const isCompact = useSyncExternalStore(subscribeCompactHeader, getCompactHeader, () => false)
  const navigate = useNavigate()
  const [profile, setProfile] = useState<{ name?: string; photo?: string | null }>(() => {
    try {
      const stored = localStorage.getItem('cidup-profile')
      const parsed = stored ? JSON.parse(stored) : null
      return parsed && typeof parsed === 'object' ? parsed : {}
    } catch {
      return {}
    }
  })

  useEffect(() => {
    apiRequest<{ user: { name?: string; photo?: string | null } }>('/api/auth/session')
      .then(({ user }) => {
        const next = { ...profile, ...user }
        setProfile(next)
        localStorage.setItem('cidup-profile', JSON.stringify(next))
      })
      .catch(() => undefined)
  }, [])

  return (
    <header className="dashboard-header citizen-header">
      <Link className="dashboard-brand complaints-brand" to="/dashboard" aria-label="CidUp, início">
        <img className="citizen-brand-logo" src={`${import.meta.env.BASE_URL}cidup-logo.png`} alt="CidUp" />
        <span className="citizen-brand-copy">
          <small>Cidades melhores começam com você</small>
        </span>
      </Link>

      {/* Atalhos para dashboard, criação e listagem de denúncias; o perfil tem acesso próprio ao lado. */}
      <nav className="dashboard-nav" aria-label="Navegação principal">
        <Link className={active === 'home' ? 'active' : undefined} to="/dashboard">Início</Link>
        <Link className={active === 'create' ? 'active' : undefined} to="/registrar-denuncia">Registrar denúncia</Link>
        <Link className={active === 'complaints' ? 'active' : undefined} to="/minhas-denuncias">Minhas denúncias</Link>
        <Link className={active === 'map' ? 'active' : undefined} to="/mapa">Mapa</Link>
      </nav>

      <div className={`citizen-header-actions${isCompact ? ' citizen-mobile-header-actions' : ''}`}>
        <NotificationBell />
        <Link
          className={`citizen-navbar-profile-link${active === 'profile' ? ' is-active' : ''}`}
          to="/perfil"
          onClick={(event) => {
            if (active === 'profile') {
              event.preventDefault()
              navigate(-1)
            }
          }}
          aria-label={active === 'profile' ? 'Voltar à página anterior' : 'Abrir meu perfil'}
          title={active === 'profile' ? 'Voltar à página anterior' : 'Meu perfil'}
        >
          {profile.photo
            ? <img className="citizen-navbar-profile-photo" src={profile.photo} alt="" />
            : <span className="profile-icon citizen-navbar-profile-placeholder" aria-hidden="true">{(profile.name ?? 'C').slice(0, 1).toUpperCase()}</span>}
        </Link>
      </div>
    </header>
  )
}

export default CitizenHeader
