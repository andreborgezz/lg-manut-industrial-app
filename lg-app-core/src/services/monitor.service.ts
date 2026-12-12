import pool from '../../database'

export type TipoEventoUso = 'login' | 'pdf_gerado' | 'email_enviado'

export async function registrarEventoUso(
  tipo: TipoEventoUso,
  usuarioId?: number | null
): Promise<void> {
  try {
    await pool.query(
      'INSERT INTO eventos_uso (usuario_id, tipo) VALUES ($1, $2)',
      [usuarioId ?? null, tipo]
    )
  } catch (err) {
    console.warn('Aviso eventos_uso:', err)
  }
}

export async function obterResumoUso() {
  const [
    eventosResumoRes,
    orcamentosResumoRes,
    cadastrosRes,
    porStatusRes,
    orcamentosPorDiaRes,
    eventosPorDiaRes,
    ultimosEventosRes,
  ] = await Promise.all([
    pool.query(`
      select
        max(criado_em) filter (where tipo = 'login') as "ultimoLoginEm",
        count(*) filter (where tipo = 'login' and criado_em >= now() - interval '7 days')::int as "loginsUltimos7Dias",
        count(*) filter (where tipo = 'login' and criado_em >= now() - interval '30 days')::int as "loginsUltimos30Dias",
        count(*) filter (where tipo = 'pdf_gerado')::int as "pdfsGeradosTotal",
        count(*) filter (where tipo = 'pdf_gerado' and criado_em >= now() - interval '30 days')::int as "pdfsGeradosUltimos30Dias",
        count(*) filter (where tipo = 'email_enviado')::int as "emailsEnviadosTotal",
        count(*) filter (where tipo = 'email_enviado' and criado_em >= now() - interval '30 days')::int as "emailsEnviadosUltimos30Dias"
      from eventos_uso
    `),
    pool.query(`
      select
        count(*)::int as "orcamentosTotal",
        count(*) filter (where created_at >= now() - interval '7 days')::int as "orcamentosUltimos7Dias",
        count(*) filter (where created_at >= now() - interval '30 days')::int as "orcamentosUltimos30Dias",
        coalesce(sum(valor), 0)::numeric(14,2)::text as "totalAcumulado",
        coalesce(sum(valor) filter (where status in ('APROVADO', 'ENTREGUE')), 0)::numeric(14,2)::text as "aprovadosEEntregues",
        coalesce(sum(valor) filter (where created_at >= now() - interval '30 days'), 0)::numeric(14,2)::text as "ultimos30Dias"
      from orcamentos
    `),
    pool.query(`
      select
        (select count(*)::int from empresas) as "empresasTotal",
        (select count(*)::int from mecanicos where ativo = true) as "mecanicosAtivos"
    `),
    pool.query(`
      select
        count(*) filter (where status = 'ABERTO')::int as "ABERTO",
        count(*) filter (where status = 'APROVADO')::int as "APROVADO",
        count(*) filter (where status = 'RECUSADO')::int as "RECUSADO",
        count(*) filter (where status = 'ENTREGUE')::int as "ENTREGUE"
      from orcamentos
    `),
    pool.query(`
      select
        to_char(created_at at time zone 'America/Sao_Paulo', 'YYYY-MM-DD') as dia,
        count(*)::int as quantidade,
        coalesce(sum(valor), 0)::numeric(14,2)::text as valor
      from orcamentos
      where created_at >= now() - interval '30 days'
      group by 1
      order by 1 asc
    `),
    pool.query(`
      select
        to_char(criado_em at time zone 'America/Sao_Paulo', 'YYYY-MM-DD') as dia,
        count(*) filter (where tipo = 'login')::int as logins,
        count(*) filter (where tipo = 'pdf_gerado')::int as pdfs,
        count(*) filter (where tipo = 'email_enviado')::int as emails
      from eventos_uso
      where criado_em >= now() - interval '30 days'
      group by 1
      order by 1 asc
    `),
    pool.query(`
      select
        e.tipo,
        e.criado_em as "criadoEm",
        coalesce(u.nome, 'Sistema') as "usuarioNome"
      from eventos_uso e
      left join usuarios u on u.id = e.usuario_id
      order by e.criado_em desc
      limit 15
    `),
  ])

  const ev = eventosResumoRes.rows[0]
  const orc = orcamentosResumoRes.rows[0]
  const cad = cadastrosRes.rows[0]
  const st = porStatusRes.rows[0]

  return {
    geradoEm: new Date().toISOString(),
    resumo: {
      ultimoLoginEm: ev.ultimoLoginEm ? new Date(ev.ultimoLoginEm).toISOString() : null,
      loginsUltimos7Dias: ev.loginsUltimos7Dias,
      loginsUltimos30Dias: ev.loginsUltimos30Dias,
      orcamentosTotal: orc.orcamentosTotal,
      orcamentosUltimos7Dias: orc.orcamentosUltimos7Dias,
      orcamentosUltimos30Dias: orc.orcamentosUltimos30Dias,
      pdfsGeradosTotal: ev.pdfsGeradosTotal,
      pdfsGeradosUltimos30Dias: ev.pdfsGeradosUltimos30Dias,
      emailsEnviadosTotal: ev.emailsEnviadosTotal,
      emailsEnviadosUltimos30Dias: ev.emailsEnviadosUltimos30Dias,
      empresasTotal: cad.empresasTotal,
      mecanicosAtivos: cad.mecanicosAtivos,
    },
    porStatus: {
      ABERTO: st.ABERTO,
      APROVADO: st.APROVADO,
      RECUSADO: st.RECUSADO,
      ENTREGUE: st.ENTREGUE,
    },
    valores: {
      totalAcumulado: orc.totalAcumulado,
      aprovadosEEntregues: orc.aprovadosEEntregues,
      ultimos30Dias: orc.ultimos30Dias,
    },
    orcamentosPorDia: orcamentosPorDiaRes.rows,
    eventosPorDia: eventosPorDiaRes.rows,
    ultimosEventos: ultimosEventosRes.rows.map((r) => ({
      tipo: r.tipo as TipoEventoUso,
      criadoEm: new Date(r.criadoEm).toISOString(),
      usuarioNome: r.usuarioNome as string,
    })),
  }
}
