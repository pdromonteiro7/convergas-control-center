-- Limpeza dos testes da Satisfação do cliente (Pós-vendas)
-- Apaga: o cliente "Cliente Teste" e todas as avaliações de satisfação ligadas a ele.
-- Não mexe no cliente VW nem em nenhum outro.
-- Rode no Supabase → SQL Editor. O resultado mostra o que foi apagado.

with cli as (
  select id from public.entities
   where entity = 'pvClientes'
     and (coalesce(data->>'nome', '') ilike 'cliente teste%' or coalesce(data->>'fantasia', '') ilike 'cliente teste%')
),
av as (
  delete from public.entities
   where entity = 'pvAvaliacoes'
     and (data->>'clienteId' in (select id from cli) or coalesce(data->>'clienteNome', '') ilike 'cliente teste%')
  returning 'avaliação' as tipo, id, data->>'clienteNome' as nome, data->>'criadoEm' as criado
),
cl as (
  delete from public.entities
   where entity = 'pvClientes' and id in (select id from cli)
  returning 'cliente' as tipo, id, coalesce(data->>'fantasia', data->>'nome') as nome, null as criado
)
select * from av
union all
select * from cl;
