-- One row per expected query (place x month), so a list that is missing shows up instead of vanishing.
WITH meses AS (
    SELECT unnest(generate_series(DATE '{{ var("first_month") }}', DATE '{{ var("last_month") }}', INTERVAL 1 MONTH))::DATE AS mes
),
listas AS (
    SELECT mes, local_id, count(*) AS modelos, min(emplacamentos) AS ultimo_valor, sum(emplacamentos) AS soma_lista
    FROM {{ ref('stg_top20') }}
    GROUP BY ALL
)
SELECT
    m.mes,
    l.local AS local_id,
    coalesce(t.modelos, 0)::INTEGER AS modelos,
    CASE
        WHEN t.modelos IS NULL THEN 'nao_coletada'
        WHEN t.modelos < 20 THEN 'curta'
        ELSE 'completa'
    END AS situacao,
    t.ultimo_valor::INTEGER AS ultimo_valor,
    t.soma_lista::INTEGER AS soma_lista
FROM meses m
CROSS JOIN {{ source('bronze', 'locais') }} l
LEFT JOIN listas t ON t.mes = m.mes AND t.local_id = l.local
