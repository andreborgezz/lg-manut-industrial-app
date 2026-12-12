import './EmailPreview.css'

export type DadosResumoPreview = {
  numero: number | string
  empresa: string
  maquina?: string | null
  servico: string
  prazo: string
  valor: string
  nomeArquivo: string
}

type Props = {
  destinatario?: string
  assunto: string
  saudacao: string
  corpo: string
  assinatura: string
  incluirResumo?: boolean
  resumo?: DadosResumoPreview
}

export function EmailPreview({
  destinatario,
  assunto,
  saudacao,
  corpo,
  assinatura,
}: Props) {
  const dataAtual = new Date().toLocaleDateString('pt-BR')

  return (
    <div className="email-preview-wrap">
      <div className="email-preview-meta">
        {destinatario !== undefined && (
          <div className="email-preview-meta-linha">
            <span className="email-preview-meta-rotulo">Para:</span>
            <span className="email-preview-meta-valor">
              {destinatario.trim() || <em className="email-preview-vazio">Informe o e-mail do destinatário</em>}
            </span>
          </div>
        )}
        <div className="email-preview-meta-linha">
          <span className="email-preview-meta-rotulo">Assunto:</span>
          <strong className="email-preview-meta-valor">
            {assunto.trim() || <em className="email-preview-vazio">Sem assunto</em>}
          </strong>
        </div>
      </div>

      <div className="email-preview-envelope">
        <div className="email-preview-corpo">
          {saudacao.trim() && (
            <div className="email-preview-saudacao">{saudacao}</div>
          )}

          <div className="email-preview-texto">
            {corpo.trim() ? corpo : <em className="email-preview-vazio">Digite o texto principal do e-mail...</em>}
          </div>

          <div className="email-preview-assinatura-bloco">
            <div className="email-preview-selo" aria-hidden="true">
              L.G.
            </div>
            <div className="email-preview-assinatura-info">
              <div className="email-preview-assinatura-empresa">L.G. Manutenção Industrial</div>
              {assinatura.trim() && (
                <div className="email-preview-assinatura">{assinatura}</div>
              )}
              <div className="email-preview-assinatura-data">{dataAtual}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
