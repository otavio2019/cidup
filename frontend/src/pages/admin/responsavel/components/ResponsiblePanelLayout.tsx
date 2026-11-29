import { useEffect, useId, useState } from 'react'
import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { NotificationBell } from './NotificationBell'

// ===== RESPONSÁVEL: ESTRUTURA E NAVEGAÇÃO =====
// QUEM USA: ResponsiblePanelPage.tsx. DADOS: perfil autenticado e ações da sessão.

const navigationGroups = [
  {
    label: 'Geral',
    items: [
      { path: '/responsavel/dashboard', section: 'dashboard', label: 'Painel', icon: 'dashboard' },
    ],
  },
  {
    label: 'Atendimento',
    items: [
      { path: '/responsavel/denuncias', section: 'denuncias', label: 'Denúncias', icon: 'complaints' },
      { path: '/responsavel/tipos', section: 'tipos', label: 'Tipos de ocorrência', icon: 'types' },
    ],
  },
  {
    label: 'Gestão',
    items: [
      { path: '/responsavel/relatorios', section: 'relatorios', label: 'Relatórios', icon: 'reports' },
    ],
  },
  {
    label: 'Conta',
    items: [
      { path: '/responsavel/configuracoes', section: 'configuracoes', label: 'Configurações', icon: 'settings' },
    ],
  },
] as const

function NavigationIcon({ name }: { name: typeof navigationGroups[number]['items'][number]['icon'] | string }) {
  const paths: Record<string, ReactNode> = {
    dashboard: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    complaints: <><path d="M4 3h16v18H4z"/><path d="M8 8h8M8 12h8M8 16h5"/></>,
    types: <><path d="M4 7h16M4 12h16M4 17h16"/><circle cx="7" cy="7" r="1"/><circle cx="7" cy="12" r="1"/><circle cx="7" cy="17" r="1"/></>,
    reports: <><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.8 1.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2H12v-.2a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L7.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 6 14H5.8v-2H6a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1L9 7.2l.1.1A1.7 1.7 0 0 0 11 7.6a1.7 1.7 0 0 0 1-1.6v-.2h2V6a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1 1.8 1.8-.1.1a1.7 1.7 0 0 0-.3 1.9A1.7 1.7 0 0 0 20 12h.2v2H20a1.7 1.7 0 0 0-1.6 1Z"/></>,
  }
  return (
    <svg className="rp-nav-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </svg>
  )
}

type ResponsiblePanelLayoutProps = {
  children: ReactNode
  section: string
  heading: string
  profileName: string
  profileEmail: string
  organizationName: string
  isLoggingOut: boolean
  logoutError: string
  loadError: string
  onLogout: () => void
  onNavigate: () => void
  onNotificationComplaintOpen: (complaintId: number) => void
}

// Monta a navegação, o cabeçalho e a área de conteúdo do painel responsável.
export function ResponsiblePanelLayout({
  children,
  section,
  heading,
  profileName,
  profileEmail,
  organizationName,
  isLoggingOut,
  logoutError,
  loadError,
  onLogout,
  onNavigate,
  onNotificationComplaintOpen,
}: ResponsiblePanelLayoutProps) {
  const [isCollapsed, setIsCollapsed] = useState(() => localStorage.getItem('cidup-responsible-sidebar') === 'collapsed')
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const mobileMenuId = useId()

  useEffect(() => {
    setIsMobileMenuOpen(false)
  }, [section])

  function toggleSidebar() {
    setIsCollapsed((current) => {
      const next = !current
      localStorage.setItem('cidup-responsible-sidebar', next ? 'collapsed' : 'expanded')
      return next
    })
  }

  const initials = profileName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase() || 'R'

  return (
    <div className={`rp-shell${isCollapsed ? ' is-collapsed' : ''}`}>
      <aside className="rp-sidebar">
        <div className="rp-sidebar-header">
          <NavLink
            className="rp-brand"
            to="/responsavel/dashboard"
            onClick={() => setIsMobileMenuOpen(false)}
          >
            <img className="rp-brand-logo" src={`${import.meta.env.BASE_URL}logo.png`} alt="Logo CidUp" />
            <span><strong>CidUp</strong><small>Painel do responsável</small></span>
          </NavLink>
          <button
            className="rp-mobile-menu-toggle"
            type="button"
            aria-label={isMobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={isMobileMenuOpen}
            aria-controls={mobileMenuId}
            onClick={() => setIsMobileMenuOpen((current) => !current)}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
              {isMobileMenuOpen
                ? <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                : <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}
            </svg>
          </button>
        </div>
        <button
          className="rp-sidebar-toggle"
          type="button"
          onClick={toggleSidebar}
          aria-label={isCollapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'}
          aria-expanded={!isCollapsed}
          title={isCollapsed ? 'Expandir menu' : 'Recolher menu'}
        >
          <span aria-hidden="true">{isCollapsed ? '›' : '‹'}</span>
        </button>
        <nav
          id={mobileMenuId}
          className={`rp-navigation${isMobileMenuOpen ? ' is-mobile-open' : ''}`}
          aria-label="Navegação do responsável"
        >
          {navigationGroups.map((group) => (
            <div className="rp-nav-group" key={group.label}>
              <span className="rp-nav-group-label">{group.label}</span>
              {group.items.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) => `rp-nav-link${isActive && item.section === section ? ' is-active' : ''}`}
                  onClick={() => {
                    onNavigate()
                    setIsMobileMenuOpen(false)
                  }}
                  title={isCollapsed ? item.label : undefined}
                >
                  <NavigationIcon name={item.icon} />
                  <span className="rp-nav-label">{item.label}</span>
                </NavLink>
              ))}
            </div>
          ))}
          <button
            className="rp-nav-link rp-logout-button"
            type="button"
            onClick={() => {
              setIsMobileMenuOpen(false)
              onLogout()
            }}
            disabled={isLoggingOut}
            title={isCollapsed ? (isLoggingOut ? 'Saindo...' : 'Sair') : undefined}
          >
            <svg className="rp-nav-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10 4H4v16h6M14 8l4 4-4 4M8 12h10"/>
            </svg>
            <span className="rp-nav-label">{isLoggingOut ? 'Saindo...' : 'Sair'}</span>
          </button>
        </nav>
        <div className="rp-sidebar-footer">
          <span className="rp-sidebar-avatar">{initials}</span>
          <div className="rp-sidebar-user">
            <strong>{profileName || 'Responsável'}</strong>
            <span>{organizationName || 'Setor não informado'}</span>
          </div>
        </div>
      </aside>
      <div className="rp-main-column">
        <header className="rp-topbar">
          <h2>{heading}</h2>
          <div className="rp-topbar-actions">
            <NotificationBell onComplaintOpen={onNotificationComplaintOpen} />
            <NavLink className="rp-profile-button" to="/responsavel/configuracoes" aria-label="Editar perfil do responsável" title="Editar perfil">
              <span className="rp-profile-avatar">{initials}</span>
              <span className="rp-profile-copy">
                <strong>{profileName || 'Responsável'}</strong>
                <small>{organizationName || 'Setor não informado'}</small>
              </span>
              {profileEmail && <span className="rp-profile-email">{profileEmail}</span>}
            </NavLink>
          </div>
        </header>
        <main className="rp-content">
          {logoutError && <p className="rp-error-message" role="alert">{logoutError}</p>}
          {loadError && <p className="rp-error-message" role="alert">{loadError}</p>}
          {children}
        </main>
      </div>
    </div>
  )
}
