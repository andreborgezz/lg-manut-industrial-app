import { Router } from 'express'
import * as c from '../controllers/configuracaoEmail.controller'
import { asyncHandler as h } from '../utils/asyncHandler'

export const configuracaoEmailRoutes = Router()

configuracaoEmailRoutes.get('/', h(c.buscar))
configuracaoEmailRoutes.put('/', h(c.salvar))
configuracaoEmailRoutes.post('/restaurar', h(c.restaurar))
