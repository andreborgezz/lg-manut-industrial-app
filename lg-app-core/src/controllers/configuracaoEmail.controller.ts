import type { Request, Response } from 'express'
import * as service from '../services/configuracaoEmail.service'

export const buscar = async (_req: Request, res: Response): Promise<void> => {
  res.json(await service.obterConfiguracaoEmail())
}

export const salvar = async (req: Request, res: Response): Promise<void> => {
  res.json(await service.salvarConfiguracaoEmail(req.body))
}

export const restaurar = async (_req: Request, res: Response): Promise<void> => {
  res.json(await service.restaurarConfiguracaoEmailPadrao())
}
