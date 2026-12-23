SELECT mes::DATE AS mes, regiao, (participacao::DECIMAL(5, 2) / 100)::DECIMAL(6, 4) AS fatia_autos
FROM {{ source('bronze', 'regioes') }}
{% if var('last_month', none) %}WHERE mes::DATE <= DATE '{{ var("last_month") }}'{% endif %}
