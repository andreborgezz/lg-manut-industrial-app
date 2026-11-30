import pool from '../../database'
import { AppError } from '../utils/errors'
import { criarSchema, patchSchema } from '../models/orcamento.schema'
import type { Orcamento, OrcamentoLinha, Status } from '../models/orcamento'

const cols = `
  id, numero,
  empresa_id as "empresaId",
  solicitante_id as "solicitanteId",
  mecanico_id as "mecanicoId",
  maquina, titulo, escopo, valor,
  prazo_dias as "prazoDias",
  fim_de_semana as "fimDeSemana",
  status,
  to_char(entrada_em, 'YYYY-MM-DD') as "entradaEm",
  numero_pedido as "numeroPedido",
  to_char(inicio_em, 'YYYY-MM-DD') as "inicioEm",
  to_char(entrega_em, 'YYYY-MM-DD') as "entregaEm",
  pdf_path as "pdfPath"`

// campos que o patch pode alterar -> coluna no banco
const editaveis: Record<string, string> = {
  empresaId: 'empresa_id',
  solicitanteId: 'solicitante_id',
  mecanicoId: 'mecanico_id',
  maquina: 'maquina',
  titulo: 'titulo',
  escopo: 'escopo',
  valor: 'valor',
  prazoDias: 'prazo_dias',
  fimDeSemana: 'fim_de_semana',
  status: 'status',
  entradaEm: 'entrada_em',
  numeroPedido: 'numero_pedido',
  inicioEm: 'inicio_em',
  entregaEm: 'entrega_em',
  pdfPath: 'pdf_path',
}

// select da linha da tabela (com nomes já juntados)
const selectLinha = `select
       o.id,
       e.nome as empresa,
       e.email as "empresaEmail",
       s.nome as solicitante,
       s.email as "solicitanteEmail",
       s.telefone as "solicitanteTelefone",
       to_char(o.entrada_em, 'YYYY-MM-DD') as "entradaEm",
       o.numero,
       o.numero_pedido as "numeroPedido",
       o.maquina,
       m.nome as mecanico,
       o.mecanico_id as "mecanicoId",
       to_char(o.inicio_em, 'YYYY-MM-DD') as "inicioEm",
       to_char(o.entrega_em, 'YYYY-MM-DD') as "entregaEm",
       o.valor,
       o.status,
       (o.pdf_path is not null) as "temPdf"
     from orcamentos o
     join empresas e on e.id = o.empresa_id
     left join solicitantes s on s.id = o.solicitante_id
     left join mecanicos m on m.id = o.mecanico_id`

export type ListarOrcamentosResultado = {
  dados: OrcamentoLinha[]
  total: number
  pagina: number
  totalPaginas: number
}

export const listar = async (
  busca = '',
  status?: string,
  dataInicio?: string,
  dataFim?: string,
  pagina = 1,
  limite = 50,
): Promise<ListarOrcamentosResultado> => {
  const statusFiltrado = status ? (status as Status) : null
  const inicio = dataInicio || null
  const fim = dataFim || null
  const offset = (pagina - 1) * limite

  const where = `where (e.nome ilike $1 or o.numero::text ilike $1 or o.maquina ilike $1)
       and ($2::text is null or o.status = $2)
       and ($3::date is null or o.entrada_em >= $3::date)
       and ($4::date is null or o.entrada_em <= $4::date)`
  const params = [`%${busca}%`, statusFiltrado, inicio, fim]

  const [{ rows }, { rows: countRows }] = await Promise.all([
    pool.query(
      `${selectLinha} ${where} order by o.numero desc limit $5 offset $6`,
      [...params, limite, offset]
    ),
    pool.query(
      `select count(*)::int as total
       from orcamentos o
       join empresas e on e.id = o.empresa_id
       left join solicitantes s on s.id = o.solicitante_id
       left join mecanicos m on m.id = o.mecanico_id
       ${where}`,
      params
    ),
  ])

  const total = countRows[0].total as number
  return {
    dados: rows,
    total,
    pagina,
    totalPaginas: Math.ceil(total / limite),
  }
}

export const buscarLinha = async (id: number): Promise<OrcamentoLinha | undefined> => {
  const { rows } = await pool.query(`${selectLinha} where o.id = $1`, [id])
  return rows[0]
}

export const proximoNumero = async (): Promise<number> => {
  const { rows } = await pool.query<{ proximo: number }>(
    `select greatest(
       coalesce((select max(numero) from orcamentos), 184) + 1,
       (select case when is_called then last_value + 1 else last_value end from orcamento_numero_seq)
     )::int as proximo`
  )
  return rows[0].proximo
}

export const buscarPorId = async (id: number): Promise<Orcamento | undefined> => {
  const { rows } = await pool.query(`select ${cols} from orcamentos where id = $1`, [id])
  return rows[0]
}

// confere vínculos antes de gravar (insert que falha também consome a sequence do número)
const validarVinculos = async (empresaId: number, solicitanteId?: number | null, mecanicoId?: number | null) => {
  const empresa = await pool.query('select 1 from empresas where id = $1', [empresaId])
  if (empresa.rowCount === 0) throw new AppError('empresa não encontrada', 404)

  if (solicitanteId) {
    const sol = await pool.query(
      'select 1 from solicitantes where id = $1 and empresa_id = $2',
      [solicitanteId, empresaId]
    )
    if (sol.rowCount === 0) throw new AppError('solicitante não pertence à empresa informada', 400)
  }

  if (mecanicoId) {
    const mec = await pool.query('select ativo from mecanicos where id = $1', [mecanicoId])
    if (mec.rowCount === 0) throw new AppError('mecânico não encontrado', 404)
    if (!mec.rows[0].ativo) throw new AppError('mecânico está inativo', 400)
  }
}

export type MetricasOrcamentos = {
  total: number
  abertos: number
  aprovados: number
  recusados: number
  entregues: number
  valorTotal: string
  valorMes: string
  totalMes: number
}

export const metricas = async (): Promise<MetricasOrcamentos> => {
  const { rows } = await pool.query(`
    select
      count(*)::int                                                             as total,
      count(*) filter (where status = 'ABERTO')::int                          as abertos,
      count(*) filter (where status = 'APROVADO')::int                        as aprovados,
      count(*) filter (where status = 'RECUSADO')::int                        as recusados,
      count(*) filter (where status = 'ENTREGUE')::int                        as entregues,
      coalesce(sum(valor), 0)::text                                            as "valorTotal",
      coalesce(sum(valor) filter (
        where date_trunc('month', entrada_em) = date_trunc('month', current_date)
      ), 0)::text                                                              as "valorMes",
      count(*) filter (
        where date_trunc('month', entrada_em) = date_trunc('month', current_date)
      )::int                                                                   as "totalMes"
    from orcamentos
  `)
  return rows[0]
}

export const listarRecentes = async (empresaId: number, limite = 5): Promise<{ id: number; numero: number; titulo: string | null; escopo: string | null; valor: string | null }[]> => {
  const { rows } = await pool.query(
    `select id, numero, titulo, escopo, valor::text
     from orcamentos
     where empresa_id = $1
     order by numero desc
     limit $2`,
    [empresaId, limite]
  )
  return rows
}

export const criar = async (body: unknown): Promise<Orcamento> => {
  const d = criarSchema.parse(body)
  await validarVinculos(d.empresaId, d.solicitanteId, d.mecanicoId)

  const { rows } = await pool.query(
    `insert into orcamentos
       (empresa_id, solicitante_id, mecanico_id, maquina, titulo, escopo, valor,
        prazo_dias, fim_de_semana, entrada_em, numero_pedido, inicio_em, entrega_em)
     values ($1, $2, $3, $4, $5, $6, $7, $8, coalesce($9, false),
             coalesce($10, current_date), $11, $12, $13)
     returning ${cols}`,
    [
      d.empresaId, d.solicitanteId ?? null, d.mecanicoId ?? null, d.maquina ?? null,
      d.titulo ?? null, d.escopo ?? null, d.valor ?? null, d.prazoDias ?? null,
      d.fimDeSemana ?? null, d.entradaEm ?? null, d.numeroPedido ?? null,
      d.inicioEm ?? null, d.entregaEm ?? null,
    ]
  )
  return rows[0]
}

// atualiza só os campos enviados e devolve a linha da tabela
export const atualizar = async (id: number, body: unknown): Promise<OrcamentoLinha | undefined> => {
  const patch = patchSchema.parse(body)
  const atual = await buscarPorId(id)
  if (!atual) return undefined

  const chaves = Object.keys(patch).filter(
    k => k in editaveis && (patch as Record<string, unknown>)[k] !== undefined
  )
  if (chaves.length === 0) return buscarLinha(id)

  // datas conferidas contra o que já está gravado (o patch pode trazer só uma)
  const inicio = patch.inicioEm !== undefined ? patch.inicioEm : atual.inicioEm
  const entrega = patch.entregaEm !== undefined ? patch.entregaEm : atual.entregaEm
  if (inicio && entrega && entrega < inicio) {
    throw new AppError('a data de entrega não pode ser anterior ao início', 400)
  }

  const mexeuVinculo = ['empresaId', 'solicitanteId', 'mecanicoId'].some(k => chaves.includes(k))
  if (mexeuVinculo) {
    await validarVinculos(
      patch.empresaId ?? atual.empresaId,
      patch.solicitanteId !== undefined ? patch.solicitanteId : atual.solicitanteId,
      patch.mecanicoId // mecânico só é checado quando enviado
    )
  }

  const sets = chaves.map((k, i) => `${editaveis[k]} = $${i + 2}`)
  const alteraPdf = ['empresaId', 'solicitanteId', 'mecanicoId', 'maquina', 'titulo', 'escopo', 'valor', 'prazoDias', 'fimDeSemana'].some(k => chaves.includes(k))
  if (alteraPdf && !chaves.includes('pdfPath')) {
    sets.push('pdf_path = null')
  }
  const valores = chaves.map(k => (patch as Record<string, unknown>)[k])

  await pool.query(`update orcamentos set ${sets.join(', ')} where id = $1`, [id, ...valores])
  return buscarLinha(id)
}

export const remover = async (id: number): Promise<boolean> => {
  const { rowCount } = await pool.query('delete from orcamentos where id = $1', [id])
  return (rowCount ?? 0) > 0
}
