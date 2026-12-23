-- One row per expected query (place x month, since the month declared for the place), so a list that is missing shows up
-- instead of vanishing.
WITH meses AS (
    SELECT unnest(generate_series(
        (SELECT min(desde) FROM {{ ref('stg_locais') }}), (SELECT max(mes) FROM {{ ref('stg_coletas') }}), INTERVAL 1 MONTH))::DATE AS mes
),
listas AS (
    SELECT mes, local_id, count(*) AS modelos, min(emplacamentos) AS ultimo_valor, sum(emplacamentos) AS soma_lista
    FROM {{ ref('stg_top20') }}
    GROUP BY ALL
)
SELECT
    m.mes,
    l.local_id,
    coalesce(t.modelos, 0)::INTEGER AS modelos,
    CASE
        WHEN c.modelos = 0 THEN 'vazia'
        WHEN t.modelos IS NULL THEN 'nao_coletada'
        WHEN t.modelos < 20 THEN 'curta'
        ELSE 'completa'
    END AS situacao,
    t.ultimo_valor::INTEGER AS ultimo_valor,
    t.soma_lista::INTEGER AS soma_lista
FROM meses m
JOIN {{ ref('stg_locais') }} l ON m.mes >= l.desde
LEFT JOIN {{ ref('stg_coletas') }} c ON c.mes = m.mes AND c.local_id = l.local_id
LEFT JOIN listas t ON t.mes = m.mes AND t.local_id = l.local_id
