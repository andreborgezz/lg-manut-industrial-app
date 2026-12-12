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

  const { orc, empresaNome, tituloDesc, valorFormatado, prazoTexto, dadosTemplate, nomeArquivo, destinatarioPadrao } =
    dados

  const para = (opts.destinatario || destinatarioPadrao).trim()
  if (!para || !para.includes('@')) {
    throw new AppError('Destinatário de e-mail inválido', 400)
  }

  const assuntoFinal = renderizarPlaceholders(opts.assunto ?? config.assunto, dadosTemplate)
  const saudacaoFinal = renderizarPlaceholders(opts.saudacao ?? config.saudacao, dadosTemplate)
  const corpoFinal = renderizarPlaceholders(opts.corpo ?? config.corpo, dadosTemplate)
  const assinaturaFinal = renderizarPlaceholders(opts.assinatura ?? config.assinatura, dadosTemplate)
  const incluirResumoFinal = opts.incluirResumo ?? config.incluirResumo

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

  const html = `
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="UTF-8">
      <style>
        body {
          font-family: 'Segoe UI', Arial, Helvetica, sans-serif;
          background-color: #f0f2f5;
          margin: 0;
          padding: 24px;
          color: #1e293b;
        }
        .container {
          max-width: 600px;
          margin: 0 auto;
          background: #ffffff;
          border-radius: 8px;
          border: 1px solid #e2e8f0;
          overflow: hidden;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
        }
        .header {
          background-color: #111317;
          color: #ffffff;
          padding: 24px 32px;
          border-bottom: 4px solid #ee9c00;
        }
        .header h1 {
          margin: 0;
          font-size: 20px;
          font-weight: 700;
          letter-spacing: 0.5px;
        }
        .header p {
          margin: 6px 0 0 0;
          font-size: 13px;
          color: #cbd5e1;
        }
        .content {
          padding: 32px;
        }
        .greeting {
          font-size: 16px;
          font-weight: 600;
          margin-bottom: 12px;
          color: #0f172a;
        }
        .lead {
          font-size: 14px;
          color: #475569;
          line-height: 1.65;
          margin-bottom: 20px;
        }
        .card {
          background-color: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 6px;
          padding: 18px 20px;
          margin: 20px 0;
        }
        .card-row {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          padding: 6px 0;
          font-size: 14px;
          border-bottom: 1px solid #e2e8f0;
        }
        .card-row:last-child {
          border-bottom: none;
        }
        .card-label {
          color: #64748b;
          font-weight: 500;
        }
        .card-value {
          color: #0f172a;
          font-weight: 600;
          text-align: right;
        }
        .highlight {
          color: #b46900;
          font-size: 16px;
        }
        .msg-personalizada {
          background-color: #fef3c7;
          border-left: 4px solid #ee9c00;
          padding: 12px 16px;
          margin: 20px 0;
          font-size: 14px;
          color: #78350f;
          border-radius: 0 4px 4px 0;
        }
        .assinatura {
          margin-top: 20px;
          font-size: 14px;
          color: #334155;
          line-height: 1.6;
        }
        .anexo-info {
          font-size: 13px;
          color: #64748b;
          margin-top: 24px;
          padding-top: 16px;
          border-top: 1px dashed #cbd5e1;
        }
        .footer {
          background-color: #f8fafc;
          padding: 20px 32px;
          text-align: center;
          font-size: 12px;
          color: #94a3b8;
          border-top: 1px solid #e2e8f0;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>LG MANUTENÇÃO INDUSTRIAL</h1>
          <p>Orçamento Oficial</p>
        </div>
        <div class="content">
          ${saudacaoFinal.trim() ? `<div class="greeting">${textoParaHtml(saudacaoFinal)}</div>` : ''}
          <div class="lead">${textoParaHtml(corpoFinal)}</div>

          ${opts.mensagemPersonalizada ? `
            <div class="msg-personalizada">
              <strong>Observação:</strong><br>
              ${textoParaHtml(opts.mensagemPersonalizada)}
            </div>
          ` : ''}

          ${incluirResumoFinal ? `
            <div class="card">
              <div class="card-row">
                <span class="card-label">Orçamento:</span>
                <span class="card-value">Nº ${escaparHtml(String(orc.numero))}</span>
              </div>
              <div class="card-row">
                <span class="card-label">Cliente / Empresa:</span>
                <span class="card-value">${escaparHtml(empresaNome)}</span>
              </div>
              ${orc.maquina ? `
                <div class="card-row">
                  <span class="card-label">Equipamento / Máquina:</span>
                  <span class="card-value">${escaparHtml(orc.maquina)}</span>
                </div>
              ` : ''}
              <div class="card-row">
                <span class="card-label">Serviço:</span>
                <span class="card-value">${escaparHtml(tituloDesc)}</span>
              </div>
              <div class="card-row">
                <span class="card-label">Prazo de Execução:</span>
                <span class="card-value">${escaparHtml(prazoTexto)}</span>
              </div>
              <div class="card-row">
                <span class="card-label">Valor Total:</span>
                <span class="card-value highlight">${escaparHtml(valorFormatado)}</span>
              </div>
            </div>
          ` : ''}

          ${assinaturaFinal.trim() ? `<div class="assinatura">${textoParaHtml(assinaturaFinal)}</div>` : ''}

          <div class="anexo-info">
            📎 <strong>Documento em anexo:</strong> O detalhamento completo dos serviços, peças e termos está disponível no arquivo <code>${escaparHtml(nomeArquivo)}</code> anexado a esta mensagem.
          </div>
        </div>
        <div class="footer">
          <p>LG Manutenção Industrial &bull; Sorocaba - SP</p>
        </div>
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
