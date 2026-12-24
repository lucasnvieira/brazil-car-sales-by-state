-- One row per month, place and model that was ever in that place's list.
-- Outside the top 20 the value is unknown, not zero: emplacamentos is empty and teto holds the most it could be.
WITH pares AS (
    SELECT DISTINCT local_id, modelo FROM {{ ref('ranking') }}
)
SELECT
    c.mes,
    p.local_id,
    p.modelo,
    CASE
        WHEN r.modelo IS NOT NULL THEN 'no_top20'
        WHEN c.situacao = 'completa' THEN 'fora_do_top20'
        WHEN c.situacao IN ('curta', 'vazia') THEN 'nao_listado'
        ELSE 'nao_coletado'
    END AS situacao,
    r.posicao,
    r.emplacamentos,
    CASE WHEN r.modelo IS NULL AND c.situacao = 'completa' THEN c.ultimo_valor END AS teto
FROM pares p
JOIN {{ ref('consultas') }} c USING (local_id)
LEFT JOIN {{ ref('ranking') }} r ON r.mes = c.mes AND r.local_id = p.local_id AND r.modelo = p.modelo
