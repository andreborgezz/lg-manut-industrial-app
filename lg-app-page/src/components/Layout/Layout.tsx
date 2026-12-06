import { useEffect, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { BookOpen, HelpCircle, LogOut, Menu, X } from 'lucide-react'
import { Sidebar } from '../Sidebar/Sidebar'
import { useAuth } from '../../contexts/AuthContext'
import './Layout.css'

function obterBreadcrumb(pathname: string): string {
  if (pathname.startsWith('/metricas')) return 'Métricas'
  if (pathname.startsWith('/orcamentos')) return 'Orçamentos'
  if (pathname.startsWith('/empresas')) return 'Empresas'
  if (pathname.startsWith('/mecanicos')) return 'Mecânicos'
  if (pathname.startsWith('/configuracoes/email')) return 'Modelo de E-mail'
  if (pathname.startsWith('/como-usar')) return 'Como usar'
  return 'Painel'
}

function ModalAtalhos({
  onFechar,
  onAbrirGuia,
}: {
  onFechar: () => void
  onAbrirGuia: () => void
}) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onFechar()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onFechar])

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onFechar()
      }}
    >
      <div className="modal-atalhos" role="dialog" aria-modal="true" aria-labelledby="atalhos-titulo">
        <header className="modal-header">
          <h2 id="atalhos-titulo">Atalhos de teclado</h2>
          <button type="button" className="modal-fechar" onClick={onFechar} aria-label="Fechar">
            <X size={16} />
          </button>
        </header>
        <div className="atalhos-lista">
          <div className="atalho-item"><kbd>N</kbd><span>Novo orçamento</span></div>
          <div className="atalho-item"><kbd>?</kbd><span>Abrir este painel de atalhos</span></div>
          <div className="atalho-item"><kbd>Esc</kbd><span>Fechar modal ou aviso</span></div>
          <div className="atalho-item"><kbd>Ctrl</kbd>+<kbd>Enter</kbd><span>Salvar no modal</span></div>
          <div className="atalho-item"><kbd>Enter</kbd><span>Avançar para próximo campo</span></div>
        </div>
        <footer className="modal-atalhos-rodape">
          <button type="button" className="btn-primario modal-atalhos-btn-guia" onClick={onAbrirGuia}>
            <BookOpen size={15} />
            <span>Abrir guia completo: Como usar</span>
          </button>
        </footer>
      </div>
    </div>
  )
}

export function Layout({ children }: { children: ReactNode }) {
  const { usuario, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [mostrarAtalhos, setMostrarAtalhos] = useState(false)

  // Em telas mobile (<= 768px), inicia sempre fechada para não cobrir o conteúdo;
  // no desktop, respeita a preferência salva no localStorage.
  const [sidebarAberta, setSidebarAberta] = useState(() => {
    if (typeof window !== 'undefined' && window.innerWidth <= 768) {
      return false
    }
    const salvo = localStorage.getItem('lg_sidebar_aberta')
    return salvo !== null ? salvo === 'true' : true
  })

  const breadcrumb = obterBreadcrumb(location.pathname)

  const toggleSidebar = () => {
    setSidebarAberta((prev) => {
      const novo = !prev
      if (window.innerWidth > 768) {
        localStorage.setItem('lg_sidebar_aberta', String(novo))
      }
      return novo
    })
  }

  // Fecha a gaveta automaticamente ao entrar no breakpoint mobile (<= 768px)
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 768px)')
    const aoMudarTela = (e: MediaQueryListEvent) => {
      if (e.matches) setSidebarAberta(false)
    }
    mq.addEventListener('change', aoMudarTela)
    return () => mq.removeEventListener('change', aoMudarTela)
  }, [])

  // Tecla '?' abre os atalhos
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return
      if (e.key === '?') {
        e.preventDefault()
        setMostrarAtalhos((v) => !v)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  async function aoSair() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className={`layout ${sidebarAberta ? 'layout-sidebar-aberta' : 'layout-sidebar-colapsada'}`}>
      <Sidebar aberta={sidebarAberta} onFechar={() => setSidebarAberta(false)} />
      
      {/* Overlay para fechar sidebar no mobile/telas compactas quando aberta */}
      {sidebarAberta && (
        <div 
          className="sidebar-backdrop" 
          onClick={() => setSidebarAberta(false)} 
          aria-hidden="true" 
        />
      )}

      <div className="layout-corpo">
        <header className="topbar">
          <div className="topbar-esquerda">
            <button
              type="button"
              className="topbar-btn-menu"
              onClick={toggleSidebar}
              title={sidebarAberta ? 'Recolher menu lateral' : 'Expandir menu lateral'}
              aria-label={sidebarAberta ? 'Recolher menu lateral' : 'Expandir menu lateral'}
            >
              <Menu size={17} />
            </button>

            {/* Quando a sidebar está recolhida, mostra a marca institucional elegante no header */}
            {!sidebarAberta && (
              <div className="topbar-marca-mini">
                <div className="topbar-marca-badge" aria-hidden="true">
                  <span>L.G.</span>
                </div>
                <span className="topbar-marca-nome">L.G. MANUTENÇÃO</span>
                <span className="topbar-marca-divisor">/</span>
              </div>
            )}

            <span className="topbar-breadcrumb">{breadcrumb}</span>
          </div>

          <div className="topbar-direita">
            <button
              type="button"
              className="topbar-btn-ajuda"
              onClick={() => setMostrarAtalhos(true)}
              title="Ajuda e atalhos (?)"
              aria-label="Ajuda e atalhos (?)"
            >
              <HelpCircle size={16} />
            </button>
            <div className="topbar-divisor" />
            {usuario && (
              <div className="topbar-usuario-info">
                <span className="topbar-usuario-nome">{usuario.nome}</span>
                <button
                  type="button"
                  className="topbar-btn-sair"
                  onClick={aoSair}
                  title="Sair do sistema"
                  aria-label="Sair do sistema"
                >
                  <LogOut size={14} />
                  <span>Sair</span>
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="layout-conteudo">{children}</main>
      </div>

      {mostrarAtalhos && (
        <ModalAtalhos
          onFechar={() => setMostrarAtalhos(false)}
          onAbrirGuia={() => {
            setMostrarAtalhos(false)
            navigate('/como-usar')
          }}
        />
      )}
    </div>
  )
}
