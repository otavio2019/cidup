import { useEffect, useRef, useState } from 'react'
// Antonio - Atividade 10: useLocation adicionado para ler a âncora (#ajuda) da URL (original: import { Link, useNavigate }).
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { apiRequest, type Complaint } from '../../services/api'
import { applyAiComplaintDraft, type AiComplaintDraft } from '../../features/complaints/aiComplaintDraft'
import CitizenMobileNav from '../../components/usuario/CitizenMobileNav'
import CitizenHeader from '../../components/usuario/CitizenHeader'
import { clearActiveDraft } from '../../features/complaints/drafts'
import '../../App.css'

/** Painel do cidadão: indicadores, atalhos e rascunho opcional por IA. */

const complaintStatusPresentation: Record<string, { label: string; className: string }> = {
  RECEIVED: { label: 'Enviada', className: 'status-received' },
  IN_ANALYSIS: { label: 'Em análise', className: 'status-analysis' },
  FORWARDED: { label: 'Em atendimento', className: 'status-service' },
  IN_SERVICE: { label: 'Em atendimento', className: 'status-service' },
  RESOLVED: { label: 'Resolvida', className: 'status-solved' },
  NOT_SERVED: { label: 'Negada', className: 'status-canceled' },
  CANCELLED: { label: 'Cancelada', className: 'status-canceled' },
  CANCELED: { label: 'Cancelada', className: 'status-canceled' },
}

let archivedCarouselReturnPosition: { horizontal: number; vertical: number } | null = null

// Lê o primeiro nome salvo no perfil para saudar o cidadão.
function readStoredCitizenName() {
  try {
    const profile = JSON.parse(localStorage.getItem('cidup-profile') ?? '{}') as { name?: unknown }
    return typeof profile.name === 'string' ? profile.name.trim().split(/\s+/)[0] : ''
  } catch {
    return ''
  }
}

// Carrega os indicadores das denúncias e reúne atalhos e recursos do painel cidadão.
function DashboardPage() {
  const navigate = useNavigate()
  // Mantém a localização atual para rolar até a seção de ajuda quando a rota inclui essa âncora.
  const location = useLocation()
  const [complaints, setComplaints] = useState<Complaint[]>([])
  const [complaintMessage, setComplaintMessage] = useState('')
  const [archivedComplaints, setArchivedComplaints] = useState<Complaint[]>([])
  const archivedListRef = useRef<HTMLDivElement>(null)
  const [archivedLoading, setArchivedLoading] = useState(true)
  const [archivedMessage, setArchivedMessage] = useState('')
  // Antonio - Atividade 9: removido o estado logoutError (original: const [logoutError, setLogoutError] = useState('')), sem uso após tirar "Sair" do menu lateral.
  const [description, setDescription] = useState('')
  const [citizenName, setCitizenName] = useState(readStoredCitizenName)
  const [draft, setDraft] = useState<AiComplaintDraft & {
    title: string
    categories: string[]
    priority: string
    summary: string
    originalDescription: string
  } | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [aiMessage, setAiMessage] = useState('')


  // Antonio - Atividade 10: o React Router não rola até a âncora sozinho; ao chegar com #ajuda (de qualquer tela ou repetindo o toque já na tela inicial), rola até o card "Central de ajuda".
  useEffect(() => {
    if (!location.hash) return
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)))
    target?.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
  }, [location.hash, location.key])

  // Busca as denúncias da sessão para preencher os indicadores.
  useEffect(() => {
    apiRequest<{ complaints: Complaint[] }>('/api/complaints')
      .then((data) => setComplaints(data.complaints))
      .catch((error: unknown) => setComplaintMessage(error instanceof Error ? error.message : 'Não foi possível carregar as denúncias.'))
  }, [])

  useEffect(() => {
    apiRequest<{ complaints: Complaint[] }>('/api/complaints?archived=true')
      .then(({ complaints: records }) => setArchivedComplaints(records))
      .catch((error: unknown) => setArchivedMessage(error instanceof Error ? error.message : 'Não foi possível carregar as denúncias arquivadas.'))
      .finally(() => setArchivedLoading(false))
  }, [])

  useEffect(() => {
    if (archivedLoading) return

    const position = archivedCarouselReturnPosition
    if (!position) return

    const list = archivedListRef.current
    if (list) {
      list.scrollLeft = position.horizontal
      window.scrollTo(0, position.vertical)
    }
    archivedCarouselReturnPosition = null
  }, [archivedLoading, archivedComplaints.length])

  useEffect(() => {
    apiRequest<{ user: { name?: string } }>('/api/auth/session')
      .then(({ user }) => {
        const name = user.name?.trim() ?? ''
        if (name) {
          setCitizenName(name.split(/\s+/)[0])
          localStorage.setItem('cidup-profile', JSON.stringify({ ...JSON.parse(localStorage.getItem('cidup-profile') ?? '{}'), name }))
        }
      })
      .catch(() => undefined)
  }, [])

  // Antonio - Atividade 9: removida a função handleLogout (POST /api/auth/logout + limpeza de dados locais), sem uso após tirar "Sair" do menu lateral; o logout continua no botão "Sair" de Meu perfil (ProfilePage.tsx).

  // Solicita um rascunho à IA e apresenta falhas sem perder o controle de carregamento.
  async function generateDraft() {
    setAiMessage('')
    setDraft(null)
    setIsGenerating(true)

    try {
      const data = await apiRequest<AiComplaintDraft>('/api/ai/complaint-draft', {
        method: 'POST',
        body: JSON.stringify({ description }),
      })

      setDraft({
        ...data,
        title: data.title ?? '',
        categories: data.categories?.length ? data.categories : data.category ? [data.category] : [],
        priority: data.priority ?? '',
        summary: data.summary ?? data.improvedDescription ?? description,
        originalDescription: description,
      })
    } catch (error) {
      setAiMessage(
        error instanceof Error
          ? error.message
          : 'Não foi possível gerar o rascunho.',
      )
    } finally {
      setIsGenerating(false)
    }
  }

  // Abre uma nova denúncia já preenchida com as ocorrências e a descrição sugeridas, para o cidadão revisar.
  function applyDraftToComplaint() {
    if (!draft) return
    clearActiveDraft()
    navigate('/registrar-denuncia', {
      state: applyAiComplaintDraft({
        title: '', type: '', categories: [], description: draft.originalDescription,
        address: '', number: '', neighborhood: '', complement: '', priority: '',
      }, draft),
    })
  }

  // Conta quantas denúncias têm o status informado.
  const countStatus = (status: string) => complaints.filter((complaint) => complaint.status === status).length
  const deniedCount = countStatus('NOT_SERVED') + countStatus('CANCELLED') + countStatus('CANCELED')

  function scrollArchivedCarousel(direction: 'previous' | 'next') {
    const list = archivedListRef.current
    if (!list) return

    const maxScroll = Math.max(0, list.scrollWidth - list.clientWidth)
    const step = list.clientWidth
    const target = direction === 'next'
      ? Math.min(list.scrollLeft + step, maxScroll)
      : Math.max(list.scrollLeft - step, 0)
    list.scrollTo({ left: target, behavior: 'smooth' })
  }

  return (
    <main className="dashboard-page">
      <CitizenHeader active="home" />

      <section className="dashboard-content">
        <div className="dashboard-main">
          <div className="welcome-section">
            <h2>Olá, {citizenName || 'cidadão'}</h2>
            <p>O que você deseja fazer hoje?</p>
          </div>

          <Link className="report-card" to="/registrar-denuncia">
            <div className="report-icon">!</div>

            <div>
              <h3>Registrar nova denúncia</h3>
              <p>Ajude sua cidade a ser um lugar melhor para todos.</p>
            </div>

            <span className="report-arrow">→</span>
          </Link>

          {/* O rascunho é solicitado a /api/ai/complaint-draft e deve ser revisado antes do fluxo de registro. */}
          <section className="ai-report-section" id="denuncia">
            <div className="section-heading">
              <div>
                <p className="ai-kicker">ASSISTENTE DE DENÚNCIA</p>
                <h3>Transforme seu relato em uma denúncia clara</h3>
              </div>
              <span className="ai-badge">IA</span>
            </div>

            <p className="ai-description">
              Conte o que aconteceu, onde foi e qualquer detalhe importante.
              A IA vai preparar um rascunho para você revisar.
            </p>
            <textarea
              className="ai-textarea"
              placeholder="Ex.: Há um buraco grande na Rua das Flores, perto da escola..."
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={4}
            />
            <button
              className="ai-button"
              type="button"
              onClick={generateDraft}
              disabled={isGenerating || description.trim().length < 10}
            >
              {isGenerating ? 'Preparando rascunho...' : 'Preparar denúncia'}
            </button>

            {aiMessage && <p className="ai-message">{aiMessage}</p>}

            {draft && (
              <div className="ai-draft" aria-live="polite">
                <span className="draft-label">RASCUNHO PARA REVISÃO</span>
                <h4>{draft.title}</h4>
                <div className="draft-meta">
                  {draft.categories.map((category) => <span key={category}>{category}</span>)}
                  {draft.priority && <span>Prioridade: {draft.priority}</span>}
                </div>
                <p className="ai-draft-summary">{draft.summary}</p>
                <button className="ai-button" type="button" onClick={applyDraftToComplaint}>
                  Usar este rascunho
                </button>
              </div>
            )}
          </section>

          {/* Os cartões resumem os status das denúncias carregadas de /api/complaints. */}
          {complaintMessage && <p className="form-message" role="alert">{complaintMessage}</p>}
          <div className="summary-grid">
            <article className="summary-card progress-card">
              <span className="summary-icon">●</span>
              <p>Enviada</p>
              <strong>{countStatus('RECEIVED')}</strong>
              <span>Denúncias enviadas</span>
            </article>

            <article className="summary-card open-card">
              <span className="summary-icon">◷</span>
              <p>Em análise</p>
              <strong>{countStatus('IN_ANALYSIS')}</strong>
              <span>Aguardando avaliação</span>
            </article>

            <article className="summary-card yellow-card">
              <span className="summary-icon">◷</span>
              <p>Em atendimento</p>
              <strong>{countStatus('FORWARDED') + countStatus('IN_SERVICE')}</strong>
              <span>Em execução pelos órgãos</span>
            </article>

            <article className="summary-card green-card">
              <span className="summary-icon">✓</span>
              <p>Resolvida</p>
              <strong>{countStatus('RESOLVED')}</strong>
              <span>Problemas solucionados</span>
            </article>

            <article className="summary-card denied-card">
              <span className="summary-icon">!</span>
              <p>Negadas</p>
              <strong>{deniedCount}</strong>
              <span>Não seguirão para atendimento</span>
            </article>
          </div>
        </div>

        <section className="dashboard-archived-section" aria-labelledby="archived-title">
          <div className="dashboard-archived-heading">
            <div className="dashboard-archived-heading-copy">
              <p className="complaint-kicker">HISTÓRICO</p>
              <h3 id="archived-title">Denúncias arquivadas</h3>
              <p>Consulte as denúncias que você arquivou e acompanhe o status.</p>
            </div>
            {archivedComplaints.length > 1 && (
              <div className="dashboard-archived-carousel-controls" aria-label="Navegação do carrossel">
                <button
                  type="button"
                  aria-label="Denúncias arquivadas anteriores"
                  aria-controls="archived-complaints-carousel"
                  onClick={() => scrollArchivedCarousel('previous')}
                >
                  <span aria-hidden="true">‹</span>
                </button>
                <button
                  type="button"
                  aria-label="Próximas denúncias arquivadas"
                  aria-controls="archived-complaints-carousel"
                  onClick={() => scrollArchivedCarousel('next')}
                >
                  <span aria-hidden="true">›</span>
                </button>
              </div>
            )}
            <span className="dashboard-archived-count" aria-label={`${archivedComplaints.length} denúncias arquivadas`}>
              {archivedComplaints.length}
            </span>
          </div>
          {archivedLoading ? (
            <p aria-busy="true">Carregando denúncias arquivadas...</p>
          ) : archivedMessage ? (
            <p className="form-message" role="alert">{archivedMessage}</p>
          ) : archivedComplaints.length === 0 ? (
            <p className="dashboard-archived-empty">Você ainda não tem denúncias arquivadas.</p>
          ) : (
            <div
              id="archived-complaints-carousel"
              className="dashboard-archived-list"
              ref={archivedListRef}
              role="region"
              aria-label="Carrossel de denúncias arquivadas"
              aria-roledescription="carrossel"
              tabIndex={0}
            >
              {archivedComplaints.map((complaint) => {
                const status = complaintStatusPresentation[complaint.status] ?? {
                  label: complaint.status,
                  className: 'status-received',
                }
                return (
                  <article className="dashboard-archived-item" key={complaint.id}>
                    <div className="my-complaint-header">
                      <span className="complaint-protocol">{complaint.protocol}</span>
                      <span className={`status ${status.className}`}>{status.label}</span>
                    </div>
                    <div className="dashboard-archived-copy">
                      <h4>{complaint.title || complaint.type.name || 'Denúncia'}</h4>
                      <p>{complaint.categories.join(', ')}</p>
                      <small>Arquivada · {new Date(complaint.registeredAt).toLocaleDateString('pt-BR')}</small>
                    </div>
                    <Link
                      className="complaint-details-link"
                      to={`/denuncias/${complaint.id}`}
                      state={{ openedFromArchivedCarousel: true }}
                      onClick={(event) => {
                        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
                        archivedCarouselReturnPosition = {
                          horizontal: archivedListRef.current?.scrollLeft ?? 0,
                          vertical: window.scrollY,
                        }
                      }}
                    >
                      Ver detalhes <span aria-hidden="true">→</span>
                    </Link>
                  </article>
                )
              })}
            </div>
          )}
        </section>

        <aside className="dashboard-sidebar">
          <div className="city-card">
            <h3>Juntos por cidades melhores</h3>
            <p>
              Sua participação faz a diferença. Denuncie, acompanhe e
              contribua para uma cidade mais segura, limpa e organizada.
            </p>
          </div>

          <div className="sidebar-menu">
            <Link to="/perfil">
              <span>●</span>
              <div>
                <strong>Meu perfil</strong>
                <small>Visualize e edite seus dados</small>
              </div>
              <b>›</b>
            </Link>

            <Link to="/mapa">
              <span>⌖</span>
              <div>
                <strong>Mapa público</strong>
                <small>Veja denúncias em aberto</small>
              </div>
              <b>›</b>
            </Link>

            {/* Antonio - Atividade 9: removidos os itens "Central de ajuda" (original: link para #ajuda, já coberto pelo card de suporte abaixo) e "Sair" (original: link #sair chamando handleLogout, já disponível em Meu perfil), além da mensagem logoutError. */}
          </div>

          <section className="dashboard-utility-grid" aria-label="Ajuda e configurações">
            <section className="dashboard-utility-card" id="ajuda" aria-labelledby="ajuda-title">
              <p className="complaint-kicker">SUPORTE</p>
              <h2 id="ajuda-title">Central de ajuda</h2>
              <p>Encontre orientações rápidas para registrar e acompanhar uma denúncia.</p>
              <div className="help-list">
                <details>
                  <summary>Como registrar uma denúncia?</summary>
                  <p>Clique em “Registrar nova denúncia”, escolha o tipo do problema, descreva o ocorrido, informe o local e revise os dados antes de enviar.</p>
                </details>
                <details>
                  <summary>Como acompanhar uma denúncia?</summary>
                  <p>Acesse “Minhas denúncias” para consultar o protocolo, o status atual e as observações registradas pelo órgão responsável.</p>
                </details>
                <details>
                  <summary>Posso anexar uma foto?</summary>
                  <p>Sim. São aceitos arquivos PNG, JPG ou WEBP de até 2 MB. A foto é opcional e ajuda o órgão a entender o problema.</p>
                </details>
              </div>
            </section>
          </section>

        </aside>
      </section>
      <CitizenMobileNav />
    </main>
  )
}

export default DashboardPage
