SELECT mes::DATE AS mes, local AS local_id, posicao::INTEGER AS posicao, trim(modelo) AS modelo, emplacamentos::INTEGER AS emplacamentos
FROM {{ source('bronze', 'top20') }}
WHERE mes::DATE <= DATE '{{ var("last_month") }}'
