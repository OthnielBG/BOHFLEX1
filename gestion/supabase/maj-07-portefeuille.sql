-- ============================================================================
-- BOLOU and CO, mise à jour n°7 : portefeuille Lacoste sur TIMOTHÉE STORE
--
-- À exécuter UNE fois dans Supabase : SQL Editor > New query > coller > Run.
-- Sans danger, peut être relancé.
--
-- 1. Ajoute un « prix avec une sacoche » (bundle_price) aux produits.
-- 2. Crée le produit « Portefeuille Lacoste » (8 000 FCFA seul, 5 000 FCFA
--    avec une sacoche, coût 3 000 FCFA, coloris Noir, stock 0 à remplir).
-- 3. La commande du site applique le prix avec sacoche quand le panier
--    contient aussi un autre modèle. Le prix reste décidé ici, jamais par le site.
-- ============================================================================

alter table public.products add column if not exists bundle_price integer
  check (bundle_price is null or bundle_price >= 0);

do $$
declare pid uuid;
begin
  select id into pid from public.products where univers = 'passion' and lower(name) = lower('Portefeuille Lacoste') limit 1;
  if pid is null then
    insert into public.products (univers, name, sale_price, bundle_price, active)
    values ('passion', 'Portefeuille Lacoste', 8000, 5000, true) returning id into pid;
  else
    update public.products set bundle_price = coalesce(bundle_price, 5000) where id = pid;
  end if;
  insert into public.product_costs (product_id, cost_price) values (pid, 3000) on conflict (product_id) do nothing;
  insert into public.variants (product_id, label, stock, sort) values (pid, 'Noir', 0, 0) on conflict (product_id, label) do nothing;
end $$;

create or replace function public.shop_order(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  ph text := public.norm_phone(p->>'phone');
  rf text := left(coalesce(nullif(p->>'ref',''), public.make_ref('passion')), 40);
  it jsonb; pid uuid; price int; bp int; v uuid; q int;
  vids uuid[] := '{}'; qs int[] := '{}'; prices int[] := '{}';
  total int := 0; descr text := ''; k int;
  cid uuid; oid uuid; cogs int;
begin
  if length(ph) < 8 then raise exception 'Numéro invalide'; end if;
  if exists (select 1 from public.orders where ref = rf) then return jsonb_build_object('ok', true, 'duplicate', true); end if;
  -- anti-abus : 5 commandes max par numéro et par heure
  if (select count(*) from public.orders where phone = ph and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Trop de commandes';
  end if;
  if jsonb_typeof(p->'items') is distinct from 'array' or jsonb_array_length(p->'items') = 0
     or jsonb_array_length(p->'items') > 10 then
    raise exception 'Panier invalide';
  end if;

  -- 1. Lecture du panier (prix pris dans l'application)
  for it in select * from jsonb_array_elements(p->'items') loop
    q := least(greatest(coalesce(nullif(it->>'qty','')::int, 1), 1), 5);
    pid := null; price := null; bp := null; v := null;
    select id, sale_price, bundle_price into pid, price, bp from public.products
      where univers = 'passion' and active and lower(name) = lower(left(coalesce(it->>'model',''), 120))
      order by created_at limit 1;
    if pid is not null then
      -- prix avec une sacoche : le panier contient un autre modèle
      if bp is not null and exists (select 1 from jsonb_array_elements(p->'items') x
                                    where lower(coalesce(x->>'model','')) <> lower(coalesce(it->>'model',''))) then
        price := bp;
      end if;
      select id into v from public.variants
        where product_id = pid and active and lower(label) = lower(left(coalesce(it->>'color',''), 40)) limit 1;
      if v is null then
        select id into v from public.variants where product_id = pid and active order by sort limit 1;
      end if;
    else
      price := least(greatest(coalesce(nullif(it->>'price','')::int, 0), 0), 200000);
    end if;
    total := total + price * q;
    if v is not null then vids := vids || v; qs := qs || q; prices := prices || price; end if;
    descr := descr || case when descr = '' then '' else ', ' end || q || ' x ' ||
             left(coalesce(it->>'model',''), 80) ||
             coalesce(' ' || nullif(left(coalesce(it->>'color',''), 40), ''), '') ||
             case when pid is null then ' (modèle à vérifier)' else '' end;
  end loop;

  -- 2. Commande
  cid := public.upsert_contact('passion', left(p->>'name',120), ph, left(p->>'city',120), 'site');
  insert into public.orders (ref, univers, contact_id, customer_name, phone, city, address, source,
                             total_amount, notes, utm, status)
  values (rf, 'passion', cid, left(coalesce(p->>'name',''),120), ph, left(coalesce(p->>'city',''),120),
          left(coalesce(p->>'address',''),300), 'site', total,
          left(trim(both ' ' from 'Articles : ' || descr ||
               case when coalesce(p->>'notes','') <> '' then E'\n' || left(p->>'notes', 300) else '' end), 500),
          left(coalesce(p->>'utm',''),300), 'nouvelle')
  returning id into oid;

  for k in 1 .. coalesce(array_length(vids, 1), 0) loop
    insert into public.order_items (order_id, variant_id, qty, unit_price) values (oid, vids[k], qs[k], prices[k]);
  end loop;

  select coalesce(sum(oi.qty * coalesce(pc.cost_price,0)),0) into cogs
  from public.order_items oi join public.variants va on va.id = oi.variant_id
  left join public.product_costs pc on pc.product_id = va.product_id where oi.order_id = oid;
  insert into public.order_costs (order_id, cogs) values (oid, cogs);

  insert into public.order_events (order_id, status, note) values (oid, 'nouvelle', 'Commande reçue du site TIMOTHÉE STORE');
  perform public.touch_contact_from_order(oid);
  return jsonb_build_object('ok', true, 'ref', rf, 'total', total);
end $$;

revoke all on function public.shop_order(jsonb) from public;
grant execute on function public.shop_order(jsonb) to anon, authenticated;
