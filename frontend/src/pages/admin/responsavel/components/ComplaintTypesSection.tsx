// ===== RESPONSÁVEL: CATEGORIAS DE DENÚNCIA =====
// QUEM USA: ResponsiblePanelPage.tsx. DADOS: categorias contadas a partir de /api/complaints.
import { categoryIconFiles } from '../utils'

// Lista as categorias registradas e a quantidade de denúncias em cada uma.
export function ComplaintTypesSection({ categories }: { categories: Array<[string, number]> }) {
  return (
    <>
      <div className="rp-page-heading"><div><h1>Categorias de denúncia</h1><p>Tipos de ocorrência registrados pelos cidadãos.</p></div></div>
      <section className="rp-panel rp-types-panel" aria-label="Categorias de denúncia">
        {categories.map(([name, count]) => (
          <div className="rp-type-row" key={name}>
            <img
              className="rp-type-icon"
              src={`${import.meta.env.BASE_URL}icons/denuncias/${categoryIconFiles[name] ?? categoryIconFiles['Outro problema urbano']}`}
              alt=""
              aria-hidden="true"
              width={40}
              height={40}
            />
            <div className="rp-type-copy"><strong>{name}</strong></div>
            <span className="rp-type-count">{count} {count === 1 ? 'denúncia' : 'denúncias'}</span>
          </div>
        ))}
        {categories.length === 0 && <p className="rp-empty-state">Nenhuma denúncia registrada ainda.</p>}
      </section>
    </>
  )
}
