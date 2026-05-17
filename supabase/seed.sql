insert into public.asset_library (key, title, kind, bucket, path, public_url, alt_text, sort_order)
values
  ('logo-full', 'Logo Hyvox completa', 'brand', 'hyvox-assets', 'brand/hyvox-logo-full.png', 'https://vfntjbhoaudaqjixcxrs.supabase.co/storage/v1/object/public/hyvox-assets/brand/hyvox-logo-full.png', 'Logo Hyvox com cubo roxo e letras de pedra', 1),
  ('cube', 'Cubo arcano Hyvox', 'brand', 'hyvox-assets', 'brand/hyvox-cube.png', 'https://vfntjbhoaudaqjixcxrs.supabase.co/storage/v1/object/public/hyvox-assets/brand/hyvox-cube.png', 'Cubo de pedra com energia roxa', 2),
  ('banner', 'Banner Hyvox em breve', 'banner', 'hyvox-assets', 'brand/hyvox-banner-em-breve.png', 'https://vfntjbhoaudaqjixcxrs.supabase.co/storage/v1/object/public/hyvox-assets/brand/hyvox-banner-em-breve.png', 'Banner Hyvox com cenas de exploração, mineração e sobrevivência', 3),
  ('logo-mark', 'Logo Hyvox compacta', 'brand', 'hyvox-assets', 'brand/hyvox-logo-mark.png', 'https://vfntjbhoaudaqjixcxrs.supabase.co/storage/v1/object/public/hyvox-assets/brand/hyvox-logo-mark.png', 'Marca compacta Hyvox com cubo e brilho roxo', 4),
  ('cash-chest', 'Baú de Cash', 'product', 'hyvox-assets', 'store/bau-de-cash.png', 'https://vfntjbhoaudaqjixcxrs.supabase.co/storage/v1/object/public/hyvox-assets/store/bau-de-cash.png', 'Baú de cash com moedas e cristais roxos', 5),
  ('pets-mounts', 'Pets e Montarias', 'category', 'hyvox-assets', 'store/pets-e-montarias.png', 'https://vfntjbhoaudaqjixcxrs.supabase.co/storage/v1/object/public/hyvox-assets/store/pets-e-montarias.png', 'Pets e montarias em cenário fantástico Hyvox', 6),
  ('vip-ouro', 'VIP Ouro', 'product', 'hyvox-assets', 'vips/vip-ouro.png', 'https://vfntjbhoaudaqjixcxrs.supabase.co/storage/v1/object/public/hyvox-assets/vips/vip-ouro.png', 'Card VIP Ouro com cavaleiro, baú e recompensas', 7),
  ('vip-diamante', 'VIP Diamante', 'product', 'hyvox-assets', 'vips/vip-diamante.png', 'https://vfntjbhoaudaqjixcxrs.supabase.co/storage/v1/object/public/hyvox-assets/vips/vip-diamante.png', 'Card VIP Diamante com armadura azul e baú de cristais', 8),
  ('vip-prata', 'VIP Prata', 'product', 'hyvox-assets', 'vips/vip-prata.png', 'https://vfntjbhoaudaqjixcxrs.supabase.co/storage/v1/object/public/hyvox-assets/vips/vip-prata.png', 'Card VIP Prata com aventureiro e baú', 9)
on conflict (key) do update
set title = excluded.title,
    kind = excluded.kind,
    bucket = excluded.bucket,
    path = excluded.path,
    public_url = excluded.public_url,
    alt_text = excluded.alt_text,
    sort_order = excluded.sort_order;

insert into public.product_categories (id, slug, name, description, icon, accent, sort_order)
values
  ('10000000-0000-4000-8000-000000000101', 'vips', 'VIPs', 'Cargos premium com cash, chunks, kits e vantagens mensais.', 'Crown', '#f2b84b', 1),
  ('10000000-0000-4000-8000-000000000102', 'cash', 'Cash', 'Moeda premium para acelerar compras dentro do servidor.', 'Coins', '#a86cff', 2),
  ('10000000-0000-4000-8000-000000000103', 'chunks', 'Terrenos', 'Proteja sua base, farms e vilas com chunks extras.', 'Map', '#64d8ff', 3),
  ('10000000-0000-4000-8000-000000000104', 'pets', 'Pets e Montarias', 'Companheiros, montarias e cosméticos para marcar presença.', 'Sparkles', '#ff7bc8', 4),
  ('10000000-0000-4000-8000-000000000105', 'extras', 'Extras', 'Comandos, passes e cosméticos avulsos para o dia a dia.', 'WandSparkles', '#8ef0b5', 5)
on conflict (id) do update
set slug = excluded.slug,
    name = excluded.name,
    description = excluded.description,
    icon = excluded.icon,
    accent = excluded.accent,
    sort_order = excluded.sort_order;

insert into public.products (
  id, category_id, slug, name, subtitle, description, price_cents, compare_at_cents,
  image_url, badge, active, featured, metadata, sort_order
)
values
  ('20000000-0000-4000-8000-000000000101', '10000000-0000-4000-8000-000000000101', 'vip-prata', 'VIP Prata', 'Entrada premium', 'Para jogadores que querem começar com proteção, cash e presença no Discord.', 1500, null, 'https://vfntjbhoaudaqjixcxrs.supabase.co/storage/v1/object/public/hyvox-assets/vips/vip-prata.png', 'Mais acessível', true, true, '{"tier":"prata","cash":50,"money":5000,"chunks":2,"homes":3}', 1),
  ('20000000-0000-4000-8000-000000000102', '10000000-0000-4000-8000-000000000101', 'vip-ouro', 'VIP Ouro', 'Equilíbrio competitivo', 'O plano mais versátil para quem quer evoluir rápido sem perder o ritmo da aventura.', 3000, 3600, 'https://vfntjbhoaudaqjixcxrs.supabase.co/storage/v1/object/public/hyvox-assets/vips/vip-ouro.png', 'Popular', true, true, '{"tier":"ouro","cash":100,"money":15000,"chunks":5,"homes":5}', 2),
  ('20000000-0000-4000-8000-000000000103', '10000000-0000-4000-8000-000000000101', 'vip-diamante', 'VIP Diamante', 'Domínio total', 'Para quem quer todos os recursos principais, kits fortes e prioridade visual.', 8000, 9500, 'https://vfntjbhoaudaqjixcxrs.supabase.co/storage/v1/object/public/hyvox-assets/vips/vip-diamante.png', 'Melhor pacote', true, true, '{"tier":"diamante","cash":300,"money":50000,"chunks":8,"homes":10}', 3),
  ('20000000-0000-4000-8000-000000000201', '10000000-0000-4000-8000-000000000102', 'cash-100', 'Baú de Cash 100', 'Recarga rápida', 'Cash para compras pontuais, cosméticos e pequenos impulsos.', 1500, null, 'https://vfntjbhoaudaqjixcxrs.supabase.co/storage/v1/object/public/hyvox-assets/store/bau-de-cash.png', null, true, false, '{"cash":100}', 10),
  ('20000000-0000-4000-8000-000000000202', '10000000-0000-4000-8000-000000000102', 'cash-300', 'Baú de Cash 300', 'Mais escolhido', 'A melhor proporção para comprar vantagens, pets e cosméticos.', 3900, 4500, 'https://vfntjbhoaudaqjixcxrs.supabase.co/storage/v1/object/public/hyvox-assets/store/bau-de-cash.png', 'Bônus leve', true, false, '{"cash":320}', 11),
  ('20000000-0000-4000-8000-000000000203', '10000000-0000-4000-8000-000000000102', 'cash-700', 'Baú de Cash 700', 'Reserva lendária', 'Para jogadores que querem se preparar para temporadas, eventos e builds grandes.', 7900, 9500, 'https://vfntjbhoaudaqjixcxrs.supabase.co/storage/v1/object/public/hyvox-assets/store/bau-de-cash.png', 'Bônus alto', true, false, '{"cash":780}', 12),
  ('20000000-0000-4000-8000-000000000301', '10000000-0000-4000-8000-000000000103', 'chunks-2', '2 Chunks Extras', 'Base inicial', 'Proteção extra para sua casa, baús e primeiras farms.', 500, null, 'https://vfntjbhoaudaqjixcxrs.supabase.co/storage/v1/object/public/hyvox-assets/brand/hyvox-cube.png', null, true, false, '{"chunks":2}', 20),
  ('20000000-0000-4000-8000-000000000302', '10000000-0000-4000-8000-000000000103', 'chunks-8', '8 Chunks Extras', 'Vila compacta', 'Um pacote equilibrado para bases maiores e áreas de produção.', 1800, 2200, 'https://vfntjbhoaudaqjixcxrs.supabase.co/storage/v1/object/public/hyvox-assets/brand/hyvox-cube.png', 'Mais útil', true, false, '{"chunks":8}', 21),
  ('20000000-0000-4000-8000-000000000401', '10000000-0000-4000-8000-000000000104', 'montaria-pegaso', 'Montaria Pégaso', 'Cosmético premium', 'Montaria visual para atravessar o reino com estilo e identidade.', 4500, null, 'https://vfntjbhoaudaqjixcxrs.supabase.co/storage/v1/object/public/hyvox-assets/store/pets-e-montarias.png', 'Cosmético', true, false, '{"cosmetic":true,"mount":"pegaso"}', 30),
  ('20000000-0000-4000-8000-000000000402', '10000000-0000-4000-8000-000000000104', 'pet-dragao-rubi', 'Pet Dragão Rubi', 'Companheiro raro', 'Pet colecionável para acompanhar jornadas, eventos e screenshots.', 3500, null, 'https://vfntjbhoaudaqjixcxrs.supabase.co/storage/v1/object/public/hyvox-assets/store/pets-e-montarias.png', 'Raro', true, false, '{"cosmetic":true,"pet":"dragao-rubi"}', 31),
  ('20000000-0000-4000-8000-000000000501', '10000000-0000-4000-8000-000000000105', 'comando-voar', 'Comando /voar', '30 dias', 'Perfeito para construir, revisar detalhes e trabalhar em bases verticais.', 2500, null, 'https://vfntjbhoaudaqjixcxrs.supabase.co/storage/v1/object/public/hyvox-assets/brand/hyvox-logo-mark.png', 'Utilidade', true, false, '{"command":"fly","duration_days":30}', 40),
  ('20000000-0000-4000-8000-000000000502', '10000000-0000-4000-8000-000000000105', 'passe-temporada', 'Passe de Temporada', 'Eventos Hyvox', 'Acesso aos desafios da temporada, cosméticos e recompensas por progresso.', 2900, null, 'https://vfntjbhoaudaqjixcxrs.supabase.co/storage/v1/object/public/hyvox-assets/brand/hyvox-banner-em-breve.png', 'Evento', true, false, '{"season":"founders"}', 41)
on conflict (id) do update
set category_id = excluded.category_id,
    slug = excluded.slug,
    name = excluded.name,
    subtitle = excluded.subtitle,
    description = excluded.description,
    price_cents = excluded.price_cents,
    compare_at_cents = excluded.compare_at_cents,
    image_url = excluded.image_url,
    badge = excluded.badge,
    active = excluded.active,
    featured = excluded.featured,
    metadata = excluded.metadata,
    sort_order = excluded.sort_order;

insert into public.product_perks (product_id, label, icon, sort_order)
values
  ('20000000-0000-4000-8000-000000000101', '50 Cash', 'Check', 1),
  ('20000000-0000-4000-8000-000000000101', '5k money inicial', 'Check', 2),
  ('20000000-0000-4000-8000-000000000101', '2 chunks por ativação', 'Check', 3),
  ('20000000-0000-4000-8000-000000000101', '3 homes', 'Check', 4),
  ('20000000-0000-4000-8000-000000000101', 'Tag Prata no jogo e Discord', 'Check', 5),
  ('20000000-0000-4000-8000-000000000102', '100 Cash', 'Check', 1),
  ('20000000-0000-4000-8000-000000000102', '15k money inicial', 'Check', 2),
  ('20000000-0000-4000-8000-000000000102', '5 chunks por ativação', 'Check', 3),
  ('20000000-0000-4000-8000-000000000102', '5 homes', 'Check', 4),
  ('20000000-0000-4000-8000-000000000102', 'Acesso ao /back', 'Check', 5),
  ('20000000-0000-4000-8000-000000000103', '300 Cash', 'Check', 1),
  ('20000000-0000-4000-8000-000000000103', '50k money inicial', 'Check', 2),
  ('20000000-0000-4000-8000-000000000103', '8 chunks por ativação', 'Check', 3),
  ('20000000-0000-4000-8000-000000000103', '10 homes', 'Check', 4),
  ('20000000-0000-4000-8000-000000000103', 'Acesso ao /repair x60', 'Check', 5),
  ('20000000-0000-4000-8000-000000000201', '100 Cash', 'Check', 1),
  ('20000000-0000-4000-8000-000000000201', 'Entrega registrada', 'Check', 2),
  ('20000000-0000-4000-8000-000000000201', 'Ideal para compras rápidas', 'Check', 3),
  ('20000000-0000-4000-8000-000000000202', '300 Cash', 'Check', 1),
  ('20000000-0000-4000-8000-000000000202', 'Bônus de 20 cash', 'Check', 2),
  ('20000000-0000-4000-8000-000000000202', 'Prioridade no registro da entrega', 'Check', 3),
  ('20000000-0000-4000-8000-000000000203', '700 Cash', 'Check', 1),
  ('20000000-0000-4000-8000-000000000203', 'Bônus de 80 cash', 'Check', 2),
  ('20000000-0000-4000-8000-000000000203', 'Boa escolha para eventos', 'Check', 3),
  ('20000000-0000-4000-8000-000000000301', '2 chunks', 'Check', 1),
  ('20000000-0000-4000-8000-000000000301', 'Registro manual pela staff', 'Check', 2),
  ('20000000-0000-4000-8000-000000000301', 'Proteção anti-griefing', 'Check', 3),
  ('20000000-0000-4000-8000-000000000302', '8 chunks', 'Check', 1),
  ('20000000-0000-4000-8000-000000000302', 'Suporte de posicionamento', 'Check', 2),
  ('20000000-0000-4000-8000-000000000302', 'Expansão segura de claims', 'Check', 3),
  ('20000000-0000-4000-8000-000000000401', 'Montaria permanente', 'Check', 1),
  ('20000000-0000-4000-8000-000000000401', 'Visual arcano', 'Check', 2),
  ('20000000-0000-4000-8000-000000000401', 'Entrega vinculada ao nick', 'Check', 3),
  ('20000000-0000-4000-8000-000000000402', 'Pet permanente', 'Check', 1),
  ('20000000-0000-4000-8000-000000000402', 'Animação especial', 'Check', 2),
  ('20000000-0000-4000-8000-000000000402', 'Tag de dono no registro', 'Check', 3),
  ('20000000-0000-4000-8000-000000000501', '30 dias de acesso', 'Check', 1),
  ('20000000-0000-4000-8000-000000000501', 'Uso em áreas permitidas', 'Check', 2),
  ('20000000-0000-4000-8000-000000000501', 'Registro vinculado ao nick', 'Check', 3),
  ('20000000-0000-4000-8000-000000000502', 'Missões sazonais', 'Check', 1),
  ('20000000-0000-4000-8000-000000000502', 'Cosméticos exclusivos', 'Check', 2),
  ('20000000-0000-4000-8000-000000000502', 'Recompensas por marco', 'Check', 3)
on conflict (product_id, label) do update
set icon = excluded.icon,
    sort_order = excluded.sort_order;
