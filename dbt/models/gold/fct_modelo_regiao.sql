SELECT
    mes,
    regiao,
    modelo,
    row_number() OVER (PARTITION BY mes, regiao ORDER BY minimo DESC, maximo DESC, modelo)::INTEGER AS posicao,
    minimo,
    maximo,
    minimo = maximo AS exato,
    estados_sem_dado
FROM {{ ref('regiao_modelo') }}
WHERE minimo > 0
