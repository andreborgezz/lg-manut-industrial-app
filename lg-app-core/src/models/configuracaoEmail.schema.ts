import { z } from 'zod'

export const configuracaoEmailSchema = z.object({
  assunto: z.string().trim().min(1, 'informe o assunto').max(200, 'máximo de 200 caracteres'),
  saudacao: z.string().trim().max(200, 'máximo de 200 caracteres').default(''),
  corpo: z.string().trim().min(1, 'informe o texto do e-mail').max(4000, 'máximo de 4000 caracteres'),
  assinatura: z.string().trim().max(1000, 'máximo de 1000 caracteres').default(''),
  incluirResumo: z.boolean().default(true),
})

export const enviarEmailSchema = z.object({
  destinatario: z.string().trim().email('e-mail inválido').optional(),
  assunto: z.string().trim().min(1, 'informe o assunto').max(200, 'máximo de 200 caracteres').optional(),
  saudacao: z.string().trim().max(200, 'máximo de 200 caracteres').optional(),
  corpo: z.string().trim().min(1, 'informe o texto do e-mail').max(4000, 'máximo de 4000 caracteres').optional(),
  assinatura: z.string().trim().max(1000, 'máximo de 1000 caracteres').optional(),
  incluirResumo: z.boolean().optional(),
  mensagemPersonalizada: z.string().trim().max(2000, 'máximo de 2000 caracteres').optional(),
})

export type ConfiguracaoEmailInput = z.output<typeof configuracaoEmailSchema>
export type EnviarEmailInput = z.output<typeof enviarEmailSchema>
