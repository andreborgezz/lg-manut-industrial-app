import { Router } from 'express'
import { asyncHandler as h } from '../utils/asyncHandler'
import { AppError } from '../utils/errors'
import { buscarLinha, buscarPorId } from '../services/orcamento.service'
import { gerarPdfOrcamento } from '../services/pdf.service'
import { nomeArquivoDownload } from '../pdf/orcamento.template'
import { enviarPdf, urlAssinada } from '../services/storage.service'
import { enviarEmailOrcamento, prepararRascunhoEmail } from '../services/email.service'
import { registrarEventoUso } from '../services/monitor.service'
import pool from '../../database'

export const pdfRoutes = Router()

// devolve o rascunho de e-mail preenchido com os dados do orçamento e modelo salvo
pdfRoutes.get('/:id/email-rascunho', h(async (req, res) => {
  const id = Number(req.params.id)
  if (isNaN(id)) throw new AppError('id inválido', 400)

  res.json(await prepararRascunhoEmail(id))
}))

// envia o PDF do orçamento por e-mail via Resend
pdfRoutes.post('/:id/email', h(async (req, res) => {
  const id = Number(req.params.id)
  if (isNaN(id)) throw new AppError('id inválido', 400)

  const {
    destinatario,
    assunto,
    saudacao,
    corpo,
    assinatura,
    incluirResumo,
    mensagemPersonalizada,
  } = req.body || {}

  const resultado = await enviarEmailOrcamento(id, {
    destinatario,
    assunto,
    saudacao,
    corpo,
    assinatura,
    incluirResumo,
    mensagemPersonalizada,
    usuarioId: req.usuario?.sub,
  })

  res.json(resultado)
}))

// gera o PDF, salva no R2 e devolve URL assinada
pdfRoutes.post('/:id/pdf', h(async (req, res) => {
  const id = Number(req.params.id)
  if (isNaN(id)) throw new AppError('id inválido', 400)

  const orc = await buscarPorId(id)
  if (!orc) throw new AppError('orçamento não encontrado', 404)

  const buffer = await gerarPdfOrcamento({
    numero: orc.numero,
    titulo: orc.titulo,
    escopo: orc.escopo,
    valor: orc.valor,
    prazoDias: orc.prazoDias,
    fimDeSemana: orc.fimDeSemana,
    entradaEm: orc.entradaEm,
  })

  const chave = `orcamentos/${orc.numero}.pdf`
  await enviarPdf(chave, buffer)

  // grava o caminho no banco
  await pool.query('UPDATE orcamentos SET pdf_path = $2 WHERE id = $1', [id, chave])

  const linha = await buscarLinha(id)
  const url = await urlAssinada(chave, 300, nomeArquivoDownload(orc.numero, orc.titulo, linha?.empresa))
  void registrarEventoUso('pdf_gerado', req.usuario?.sub)
  res.json({ url })
}))

// devolve URL assinada se já existir um PDF gerado
pdfRoutes.get('/:id/pdf', h(async (req, res) => {
  const id = Number(req.params.id)
  if (isNaN(id)) throw new AppError('id inválido', 400)

  const orc = await buscarPorId(id)
  if (!orc) throw new AppError('orçamento não encontrado', 404)

  if (!orc.pdfPath) throw new AppError('PDF ainda não gerado para este orçamento', 404)

  const linha = await buscarLinha(id)
  const url = await urlAssinada(orc.pdfPath, 300, nomeArquivoDownload(orc.numero, orc.titulo, linha?.empresa))
  res.json({ url })
}))
