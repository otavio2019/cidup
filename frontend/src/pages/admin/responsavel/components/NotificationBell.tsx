import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { apiRequest } from '../../../../services/api'
import { sincronizarNotificacoesPush } from '../../../../services/pushNotifications'
import { categoryIconFiles } from '../utils'

// Notificação entregue pelo endpoint /api/notifications.
type NotificationItem = {
  id: number
  title: string
  message: string
  type: string
  read: boolean
  createdAt: string
  complaintId: number | null
  category: string | null
}

type NotificationResponse = {
  notifications: NotificationItem[]
  unreadCount: number
  totalCount: number
}

// Antonio - Atividade 10: props opcionais para reutilizar o componente dentro do menu ☰ do cidadão no celular. Sem props (como no painel do responsável e no desktop do cidadão), o comportamento é exatamente o original.
type NotificationBellProps = {
  // inline: mostra a lista direto (sem o botão do sino nem o painel suspenso).
  inline?: boolean
  // Informa o total de não lidas a quem usa o componente (ex.: contador no botão ☰).
  onUnreadCountChange?: (count: number) => void
  // Chamado ao tocar no aviso flutuante no modo inline (ex.: abrir o menu ☰).
  onToastOpen?: () => void
  onComplaintOpen?: (complaintId: number) => void
}

// Consulta as notificações do responsável e permite marcar cada item ou todos como lidos.
// Antonio - Atividade 10: assinatura passou a aceitar NotificationBellProps (original: NotificationBell() sem parâmetros).
export function NotificationBell({
  inline = false,
  onUnreadCountChange,
  onToastOpen,
  onComplaintOpen,
}: NotificationBellProps = {}) {
  const location = useLocation()
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [totalCount, setTotalCount] = useState(0)
  const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all')
  const [isOpen, setIsOpen] = useState(false)
  const [toast, setToast] = useState<NotificationItem | null>(null)
  const [syncError, setSyncError] = useState(false)
  const [actionError, setActionError] = useState('')
  const knownIds = useRef<Set<number> | null>(null)
  const toastTimer = useRef<number | null>(null)
  const notificationRequestInFlight = useRef(false)

  async function loadNotifications() {
    if (notificationRequestInFlight.current) return
    notificationRequestInFlight.current = true
    try {
      const data = await apiRequest<NotificationResponse>('/api/notifications')
      setSyncError(false)
      const incoming = knownIds.current
        ? data.notifications.find((item) => !item.read && !knownIds.current?.has(item.id))
        : null
      if (incoming) {
        setToast(incoming)
        if (toastTimer.current) window.clearTimeout(toastTimer.current)
        toastTimer.current = window.setTimeout(() => setToast(null), 8000)
      }
      knownIds.current = new Set(data.notifications.map((item) => item.id))
      setNotifications(data.notifications)
      setUnreadCount(data.unreadCount)
      setTotalCount(data.totalCount)
    } catch {
      setSyncError(true)
    } finally {
      notificationRequestInFlight.current = false
    }
  }

  useEffect(() => {
    void loadNotifications()
    void sincronizarNotificacoesPush().catch(() => undefined)
    const interval = window.setInterval(() => { void loadNotifications() }, 10000)
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') void loadNotifications()
    }
    document.addEventListener('visibilitychange', refreshWhenVisible)
    window.addEventListener('focus', refreshWhenVisible)
    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', refreshWhenVisible)
      window.removeEventListener('focus', refreshWhenVisible)
      if (toastTimer.current) window.clearTimeout(toastTimer.current)
    }
  }, [])

  // Antonio - Atividade 10: repassa o contador de não lidas quando onUnreadCountChange é informado (só no menu ☰).
  useEffect(() => {
    onUnreadCountChange?.(unreadCount)
  }, [unreadCount, onUnreadCountChange])

  async function markAsRead(id: number) {
    try {
      await apiRequest(`/api/notifications/${id}/read`, { method: 'PATCH' })
      setNotifications((current) => current.map((item) => item.id === id ? { ...item, read: true } : item))
      setUnreadCount((current) => Math.max(0, current - 1))
    } catch {
      setActionError('Não foi possível marcar a notificação como lida.')
    }
  }

  async function markAllAsRead() {
    try {
      await apiRequest('/api/notifications/read-all', { method: 'PATCH' })
      setNotifications((current) => current.map((item) => ({ ...item, read: true })))
      setUnreadCount(0)
    } catch {
      setActionError('Não foi possível marcar todas as notificações como lidas.')
    }
  }

  function openComplaint(item: NotificationItem) {
    if (!item.complaintId) return
    if (location.pathname.startsWith('/responsavel')) {
      onComplaintOpen?.(item.complaintId)
      navigate('/responsavel/denuncias')
    } else {
      navigate(`/denuncias/${item.complaintId}`)
    }
    setIsOpen(false)
  }

  function openNotification(item: NotificationItem) {
    setActionError('')
    if (!item.read) void markAsRead(item.id)
    openComplaint(item)
  }

  const visibleNotifications = notifications.filter((item) =>
    filter === 'all' || (filter === 'unread' ? !item.read : item.read),
  )

  return (
    <div className="rp-notification-wrap">
      {toast && (
        <div className="rp-notification-toast" role="alert" aria-live="assertive">
          <button
            type="button"
            className="rp-notification-toast-content"
            onClick={() => {
              // Antonio - Atividade 10: no modo inline avisa quem usa o componente para abrir o menu (original: só setIsOpen(true)).
              if (inline) onToastOpen?.()
              setIsOpen(true)
              openNotification(toast)
              setToast(null)
            }}
          >
            <NotificationTypeIcon type={toast.type} category={toast.category} />
            <strong>{toast.title}</strong>
            <span>{toast.message}</span>
            {toast.category && <small>{toast.category}</small>}
            <small>{toast.complaintId ? `CIDUP-${toast.complaintId} · ` : ''}Clique para visualizar</small>
          </button>
          <button type="button" className="rp-notification-toast-close" aria-label="Fechar aviso" onClick={() => setToast(null)}>×</button>
        </div>
      )}
      {/* Antonio - Atividade 10: o botão do sino só aparece fora do modo inline (original: sempre exibido). */}
      {!inline && (
        <button
          className="rp-notification-button"
          type="button"
          aria-label={totalCount > 0 ? `Notificações, ${totalCount} no total, ${unreadCount} não lidas` : 'Notificações'}
          aria-expanded={isOpen}
          onClick={() => setIsOpen((current) => !current)}
        >
          <svg aria-hidden="true" className="rp-notification-icon" viewBox="0 0 24 24" fill="none">
            <path
              d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          {totalCount > 0 && <span className="rp-notification-count">{totalCount > 99 ? '99+' : totalCount}</span>}
        </button>
      )}

      {/* Antonio - Atividade 10: no modo inline a lista fica sempre visível e recebe a classe extra rp-notification-panel-inline (original: só quando isOpen, como painel suspenso). */}
      {(inline || isOpen) && (
        <section className={inline ? 'rp-notification-panel rp-notification-panel-inline' : 'rp-notification-panel'} aria-label="Notificações">
          <div className="rp-notification-heading">
            <div><strong>Notificações</strong><small>{unreadCount} não lidas</small></div>
            {unreadCount > 0 && <button type="button" onClick={() => void markAllAsRead()}>Marcar todas como lidas</button>}
          </div>
          <div className="rp-notification-filters" role="tablist" aria-label="Filtrar notificações">
            {([
              ['all', 'Todas', totalCount],
              ['unread', 'Não lidas', unreadCount],
              ['read', 'Lidas', Math.max(totalCount - unreadCount, 0)],
            ] as const).map(([value, label, count]) => (
              <button
                type="button"
                role="tab"
                aria-selected={filter === value}
                className={filter === value ? 'is-active' : undefined}
                key={value}
                onClick={() => setFilter(value)}
              >
                {label}<span>{count}</span>
              </button>
            ))}
          </div>
          {syncError && (
            <p className="rp-notification-sync-warning" role={notifications.length > 0 ? 'status' : 'alert'}>
              {notifications.length > 0
                ? 'Atualização temporariamente indisponível. Exibindo notificações carregadas.'
                : 'Não foi possível carregar as notificações. Tente novamente.'}
            </p>
          )}
          {actionError && <p className="rp-notification-error" role="alert">{actionError}</p>}
          {visibleNotifications.length === 0 ? (
            <p className="rp-notification-empty">
              {filter === 'read' ? 'Nenhuma notificação lida.' : filter === 'unread' ? 'Você está em dia: nenhuma notificação não lida.' : 'Nenhuma notificação recebida.'}
            </p>
          ) : (
            <ul className="rp-notification-list">
              {visibleNotifications.map((item) => (
                <li key={item.id} className={`rp-notification-item${item.read ? '' : ' is-unread'}`}>
                  <button type="button" onClick={() => openNotification(item)}>
                    <span className={`rp-notification-type-icon is-${item.type.toLowerCase()}`}><NotificationTypeIcon type={item.type} category={item.category} /></span>
                    <span className="rp-notification-copy">
                      <strong>{item.title}</strong>
                      <span className="rp-notification-message">{item.message}</span>
                      <span className="rp-notification-meta">
                        {item.category && <span className="rp-notification-category">{item.category}</span>}
                        {item.complaintId && <span className="rp-notification-protocol">CIDUP-{item.complaintId}</span>}
                        <time dateTime={item.createdAt}>{formatNotificationDate(item.createdAt)}</time>
                      </span>
                      {item.complaintId && <span className="rp-notification-open-label">Abrir denúncia <span aria-hidden="true">→</span></span>}
                    </span>
                    {!item.read && <span className="rp-notification-unread-dot" aria-label="Não lida" />}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  )
}

function NotificationTypeIcon({ type, category }: { type: string; category: string | null }) {
  const categoryIcon = category ? categoryIconFiles[category] : undefined
  if (categoryIcon) {
    return <img src={`${import.meta.env.BASE_URL}icons/denuncias/${categoryIcon}`} alt="" />
  }

  const path = type === 'COMPLAINT_OBSERVATION'
    ? <><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H6l-3 2v-5.5A7.5 7.5 0 1 1 20 11.5Z" /><path d="M8 11h7M8 14h4" /></>
    : type === 'COMPLAINT_STATUS'
      ? <><path d="M12 3 4 6v5c0 5 3.4 8.3 8 10 4.6-1.7 8-5 8-10V6l-8-3Z" /><path d="m8.5 12 2.2 2.2 4.8-4.8" /></>
      : <><path d="M5 4h14v16H5z" /><path d="M8 8h8M8 12h8M8 16h4" /></>

  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {path}
    </svg>
  )
}

function formatNotificationDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Data indisponível'
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}
