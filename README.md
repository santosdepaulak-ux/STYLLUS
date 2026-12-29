# SUA MARCA

Sistema de agendamento da SUA MARCA. O cliente se cadastra com nome, telefone e PIN, agenda um horário, acompanha gastos e recebe sugestões de corte. O administrador aceita pedidos, cancela horários, vê a agenda do dia e gerencia o catálogo.

## Como rodar

```bash
pnpm install
cp .env.example .env
pnpm exec prisma migrate dev
pnpm exec prisma db seed
pnpm dev
```

Abra [http://localhost:3000](http://localhost:3000) para criar uma barbearia ou [http://localhost:3000/demo](http://localhost:3000/demo) para a barbearia de demonstração.

Administrador de teste (troque no primeiro acesso):

- Usuário: `admin`
- PIN: `0000`
- Nome: Administrador

O telefone do administrador continua cadastrado como `(44) 99999-0001` para contato, mas o acesso é pelo usuário `admin`. Clientes seguem entrando com telefone e PIN numérico.

O seed também cria os 4 serviços e 32 cortes.

## Várias barbearias

Cada barbearia tem o próprio link (`/nome-da-barbearia`) e os dados ficam separados pela coluna `shopId`, aplicada automaticamente pelo cliente `prisma` em `lib/prisma.ts`. Novas barbearias começam com 7 dias de teste. O nome, a logo e a cor ficam em `/nome-da-barbearia/admin/configuracoes`.

O painel do dono da plataforma, BARBERK GESTÃO, fica em `/plataforma` e exige a variável `PLATFORM_ADMIN_PASSWORD` (mínimo de 8 caracteres). Nele você acompanha o lucro e o movimento de cada barbearia, registra mensalidades, libera ou suspende o acesso e ajusta preços, dias de teste e avisos.

## Scripts

- `pnpm dev` — desenvolvimento
- `pnpm build` — gera o client Prisma e faz o build
- `pnpm lint` — ESLint
- `pnpm test` — testes unitários e Playwright
- `pnpm db:setup` — migration + seed

## Variáveis de ambiente

Veja `.env.example`.

- `DATABASE_URL` — `file:./prisma/dev.db` no desenvolvimento. Em produção, URL Postgres do Neon ou Supabase.
- `AUTH_SECRET` — segredo da sessão Auth.js.
- `AUTH_TRUST_HOST` — `true` atrás de proxy.
- `NEXT_PUBLIC_SHOP_WHATSAPP` — WhatsApp da barbearia, só dígitos com DDI.
- `NEXT_PUBLIC_APP_URL` — URL pública.
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET` — storage de fotos em produção. Sem essas variáveis, o upload vai para `/public/uploads`.

## Decisões técnicas

- Prisma ORM 7 com `schema.prisma`, porque o modelo pedido usa o schema clássico e precisa funcionar em SQLite e PostgreSQL. O CLI `prisma@8` não lê mais esse schema.
- O provider do schema troca para `postgresql` quando `DATABASE_URL` começa com `postgres`.
- A data do agendamento é gravada como `DateTime` à meia-noite UTC do dia civil, sem `@db.Date`, para o mesmo schema valer nos dois bancos.
- `slotKey` único (`AAAA-MM-DD:minuto`) ocupa a vaga enquanto o status é `SCHEDULED` ou `DONE`. Cancelar ou marcar falta limpa a chave e libera o horário. A restrição `@@unique([date, startMin])` sozinha impediria reutilizar uma vaga cancelada.
- Telefone é salvo só com dígitos e DDI `55`.
- Bloqueio de horário do admin usa a tabela `BlockedSlot`.
- Preferência de corte fica em `User.preferredHaircutId`.
- Cancelamento do cliente respeita `Setting.cancelCutoffMin` (padrão: 120 minutos).
- Cada corte do catálogo tem foto local em `/public/haircuts`, com o mesmo nome, tipo de cabelo e tamanho do filtro. O SVG local fica só como fallback.
- O pedido do cliente nasce como `PENDING` e só vira `SCHEDULED` quando o administrador aceita na aba Pedidos. Enquanto isso, a vaga fica reservada.
- A conta do administrador não agenda horário próprio. O perfil dele mostra só os dados da conta; pedidos e cancelamentos ficam em `/admin/pedidos`.
- Folgas de dias específicos ficam em `DayOff`. Horários sem atendimento continuam em `BlockedSlot`.

## Deploy no Railway

1. No Railway, crie um projeto a partir deste repositório.
2. Adicione um banco PostgreSQL e ligue a variável `DATABASE_URL` ao serviço.
3. Defina também `AUTH_SECRET`, `AUTH_TRUST_HOST=true` e `NEXT_PUBLIC_APP_URL` com a URL pública.
4. O `railway.toml` usa Railpack com Node 22, faz o build e, antes de iniciar, aplica o schema no PostgreSQL e roda o seed.

O Railway publica a branch `main`. Depois de um merge em `main`, o serviço precisa concluir um novo deploy para a atualização aparecer. As migrations em `prisma/migrations` são do SQLite local. Em produção o schema entra com `prisma db push`.

## Deploy (Vercel + Neon ou Supabase)

1. Crie o banco Postgres e copie a connection string.
2. Na Vercel, defina `DATABASE_URL`, `AUTH_SECRET`, `AUTH_TRUST_HOST=true` e `NEXT_PUBLIC_APP_URL`.
3. No build, o script `scripts/sync-db-provider.mjs` ajusta o provider.
4. Aplique o schema com `pnpm exec prisma db push` apontando para o Postgres e rode `pnpm exec prisma db seed`.
5. Configure o storage Supabase se quiser upload persistente. O disco da Vercel não guarda `/public/uploads`.

## O que customizar depois

- Horário de funcionamento em `Setting`
- PIN do administrador
- WhatsApp da barbearia
