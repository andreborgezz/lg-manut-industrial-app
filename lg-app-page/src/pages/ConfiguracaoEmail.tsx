import { useEffect, useMemo, useRef, useState } from 'react'
import { Eye, Loader2, RotateCcw, Save, Sparkles } from 'lucide-react'
import {
  buscarConfiguracaoEmail,
  restaurarConfiguracaoEmail,
  salvarConfiguracaoEmail,
  type ConfiguracaoEmail,
  type ConfiguracaoEmailBase,
  type VariavelEmail,
} from '../services/api'
import { Layout } from '../components/Layout/Layout'
import { ToastProvider, useToast } from '../components/Toast/Toast'
import { EmailPreview } from '../components/EmailPreview/EmailPreview'
import './ConfiguracaoEmail.css'

type CampoModelo = 'assunto' | 'saudacao' | 'corpo' | 'assinatura'

const VARIAVEIS_FALLBACK: VariavelEmail[] = [
  { chave: 'numero', rotulo: 'Nº do orçamento', descricao: 'Número sequencial do orçamento', exemplo: '185' },
  { chave: 'empresa', rotulo: 'Empresa', descricao: 'Nome da empresa cliente', exemplo: 'Metalúrgica Sorocaba Ltda' },
  { chave: 'contato', rotulo: 'Contato', descricao: 'Nome do contato (ou da empresa)', exemplo: 'Carlos Silva' },
  { chave: 'maquina', rotulo: 'Máquina', descricao: 'Equipamento ou máquina do orçamento', exemplo: 'Prensa Hidráulica 02' },
  { chave: 'servico', rotulo: 'Serviço', descricao: 'Título do serviço do orçamento', exemplo: 'Manutenção preventiva bomba hidráulica' },
  { chave: 'valor', rotulo: 'Valor', descricao: 'Valor total formatado em reais', exemplo: 'R$ 2.500,00' },
  { chave: 'prazo', rotulo: 'Prazo', descricao: 'Prazo de execução em dias', exemplo: '5 dia(s) úteis' },
]

function substituirExemplos(texto: string, mapaExemplos: Record<string, string>): string {
  return texto.replace(/\{\{(\w+)\}\}/g, (match, chave) => (chave in mapaExemplos ? mapaExemplos[chave] : match))
}

function ConfiguracaoEmailConteudo() {
  const toast = useToast()

  const [carregando, setCarregando] = useState(true)
  const [erroCarga, setErroCarga] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [restaurando, setRestaurando] = useState(false)
  const [confirmarRestauracao, setConfirmarRestauracao] = useState(false)

  const [original, setOriginal] = useState<ConfiguracaoEmailBase | null>(null)
  const [variaveis, setVariaveis] = useState<VariavelEmail[]>(VARIAVEIS_FALLBACK)

  const [assunto, setAssunto] = useState('')
  const [saudacao, setSaudacao] = useState('')
  const [corpo, setCorpo] = useState('')
  const [assinatura, setAssinatura] = useState('')
  const [incluirResumo, setIncluirResumo] = useState(true)

  const [ultimoCampoFocado, setUltimoCampoFocado] = useState<CampoModelo>('corpo')

  const assuntoRef = useRef<HTMLInputElement>(null)
  const saudacaoRef = useRef<HTMLInputElement>(null)
  const corpoRef = useRef<HTMLTextAreaElement>(null)
  const assinaturaRef = useRef<HTMLTextAreaElement>(null)

  function aplicarConfig(cfg: ConfiguracaoEmail) {
    setAssunto(cfg.assunto)
    setSaudacao(cfg.saudacao)
    setCorpo(cfg.corpo)
    setAssinatura(cfg.assinatura)
    setIncluirResumo(cfg.incluirResumo)
    setOriginal({
      assunto: cfg.assunto,
      saudacao: cfg.saudacao,
      corpo: cfg.corpo,
      assinatura: cfg.assinatura,
      incluirResumo: cfg.incluirResumo,
    })
    if (cfg.variaveis?.length) {
      setVariaveis(cfg.variaveis)
    }
  }

  async function carregar() {
    setCarregando(true)
    setErroCarga('')
    try {
      const cfg = await buscarConfiguracaoEmail()
      aplicarConfig(cfg)
    } catch (e) {
      setErroCarga(e instanceof Error ? e.message : 'Não foi possível carregar o modelo de e-mail.')
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    carregar()
  }, [])

  useEffect(() => {
    if (!confirmarRestauracao) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !restaurando) setConfirmarRestauracao(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [confirmarRestauracao, restaurando])

  const temAlteracoes = useMemo(() => {
    if (!original) return false
    return (
      assunto !== original.assunto ||
      saudacao !== original.saudacao ||
      corpo !== original.corpo ||
      assinatura !== original.assinatura ||
      incluirResumo !== original.incluirResumo
    )
  }, [original, assunto, saudacao, corpo, assinatura, incluirResumo])

  const camposObrigatoriosValidos = assunto.trim().length > 0 && corpo.trim().length > 0

  const mapaExemplos = useMemo(() => {
    const mapa: Record<string, string> = {}
    for (const v of variaveis) {
      mapa[v.chave] = v.exemplo
    }
    return mapa
  }, [variaveis])

  function inserirVariavel(chave: string) {
    const token = `{{${chave}}}`
    const refs: Record<CampoModelo, HTMLInputElement | HTMLTextAreaElement | null> = {
      assunto: assuntoRef.current,
      saudacao: saudacaoRef.current,
      corpo: corpoRef.current,
      assinatura: assinaturaRef.current,
    }
    const valores: Record<CampoModelo, string> = {
      assunto,
      saudacao,
      corpo,
      assinatura,
    }
    const setters: Record<CampoModelo, (v: string) => void> = {
      assunto: setAssunto,
      saudacao: setSaudacao,
      corpo: setCorpo,
      assinatura: setAssinatura,
    }

    const campo = ultimoCampoFocado
    const el = refs[campo]
    const atual = valores[campo]

    const inicio = el && typeof el.selectionStart === 'number' ? el.selectionStart : atual.length
    const fim = el && typeof el.selectionEnd === 'number' ? el.selectionEnd : inicio
    const novoValor = atual.slice(0, inicio) + token + atual.slice(fim)
    const novaPosicao = inicio + token.length

    setters[campo](novoValor)

    requestAnimationFrame(() => {
      if (el) {
        el.focus()
        el.setSelectionRange(novaPosicao, novaPosicao)
      }
    })
  }

  async function salvar() {
    if (!camposObrigatoriosValidos) {
      toast.mostrar({ tipo: 'erro', mensagem: 'Preencha o assunto e o texto principal antes de salvar.' })
      return
    }
    setSalvando(true)
    try {
      const salvo = await salvarConfiguracaoEmail({
        assunto: assunto.trim(),
        saudacao: saudacao.trim(),
        corpo: corpo.trim(),
        assinatura: assinatura.trim(),
        incluirResumo,
      })
      aplicarConfig(salvo)
      toast.mostrar({ tipo: 'sucesso', mensagem: 'Modelo de e-mail salvo com sucesso!' })
    } catch (e) {
      toast.mostrar({
        tipo: 'erro',
        mensagem: e instanceof Error ? e.message : 'Não foi possível salvar o modelo de e-mail.',
      })
    } finally {
      setSalvando(false)
    }
  }

  async function executarRestauracao() {
    setRestaurando(true)
    try {
      const restaurado = await restaurarConfiguracaoEmail()
      aplicarConfig(restaurado)
      setConfirmarRestauracao(false)
      toast.mostrar({ tipo: 'sucesso', mensagem: 'Modelo padrão restaurado com sucesso!' })
    } catch (e) {
      toast.mostrar({
        tipo: 'erro',
        mensagem: e instanceof Error ? e.message : 'Não foi possível restaurar o modelo padrão.',
      })
    } finally {
      setRestaurando(false)
    }
  }

  return (
    <div className="cfg-email-page">
      <div className="page-header cfg-email-header">
        <div className="cfg-email-titulo-bloco">
          <div className="page-header-titulo-grupo">
            <h1>Modelo de E-mail</h1>
            {temAlteracoes && (
              <span className="cfg-email-badge-nao-salvo">Alterações não salvas</span>
            )}
          </div>
          <p className="cfg-email-subtitulo">
            Defina o texto padrão usado ao enviar orçamentos. Se quiser, você ainda pode editar a mensagem para um cliente específico na hora do envio.
          </p>
        </div>

        <div className="cfg-email-acoes-topo">
          <button
            type="button"
            className="btn-secundario"
            onClick={() => setConfirmarRestauracao(true)}
            disabled={carregando || salvando || restaurando}
          >
            <RotateCcw size={15} />
            <span>Restaurar padrão</span>
          </button>
          <button
            type="button"
            className="btn-primario"
            onClick={salvar}
            disabled={carregando || salvando || restaurando || !temAlteracoes || !camposObrigatoriosValidos}
          >
            {salvando ? (
              <>
                <Loader2 size={15} className="spinner" />
                <span>Salvando...</span>
              </>
            ) : (
              <>
                <Save size={15} />
                <span>Salvar modelo</span>
              </>
            )}
          </button>
        </div>
      </div>

      {carregando ? (
        <div className="cfg-email-estado">
          <Loader2 size={20} className="spinner" />
          <span>Carregando modelo de e-mail...</span>
        </div>
      ) : erroCarga ? (
        <div className="cfg-email-erro-box">
          <p>{erroCarga}</p>
          <button type="button" className="btn-secundario" onClick={carregar}>
            Tentar novamente
          </button>
        </div>
      ) : (
        <div className="cfg-email-grade">
          {/* Coluna Esquerda: Editor */}
          <section className="cfg-email-card" aria-label="Editor do modelo de e-mail">
            <div className="cfg-email-variaveis-box">
              <div className="cfg-email-variaveis-topo">
                <Sparkles size={15} className="cfg-email-variaveis-icone" />
                <strong>Inserir dado automático</strong>
              </div>
              <p className="cfg-email-variaveis-ajuda">
                Clique em um botão abaixo para inserir o dado automático no campo onde está o cursor:
              </p>
              <div className="cfg-email-chips">
                {variaveis.map((v) => (
                  <button
                    key={v.chave}
                    type="button"
                    className="cfg-email-chip"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => inserirVariavel(v.chave)}
                    title={`${v.descricao} — insere {{${v.chave}}}`}
                  >
                    + {v.rotulo}
                  </button>
                ))}
              </div>
            </div>

            <div className="cfg-email-campos">
              <div className="cfg-email-campo">
                <label htmlFor="cfg-email-assunto">
                  Assunto do e-mail <span className="cfg-email-obrigatorio">*</span>
                </label>
                <input
                  ref={assuntoRef}
                  id="cfg-email-assunto"
                  type="text"
                  maxLength={200}
                  value={assunto}
                  onFocus={() => setUltimoCampoFocado('assunto')}
                  onChange={(e) => setAssunto(e.target.value)}
                  placeholder="Ex: Orçamento nº {{numero}} - {{servico}} | LG Manutenção Industrial"
                  disabled={salvando || restaurando}
                />
              </div>

              <div className="cfg-email-campo">
                <label htmlFor="cfg-email-saudacao">Saudação</label>
                <input
                  ref={saudacaoRef}
                  id="cfg-email-saudacao"
                  type="text"
                  maxLength={200}
                  value={saudacao}
                  onFocus={() => setUltimoCampoFocado('saudacao')}
                  onChange={(e) => setSaudacao(e.target.value)}
                  placeholder="Ex: Olá, {{contato}}!"
                  disabled={salvando || restaurando}
                />
              </div>

              <div className="cfg-email-campo">
                <label htmlFor="cfg-email-corpo">
                  Texto principal <span className="cfg-email-obrigatorio">*</span>
                </label>
                <textarea
                  ref={corpoRef}
                  id="cfg-email-corpo"
                  rows={6}
                  maxLength={4000}
                  value={corpo}
                  onFocus={() => setUltimoCampoFocado('corpo')}
                  onChange={(e) => setCorpo(e.target.value)}
                  placeholder="Escreva a mensagem padrão que acompanha o orçamento em PDF..."
                  disabled={salvando || restaurando}
                />
              </div>

              <div className="cfg-email-campo">
                <label htmlFor="cfg-email-assinatura">Assinatura</label>
                <textarea
                  ref={assinaturaRef}
                  id="cfg-email-assinatura"
                  rows={3}
                  maxLength={1000}
                  value={assinatura}
                  onFocus={() => setUltimoCampoFocado('assinatura')}
                  onChange={(e) => setAssinatura(e.target.value)}
                  placeholder="Ex: Atenciosamente,&#10;LG Manutenção Industrial • Sorocaba - SP"
                  disabled={salvando || restaurando}
                />
              </div>

              <label className="cfg-email-checkbox">
                <input
                  type="checkbox"
                  checked={incluirResumo}
                  onChange={(e) => setIncluirResumo(e.target.checked)}
                  disabled={salvando || restaurando}
                />
                <span>
                  Incluir quadro de resumo automático com nº do orçamento, empresa, máquina, serviço, prazo e valor
                </span>
              </label>
            </div>
          </section>

          {/* Coluna Direita: Pré-visualização ao vivo */}
          <aside className="cfg-email-card cfg-email-preview-card" aria-label="Pré-visualização do e-mail">
            <div className="cfg-email-preview-topo">
              <div className="cfg-email-preview-titulo">
                <Eye size={16} />
                <h2>Pré-visualização ao vivo</h2>
              </div>
              <span className="cfg-email-preview-tag">Dados de exemplo</span>
            </div>

            <EmailPreview
              assunto={substituirExemplos(assunto, mapaExemplos)}
              saudacao={substituirExemplos(saudacao, mapaExemplos)}
              corpo={substituirExemplos(corpo, mapaExemplos)}
              assinatura={substituirExemplos(assinatura, mapaExemplos)}
              incluirResumo={incluirResumo}
              resumo={{
                numero: mapaExemplos.numero || '185',
                empresa: mapaExemplos.empresa || 'Metalúrgica Sorocaba Ltda',
                maquina: mapaExemplos.maquina || 'Prensa Hidráulica 02',
                servico: mapaExemplos.servico || 'Manutenção preventiva bomba hidráulica',
                prazo: mapaExemplos.prazo || '5 dia(s) úteis',
                valor: mapaExemplos.valor || 'R$ 2.500,00',
                nomeArquivo: 'Orcamento_185_Manutencao_preventiva_Metalurgica_Sorocaba_Ltda.pdf',
              }}
            />
          </aside>
        </div>
      )}

      {confirmarRestauracao && (
        <div
          className="modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget && !restaurando) setConfirmarRestauracao(false)
          }}
        >
          <div className="cfg-email-modal-confirmar" role="dialog" aria-modal="true" aria-labelledby="restaurar-titulo">
            <h3 id="restaurar-titulo">Restaurar modelo padrão?</h3>
            <p>
              O assunto, a saudação, o texto principal e a assinatura voltarão para o texto original do sistema.
            </p>
            <div className="cfg-email-modal-acoes">
              <button
                type="button"
                className="btn-secundario"
                onClick={() => setConfirmarRestauracao(false)}
                disabled={restaurando}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn-primario"
                onClick={executarRestauracao}
                disabled={restaurando}
              >
                {restaurando ? 'Restaurando...' : 'Sim, restaurar padrão'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default function ConfiguracaoEmail() {
  return (
    <ToastProvider>
      <Layout>
        <ConfiguracaoEmailConteudo />
      </Layout>
    </ToastProvider>
  )
}
