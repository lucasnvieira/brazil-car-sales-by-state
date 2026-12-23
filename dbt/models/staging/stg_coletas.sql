-- One row per question the site answered. `modelos` is the size of the list as it was read (0 = nobody registered a car there).
SELECT mes::DATE AS mes, local AS local_id, modelos::INTEGER AS modelos, nullif(coletado_em, '')::TIMESTAMPTZ AS coletado_em
FROM {{ source('bronze', 'coletas') }}
{% if var('last_month', none) %}WHERE mes::DATE <= DATE '{{ var("last_month") }}'{% endif %}
