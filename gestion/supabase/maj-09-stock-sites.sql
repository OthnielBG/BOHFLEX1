-- ============================================================================
-- BOLOU and CO, mise à jour n°9 : le stock de la gestion pilote les sites
--
-- À exécuter UNE fois dans Supabase : SQL Editor > New query > coller > Run.
-- Sans danger, peut être relancé.
--
-- Ce que ça fait :
--  1. « Disponible » = stock - paires des commandes nouvelles ou confirmées
--     (pas encore sorties du stock). Une commande en attente réserve donc sa paire.
--  2. Les sites (bohflex.com, timotheestore.com) demandent ce qui est épuisé
--     (oui/non seulement, jamais les quantités) et grisent ces choix.
--  3. Une commande sur une variante épuisée est refusée.
--
-- Un produit n'est suivi qu'à partir de sa PREMIÈRE entrée de stock (ou inventaire)
-- dans la gestion. Avant ça, rien ne change : le site vend comme aujourd'hui.
-- ============================================================================

create or replace function public.variant_tracked(p_variant uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.stock_movements m join public.variants v on v.id = m.variant_id
                 join public.variants me on me.product_id = v.product_id
                 where me.id = p_variant and m.kind in ('entree','ajustement'))
$$;

create or replace function public.variant_available(p_variant uuid) returns integer
language sql stable security definer set search_path = public as $$
  select (v.stock - coalesce((select sum(oi.qty) from public.order_items oi join public.orders o on o.id = oi.order_id
                              where oi.variant_id = v.id and o.status in ('nouvelle','confirmee') and not o.stock_out), 0))::int
  from public.variants v where v.id = p_variant
$$;

-- Liste des choix épuisés d'un univers : [{"model": "...", "label": "41/42 Noir"}, ...]
create or replace function public.site_stock(p_univers text) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('model', pr.name, 'label', va.label)), '[]'::jsonb)
  from public.products pr join public.variants va on va.product_id = pr.id
  where pr.univers = case when p_univers = 'passion' then 'passion' else 'bienetre' end
    and pr.active and va.active
    and public.variant_tracked(va.id) and public.variant_available(va.id) <= 0
$$;

revoke execute on function public.variant_tracked(uuid), public.variant_available(uuid) from public, anon, authenticated;
revoke execute on function public.site_stock(text) from public;
grant execute on function public.site_stock(text) to anon, authenticated;

-- Commandes de bohflex.com (refus d'une paire épuisée)
create or replace function public.site_order(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  u text := case when p->>'univers' = 'passion' then 'passion' else 'bienetre' end;
  ph text := public.norm_phone(p->>'phone');
  cid uuid; oid uuid; off public.offers; prod uuid; v uuid; s text; lbl text;
  cols text[] := string_to_array(coalesce(p->>'color',''), ','); i int := 0;
  rf text := left(coalesce(nullif(p->>'ref',''), public.make_ref(u)), 40);
  cogs integer;
begin
  if length(ph) < 8 then raise exception 'Numéro invalide'; end if;
  if exists (select 1 from public.orders where ref = rf) then return jsonb_build_object('ok', true, 'duplicate', true); end if;
  -- anti-abus : 5 commandes max par numéro et par heure
  if (select count(*) from public.orders where phone = ph and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Trop de commandes';
  end if;

  cid := public.upsert_contact(u, left(p->>'name',120), ph, left(p->>'city',120), 'site');

  select * into off from public.offers where univers = u and active and qty = coalesce((p->>'pairs')::int, 0)
    order by price limit 1;
  select id into prod from public.products where univers = u and active order by created_at limit 1;

  insert into public.orders (ref, univers, contact_id, customer_name, phone, city, address, source, offer_id,
                             total_amount, notes, utm, status)
  values (rf, u, cid, left(coalesce(p->>'name',''),120), ph, left(coalesce(p->>'city',''),120),
          left(coalesce(p->>'address',''),300), 'site', off.id,
          coalesce(off.price, greatest(coalesce((p->>'price')::int,0),0)),
          left(trim(both ' ' from coalesce(p->>'notes','') ||
               case when coalesce(p->>'color','') <> '' then ' · Coloris : ' || (p->>'color') else '' end), 500),
          left(coalesce(p->>'utm',''),300), 'nouvelle')
  returning id into oid;

  -- une ligne par paire : variante « pointure coloris » (ex. 43/44 Noir), sinon la pointure seule
  foreach s in array string_to_array(coalesce(p->>'sizes',''), ',') loop
    lbl := trim(s);
    if lbl = '' then continue; end if;
    i := i + 1;
    v := null;
    if coalesce(array_length(cols, 1), 0) >= i and trim(cols[i]) <> '' then
      select va.id into v from public.variants va join public.products pr on pr.id = va.product_id
        where pr.univers = u and lower(va.label) = lower(trim(cols[i])) and va.active order by pr.created_at limit 1;
    end if;
    if v is null then
      select va.id into v from public.variants va join public.products pr on pr.id = va.product_id
        where pr.univers = u and (va.label = lbl or va.label like lbl || ' %') and va.active
        order by pr.created_at, va.sort limit 1;
    end if;
    if v is not null then
      -- stock suivi : on refuse une paire épuisée (les paires déjà ajoutées à cette commande comptent)
      if public.variant_tracked(v) and public.variant_available(v) < 1 then
        raise exception 'Rupture : %', (select label from public.variants where id = v);
      end if;
      insert into public.order_items (order_id, variant_id, qty, unit_price)
      values (oid, v, 1, coalesce(off.price, 0) / greatest(coalesce(off.qty, 1), 1));
    end if;
  end loop;

  select coalesce(sum(it.qty * coalesce(pc.cost_price,0)),0) into cogs
  from public.order_items it join public.variants va on va.id = it.variant_id
  left join public.product_costs pc on pc.product_id = va.product_id where it.order_id = oid;
  insert into public.order_costs (order_id, cogs) values (oid, cogs);

  insert into public.order_events (order_id, status, note) values (oid, 'nouvelle', 'Commande reçue du site');
  perform public.touch_contact_from_order(oid);
  return jsonb_build_object('ok', true, 'ref', rf);
end $$;

revoke all on function public.site_order(jsonb) from public;
grant execute on function public.site_order(jsonb) to anon, authenticated;

-- Commandes de timotheestore.com (refus d'un modèle épuisé)
create or replace function public.shop_order(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  ph text := public.norm_phone(p->>'phone');
  rf text := left(coalesce(nullif(p->>'ref',''), public.make_ref('passion')), 40);
  it jsonb; pid uuid; price int; bp int; v uuid; q int;
  vids uuid[] := '{}'; qs int[] := '{}'; prices int[] := '{}';
  total int := 0; descr text := ''; k int; need int;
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
    -- stock suivi : on refuse un modèle épuisé (en comptant ce qui est déjà dans le panier)
    if v is not null and public.variant_tracked(v) then
      need := q;
      for k in 1 .. coalesce(array_length(vids, 1), 0) loop
        if vids[k] = v then need := need + qs[k]; end if;
      end loop;
      if public.variant_available(v) < need then
        raise exception 'Rupture : %', left(coalesce(it->>'model',''), 80);
      end if;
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
