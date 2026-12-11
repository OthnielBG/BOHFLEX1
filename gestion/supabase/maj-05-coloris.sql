-- ============================================================================
-- BOLOU and CO, mise à jour n°5 : stock des semelles par pointure ET coloris
--
-- À exécuter UNE fois dans Supabase : SQL Editor > New query > coller > Run.
-- Sans danger, peut être relancé.
--
-- Ce que ça fait :
--  1. Crée les variantes « 35/36 Orange », « 35/36 Noir », « 35/36 Gris », etc.
--     pour chaque pointure de la semelle BOHFLEX (stock à 0, photo du coloris).
--  2. Archive les anciennes variantes « pointure seule » qui ont un stock à 0
--     (elles restent dans l'historique des commandes passées).
--  3. Met à jour la réception des commandes du site : chaque paire est rattachée
--     à sa pointure et à son coloris.
-- ============================================================================

do $$
declare pid uuid; r record; c text; ci int;
begin
  select id into pid from public.products where univers = 'bienetre' order by created_at limit 1;
  if pid is null then return; end if;
  for r in select * from public.variants where product_id = pid and label ~ '^[0-9]{2}/[0-9]{2}$' loop
    ci := 0;
    foreach c in array array['Orange', 'Noir', 'Gris'] loop
      ci := ci + 1;
      insert into public.variants (product_id, label, alert_threshold, sort, active, image_url)
      values (pid, r.label || ' ' || c, r.alert_threshold, r.sort * 10 + ci, true,
              '/gestion/produits/semelle-' || lower(c) || '.webp')
      on conflict (product_id, label) do nothing;
    end loop;
    if r.stock = 0 then update public.variants set active = false where id = r.id; end if;
  end loop;
end $$;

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

grant execute on function public.site_order(jsonb) to anon, authenticated;
