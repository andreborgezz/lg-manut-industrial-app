import { Resend } from 'resend'
import { env } from '../config/env'
import pool from '../../database'
import { AppError } from '../utils/errors'
import { buscarPorId } from './orcamento.service'
import { gerarPdfOrcamento } from './pdf.service'
import { nomeArquivoDownload } from '../pdf/orcamento.template'
import { enviarPdf } from './storage.service'
import { registrarEventoUso } from './monitor.service'
import {
  escaparHtml,
  obterConfiguracaoEmail,
  renderizarPlaceholders,
  textoParaHtml,
  type DadosTemplateEmail,
} from './configuracaoEmail.service'
import { enviarEmailSchema, type EnviarEmailInput } from '../models/configuracaoEmail.schema'

function obterResend() {
  if (!env.RESEND_API_KEY) {
    throw new AppError('RESEND_API_KEY não configurada no arquivo .env', 500)
  }
  return new Resend(env.RESEND_API_KEY)
}

function formatarMoeda(v: string | number | null | undefined): string {
  if (!v) return 'A combinar'
  const n = typeof v === 'number' ? v : Number(v)
  if (isNaN(n)) return String(v)
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

type InfoComplementarRow = {
  empresaNome: string | null
  empresaEmail: string | null
  solicitanteNome: string | null
  solicitanteEmail: string | null
}

async function carregarDadosEmailOrcamento(orcamentoId: number) {
  const orc = await buscarPorId(orcamentoId)
  if (!orc) throw new AppError('Orçamento não encontrado', 404)

  const { rows: infoRows } = await pool.query<InfoComplementarRow>(
    `select
       e.nome as "empresaNome",
       e.email as "empresaEmail",
       s.nome as "solicitanteNome",
       s.email as "solicitanteEmail"
     from orcamentos o
     join empresas e on e.id = o.empresa_id
     left join solicitantes s on s.id = o.solicitante_id
     where o.id = $1`,
    [orcamentoId]
  )
  const info: InfoComplementarRow = infoRows[0] ?? {
    empresaNome: null,
    empresaEmail: null,
    solicitanteNome: null,
    solicitanteEmail: null,
  }

  const empresaNome = info.empresaNome || 'Prezado(a) Cliente'
  const contatoNome = info.solicitanteNome || info.empresaNome || 'Prezado(a) Cliente'
  const tituloDesc = orc.titulo || orc.maquina || 'Manutenção Industrial'
  const valorFormatado = formatarMoeda(orc.valor)
  const prazoTexto = orc.prazoDias
    ? `${orc.prazoDias} dia(s)${orc.fimDeSemana ? ' (incluindo fins de semana)' : ' úteis'}`
    : 'A combinar'

  const dadosTemplate: DadosTemplateEmail = {
    numero: String(orc.numero),
    empresa: empresaNome,
    contato: contatoNome,
    maquina: orc.maquina || '-',
    servico: tituloDesc,
    valor: valorFormatado,
    prazo: prazoTexto,
  }

  const nomeArquivo = `${nomeArquivoDownload(orc.numero, orc.titulo, info.empresaNome)}.pdf`
  const destinatarioPadrao = (info.solicitanteEmail || info.empresaEmail || '').trim()

  return {
    orc,
    info,
    empresaNome,
    tituloDesc,
    valorFormatado,
    prazoTexto,
    dadosTemplate,
    nomeArquivo,
    destinatarioPadrao,
  }
}

export type RascunhoEmailOrcamento = {
  destinatario: string
  assunto: string
  saudacao: string
  corpo: string
  assinatura: string
  incluirResumo: boolean
  resumo: {
    numero: number
    empresa: string
    contato: string | null
    maquina: string | null
    servico: string
    prazo: string
    valor: string
    nomeArquivo: string
  }
}

export async function prepararRascunhoEmail(orcamentoId: number): Promise<RascunhoEmailOrcamento> {
  const [dados, config] = await Promise.all([
    carregarDadosEmailOrcamento(orcamentoId),
    obterConfiguracaoEmail(),
  ])

  const { orc, info, empresaNome, tituloDesc, valorFormatado, prazoTexto, dadosTemplate, nomeArquivo, destinatarioPadrao } =
    dados

  return {
    destinatario: destinatarioPadrao,
    assunto: renderizarPlaceholders(config.assunto, dadosTemplate),
    saudacao: renderizarPlaceholders(config.saudacao, dadosTemplate),
    corpo: renderizarPlaceholders(config.corpo, dadosTemplate),
    assinatura: renderizarPlaceholders(config.assinatura, dadosTemplate),
    incluirResumo: config.incluirResumo,
    resumo: {
      numero: orc.numero,
      empresa: empresaNome,
      contato: info.solicitanteNome || null,
      maquina: orc.maquina || null,
      servico: tituloDesc,
      prazo: prazoTexto,
      valor: valorFormatado,
      nomeArquivo,
    },
  }
}

export type EnviarEmailOrcamentoOptions = EnviarEmailInput & {
  usuarioId?: number | null
}

export async function enviarEmailOrcamento(
  orcamentoId: number,
  options?: EnviarEmailOrcamentoOptions
) {
  const opts = enviarEmailSchema.parse(options ?? {})

  const [dados, config] = await Promise.all([
    carregarDadosEmailOrcamento(orcamentoId),
    obterConfiguracaoEmail(),
  ])

  const { orc, dadosTemplate, nomeArquivo, destinatarioPadrao } = dados

  const para = (opts.destinatario || destinatarioPadrao).trim()
  if (!para || !para.includes('@')) {
    throw new AppError('Destinatário de e-mail inválido', 400)
  }

  const assuntoFinal = renderizarPlaceholders(opts.assunto ?? config.assunto, dadosTemplate)
  const saudacaoFinal = renderizarPlaceholders(opts.saudacao ?? config.saudacao, dadosTemplate)
  const corpoFinal = renderizarPlaceholders(opts.corpo ?? config.corpo, dadosTemplate)
  const assinaturaFinal = renderizarPlaceholders(opts.assinatura ?? config.assinatura, dadosTemplate)

  // Gera o buffer do PDF
  const pdfBuffer = await gerarPdfOrcamento({
    numero: orc.numero,
    titulo: orc.titulo,
    escopo: orc.escopo,
    valor: orc.valor,
    prazoDias: orc.prazoDias,
    fimDeSemana: orc.fimDeSemana,
    entradaEm: orc.entradaEm,
  })

  // Salva no storage R2 se configurado e atualiza pdf_path
  try {
    const chave = `orcamentos/${orc.numero}.pdf`
    await enviarPdf(chave, pdfBuffer)
    await pool.query('UPDATE orcamentos SET pdf_path = $2 WHERE id = $1', [orc.id, chave])
  } catch (err) {
    // Se o R2 não estiver configurado ou falhar temporariamente, não trava o envio do e-mail
    console.warn('Aviso: Não foi possível persistir no storage R2:', err)
  }

  const dataAtual = escaparHtml(new Date().toLocaleDateString('pt-BR'))

  const html = `
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="UTF-8">
    </head>
    <body style="margin: 0; padding: 24px; background-color: #ffffff; font-family: Arial, Helvetica, sans-serif; font-size: 14px; line-height: 1.6; color: #1e293b;">
      <div style="max-width: 640px; text-align: left;">
        ${saudacaoFinal.trim() ? `<p style="margin: 0 0 12px 0; font-weight: 600; color: #0f172a;">${textoParaHtml(saudacaoFinal)}</p>` : ''}
        <div style="margin: 0 0 16px 0; color: #1e293b;">${textoParaHtml(corpoFinal)}</div>

        ${opts.mensagemPersonalizada ? `<div style="margin: 0 0 16px 0; color: #1e293b;">${textoParaHtml(opts.mensagemPersonalizada)}</div>` : ''}

        <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width: 100%; border-collapse: collapse; border-top: 1px solid #e2e8f0; margin-top: 24px;">
          <tr>
            <td style="width: 64px; vertical-align: top; padding-top: 16px; padding-right: 12px;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width: 52px; height: 52px; border-radius: 50%; background-color: #111317; border: 2px solid #ee9c00; border-collapse: separate;">
                <tr>
                  <td align="center" valign="middle" style="font-family: Georgia, 'Times New Roman', serif; font-size: 14px; font-weight: 700; color: #ffffff; letter-spacing: -0.5px;">
                    L.G.
                  </td>
                </tr>
              </table>
            </td>
            <td style="vertical-align: middle; padding-top: 16px;">
              <div style="font-weight: 700; font-size: 14px; color: #0f172a; line-height: 1.4;">L.G. Manutenção Industrial</div>
              ${assinaturaFinal.trim() ? `<div style="font-size: 13px; color: #475569; line-height: 1.5; margin-top: 2px;">${textoParaHtml(assinaturaFinal)}</div>` : ''}
              <div style="font-size: 12px; color: #64748b; margin-top: 4px;">${dataAtual}</div>
            </td>
          </tr>
        </table>
      </div>
    </body>
    </html>
  `

  const resend = obterResend()
  const resposta = await resend.emails.send({
    from: env.RESEND_FROM,
    to: [para],
    subject: assuntoFinal,
    html,
    attachments: [
      {
        filename: nomeArquivo,
        content: pdfBuffer,
      },
    ],
  })

  if (resposta.error) {
    throw new AppError(`Erro ao enviar e-mail via Resend: ${resposta.error.message}`, 400)
  }

  void registrarEventoUso('email_enviado', options?.usuarioId)

  return {
    sucesso: true,
    emailId: resposta.data?.id,
    destinatario: para,
    numero: orc.numero,
  }
}
