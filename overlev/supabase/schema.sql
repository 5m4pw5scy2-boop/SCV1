-- Överlev: anonyma resultat och dagens fördelning.
-- Kör hela filen i Supabase: SQL Editor -> New query -> klistra in -> Run.
-- Filen går att köra flera gånger.

-- ------------------------------------------------------------------ Tabell
-- En rad per enhet och dag. Ingen inloggning: enhets_id är ett slumpat
-- UUID som spelet sparar i webbläsaren.
create table if not exists public.results (
  datum      date        not null,
  enhets_id  uuid        not null,
  overlevda  smallint    not null check (overlevda between 0 and 40),
  snittfel   real        check (snittfel is null or snittfel between 0 and 20),
  skapad     timestamptz not null default now(),
  primary key (datum, enhets_id)
);

comment on table public.results is 'Överlev: ett anonymt resultat per enhet och dag.';

-- ------------------------------------------------------------------ Rättigheter
-- Besökare (rollen anon) får bara lägga till rader. De kan inte läsa,
-- ändra eller ta bort något, och kan bara skriva de fyra kolumnerna.
alter table public.results enable row level security;

revoke all on table public.results from anon, authenticated;
grant insert (datum, enhets_id, overlevda, snittfel) on table public.results to anon, authenticated;

drop policy if exists "spara dagens resultat" on public.results;
create policy "spara dagens resultat"
  on public.results
  for insert
  to anon, authenticated
  with check (
    -- Bara för i går, i dag eller i morgon (svensk tid), så att ingen kan
    -- fylla på gamla eller framtida dagar.
    datum between (now() at time zone 'Europe/Stockholm')::date - 1
              and (now() at time zone 'Europe/Stockholm')::date + 1
  );

-- ------------------------------------------------------------------ Fördelning
-- Spelet hämtar bara summor: hur många spelare som klarade 0, 1, 2 … frågor
-- en viss dag. Funktionen körs med ägarens rättigheter (security definer),
-- så besökarna behöver aldrig läsrätt på tabellen.
create or replace function public.dagens_fordelning(p_datum date)
returns table (overlevda smallint, antal bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select r.overlevda, count(*)::bigint as antal
  from public.results as r
  where r.datum = p_datum
  group by r.overlevda
  order by r.overlevda;
$$;

revoke all on function public.dagens_fordelning(date) from public;
grant execute on function public.dagens_fordelning(date) to anon, authenticated;

-- ------------------------------------------------------------------ Översikt
-- Bra att ha i SQL Editor (syns inte för besökarna):
--   select datum, count(*) as spelare, round(avg(overlevda), 1) as snitt
--   from public.results group by datum order by datum desc;
