SELECT modelo, any_value(montadora) AS montadora, any_value(chinesa)::BOOLEAN AS chinesa
FROM {{ ref('ranking') }}
GROUP BY modelo
