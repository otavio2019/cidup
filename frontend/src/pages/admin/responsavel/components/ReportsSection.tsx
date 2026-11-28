import type { AdminComplaint } from '../types'
import { ALL_PERIODS, chartPalette, monthLabel, percent, statusOptions } from '../utils'
import { Metric } from './PanelPrimitives'

// ===== RESPONSÁVEL: RELATÓRIOS E INDICADORES =====
// QUEM USA: ResponsiblePanelPage.tsx. DADOS: denúncias filtradas pelo período selecionado.

type ReportsSectionProps = {
  complaints: AdminComplaint[]
  categories: Array<[string, number]>
  categoryOptions: string[]
  period: string
  periodOptions: string[]
  categoryFilter: string
  statusFilter: string
  onPeriodChange: (period: string) => void
  onCategoryChange: (category: string) => void
  onStatusChange: (status: string) => void
  onExport: () => void
}

// Exibe métricas e gráficos das denúncias no período selecionado.
export function ReportsSection({
  complaints,
  categories,
  categoryOptions,
  period,
  periodOptions,
  categoryFilter,
  statusFilter,
  onPeriodChange,
  onCategoryChange,
  onStatusChange,
  onExport,
}: ReportsSectionProps) {
  const total = complaints.length
  const resolved = complaints.filter((complaint) => complaint.status === 'Resolvida').length
  const open = total - resolved
  const weekCounts = [0, 0, 0, 0]
  complaints.forEach((complaint) => {
    const date = new Date(complaint.createdAt)
    const weekIndex = Math.min(Math.floor((date.getDate() - 1) / 7), 3)
    weekCounts[weekIndex] += 1
  })
  const maxWeek = Math.max(...weekCounts, 1)
  const maxCategory = Math.max(...categories.map(([, count]) => count), 1)
  const chartMax = Math.ceil(maxWeek / 5) * 5 || 5
  const statusCounts = statusOptions.map((status) => ({
    status,
    count: complaints.filter((complaint) => complaint.status === status).length,
  })).filter((item) => item.count > 0)
  let gradientPosition = 0
  const donutStops = statusCounts.map((item, index) => {
    const start = gradientPosition
    const end = gradientPosition + percent(item.count, total)
    gradientPosition = end
    return `${chartPalette[index % chartPalette.length]} ${start}% ${end}%`
  }).join(', ')
  // Formata percentuais com uma casa decimal e vírgula.
  const format = (value: number) => `${value.toFixed(1).replace('.', ',')}%`

  return (
    <>
      <div className="rp-page-heading rp-heading-with-action">
        <div><h1>Relatórios e indicadores</h1><p>Acompanhe os resultados dos atendimentos.</p></div>
        <button className="rp-primary-button rp-export-top" type="button" onClick={onExport}>↓ Exportar dados</button>
      </div>

      <section className="rp-report-filter-bar" aria-label="Filtros do relatório">
        <label>
          Período
          <select value={period} onChange={(event) => onPeriodChange(event.target.value)}>
            <option value={ALL_PERIODS}>Todos os períodos</option>
            {periodOptions.map((key) => <option key={key} value={key}>{monthLabel(key)}</option>)}
          </select>
        </label>
        <label>
          Categoria
          <select value={categoryFilter} onChange={(event) => onCategoryChange(event.target.value)}>
            <option value="Todos">Todas as categorias</option>
            {categoryOptions.map((category) => <option key={category} value={category}>{category}</option>)}
          </select>
        </label>
        <label>
          Status
          <select value={statusFilter} onChange={(event) => onStatusChange(event.target.value)}>
            <option value="Todos">Todos os status</option>
            {statusOptions.map((status) => <option key={status} value={status}>{status}</option>)}
          </select>
        </label>
      </section>

      <section className="rp-report-metrics">
        <Metric label="Total de denúncias" value={String(total)} note="No período selecionado" color="blue" />
        <Metric label="Resolvidas" value={String(resolved)} note={`${format(percent(resolved, total))} do total`} color="green" />
        <Metric label="Em aberto" value={String(open)} note={`${format(percent(open, total))} do total`} color="gold" />
        <Metric label="Taxa de resolução" value={format(percent(resolved, total))} note={`${resolved} atendimentos concluídos`} color="teal" />
      </section>
      <div className="rp-report-grid">
        <section className="rp-panel rp-monthly-panel">
          <h2>Denúncias por semana do mês</h2>
          <div className="rp-chart" aria-label="Gráfico de denúncias recebidas por semana">
            <div className="rp-chart-scale" aria-hidden="true">
              {[chartMax, chartMax * .75, chartMax * .5, chartMax * .25, 0].map((value) => (
                <span key={value}>{Number.isInteger(value) ? value : value.toFixed(1)}</span>
              ))}
            </div>
            <div className="rp-chart-plot">
              <div className="rp-chart-grid" aria-hidden="true"><i /><i /><i /><i /><i /></div>
              <div className="rp-chart-bars">
                {weekCounts.map((count, index) => (
                  <div className="rp-chart-column" key={index}>
                    <div className="rp-chart-bar-wrap">
                      <span
                        className="rp-chart-tooltip"
                        role="tooltip"
                      >{count} {count === 1 ? 'denúncia' : 'denúncias'} · {format(percent(count, total))}</span>
                      <span
                        className="rp-chart-bar"
                        style={{
                          height: `${percent(count, chartMax)}%`,
                          background: `linear-gradient(180deg, ${chartPalette[index % chartPalette.length]}bb, ${chartPalette[index % chartPalette.length]})`,
                          ...(count === 0 && { minHeight: 4 }),
                        }}
                      />
                    </div>
                    <small>Sem. {index + 1}</small>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
        <section className="rp-panel rp-category-panel">
          <h2>Distribuição por categoria</h2>
          {categories.length === 0 && <p className="rp-empty-state">Sem denúncias no período.</p>}
          <div className="rp-category-ranking">
          {categories.map(([label, value], index) => (
            <div className="rp-category-bar" key={label} title={`${value} ocorrências · ${format(percent(value, total))}`}>
              <div><strong><i style={{ backgroundColor: chartPalette[index % chartPalette.length] }} />{label}</strong><span>{value} · {format(percent(value, total))}</span></div>
              <div className="rp-bar-track"><span className="rp-bar-fill" style={{
                width: `${percent(value, maxCategory)}%`,
                backgroundColor: chartPalette[index % chartPalette.length],
              }} /></div>
            </div>
          ))}
          </div>
        </section>
        <section className="rp-panel rp-status-panel rp-report-status-panel">
          <h2>Situação das ocorrências</h2>
          {total === 0 ? (
            <p className="rp-empty-state">Sem dados para os filtros selecionados.</p>
          ) : (
            <div className="rp-status-summary">
              <div
                className="rp-status-donut"
                style={{ background: `conic-gradient(${donutStops})` }}
                role="img"
                aria-label="Distribuição das ocorrências por status"
              >
                <div><strong>{total}</strong><span>ocorrências</span></div>
              </div>
              <div className="rp-status-legend">
                {statusCounts.map((item, index) => (
                  <div key={item.status} title={`${item.count} ocorrências · ${format(percent(item.count, total))}`}>
                    <i style={{ backgroundColor: chartPalette[index % chartPalette.length] }} />
                    <span>{item.status}</span>
                    <strong>{format(percent(item.count, total))}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </>
  )
}
