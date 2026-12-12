import crypto from 'crypto'
import { Router, type NextFunction, type Request, type Response } from 'express'
import rateLimit from 'express-rate-limit'
import { env } from '../config/env'
import { obterResumoUso } from '../services/monitor.service'
import { asyncHandler as h } from '../utils/asyncHandler'
import { AppError } from '../utils/errors'

export const internoRoutes = Router()

const limitadorInterno = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, _res, next) =>
    next(new AppError('Muitas requisições em sequência. Aguarde alguns segundos.', 429)),
})

function validarMonitorToken(req: Request, res: Response, next: NextFunction): void {
  if (!env.MONITOR_TOKEN) {
    res.status(503).json({ error: 'Monitoramento não configurado' })
    return
  }

  const tokenRecebido = req.header('x-monitor-token') || ''
  const bufEsperado = Buffer.from(env.MONITOR_TOKEN, 'utf8')
  const bufRecebido = Buffer.from(tokenRecebido, 'utf8')

  if (
    bufRecebido.length !== bufEsperado.length ||
    !crypto.timingSafeEqual(bufRecebido, bufEsperado)
  ) {
    res.status(401).json({ error: 'Não autorizado' })
    return
  }

  next()
}

internoRoutes.get(
  '/uso',
  limitadorInterno,
  validarMonitorToken,
  h(async (_req, res) => {
    res.json(await obterResumoUso())
  })
)
