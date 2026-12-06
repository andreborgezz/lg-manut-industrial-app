import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FileText, CheckCircle, Clock, XCircle, TrendingUp, PackageCheck } from 'lucide-react'
import { buscarMetricasOrcamentos, listarOrcamentos, type MetricasOrcamentos, type OrcamentoLinha } from '../services/api'
import { Layout } from '../components/Layout/Layout'
import { ToastProvider } from '../components/Toast/Toast'

import './Dashboard.css'

function moeda(valor: string | number) {
  return Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

function formatarData(iso: string | null) {
  if (!iso) return '-'
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

export default function Dashboard() {
  const navigate = useNavigate()
  const [metricas, setMetricas] = useState<MetricasOrcamentos | null>(null)
  const [recentes, setRecentes] = useState<OrcamentoLinha[]>([])
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    Promise.all([
      buscarMetricasOrcamentos(),
      listarOrcamentos({ limite: 5, pagina: 1 }),
    ])
      .then(([m, o]) => {
        setMetricas(m)
        setRecentes(o.dados)
      })
      .finally(() => setCarregando(false))
  }, [])

  const cards = metricas
    ? [
        {
          label: 'Total de orçamentos',
          valor: metricas.total,
          icone: <FileText size={20} />,
          classe: 'card-neutro',
        },
        {
          label: 'Em aberto',
          valor: metricas.abertos,
          icone: <Clock size={20} />,
          classe: 'card-aberto',
        },
        {
          label: 'Aprovados',
          valor: metricas.aprovados,
          icone: <CheckCircle size={20} />,
          classe: 'card-aprovado',
        },
        {
          label: 'Recusados',
          valor: metricas.recusados,
          icone: <XCircle size={20} />,
          classe: 'card-recusado',
        },
        {
          label: 'Entregues',
          valor: metricas.entregues,
          icone: <PackageCheck size={20} />,
          classe: 'card-entregue',
        },
        {
          label: 'Valor total acumulado',
          valor: moeda(metricas.valorTotal),
          icone: <TrendingUp size={20} />,
          classe: 'card-valor',
        },
      ]
    : []

  return (
    <ToastProvider>
    <Layout>
    <div className="dash-page">
      <div className="dash-header">
        <h1 className="dash-titulo">Métricas</h1>
        {metricas && (
          <span className="dash-mes">
            {new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}:{' '}
            <strong>{metricas.totalMes} orçamento{metricas.totalMes !== 1 ? 's' : ''}</strong>
            {' · '}
            <strong>{moeda(metricas.valorMes)}</strong>
          </span>
        )}
      </div>

      {carregando ? (
        <div className="dash-carregando">Carregando métricas…</div>
      ) : (
        <>
          <div className="dash-cards">
            {cards.map((c) => (
              <div key={c.label} className={`dash-card ${c.classe}`}>
                <div className="dash-card-icone">{c.icone}</div>
                <div className="dash-card-info">
                  <span className="dash-card-label">{c.label}</span>
                  <span className="dash-card-valor">{c.valor}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="dash-secao">
            <div className="dash-secao-cabecalho">
              <h2 className="dash-secao-titulo">Últimos orçamentos</h2>
              <button
                type="button"
                className="btn-secundario"
                onClick={() => navigate('/orcamentos')}
              >
                Ver todos
              </button>
            </div>

            <div className="dash-tabela-wrap">
              <table className="dash-tabela">
                <thead>
                  <tr>
                    <th>Nº</th>
                    <th>Empresa</th>
                    <th>Máquina</th>
                    <th>Entrada</th>
                    <th>Valor</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentes.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="dash-tabela-vazia">Nenhum orçamento encontrado.</td>
                    </tr>
                  ) : (
                    recentes.map((o) => (
                      <tr
                        key={o.id}
                        className="dash-tabela-linha"
                        onClick={() => navigate('/orcamentos')}
                        title="Ver orçamentos"
                      >
                        <td className="dash-cell-num">#{o.numero}</td>
                        <td>{o.empresa}</td>
                        <td className="dash-cell-maquina">{o.maquina || '-'}</td>
                        <td>{formatarData(o.entradaEm)}</td>
                        <td>{o.valor ? moeda(o.valor) : '-'}</td>
                        <td>
                          <span className={`badge badge-${o.status.toLowerCase()}`}>
                            {o.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
    </Layout>
    </ToastProvider>
  )
}
