-- Only cities can have fewer than 20 models.
SELECT c.* FROM {{ ref('consultas') }} c JOIN {{ ref('dim_local') }} l USING (local_id)
WHERE l.nivel <> 'cidade' AND c.situacao <> 'completa'
