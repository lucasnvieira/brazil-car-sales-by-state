-- Cars from January up to `ate_mes`. The regional page only shows this year and the last one, both up to the latest month.
SELECT mes::DATE AS ate_mes, local AS local_id, total::INTEGER AS total
FROM {{ source('bronze', 'acumulados') }}
{% if var('last_month', none) %}WHERE mes::DATE <= DATE '{{ var("last_month") }}'{% endif %}
