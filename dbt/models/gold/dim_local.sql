SELECT local AS local_id, nivel, uf, nome, regiao, capital::BOOLEAN AS capital, populacao_2022::INTEGER AS populacao_2022
FROM {{ source('bronze', 'locais') }}
