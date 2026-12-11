# Spec 002: Identidad y perfiles

**Rama**: `002-identity` · **Fecha**: 2026-12-11 · **Estado**: aprobada (2026-12-11)

**Objetivo**: que una persona entre en Cuidacola en menos de un minuto y tenga un perfil en el que otros puedan confiar.

## Historias de usuario

### 1. Crear cuenta e iniciar sesión (P1)

1. **Dado** un visitante, **cuando** se registra con email, **entonces** recibe un correo de verificación y, al confirmarlo, entra.
2. **Dado** un visitante, **cuando** elige Google o Apple, **entonces** entra sin crear contraseña.
3. **Dada** una persona con sesión, **cuando** cierra y vuelve a abrir la app, **entonces** sigue dentro.
4. **Dada** una contraseña olvidada, **cuando** pide recuperarla, **entonces** recibe un enlace de un solo uso.

### 2. Completar el perfil (P1)

1. **Dada** una cuenta nueva, **cuando** entra por primera vez, **entonces** se le pide solo nombre y zona; la foto es opcional.
2. **Dado** un perfil, **cuando** lo ve otra persona, **entonces** ve nombre, inicial del apellido, foto y zona; nunca email, teléfono ni dirección.

### 3. Dueña y cuidadora en la misma cuenta (P2)

1. **Dada** una cuenta, **cuando** elige «Quiero cuidar», **entonces** activa ese modo sin registrarse de nuevo. El perfil de cuidador se completa en la spec 004.
2. **Dada** una persona en la portada, en el alta del perfil o en su cuenta, **cuando** mira la pantalla, **entonces** la opción de hacerse cuidador se ve como un bloque propio, con los servicios que puede ofrecer.

### 4. Controlar mis datos (P1)

1. **Dada** una persona con sesión, **cuando** borra su cuenta y confirma, **entonces** sus datos personales se eliminan y se cierran sus sesiones.
2. **Dada** una persona con sesión, **cuando** pide sus datos, **entonces** puede descargarlos.

## Casos límite

- Email ya registrado: la respuesta no revela si la cuenta existe.
- Mismo email con Google y con contraseña: una sola cuenta, vinculada solo si el email está verificado.
- Apple con email oculto: la cuenta funciona igual.
- Enlace caducado o ya usado: se ofrece pedir otro.
- Muchos intentos fallidos: se frenan temporalmente.
- Sin conexión: mensaje claro y opción de reintentar.

## Requisitos

- **FR-001**: registro con email y contraseña (mínimo 8 caracteres, rechazando las filtradas conocidas), Google y Apple.
- **FR-002**: no se puede reservar ni ofrecer cuidados sin email verificado.
- **FR-003**: la persona confirma ser mayor de 18 años y acepta términos y privacidad; se guarda fecha y versión.
- **FR-004**: perfil con nombre, apellidos, zona (municipio o código postal), foto opcional y teléfono opcional.
- **FR-005**: borrado de cuenta y descarga de datos desde la app.
- **FR-006**: textos en archivos de traducción; español como primer idioma.
- **FR-007**: la API queda descrita en OpenAPI y el cliente se genera de ella.
- **FR-008**: todas las pantallas tienen estados de carga, error y éxito y cumplen WCAG 2.2 AA.

## Entidades

- **Cuenta**: email, estado de verificación, métodos de acceso, consentimientos.
- **Perfil**: datos visibles, zona, modo cuidador activado o no.
- **Sesión**: dispositivo y caducidad.

## Criterios de éxito

- **SC-001**: registro con Google o Apple en menos de 30 segundos; con email, menos de 2 minutos.
- **SC-002**: funciona igual en web, Android e iOS.
- **SC-003**: ningún dato privado aparece en la vista pública de un perfil (comprobado con tests).

## Fuera de alcance

Mascotas, servicios y precios, verificación de DNI, verificación por SMS.

## Supuestos y dependencias

- En local los correos van a Mailpit. En producción hará falta un proveedor de envío.
- Google necesita credenciales de Google Cloud; Apple, una cuenta de Apple Developer (de pago). Mientras no existan, se desarrolla con email.
- La subida de foto introduce el almacenamiento S3, previsto en la 003: se adelanta a esta spec.
