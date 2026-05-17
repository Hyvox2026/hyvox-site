# Hyvox Ecommerce

Loja visual para o servidor Hyvox de Hytale, com catalogo, carrinho, checkout, login por Supabase Auth, perfis publicos de staff e portal interno.

- IP do servidor: `sp-18.raze.host:25613`
- Discord: `https://discord.gg/QHfAMtMqdZ`

## Rodar local

```bash
npm install
npm run dev
```

O app usa `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` em `.env.local`. Se as tabelas ainda nao existirem no Supabase, ele mostra dados de fallback e salva pedidos, categorias e produtos de demonstracao no navegador.

## Portal da staff

Login demo para testar agora:

- E-mail: `sofia@hyvox.com`
- Senha: `Hyvox@2026`

Esse acesso tambem existe no Supabase Auth. Se o Supabase nao estiver disponivel, o app ainda consegue cair no modo demo/localStorage.

O portal permite editar pedidos, criar categorias, criar produtos, gerenciar membros da staff e acompanhar candidaturas.

## Supabase

Arquivos principais:

- `supabase/migrations/20260513000000_hyvox_schema.sql`: tabelas, bucket, RLS, politicas e grants.
- `supabase/migrations/20260515025959_staff_profiles_and_applications.sql`: perfis publicos de staff, candidaturas e controle interno de membros.
- `supabase/seed.sql`: categorias, produtos, perks e URLs publicas dos assets.
- `scripts/upload-assets.mjs`: sobe as imagens de `C:/Users/USER/Downloads` para o bucket `hyvox-assets`.

Para subir imagens:

```bash
# coloque a service role apenas em .env, nunca em VITE_
SUPABASE_SERVICE_ROLE_KEY=...
npm run upload:assets
```

## GitHub

A pasta ainda nao tinha repositorio Git e nenhum acesso remoto foi informado. Assim que vier o repositorio ou token correto, da para inicializar, commitar e publicar.
