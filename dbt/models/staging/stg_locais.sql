SELECT
    local AS local_id,
    nivel,
    uf,
    nome,
    regiao,
    capital::BOOLEAN AS capital,
    populacao_2022::INTEGER AS populacao_2022,
    (desde || '-01')::DATE AS desde,
    longitude::DOUBLE AS longitude,
    latitude::DOUBLE AS latitude
FROM {{ source('referencia', 'locais') }}
