import { Pool } from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const connectionString = process.env.DATABASE_URL ?? '';
const ehBancoLocal =
  connectionString.includes('localhost') ||
  connectionString.includes('127.0.0.1') ||
  connectionString.includes('@postgres:');

const pool = new Pool({
  connectionString,
  ssl:
    !ehBancoLocal && !connectionString.includes('sslmode=')
      ? { rejectUnauthorized: false }
      : undefined,
});

export async function connect() {
  try {
    await pool.query('SELECT 1');
    await pool.query('DROP TABLE IF EXISTS ctt_empresas');
    await pool.query(
      'ALTER TABLE empresas DROP COLUMN IF EXISTS endereco, DROP COLUMN IF EXISTS observacoes'
    );
    await pool.query(
      'ALTER TABLE mecanicos ADD COLUMN IF NOT EXISTS descricao text'
    );
    await pool.query(
      'ALTER TABLE solicitantes ADD COLUMN IF NOT EXISTS cargo text'
    );
    await pool.query(
      'ALTER TABLE orcamentos DROP CONSTRAINT IF EXISTS orcamentos_status_check'
    );
    await pool.query(
      "ALTER TABLE orcamentos ADD CONSTRAINT orcamentos_status_check CHECK (status IN ('ABERTO', 'APROVADO', 'RECUSADO', 'ENTREGUE'))"
    );
    await pool.query(`
      CREATE TABLE IF NOT EXISTS configuracoes_email (
        id int primary key default 1 check (id = 1),
        assunto text not null,
        saudacao text not null,
        corpo text not null,
        assinatura text not null,
        incluir_resumo boolean not null default true,
        atualizado_em timestamptz not null default now()
      )
    `);
    await pool.query(`
      INSERT INTO configuracoes_email (id, assunto, saudacao, corpo, assinatura, incluir_resumo)
      VALUES (
        1,
        'Orçamento nº {{numero}} - {{servico}} | LG Manutenção Industrial',
        'Olá, {{contato}}!',
        E'Segue em anexo a proposta comercial e orçamento técnico de nº {{numero}} referente ao atendimento solicitado.\n\nFicamos à disposição para quaisquer dúvidas ou alinhamentos.',
        E'Atenciosamente,\nLG Manutenção Industrial • Sorocaba - SP',
        true
      )
      ON CONFLICT (id) DO NOTHING
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS eventos_uso (
        id serial primary key,
        usuario_id int references usuarios(id) on delete set null,
        tipo text not null check (tipo in ('login', 'pdf_gerado', 'email_enviado')),
        criado_em timestamptz not null default now()
      )
    `);
    await pool.query(
      'CREATE INDEX IF NOT EXISTS idx_eventos_uso_criado_em ON eventos_uso(criado_em desc)'
    );
    await pool.query(
      'CREATE INDEX IF NOT EXISTS idx_eventos_uso_tipo ON eventos_uso(tipo)'
    );
    console.log('Banco de dados conectado');
  } catch (error) {
    console.error('Erro ao conectar ao banco de dados:', error);
    throw error;
  }
}

export default pool;