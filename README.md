# FISI App · Rectificaciones

Aplicación responsive para gestionar y consultar solicitudes de rectificación de matrícula de FISI–UNMSM. Resuelve el problema de negocio de la falta de visibilidad del trámite, que lleva a alumnos a consultar repetidamente a Escuela y Matrícula. La app reúne estados, decisiones con motivo, auditoría, importación de archivos y un resumen público agregado.

## Arquitectura

Se adopta un **monolito modular por capas** en Next.js 14. Para un piloto de un proceso y un equipo pequeño, ofrece una unidad de despliegue sencilla y mantiene responsabilidades separadas; microservicios agregarían operación sin una necesidad actual.

```text
Interfaz y rutas Next.js (app/, components/)
            │ API REST y sesión firmada
Casos de uso y reglas (app/api/, lib/)
            │
PostgreSQL ─ auditoría ─ cola de correo (Docker)
```

- `app/`: páginas y endpoints REST para sesión, usuarios, trámites, importación, exportación y resumen público.
- `components/`: shell, navegación, tema, iconografía y elementos de estado compartidos.
- `lib/auth.js`, `lib/current-user.js`: cookie de sesión HTTP only, firma HMAC y obtención del usuario autenticado.
- `lib/db.js`: esquema PostgreSQL y operaciones transaccionales, reglas de persistencia y semilla demo.
- `lib/store.js`: estado de presentación en Zustand. Solo persiste el tema; usuarios y trámites se vuelven a cargar desde el servidor.
- `lib/csv.js`: parser CSV compatible con campos entrecomillados.
- `scripts/worker.cjs`: worker de correo con reintentos exponenciales y bandeja de salida persistida.

Los trámites se guardan en PostgreSQL. Los eventos de auditoría son append-only desde la aplicación y cada transición se valida en servidor bajo transacción. La importación admite `.csv`, `.xls` y `.xlsx`, hasta 2.000 filas y 5 MB; valida identificador, código de alumno y curso antes de insertar. Para importar, el código debe corresponder a un usuario registrado.

## Arranque con Docker

Requiere Docker Engine y Docker Compose.

```bash
cp .env.example .env
# En despliegue, cambia POSTGRES_PASSWORD y SESSION_SECRET por valores aleatorios únicos.
docker compose --profile dev up --build
```

Abre [http://localhost:3000](http://localhost:3000). PostgreSQL queda disponible únicamente dentro de la red de Compose y sus datos persisten en el volumen `postgres_data`. El esquema se crea y los datos de muestra se cargan la primera vez que la aplicación conecta a la base.

Para producción local:

```bash
docker compose --profile prod up --build -d
docker compose --profile prod logs -f
docker compose --profile prod down
```

Para borrar también la base de datos (acción destructiva): `docker compose down -v`.

## Credenciales de demostración

La clave de las cuentas precargadas es `fisi2026`:

| Rol | Correo |
| --- | --- |
| Alumno | `ana.ramos@unmsm.edu.pe` |
| Escuela | `escuela@unmsm.edu.pe` |
| Matrícula | `matricula@unmsm.edu.pe` |
| Facultad | `facultad@unmsm.edu.pe` |

Las claves de semilla son convertidas a bcrypt al inicializar PostgreSQL. Las nuevas cuentas requieren clave de 10 caracteres como mínimo. La clave de demo es pública y debe retirarse o cambiarse antes de exponer el servicio.

## Correo y avisos

Los cambios de estado escriben una notificación en `notification_outbox`. El servicio `worker` la envía por SMTP y reintenta fallas hasta ocho veces. Sin credenciales SMTP, el worker queda en espera y conserva las notificaciones pendientes.

Configura `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` y `SMTP_FROM` en `.env` y reinicia los servicios. WhatsApp no está integrado porque requiere cuenta de Meta, plantillas aprobadas y secretos de proveedor; el consentimiento se conserva, pero no se envían mensajes por ese canal.

## API

- `POST /api/login`, `POST /api/register`, `POST /api/logout`, `GET /api/session`
- `GET /api/tramites`, `POST /api/tramites`, `PATCH /api/tramites`
- `POST /api/tramites/import` (multipart con `file`, o JSON con `rows`)
- `GET /api/tramites/export` (CSV de solicitudes aprobadas)
- `GET /api/publico` y página `/publico` (solo agregados)

Los endpoints de trámite requieren sesión; las operaciones de bandeja, decisiones, importación y exportación comprueban rol en el servidor. La contraseña nunca se devuelve al cliente. Los datos de sesión no se guardan en localStorage.

## Desarrollo sin Docker

Requiere Node.js 20 y PostgreSQL 16 accesible. Define `DATABASE_URL` y `SESSION_SECRET` (mínimo 32 caracteres), instala y arranca:

```bash
npm ci
npm run dev
```

El worker se ejecuta por separado con `npm run worker`. Para verificar la compilación de producción: `npm run build`.

## Alcance que requiere coordinación externa

La app procesa Excel y guarda auditoría y correo en la infraestructura local del piloto. La integración con MAT/SUM continúa siendo por archivos; WhatsApp Cloud, inicio de sesión institucional, HTTPS público, copias de seguridad administradas, monitoreo institucional y revisión legal del consentimiento necesitan credenciales o decisiones de la Facultad/TI y no se pueden activar solo con código.
# FisiRecti
