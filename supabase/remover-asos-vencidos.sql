-- Remove os ASOs VENCIDOS dos colaboradores ATIVOS (quem não precisa mais de ASO).
-- As datas são zeradas e o registro antigo fica guardado no histórico do ASO ("Versões anteriores").
-- Não mexe em ASO em dia nem em contratos. Rode no Supabase → SQL Editor.
-- O resultado lista quem teve o ASO removido.

with alvo as (
  select d.id, d.data->>'colaboradorId' as colab, d.data->'aso'->>'venc' as venc
    from public.entities d
   where d.entity = 'rhDocs'
     and coalesce(d.data->'aso'->>'venc', '') ~ '^\d{4}-\d{2}-\d{2}$'
     and (d.data->'aso'->>'venc')::date < current_date
     and exists (select 1 from public.entities t
                  where t.entity = 'team' and t.id = d.data->>'colaboradorId'
                    and coalesce(t.data->>'situacao', '') <> 'desligado')
),
feito as (
  update public.entities e
     set data = jsonb_set(e.data, '{aso}', jsonb_build_object(
                 'hist', coalesce(e.data->'aso'->'hist', '[]'::jsonb)
                         || jsonb_build_array(((e.data->'aso') - 'hist') || jsonb_build_object('removido', now())),
                 'em', now())),
         updated_at = now()
    from alvo
   where e.entity = 'rhDocs' and e.id = alvo.id
  returning alvo.colab, alvo.venc
)
select (select t.data->>'name' from public.entities t where t.entity = 'team' and t.id = feito.colab) as colaborador,
       feito.venc as aso_vencia_em
  from feito;
