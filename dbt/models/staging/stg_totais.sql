SELECT mes::DATE AS mes, local AS local_id, total::INTEGER AS total
FROM {{ source('bronze', 'totais') }}
