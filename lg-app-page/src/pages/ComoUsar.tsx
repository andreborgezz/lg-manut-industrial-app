import { useMemo, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  Building2,
  ChevronDown,
  FilePlus2,
  HelpCircle,
  Keyboard,
  LayoutDashboard,
  Mail,
  Search,
  SlidersHorizontal,
  TrendingUp,
  Wrench,
  X,
} from 'lucide-react'
import { Layout } from '../components/Layout/Layout'
import { ToastProvider } from '../components/Toast/Toast'
import './ComoUsar.css'

type GuiaItem = {
  id: string
  titulo: string
  resumo: string
  icone: ReactNode
  palavrasChave: string
  conteudo: ReactNode
}

type FaqItem = {
  id: string
  pergunta: string
  resposta: string
  palavrasChave: string
}

function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

function ComoUsarConteudo() {
  const navigate = useNavigate()
  const [busca, setBusca] = useState('')
  const [guiasAbertos, setGuiasAbertos] = useState<string[]>(['metricas'])
  const [faqsAbertos, setFaqsAbertos] = useState<string[]>([])

  const guias: GuiaItem[] = useMemo(
    () => [
      {
        id: 'metricas',
        titulo: 'Tela de Métricas (Visão Geral)',
        resumo: 'Acompanhe os totais de orçamentos, valores acumulados e os registros mais recentes.',
        icone: <LayoutDashboard size={17} />,
        palavrasChave: 'metricas dashboard cartoes total aberto aprovado recusado entregue valor mes recentes',
        conteudo: (
          <ul className="como-lista">
            <li>
              No topo da tela aparecem <strong>6 cartões</strong> com o resumo atualizado na hora:{' '}
              <strong>Total de orçamentos</strong>, <strong>Em aberto</strong>, <strong>Aprovados</strong>,{' '}
              <strong>Recusados</strong>, <strong>Entregues</strong> e <strong>Valor total acumulado</strong>.
            </li>
            <li>
              Ao lado do título, o sistema mostra o <strong>resumo do mês atual</strong> com a quantidade e o valor somado dos orçamentos feitos no mês.
            </li>
            <li>
              Na tabela <strong>Últimos orçamentos</strong>, basta clicar em qualquer linha (ou no botão <strong>Ver todos</strong>) para ir direto para a lista completa de orçamentos.
            </li>
          </ul>
        ),
      },
      {
        id: 'criar-editar',
        titulo: 'Criar, Editar e Duplicar Orçamentos',
        resumo: 'Preencha o serviço vendo a folha do PDF pronta ao vivo, sem complicação.',
        icone: <FilePlus2 size={17} />,
        palavrasChave:
          'novo orcamento criar editar duplicar copiar empresa contato recente escopo itens valor centavos prazo fim de semana pdf salvar',
        conteudo: (
          <ul className="como-lista">
            <li>
              Para abrir o formulário, clique em <strong>Novo orçamento</strong> na tela de Orçamentos ou aperte a tecla <kbd>N</kbd>.
            </li>
            <li>
              Escolha a <strong>Empresa</strong>. Se a pessoa de contato ainda não estiver cadastrada, clique em{' '}
              <strong>+ Novo contato</strong> dentro do campo Contato para cadastrar na hora, sem sair da janela.
            </li>
            <li>
              Quando a empresa já tiver orçamentos anteriores, aparecem botões de <strong>Reutilizar de recente</strong> — clique em um deles para puxar título, itens do serviço e valor em um clique.
            </li>
            <li>
              Nos <strong>Itens do serviço (Escopo)</strong>, escreva cada etapa em uma linha. Apertando <kbd>Enter</kbd> dentro de um item, o sistema cria automaticamente a próxima linha.
            </li>
            <li>
              No campo <strong>Valor (R$)</strong>, digite o valor naturalmente: digitar <code>2500</code> vira{' '}
              <strong>R$ 2.500,00</strong> ao sair do campo. Para centavos, use vírgula (ex: <code>2500,50</code>).
            </li>
            <li>
              Informe o <strong>Prazo (dias)</strong> e, se o trabalho incluir sábado ou domingo, clique no botão{' '}
              <strong>Fim de semana</strong>.
            </li>
            <li>
              O painel da direita exibe o <strong>Visualizador PDF ao vivo</strong> exatamente como o cliente vai receber.
            </li>
            <li>
              <strong>Salvar</strong> grava o orçamento (e mostra um aviso verde com atalho para gerar o PDF depois).{' '}
              <strong>Salvar e gerar PDF</strong> já grava e abre o PDF imediatamente.
            </li>
            <li>
              Para corrigir ou reaproveitar um orçamento antigo, clique em <strong>Ações → Editar</strong> ou{' '}
              <strong>Ações → Duplicar</strong> (que cria um orçamento novo com numeração seguinte copiando os dados).
            </li>
          </ul>
        ),
      },
      {
        id: 'tabela-filtros',
        titulo: 'Atualizar na Tabela e Usar Filtros',
        resumo: 'Altere status, número do pedido e datas direto na linha, e encontre qualquer orçamento rápido.',
        icone: <SlidersHorizontal size={17} />,
        palavrasChave:
          'tabela editar rapido inline status aberto aprovado recusado entregue numero pedido mecanico inicio entrega busca filtro periodo exportar csv excel',
        conteudo: (
          <div className="como-guia-bloco">
            <ul className="como-lista">
              <li>
                Você pode atualizar informações <strong>direto na linha da tabela</strong>, sem abrir o formulário: basta clicar em cima de{' '}
                <strong>STATUS</strong>, <strong>Nº PEDIDO</strong>, <strong>MECÂNICO</strong>, <strong>INÍCIO</strong> ou{' '}
                <strong>ENTREGA</strong>.
              </li>
              <li>
                Quando um orçamento passa para <strong>APROVADO</strong> mas ainda está sem <strong>Nº PEDIDO</strong>, a célula fica destacada como lembrete para você não esquecer de anotar o pedido do cliente.
              </li>
              <li>
                Use a barra superior para <strong>buscar</strong> por nome da empresa, máquina ou número do orçamento, filtrar por{' '}
                <strong>Status</strong> ou por <strong>Período</strong> (<em>Hoje</em>, <em>Esta semana</em>, <em>Este mês</em>, <em>Mês passado</em> ou datas personalizadas).
              </li>
              <li>
                O botão <strong>Exportar CSV</strong> baixa a lista atual em formato de planilha que abre direto no Excel.
              </li>
            </ul>

            <div className="como-legenda-status">
              <span className="como-legenda-titulo">Legenda dos status:</span>
              <div className="como-legenda-itens">
                <div className="como-legenda-item">
                  <span className="badge badge-aberto">ABERTO</span>
                  <span>Orçamento enviado ou aguardando resposta do cliente.</span>
                </div>
                <div className="como-legenda-item">
                  <span className="badge badge-aprovado">APROVADO</span>
                  <span>Cliente aprovou o serviço — pronto para programar execução.</span>
                </div>
                <div className="como-legenda-item">
                  <span className="badge badge-recusado">RECUSADO</span>
                  <span>Orçamento não aprovado pelo cliente.</span>
                </div>
                <div className="como-legenda-item">
                  <span className="badge badge-entregue">ENTREGUE</span>
                  <span>Serviço concluído e entregue ao cliente.</span>
                </div>
              </div>
            </div>
          </div>
        ),
      },
      {
        id: 'pdf-email',
        titulo: 'Gerar PDF e Enviar por E-mail',
        resumo: 'Abra o PDF para imprimir ou mandar no WhatsApp, ou envie por e-mail com texto personalizável.',
        icone: <Mail size={17} />,
        palavrasChave:
          'pdf visualizar whatsapp imprimir email enviar destinatario assunto saudacao assinatura modelo padrao rascunho pre-visualizar anexo',
        conteudo: (
          <div className="como-guia-bloco">
            <ul className="como-lista">
              <li>
                Clique no botão <strong>Ações</strong> na linha do orçamento:
                <ul>
                  <li>
                    <strong>Gerar PDF / Visualizar PDF:</strong> abre o documento pronto em uma nova aba para imprimir, salvar no computador ou enviar pelo WhatsApp.
                  </li>
                  <li>
                    <strong>Enviar por E-mail:</strong> abre a janela já preenchida com o e-mail do contato (ou da empresa), o assunto, a saudação, o texto e a assinatura, com o PDF anexado automaticamente.
                  </li>
                </ul>
              </li>
              <li>
                <strong>Edição na hora do envio:</strong> antes de mandar, você pode alterar qualquer parte do texto apenas para aquele cliente e conferir exatamente como vai chegar na aba{' '}
                <strong>Pré-visualizar e-mail</strong>.
              </li>
              <li>
                Para alterar o texto padrão usado em <strong>todos os envios futuros</strong>, acesse{' '}
                <strong>Modelo de E-mail</strong> no menu lateral.
              </li>
            </ul>

            <div className="como-atalho-acao">
              <button
                type="button"
                className="btn-secundario"
                onClick={() => navigate('/configuracoes/email')}
              >
                <Mail size={14} />
                <span>Abrir Modelo de E-mail</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        ),
      },
      {
        id: 'empresas',
        titulo: 'Empresas e Contatos',
        resumo: 'Cadastre clientes, mantenha os contatos atualizados e consulte o histórico completo.',
        icone: <Building2 size={17} />,
        palavrasChave: 'empresas clientes contatos cnpj telefone email ficha historico acumulado cadastrar',
        conteudo: (
          <ul className="como-lista">
            <li>
              Na tela <strong>Empresas</strong>, cadastre cada empresa cliente com nome, CNPJ, telefone e e-mail principal.
            </li>
            <li>
              Clique no nome ou na linha de uma empresa para abrir a <strong>ficha completa</strong>, com todos os contatos cadastrados, histórico dos orçamentos feitos e o valor total acumulado.
            </li>
            <li>
              Pela própria ficha da empresa você também pode adicionar novos contatos ou iniciar um novo orçamento já vinculado àquela empresa.
            </li>
          </ul>
        ),
      },
      {
        id: 'mecanicos',
        titulo: 'Mecânicos',
        resumo: 'Gerencie a equipe técnica sem perder o histórico de serviços antigos.',
        icone: <Wrench size={17} />,
        palavrasChave: 'mecanicos equipe tecnico ativo inativo cadastrar editar historico',
        conteudo: (
          <ul className="como-lista">
            <li>
              Na tela <strong>Mecânicos</strong>, você cadastra os profissionais da equipe com nome, telefone e observação/especialidade.
            </li>
            <li>
              Quando um mecânico deixar de trabalhar na empresa, marque-o como <strong>Inativo</strong> em vez de apagar: ele deixa de aparecer para novos orçamentos, mas continua registrado no histórico dos serviços antigos.
            </li>
          </ul>
        ),
      },
    ],
    [navigate]
  )

  const faqs: FaqItem[] = useMemo(
    () => [
      {
        id: 'faq-email-cliente',
        pergunta: 'Posso mudar o texto do e-mail só para um cliente na hora de enviar?',
        resposta:
          'Sim. Ao clicar em Ações → Enviar por E-mail, você pode editar o assunto, a saudação, o texto principal e a assinatura só para aquele envio, sem alterar o modelo padrão.',
        palavrasChave: 'texto email cliente hora enviar editar modelo padrao assunto saudacao assinatura',
      },
      {
        id: 'faq-modelo-padrao',
        pergunta: 'Como faço para mudar o texto padrão de todos os e-mails?',
        resposta:
          'Acesse Modelo de E-mail no menu à esquerda, faça as alterações usando os botões de dados automáticos se quiser, veja o resultado na pré-visualização e clique em Salvar modelo.',
        palavrasChave: 'mudar texto padrao todos emails modelo configuracoes salvar',
      },
      {
        id: 'faq-pdf-atualiza',
        pergunta: 'Editei o valor ou um item do serviço depois de já ter gerado o PDF. O PDF atualiza?',
        resposta:
          'Quando você edita e salva um orçamento, clique em Salvar e gerar PDF (ou no botão Gerar PDF do aviso verde logo após salvar) para atualizar o arquivo salvo. Ao usar Enviar por E-mail, o sistema sempre gera o PDF mais atual automaticamente antes de anexar.',
        palavrasChave: 'editar valor item servico atualizar pdf gerado anexo email',
      },
      {
        id: 'faq-status-desfazer',
        pergunta: 'Troquei o status de um orçamento sem querer. Como volto atrás?',
        resposta:
          'Logo após alterar o status aparece um aviso na tela com o botão Desfazer por alguns segundos. Você também pode clicar de novo no status na tabela e escolher o anterior.',
        palavrasChave: 'troquei status sem querer desfazer voltar tabela',
      },
      {
        id: 'faq-popup-pdf',
        pergunta: 'Cliquei para abrir o PDF e nada aconteceu. O que pode ser?',
        resposta:
          'O navegador pode ter bloqueado a nova janela (pop-up). Quando isso acontece, aparece um aviso na parte inferior com o botão Abrir PDF — basta clicar nele ou permitir pop-ups para o site.',
        palavrasChave: 'abrir pdf nao abre bloqueado pop-up popup nova aba',
      },
      {
        id: 'faq-excluir-empresa',
        pergunta: 'Por que o sistema não deixa excluir uma empresa?',
        resposta:
          'Para proteger o histórico, o sistema não permite apagar empresas que já tenham orçamentos registrados em seu nome.',
        palavrasChave: 'excluir apagar deletar empresa historico',
      },
    ],
    []
  )

  const termoNormalizado = normalizar(busca)

  const guiasFiltrados = useMemo(() => {
    if (!termoNormalizado) return guias
    return guias.filter((g) => {
      const alvo = normalizar(`${g.titulo} ${g.resumo} ${g.palavrasChave}`)
      return alvo.includes(termoNormalizado)
    })
  }, [guias, termoNormalizado])

  const faqsFiltrados = useMemo(() => {
    if (!termoNormalizado) return faqs
    return faqs.filter((f) => {
      const alvo = normalizar(`${f.pergunta} ${f.resposta} ${f.palavrasChave}`)
      return alvo.includes(termoNormalizado)
    })
  }, [faqs, termoNormalizado])

  const nenhumResultado = Boolean(termoNormalizado) && guiasFiltrados.length === 0 && faqsFiltrados.length === 0

  function alternarGuia(id: string) {
    setGuiasAbertos((atual) => (atual.includes(id) ? atual.filter((x) => x !== id) : [...atual, id]))
  }

  function alternarFaq(id: string) {
    setFaqsAbertos((atual) => (atual.includes(id) ? atual.filter((x) => x !== id) : [...atual, id]))
  }

  return (
    <div className="como-page">
      {/* Cabeçalho + Busca rápida */}
      <div className="page-header como-header">
        <div className="como-titulo-bloco">
          <div className="page-header-titulo-grupo">
            <h1>Como usar o sistema</h1>
          </div>
          <p className="como-subtitulo">
            Guia prático do dia a dia para criar orçamentos, gerar PDFs, enviar e-mails e acompanhar pedidos.
          </p>
        </div>

        <div className="como-busca-wrap">
          <Search size={15} className="como-busca-icone" aria-hidden="true" />
          <input
            type="text"
            className="como-busca-input"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar dúvida ou assunto... Ex: PDF, e-mail, status, pedido"
            aria-label="Buscar dúvida ou assunto"
          />
          {busca && (
            <button
              type="button"
              className="como-busca-limpar"
              onClick={() => setBusca('')}
              aria-label="Limpar busca"
              title="Limpar busca"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Bloco 1: Rotina do dia a dia em 4 passos */}
      {!termoNormalizado && (
        <section className="como-secao" aria-label="Rotina do dia a dia em 4 passos">
          <div className="como-secao-topo">
            <BookOpen size={17} className="como-secao-icone" />
            <h2>Rotina do dia a dia em 4 passos</h2>
          </div>

          <div className="como-passos-grade">
            <article className="como-passo-card">
              <div className="como-passo-cabecalho">
                <span className="como-passo-num">1</span>
                <Building2 size={18} className="como-passo-icone" />
              </div>
              <h3>Cadastre a Empresa e o Contato</h3>
              <p>
                Antes de fazer o orçamento, cadastre a empresa cliente e quem vai receber o orçamento (nome, telefone e e-mail).
              </p>
              <button
                type="button"
                className="btn-secundario como-passo-btn"
                onClick={() => navigate('/empresas')}
              >
                <span>Abrir Empresas</span>
                <ArrowRight size={14} />
              </button>
            </article>

            <article className="como-passo-card">
              <div className="como-passo-cabecalho">
                <span className="como-passo-num">2</span>
                <FilePlus2 size={18} className="como-passo-icone" />
              </div>
              <h3>Crie o Orçamento</h3>
              <p>
                Clique em Novo Orçamento (ou aperte a tecla N), preencha serviço, máquina, valor e prazo vendo a folha do PDF pronta na hora.
              </p>
              <button
                type="button"
                className="btn-secundario como-passo-btn"
                onClick={() => navigate('/orcamentos')}
              >
                <span>Abrir Orçamentos</span>
                <ArrowRight size={14} />
              </button>
            </article>

            <article className="como-passo-card">
              <div className="como-passo-cabecalho">
                <span className="como-passo-num">3</span>
                <Mail size={18} className="como-passo-icone" />
              </div>
              <h3>Gere o PDF ou Envie por E-mail</h3>
              <p>
                No botão Ações da tabela, abra o PDF para imprimir/WhatsApp ou envie direto por e-mail podendo ajustar o texto antes de mandar.
              </p>
              <button
                type="button"
                className="btn-secundario como-passo-btn"
                onClick={() => navigate('/configuracoes/email')}
              >
                <span>Modelo de E-mail</span>
                <ArrowRight size={14} />
              </button>
            </article>

            <article className="como-passo-card">
              <div className="como-passo-cabecalho">
                <span className="como-passo-num">4</span>
                <TrendingUp size={18} className="como-passo-icone" />
              </div>
              <h3>Acompanhe Status e Pedidos</h3>
              <p>
                Quando o cliente aprovar, troque o status clicando direto na tabela, anote o Nº do Pedido e acompanhe tudo nas Métricas.
              </p>
              <button
                type="button"
                className="btn-secundario como-passo-btn"
                onClick={() => navigate('/metricas')}
              >
                <span>Ver Métricas</span>
                <ArrowRight size={14} />
              </button>
            </article>
          </div>
        </section>
      )}

      {nenhumResultado ? (
        <div className="como-vazio">
          <Search size={26} className="como-vazio-icone" />
          <p>
            Nenhum guia ou dúvida encontrado para <strong>"{busca}"</strong>.
          </p>
          <button type="button" className="btn-secundario" onClick={() => setBusca('')}>
            Limpar busca
          </button>
        </div>
      ) : (
        <>
          {/* Bloco 2: Guias passo a passo por tela */}
          {guiasFiltrados.length > 0 && (
            <section className="como-secao" aria-label="Guias passo a passo por tela">
              <div className="como-secao-topo">
                <BookOpen size={17} className="como-secao-icone" />
                <h2>Guias passo a passo por tela</h2>
              </div>

              <div className="como-acordeao-lista">
                {guiasFiltrados.map((guia) => {
                  const aberto = Boolean(termoNormalizado) || guiasAbertos.includes(guia.id)
                  return (
                    <div key={guia.id} className={`como-acordeao-item ${aberto ? 'aberto' : ''}`}>
                      <button
                        type="button"
                        className="como-acordeao-trigger"
                        onClick={() => alternarGuia(guia.id)}
                        aria-expanded={aberto}
                      >
                        <div className="como-acordeao-esquerda">
                          <span className="como-acordeao-icone">{guia.icone}</span>
                          <div className="como-acordeao-titulos">
                            <strong>{guia.titulo}</strong>
                            <span>{guia.resumo}</span>
                          </div>
                        </div>
                        <ChevronDown size={17} className="como-acordeao-seta" />
                      </button>

                      {aberto && <div className="como-acordeao-corpo">{guia.conteudo}</div>}
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          {/* Bloco 3: Dúvidas Frequentes (FAQ) */}
          {faqsFiltrados.length > 0 && (
            <section className="como-secao" aria-label="Dúvidas frequentes">
              <div className="como-secao-topo">
                <HelpCircle size={17} className="como-secao-icone" />
                <h2>Dúvidas frequentes</h2>
              </div>

              <div className="como-acordeao-lista">
                {faqsFiltrados.map((faq) => {
                  const aberto = Boolean(termoNormalizado) || faqsAbertos.includes(faq.id)
                  return (
                    <div key={faq.id} className={`como-acordeao-item ${aberto ? 'aberto' : ''}`}>
                      <button
                        type="button"
                        className="como-acordeao-trigger como-faq-trigger"
                        onClick={() => alternarFaq(faq.id)}
                        aria-expanded={aberto}
                      >
                        <strong>{faq.pergunta}</strong>
                        <ChevronDown size={17} className="como-acordeao-seta" />
                      </button>

                      {aberto && (
                        <div className="como-acordeao-corpo">
                          <p className="como-faq-resposta">{faq.resposta}</p>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </section>
          )}
        </>
      )}

      {/* Bloco 4: Atalhos de Teclado */}
      {!termoNormalizado && (
        <section className="como-secao" aria-label="Atalhos de teclado">
          <div className="como-secao-topo">
            <Keyboard size={17} className="como-secao-icone" />
            <h2>Atalhos de teclado</h2>
          </div>

          <div className="como-atalhos-card">
            <div className="como-atalho-item">
              <div className="como-atalho-teclas">
                <kbd>N</kbd>
              </div>
              <span>
                Abre a tela de <strong>Novo orçamento</strong> (na página Orçamentos)
              </span>
            </div>
            <div className="como-atalho-item">
              <div className="como-atalho-teclas">
                <kbd>?</kbd>
              </div>
              <span>
                Abre o painel de <strong>Ajuda e atalhos</strong> em qualquer tela
              </span>
            </div>
            <div className="como-atalho-item">
              <div className="como-atalho-teclas">
                <kbd>Enter</kbd>
              </div>
              <span>
                Avança para o próximo campo (e dentro de <em>Itens do serviço</em> adiciona um novo item)
              </span>
            </div>
            <div className="como-atalho-item">
              <div className="como-atalho-teclas">
                <kbd>Ctrl</kbd>
                <span>+</span>
                <kbd>Enter</kbd>
              </div>
              <span>Salva o orçamento aberto no formulário</span>
            </div>
            <div className="como-atalho-item">
              <div className="como-atalho-teclas">
                <kbd>Esc</kbd>
              </div>
              <span>Fecha a janela ou aviso aberto</span>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}

export default function ComoUsar() {
  return (
    <ToastProvider>
      <Layout>
        <ComoUsarConteudo />
      </Layout>
    </ToastProvider>
  )
}
