SELECT mes, local_id, modelo FROM {{ ref('fct_modelo_mes') }} GROUP BY ALL HAVING count(*) > 1
