# Modelo de datos 002

## Tablas de Better Auth

`user`, `session`, `account`, `verification`: las genera la librería y se versionan como migración.

## `profile` (1 a 1 con `user`)

| Campo                  | Tipo            | Regla                  |
| ---------------------- | --------------- | ---------------------- |
| user_id                | texto, PK, FK   | se borra con la cuenta |
| first_name, last_name  | texto           | 1 a 60 caracteres      |
| postal_code, city      | texto           | España                 |
| phone                  | texto, opcional | formato E.164          |
| photo_key              | texto, opcional | clave en S3            |
| sitter_enabled         | booleano        | por defecto falso      |
| created_at, updated_at | fecha con zona  |                        |

## `consent` (solo inserción)

`user_id`, `document` (`terms`, `privacy`, `adult`), `version`, `accepted_at`.

## Vista pública

`first_name`, inicial de `last_name`, `city`, foto. Se construye campo a campo; nunca se devuelve la fila.

## Borrado

Elimina cuenta, sesiones, perfil y foto. Los registros de consentimiento se conservan sin datos
identificativos solo si el asesor legal lo exige; mientras tanto, se borran.
