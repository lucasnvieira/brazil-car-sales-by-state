SELECT local_id, nivel, uf, nome, regiao, capital, populacao_2022, desde, longitude, latitude
FROM {{ ref('stg_locais') }}
