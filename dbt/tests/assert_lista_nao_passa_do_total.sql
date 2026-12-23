SELECT * FROM {{ ref('fct_local_mes') }} WHERE soma_lista > total_oficial
