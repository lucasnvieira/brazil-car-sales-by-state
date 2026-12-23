-- Positions go 1, 2, 3... and a lower position never has more registrations.
SELECT * FROM (
    SELECT *, row_number() OVER w AS esperada, lag(emplacamentos) OVER w AS anterior
    FROM {{ ref('ranking') }} WINDOW w AS (PARTITION BY mes, local_id ORDER BY posicao)
) WHERE posicao <> esperada OR emplacamentos > anterior
