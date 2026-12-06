import { Paperclip } from 'lucide-react'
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
  incluirResumo: boolean
  resumo: DadosResumoPreview
}

export function EmailPreview({
  destinatario,
  assunto,
  saudacao,
  corpo,
  assinatura,
  incluirResumo,
  resumo,
}: Props) {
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
        <div className="email-preview-topo">
          <div className="email-preview-marca">LG MANUTENÇÃO INDUSTRIAL</div>
          <div className="email-preview-subtitulo">Orçamento Oficial</div>
        </div>

        <div className="email-preview-corpo">
          {saudacao.trim() && (
            <div className="email-preview-saudacao">{saudacao}</div>
          )}

          <div className="email-preview-texto">
            {corpo.trim() ? corpo : <em className="email-preview-vazio">Digite o texto principal do e-mail...</em>}
          </div>

          {incluirResumo && (
            <div className="email-preview-resumo">
              <div className="email-preview-resumo-linha">
                <span className="email-preview-resumo-rotulo">Orçamento:</span>
                <span className="email-preview-resumo-valor tabular-nums">Nº {resumo.numero}</span>
              </div>
              <div className="email-preview-resumo-linha">
                <span className="email-preview-resumo-rotulo">Cliente / Empresa:</span>
                <span className="email-preview-resumo-valor">{resumo.empresa}</span>
              </div>
              {resumo.maquina && (
                <div className="email-preview-resumo-linha">
                  <span className="email-preview-resumo-rotulo">Equipamento / Máquina:</span>
                  <span className="email-preview-resumo-valor">{resumo.maquina}</span>
                </div>
              )}
              <div className="email-preview-resumo-linha">
                <span className="email-preview-resumo-rotulo">Serviço:</span>
                <span className="email-preview-resumo-valor">{resumo.servico}</span>
              </div>
              <div className="email-preview-resumo-linha">
                <span className="email-preview-resumo-rotulo">Prazo de Execução:</span>
                <span className="email-preview-resumo-valor">{resumo.prazo}</span>
              </div>
              <div className="email-preview-resumo-linha">
                <span className="email-preview-resumo-rotulo">Valor Total:</span>
                <span className="email-preview-resumo-valor email-preview-valor-destaque tabular-nums">
                  {resumo.valor}
                </span>
              </div>
            </div>
          )}

          {assinatura.trim() && (
            <div className="email-preview-assinatura">{assinatura}</div>
          )}

          <div className="email-preview-anexo">
            <Paperclip size={13} className="email-preview-anexo-icone" />
            <span>
              <strong>Documento em anexo:</strong> O detalhamento completo dos serviços, peças e termos está disponível no arquivo{' '}
              <code>{resumo.nomeArquivo}</code> anexado a esta mensagem.
            </span>
          </div>
        </div>

        <div className="email-preview-rodape">
          LG Manutenção Industrial • Sorocaba - SP
        </div>
      </div>
    </div>
  )
}
