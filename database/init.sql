create table usuarios (
  id         serial primary key,
  nome       text not null,
  email      text not null unique,
  senha_hash text not null,
  ativo      boolean not null default true,
  criado_em  timestamptz not null default now()
);

create table empresas (
  id serial primary key,
  nome text not null,
  cnpj text,
  email text,
  telefone text,
  created_at timestamptz not null default now()
);

create table solicitantes (
  id serial primary key,
  empresa_id int not null references empresas(id),
  nome text not null,
  cargo text,
  email text,
  telefone text
);

create table mecanicos (
  id serial primary key,
  nome text not null,
  telefone text,
  descricao text,
  ativo boolean not null default true
);

-- numeração do orçamento, continua do 184
create sequence orcamento_numero_seq start 185;

create table orcamentos (
  id serial primary key,
  numero int not null unique default nextval('orcamento_numero_seq'),
  empresa_id int not null references empresas(id),
  solicitante_id int references solicitantes(id),
  mecanico_id int references mecanicos(id),
  maquina text,
  titulo text,
  escopo text,
  valor numeric(12,2),
  prazo_dias int,
  fim_de_semana boolean not null default false,
  status text not null default 'ABERTO'
    check (status in ('ABERTO', 'APROVADO', 'RECUSADO', 'ENTREGUE')),
  entrada_em date not null default current_date,
  numero_pedido text,
  inicio_em date,
  entrega_em date,
  pdf_path text, -- caminho do PDF no bucket
  created_at timestamptz not null default now()
);

alter sequence orcamento_numero_seq owned by orcamentos.numero;

create index idx_solicitantes_empresa on solicitantes(empresa_id);
create index idx_orcamentos_empresa on orcamentos(empresa_id);
create index idx_orcamentos_status on orcamentos(status);

create table if not exists configuracoes_email (
  id int primary key default 1 check (id = 1),
  assunto text not null,
  saudacao text not null,
  corpo text not null,
  assinatura text not null,
  incluir_resumo boolean not null default true,
  atualizado_em timestamptz not null default now()
);

insert into configuracoes_email (id, assunto, saudacao, corpo, assinatura, incluir_resumo)
values (
  1,
  'Orçamento nº {{numero}} - {{servico}} | LG Manutenção Industrial',
  'Olá, {{contato}}!',
  E'Segue em anexo a proposta comercial e orçamento técnico de nº {{numero}} referente ao atendimento solicitado.\n\nFicamos à disposição para quaisquer dúvidas ou alinhamentos.',
  E'Atenciosamente,\nLG Manutenção Industrial • Sorocaba - SP',
  true
)
on conflict (id) do nothing;

create table if not exists eventos_uso (
  id serial primary key,
  usuario_id int references usuarios(id) on delete set null,
  tipo text not null check (tipo in ('login', 'pdf_gerado', 'email_enviado')),
  criado_em timestamptz not null default now()
);

create index if not exists idx_eventos_uso_criado_em on eventos_uso(criado_em desc);
create index if not exists idx_eventos_uso_tipo on eventos_uso(tipo);