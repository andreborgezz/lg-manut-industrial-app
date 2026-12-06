import pool from '../../database'
import { configuracaoEmailSchema, type ConfiguracaoEmailInput } from '../models/configuracaoEmail.schema'

export type VariavelEmail = {
  chave: string
  rotulo: string
  descricao: string
  exemplo: string
}

export type DadosTemplateEmail = {
  numero: string
  empresa: string
  contato: string
  maquina: string
  servico: string
  valor: string
  prazo: string
}

export type ConfiguracaoEmailBase = {
  assunto: string
  saudacao: string
  corpo: string
  assinatura: string
  incluirResumo: boolean
}

export type ConfiguracaoEmailResposta = ConfiguracaoEmailBase & {
  atualizadoEm: string
  variaveis: VariavelEmail[]
  padrao: ConfiguracaoEmailBase
}

export const TEMPLATE_EMAIL_PADRAO: ConfiguracaoEmailBase = {
  assunto: 'Orçamento nº {{numero}} - {{servico}} | LG Manutenção Industrial',
  saudacao: 'Olá, {{contato}}!',
  corpo:
    'Segue em anexo a proposta comercial e orçamento técnico de nº {{numero}} referente ao atendimento solicitado.\n\nFicamos à disposição para quaisquer dúvidas ou alinhamentos.',
  assinatura: 'Atenciosamente,\nLG Manutenção Industrial • Sorocaba - SP',
  incluirResumo: true,
}

export const VARIAVEIS_EMAIL: VariavelEmail[] = [
  {
    chave: 'numero',
    rotulo: 'Nº do orçamento',
    descricao: 'Número sequencial do orçamento',
    exemplo: '185',
  },
  {
    chave: 'empresa',
    rotulo: 'Empresa',
    descricao: 'Nome da empresa cliente',
    exemplo: 'Metalúrgica Sorocaba Ltda',
  },
  {
    chave: 'contato',
    rotulo: 'Contato',
    descricao: 'Nome do contato (ou da empresa, se não houver contato)',
    exemplo: 'Carlos Silva',
  },
  {
    chave: 'maquina',
    rotulo: 'Máquina',
    descricao: 'Equipamento ou máquina informada no orçamento',
    exemplo: 'Prensa Hidráulica 02',
  },
  {
    chave: 'servico',
    rotulo: 'Serviço',
    descricao: 'Título do serviço do orçamento',
    exemplo: 'Manutenção preventiva bomba hidráulica',
  },
  {
    chave: 'valor',
    rotulo: 'Valor',
    descricao: 'Valor total formatado em reais',
    exemplo: 'R$ 2.500,00',
  },
  {
    chave: 'prazo',
    rotulo: 'Prazo',
    descricao: 'Prazo de execução em dias',
    exemplo: '5 dia(s) úteis',
  },
]

export function renderizarPlaceholders(texto: string, dados: DadosTemplateEmail): string {
  const mapa: Record<string, string> = {
    numero: dados.numero,
    empresa: dados.empresa,
    contato: dados.contato,
    maquina: dados.maquina,
    servico: dados.servico,
    valor: dados.valor,
    prazo: dados.prazo,
  }
  return texto.replace(/\{\{(\w+)\}\}/g, (match, chave) => (chave in mapa ? mapa[chave] : match))
}

export function escaparHtml(texto: string): string {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function textoParaHtml(texto: string): string {
  return escaparHtml(texto).replace(/\r?\n/g, '<br>')
}

type ConfiguracaoEmailRow = {
  assunto: string
  saudacao: string
  corpo: string
  assinatura: string
  incluirResumo: boolean
  atualizadoEm: string | Date
}

function formatarResposta(row: ConfiguracaoEmailRow): ConfiguracaoEmailResposta {
  return {
    assunto: row.assunto,
    saudacao: row.saudacao,
    corpo: row.corpo,
    assinatura: row.assinatura,
    incluirResumo: row.incluirResumo,
    atualizadoEm:
      row.atualizadoEm instanceof Date ? row.atualizadoEm.toISOString() : String(row.atualizadoEm),
    variaveis: VARIAVEIS_EMAIL,
    padrao: TEMPLATE_EMAIL_PADRAO,
  }
}

async function upsertConfiguracao(dados: ConfiguracaoEmailInput): Promise<ConfiguracaoEmailResposta> {
  const { rows } = await pool.query<ConfiguracaoEmailRow>(
    `INSERT INTO configuracoes_email (id, assunto, saudacao, corpo, assinatura, incluir_resumo, atualizado_em)
     VALUES (1, $1, $2, $3, $4, $5, now())
     ON CONFLICT (id) DO UPDATE SET
       assunto = EXCLUDED.assunto,
       saudacao = EXCLUDED.saudacao,
       corpo = EXCLUDED.corpo,
       assinatura = EXCLUDED.assinatura,
       incluir_resumo = EXCLUDED.incluir_resumo,
       atualizado_em = now()
     RETURNING
       assunto,
       saudacao,
       corpo,
       assinatura,
       incluir_resumo as "incluirResumo",
       atualizado_em as "atualizadoEm"`,
    [dados.assunto, dados.saudacao, dados.corpo, dados.assinatura, dados.incluirResumo]
  )
  return formatarResposta(rows[0])
}

export async function obterConfiguracaoEmail(): Promise<ConfiguracaoEmailResposta> {
  const { rows } = await pool.query<ConfiguracaoEmailRow>(
    `SELECT
       assunto,
       saudacao,
       corpo,
       assinatura,
       incluir_resumo as "incluirResumo",
       atualizado_em as "atualizadoEm"
     FROM configuracoes_email
     WHERE id = 1`
  )

  if (rows.length > 0) {
    return formatarResposta(rows[0])
  }

  await pool.query(
    `INSERT INTO configuracoes_email (id, assunto, saudacao, corpo, assinatura, incluir_resumo)
     VALUES (1, $1, $2, $3, $4, $5)
     ON CONFLICT (id) DO NOTHING`,
    [
      TEMPLATE_EMAIL_PADRAO.assunto,
      TEMPLATE_EMAIL_PADRAO.saudacao,
      TEMPLATE_EMAIL_PADRAO.corpo,
      TEMPLATE_EMAIL_PADRAO.assinatura,
      TEMPLATE_EMAIL_PADRAO.incluirResumo,
    ]
  )

  const { rows: rowsAposInsert } = await pool.query<ConfiguracaoEmailRow>(
    `SELECT
       assunto,
       saudacao,
       corpo,
       assinatura,
       incluir_resumo as "incluirResumo",
       atualizado_em as "atualizadoEm"
     FROM configuracoes_email
     WHERE id = 1`
  )

  if (rowsAposInsert.length > 0) {
    return formatarResposta(rowsAposInsert[0])
  }

  return formatarResposta({
    ...TEMPLATE_EMAIL_PADRAO,
    atualizadoEm: new Date().toISOString(),
  })
}

export async function salvarConfiguracaoEmail(body: unknown): Promise<ConfiguracaoEmailResposta> {
  const dados = configuracaoEmailSchema.parse(body)
  return upsertConfiguracao(dados)
}

export async function restaurarConfiguracaoEmailPadrao(): Promise<ConfiguracaoEmailResposta> {
  return upsertConfiguracao(TEMPLATE_EMAIL_PADRAO)
}
