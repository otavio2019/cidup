import { NavLink } from 'react-router-dom'
import type { AdminComplaint } from '../types'
import { chartPalette, monthKey, monthLabel, percent, relativeTime, statusOptions } from '../utils'
import { StatusBadge } from './PanelPrimitives'

// ===== RESPONSÁVEL: VISÃO GERAL =====
// QUEM USA: ResponsiblePanelPage.tsx. DADOS: denúncias carregadas de /api/complaints.

// Resume o volume, os status e as denúncias recentes do painel.
export function DashboardSection({
  complaints,
  onOpenStatus,
  onOpenComplaint,
}: {
  complaints: AdminComplaint[]
  onOpenStatus: (status: string) => void
  onOpenComplaint: (complaint: AdminComplaint) => void
}) {
  const total = complaints.length
  const pendingCount = complaints.filter((complaint) => complaint.status === 'Recebida' || complaint.status === 'Em análise').length
  const inServiceCount = complaints.filter((complaint) => complaint.status === 'Em atendimento').length
  const resolvedCount = complaints.filter((complaint) => complaint.status === 'Resolvida').length
  const statusSummary = statusOptions.map((status) => ({
    status,
    count: complaints.filter((complaint) => complaint.status === status).length,
  }))
  const recentComplaints = [...complaints]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5)

  const monthCounts = new Map<string, number>()
  complaints.forEach((complaint) => {
    const key = monthKey(complaint.createdAt)
    monthCounts.set(key, (monthCounts.get(key) ?? 0) + 1)
  })
  const availableMonths = [...monthCounts.keys()].sort().slice(-6)
  const monthlyData = availableMonths.map((key) => ({ key, count: monthCounts.get(key) ?? 0 }))
  const maxMonthlyCount = Math.max(1, ...monthlyData.map((item) => item.count))

  const categoryCounts = new Map<string, number>()
  complaints.forEach((complaint) => {
    complaint.categories.forEach((category) => categoryCounts.set(category, (categoryCounts.get(category) ?? 0) + 1))
  })
  const categories = [...categoryCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5)
  const maxCategoryCount = Math.max(1, ...categories.map(([, count]) => count))

  const donutColors = ['#1768c5', '#e0a12b', '#8a65b6', '#3c91c7', '#39814c', '#b15f4e']
  let accumulated = 0
  const donutStops = statusSummary.map((item, index) => {
    const start = accumulated
    accumulated += percent(item.count, total)
    return `${donutColors[index]} ${start}% ${accumulated}%`
  }).join(', ')

  const metrics: Array<{
    label: string
    value: number
    note: string
    tone: string
    icon: 'inbox' | 'analysis' | 'check' | 'total'
    filter: string
  }> = [
    { label: 'Pendentes', value: pendingCount, note: 'Aguardando análise', tone: 'blue', icon: 'inbox', filter: 'Recebida' },
    { label: 'Em atendimento', value: inServiceCount, note: 'Em execução', tone: 'gold', icon: 'analysis', filter: 'Em atendimento' },
    { label: 'Resolvidas', value: resolvedCount, note: 'Casos concluídos', tone: 'green', icon: 'check', filter: 'Resolvida' },
    { label: 'Total', value: total, note: 'Denúncias registradas', tone: 'teal', icon: 'total', filter: 'Todos' },
  ]

  return (
    <>
      <div className="rp-page-heading"><div><h1>Visão geral</h1><p>Acompanhe as denúncias recebidas.</p></div></div>
      <section className="rp-metric-grid" aria-label="Indicadores gerais">
        {metrics.map((metric) => (
          <NavLink
            className={`rp-metric rp-metric-link rp-metric-${metric.tone}`}
            key={metric.label}
            to="/responsavel/denuncias"
            onClick={() => onOpenStatus(metric.filter)}
            aria-label={`Abrir ${metric.label.toLowerCase()} na lista de denúncias`}
          >
            <span className={`rp-metric-icon rp-metric-icon-${metric.tone}`} aria-hidden="true">
              {metric.icon === 'inbox' && <svg viewBox="0 0 24 24"><path d="M4 5h16v14H4zM4 13h4l2 3h4l2-3h4"/></svg>}
              {metric.icon === 'analysis' && <svg viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-6M22 20H2"/></svg>}
              {metric.icon === 'check' && <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16.5 8.5"/></svg>}
              {metric.icon === 'total' && <svg viewBox="0 0 24 24"><path d="M5 3h14v18H5zM8 8h8M8 12h8M8 16h5"/></svg>}
            </span>
            <span className="rp-metric-label">{metric.label}</span>
            <strong>{metric.value}</strong>
            <small>{metric.note}</small>
            <span className="rp-metric-arrow" aria-hidden="true">→</span>
          </NavLink>
        ))}
      </section>
      <div className="rp-dashboard-grid">
        <section className="rp-panel rp-status-panel">
          <div className="rp-dashboard-panel-heading">
            <div><h2>Distribuição por status</h2><p>Acompanhamento do fluxo atual</p></div>
            <NavLink to="/responsavel/denuncias" onClick={() => onOpenStatus('Todos')}>Ver todas</NavLink>
          </div>
          <div className="rp-status-overview">
            <div
              className="rp-status-donut"
              style={{ background: total ? `conic-gradient(${donutStops})` : '#edf2f5' }}
              aria-label={`${total} denúncias no total`}
            >
              <div><strong>{total}</strong><span>denúncias</span></div>
            </div>
            <div className="rp-status-legend">
              {statusSummary.map((item, index) => (
                <NavLink
                  key={item.status}
                  to="/responsavel/denuncias"
                  onClick={() => onOpenStatus(item.status)}
                  className="rp-status-legend-item"
                >
                  <span className="rp-status-dot" style={{ background: donutColors[index] }} />
                  <span>{item.status}</span>
                  <strong>{item.count}</strong>
                  <small>{Math.round(percent(item.count, total))}%</small>
                </NavLink>
              ))}
            </div>
          </div>
        </section>
        <section className="rp-panel rp-activity-panel">
          <div className="rp-dashboard-panel-heading"><div><h2>Atividades recentes</h2><p>Últimas denúncias registradas</p></div></div>
          {recentComplaints.length === 0 && <p className="rp-empty-state">Nenhuma denúncia registrada.</p>}
          {recentComplaints.map((complaint) => (
            <NavLink className="rp-activity-item" key={complaint.protocol} to="/responsavel/denuncias" onClick={() => onOpenComplaint(complaint)}>
              <span className={`rp-activity-status rp-status-${complaint.status.toLocaleLowerCase('pt-BR').replaceAll(' ', '-')}`} aria-hidden="true" />
              <div className="rp-activity-copy">
                <strong>{complaint.title}</strong>
                <small>{complaint.protocol} · {relativeTime(complaint.createdAt)}</small>
              </div>
              <StatusBadge status={complaint.status} />
            </NavLink>
          ))}
        </section>
      </div>
      <div className="rp-dashboard-secondary-grid">
        <section className="rp-panel rp-monthly-panel">
          <div className="rp-dashboard-panel-heading"><div><h2>Denúncias por mês</h2><p>Evolução nos últimos períodos</p></div></div>
          {monthlyData.length === 0 ? <p className="rp-empty-state">Ainda não há dados mensais.</p> : (
            <div className="rp-modern-chart" role="img" aria-label="Gráfico mensal de denúncias">
              {monthlyData.map((item, index) => (
                <div className="rp-modern-chart-column" key={item.key}>
                  <span className="rp-modern-chart-value">{item.count}</span>
                  <div className="rp-modern-chart-track"><span style={{
                    height: `${Math.max(12, percent(item.count, maxMonthlyCount))}%`,
                    background: `linear-gradient(180deg, ${chartPalette[index % chartPalette.length]}aa, ${chartPalette[index % chartPalette.length]})`,
                  }} /></div>
                  <small>{monthLabel(item.key).split(' ')[0].slice(0, 3)}</small>
                </div>
              ))}
            </div>
          )}
        </section>
        <section className="rp-panel rp-category-panel">
          <div className="rp-dashboard-panel-heading"><div><h2>Principais categorias</h2><p>Ocorrências mais frequentes</p></div></div>
          {categories.length === 0 ? <p className="rp-empty-state">Nenhuma categoria registrada.</p> : (
            <div className="rp-category-bars">
              {categories.map(([category, count], index) => (
                <div className="rp-category-row" key={category}>
                  <div><strong>{category}</strong><b>{count}</b></div>
                  <div className="rp-category-track"><span style={{
                    width: `${percent(count, maxCategoryCount)}%`,
                    backgroundColor: chartPalette[index % chartPalette.length],
                  }} /></div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
      <div className="rp-dashboard-footer"><span>Atualizado em {new Date().toLocaleDateString('pt-BR')}</span><NavLink to="/responsavel/denuncias">Acessar denúncias <span aria-hidden="true">→</span></NavLink></div>
    </>
  )
}
