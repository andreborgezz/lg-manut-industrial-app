import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { empresaRoutes } from './empresa.routes'
import { mecanicoRoutes } from './mecanico.routes'
import { orcamentoRoutes } from './orcamento.routes'
import { solicitanteRoutes } from './solicitante.routes'
import { pdfRoutes } from './pdf.routes'
import { authRoutes } from './auth.routes'
import { configuracaoEmailRoutes } from './configuracaoEmail.routes'
import { autenticar } from '../middlewares/autenticar'
import { AppError } from '../utils/errors'

export const routes = Router()

const limitadorApi = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, _res, next) =>
    next(new AppError('Muitas requisições em sequência. Aguarde alguns segundos.', 429)),
})

// Auth: sem middleware de autenticação
routes.use('/auth', authRoutes)

// Todas as demais rotas requerem autenticação
routes.use(autenticar)
routes.use(limitadorApi)

routes.use('/empresas', empresaRoutes)
routes.use('/solicitantes', solicitanteRoutes)
routes.use('/mecanicos', mecanicoRoutes)
routes.use('/orcamentos', orcamentoRoutes)
routes.use('/orcamentos', pdfRoutes)
routes.use('/configuracoes/email', configuracaoEmailRoutes)
