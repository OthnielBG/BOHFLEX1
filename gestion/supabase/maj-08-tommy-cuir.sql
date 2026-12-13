-- ============================================================================
-- BOLOU and CO, mise à jour n°8 : sacoche Tommy Hilfiger Cuir sur TIMOTHÉE STORE
--
-- À exécuter UNE fois dans Supabase : SQL Editor > New query > coller > Run.
-- Sans danger, peut être relancé.
--
-- Crée le produit « Sacoche Tommy Hilfiger Cuir » (15 000 FCFA, coloris Noir,
-- stock 0). Le stock et le prix d'achat se remplissent ensuite dans la gestion.
-- Le nom doit rester identique à celui du site (tools/build_timothee.py).
-- ============================================================================

do $$
declare pid uuid;
begin
  select id into pid from public.products where univers = 'passion' and lower(name) = lower('Sacoche Tommy Hilfiger Cuir') limit 1;
  if pid is null then
    insert into public.products (univers, name, sale_price, active)
    values ('passion', 'Sacoche Tommy Hilfiger Cuir', 15000, true) returning id into pid;
  end if;
  insert into public.variants (product_id, label, stock, sort) values (pid, 'Noir', 0, 0) on conflict (product_id, label) do nothing;
end $$;
