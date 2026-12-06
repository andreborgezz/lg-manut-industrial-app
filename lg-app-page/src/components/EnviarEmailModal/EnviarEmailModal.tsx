import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertCircle, Eye, Loader2, Mail, Paperclip, Pencil, RotateCcw, Settings } from 'lucide-react'
import {
  buscarRascunhoEmailOrcamento,
  enviarEmailOrcamento,
  type OrcamentoLinha,
  type RascunhoEmailOrcamento,
} from '../../services/api'
import { EmailPreview } from '../EmailPreview/EmailPreview'
import '../NovoOrcamentoModal/NovoOrcamentoModal.css'
import './EnviarEmailModal.css'

type Props = {
  orcamento: OrcamentoLinha
  onFechar: () => void
  onEnviado: (destinatario: string) => void
}

type AbaModal = 'editar' | 'preview'

export function EnviarEmailModal({ orcamento, onFechar, onEnviado }: Props) {
  const navigate = useNavigate()

  const [aba, setAba] = useState<AbaModal>('editar')
  const [carregandoRascunho, setCarregandoRascunho] = useState(true)
  const [erroCarga, setErroCarga] = useState('')
  const [rascunhoInicial, setRascunhoInicial] = useState<RascunhoEmailOrcamento | null>(null)

  const [destinatario, setDestinatario] = useState('')
  const [assunto, setAssunto] = useState('')
  const [saudacao, setSaudacao] = useState('')
  const [corpo, setCorpo] = useState('')
  const [assinatura, setAssinatura] = useState('')
  const [incluirResumo, setIncluirResumo] = useState(true)

  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')

  const emailRef = useRef<HTMLInputElement>(null)

  const carregarRascunho = useCallback(async () => {
    setCarregandoRascunho(true)
    setErroCarga('')
    try {
      const dados = await buscarRascunhoEmailOrcamento(orcamento.id)
      setRascunhoInicial(dados)
      setDestinatario(dados.destinatario || '')
      setAssunto(dados.assunto)
      setSaudacao(dados.saudacao)
      setCorpo(dados.corpo)
      setAssinatura(dados.assinatura)
      setIncluirResumo(dados.incluirResumo)
    } catch (e) {
      setErroCarga(
        e instanceof Error
          ? e.message
          : 'Não foi possível preparar a mensagem de e-mail para este orçamento.'
      )
    } finally {
      setCarregandoRascunho(false)
    }
  }, [orcamento.id])

  useEffect(() => {
    carregarRascunho()
  }, [carregarRascunho])

  useEffect(() => {
    if (!carregandoRascunho && !erroCarga && aba === 'editar') {
      emailRef.current?.focus()
    }
  }, [carregandoRascunho, erroCarga, aba])

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape' && !enviando) onFechar()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onFechar, enviando])

  const mensagemAlterada = useMemo(() => {
    if (!rascunhoInicial) return false
    return (
      assunto !== rascunhoInicial.assunto ||
      saudacao !== rascunhoInicial.saudacao ||
      corpo !== rascunhoInicial.corpo ||
      assinatura !== rascunhoInicial.assinatura ||
      incluirResumo !== rascunhoInicial.incluirResumo
    )
  }, [rascunhoInicial, assunto, saudacao, corpo, assinatura, incluirResumo])

  function voltarAoPadrao() {
    if (!rascunhoInicial) return
    setAssunto(rascunhoInicial.assunto)
    setSaudacao(rascunhoInicial.saudacao)
    setCorpo(rascunhoInicial.corpo)
    setAssinatura(rascunhoInicial.assinatura)
    setIncluirResumo(rascunhoInicial.incluirResumo)
    setErro('')
  }

  function abrirModeloPadrao() {
    onFechar()
    navigate('/configuracoes/email')
  }

  async function submeter(ev: FormEvent) {
    ev.preventDefault()
    const emailLimpo = destinatario.trim()
    if (!emailLimpo || !emailLimpo.includes('@')) {
      setAba('editar')
      setErro('Por favor, informe um endereço de e-mail válido.')
      return
    }
    if (!assunto.trim()) {
      setAba('editar')
      setErro('Por favor, informe o assunto do e-mail.')
      return
    }
    if (!corpo.trim()) {
      setAba('editar')
      setErro('Por favor, escreva o texto principal do e-mail.')
      return
    }

    setEnviando(true)
    setErro('')
    try {
      await enviarEmailOrcamento(orcamento.id, {
        destinatario: emailLimpo,
        assunto: assunto.trim(),
        saudacao: saudacao.trim(),
        corpo: corpo.trim(),
        assinatura: assinatura.trim(),
        incluirResumo,
      })
      onEnviado(emailLimpo)
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Falha ao enviar e-mail com o orçamento.')
      setEnviando(false)
    }
  }

  const resumoAtual = rascunhoInicial?.resumo ?? {
    numero: orcamento.numero,
    empresa: orcamento.empresa,
    contato: orcamento.solicitante,
    maquina: orcamento.maquina,
    servico: orcamento.maquina || 'Manutenção Industrial',
    prazo: 'A combinar',
    valor: orcamento.valor
      ? Number(orcamento.valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
      : 'A combinar',
    nomeArquivo: `orcamento-${orcamento.numero}.pdf`,
  }

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget && !enviando) onFechar()
      }}
    >
      <div className="modal email-modal" role="dialog" aria-modal="true" aria-labelledby="email-modal-titulo">
        <header className="modal-header">
          <div className="email-modal-topo">
            <Mail size={20} className="email-modal-icone" />
            <h2 id="email-modal-titulo">Enviar Orçamento nº {orcamento.numero} por E-mail</h2>
          </div>
          <button type="button" className="modal-fechar" onClick={onFechar} disabled={enviando} aria-label="Fechar">
            ×
          </button>
        </header>

        {carregandoRascunho ? (
          <div className="email-modal-carregando">
            <Loader2 size={20} className="orc-spin" />
            <span>Preparando mensagem do orçamento...</span>
          </div>
        ) : erroCarga ? (
          <div className="email-modal-erro-carga">
            <p>{erroCarga}</p>
            <div className="email-modal-erro-acoes">
              <button type="button" className="btn-secundario" onClick={onFechar}>
                Fechar
              </button>
              <button type="button" className="btn-primario" onClick={carregarRascunho}>
                Tentar novamente
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={submeter} className="modal-form" noValidate>
            <div className="email-modal-abas" role="tablist" aria-label="Modo de visualização do e-mail">
              <button
                type="button"
                role="tab"
                aria-selected={aba === 'editar'}
                className={`email-modal-aba ${aba === 'editar' ? 'ativa' : ''}`}
                onClick={() => setAba('editar')}
                disabled={enviando}
              >
                <Pencil size={14} />
                <span>Editar mensagem</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={aba === 'preview'}
                className={`email-modal-aba ${aba === 'preview' ? 'ativa' : ''}`}
                onClick={() => setAba('preview')}
                disabled={enviando}
              >
                <Eye size={14} />
                <span>Pré-visualizar e-mail</span>
              </button>
            </div>

            <div className="modal-corpo">
              {aba === 'editar' ? (
                <>
                  <div className="email-detalhes-orcamento">
                    <div className="email-detalhe-item">
                      <span className="email-detalhe-rotulo">Empresa:</span>
                      <strong>{resumoAtual.empresa}</strong>
                    </div>
                    {resumoAtual.contato && (
                      <div className="email-detalhe-item">
                        <span className="email-detalhe-rotulo">Contato:</span>
                        <span>{resumoAtual.contato}</span>
                      </div>
                    )}
                    {resumoAtual.maquina && (
                      <div className="email-detalhe-item">
                        <span className="email-detalhe-rotulo">Máquina:</span>
                        <span>{resumoAtual.maquina}</span>
                      </div>
                    )}
                    <div className="email-detalhe-item">
                      <span className="email-detalhe-rotulo">Valor:</span>
                      <strong className="tabular-nums">{resumoAtual.valor}</strong>
                    </div>
                    <div className="email-detalhe-item email-detalhe-anexo">
                      <Paperclip size={13} />
                      <span>
                        Anexo: <code>{resumoAtual.nomeArquivo}</code>
                      </span>
                    </div>
                  </div>

                  <div className="modal-campo">
                    <label htmlFor="email-destinatario">
                      E-mail do destinatário <span className="modal-obrigatorio">*</span>
                    </label>
                    <input
                      ref={emailRef}
                      id="email-destinatario"
                      type="email"
                      value={destinatario}
                      onChange={(e) => {
                        setDestinatario(e.target.value)
                        if (erro) setErro('')
                      }}
                      placeholder="exemplo@empresa.com.br"
                      disabled={enviando}
                      required
                    />
                  </div>

                  <div className="modal-campo">
                    <label htmlFor="email-assunto">
                      Assunto <span className="modal-obrigatorio">*</span>
                    </label>
                    <input
                      id="email-assunto"
                      type="text"
                      maxLength={200}
                      value={assunto}
                      onChange={(e) => {
                        setAssunto(e.target.value)
                        if (erro) setErro('')
                      }}
                      disabled={enviando}
                      required
                    />
                  </div>

                  <div className="modal-campo">
                    <label htmlFor="email-saudacao">Saudação</label>
                    <input
                      id="email-saudacao"
                      type="text"
                      maxLength={200}
                      value={saudacao}
                      onChange={(e) => setSaudacao(e.target.value)}
                      placeholder="Ex: Olá, Carlos!"
                      disabled={enviando}
                    />
                  </div>

                  <div className="modal-campo">
                    <label htmlFor="email-corpo">
                      Texto do e-mail <span className="modal-obrigatorio">*</span>
                    </label>
                    <textarea
                      id="email-corpo"
                      rows={5}
                      maxLength={4000}
                      value={corpo}
                      onChange={(e) => {
                        setCorpo(e.target.value)
                        if (erro) setErro('')
                      }}
                      disabled={enviando}
                      required
                    />
                  </div>

                  <div className="modal-campo">
                    <label htmlFor="email-assinatura">Assinatura</label>
                    <textarea
                      id="email-assinatura"
                      rows={2}
                      maxLength={1000}
                      value={assinatura}
                      onChange={(e) => setAssinatura(e.target.value)}
                      disabled={enviando}
                    />
                  </div>

                  <label className="email-checkbox-resumo">
                    <input
                      type="checkbox"
                      checked={incluirResumo}
                      onChange={(e) => setIncluirResumo(e.target.checked)}
                      disabled={enviando}
                    />
                    <span>Incluir quadro de resumo do orçamento no e-mail</span>
                  </label>

                  <div className="email-acoes-texto">
                    <button
                      type="button"
                      className="btn-fantasma email-btn-link"
                      onClick={voltarAoPadrao}
                      disabled={enviando || !mensagemAlterada}
                    >
                      <RotateCcw size={13} />
                      <span>Voltar ao modelo padrão</span>
                    </button>

                    <button
                      type="button"
                      className="btn-fantasma email-btn-link"
                      onClick={abrirModeloPadrao}
                      disabled={enviando}
                    >
                      <Settings size={13} />
                      <span>Alterar modelo padrão de todos os e-mails</span>
                    </button>
                  </div>

                  {import.meta.env.DEV && (
                    <div className="email-aviso-resend">
                      <AlertCircle size={15} className="email-aviso-icone" />
                      <span>
                        <strong>Modo de desenvolvimento:</strong> em ambiente de teste com remetente sandbox,
                        apenas destinatários autorizados na conta de envio recebem o e-mail. Para enviar para clientes reais,
                        configure o domínio verificado em produção.
                      </span>
                    </div>
                  )}
                </>
              ) : (
                <EmailPreview
                  destinatario={destinatario}
                  assunto={assunto}
                  saudacao={saudacao}
                  corpo={corpo}
                  assinatura={assinatura}
                  incluirResumo={incluirResumo}
                  resumo={resumoAtual}
                />
              )}

              {erro && <div className="modal-erro-geral" role="alert">{erro}</div>}
            </div>

            <footer className="modal-acoes">
              <button type="button" className="btn-secundario" onClick={onFechar} disabled={enviando}>
                Cancelar
              </button>
              <button type="submit" className="btn-primario" disabled={enviando}>
                {enviando ? (
                  <>
                    <Loader2 size={16} className="orc-spin" />
                    <span>Enviando...</span>
                  </>
                ) : (
                  <>
                    <Mail size={16} />
                    <span>Enviar E-mail com PDF</span>
                  </>
                )}
              </button>
            </footer>
          </form>
        )}
      </div>
    </div>
  )
}
