# FISI App · Rectificaciones

Aplicación responsive para gestionar y consultar solicitudes de rectificación de matrícula de FISI–UNMSM. Resuelve el problema de negocio de la falta de visibilidad del trámite, que lleva a alumnos a consultar repetidamente a Escuela y Matrícula. La app reúne estados, decisiones con motivo, auditoría, importación de archivos y un resumen público agregado.

## Balotario · Examen final

### Tema 1: Concepción del proyecto y problema real de la FISI

**Problema modelado.** El alumno no cuenta con una fuente única para conocer el avance de una rectificación de matrícula. La consulta manual de varias oficinas produce incertidumbre y consultas repetidas; Escuela y Matrícula deben reconstruir el estado con archivos y comunicaciones separadas. FISI App centraliza expediente, estado, motivo de decisión, historial y aviso.

**Actores considerados en los requisitos:** alumno; Escuela/Mesa de partes; Unidad de Matrícula; Facultad/Decanato; y TI como soporte por confirmar. El repositorio y el documento de requisitos no contienen actas, fechas ni nombres que acrediten entrevistas. Por eso, estos se describen como actores y partes interesadas del modelo, no como personas con quienes se haya confirmado una conversación. Si se realizaron entrevistas, la exposición debe agregar quién participó, su cargo, fecha y evidencia.

**Necesidades traducidas a diseño:** el alumno consulta el estado y el historial; Escuela decide con motivo; Matrícula registra la ejecución desde un archivo; la validación previa identifica errores de CSV/XLSX; Facultad consulta solo datos agregados; las notificaciones se envían fuera de la petición web; y las decisiones quedan auditadas.

**Decisiones de diseño:** se mantiene MAT/SUM como sistemas externos y el intercambio como archivo, pues no hay credenciales ni contrato de integración institucional; se simula la respuesta MAT en CSV para validar el flujo. El padrón se importa por código y nombre; el CSV entregado no contiene correos, así que no se inventan cuentas ni contraseñas. No hay trazabilidad que atribuya estos cambios a una entrevista concreta; la limitación de integración y la estructura del archivo sí explican las decisiones implementadas.

### Tema 2: Estilo arquitectónico

**Estilo defendible: Clean Architecture pragmática dentro de un monolito modular.** Las dependencias se agrupan por responsabilidad, no por servicio desplegable:

```text
Adaptadores de entrada: páginas Next.js y route handlers HTTP
                 ↓
Reglas y casos de uso: permisos, transiciones, importación y simulación
                 ↓
Adaptadores externos: PostgreSQL, archivos, SMTP y workers
```

La regla de dependencias de Clean Architecture es que las reglas de negocio no conozcan Next.js, PostgreSQL ni el proveedor de correo. En el código actual esta regla está aplicada parcialmente: las rutas aún importan directamente funciones de `lib/db.js`, y parte de la validación del flujo está en route handlers. Por tanto, no se presenta como una implementación hexagonal o limpia estricta. El siguiente refactor sería extraer políticas y transiciones a módulos de dominio, definir puertos de repositorio y notificación, y dejar las rutas como adaptadores delgados.

Se mantiene la forma de monolito modular porque el piloto cubre un proceso y un equipo pequeño. Frente a una organización por capas sin límites explícitos, Clean da una dirección de dependencias y permite sustituir infraestructura; su costo es más interfaces, adaptadores y pruebas. En esta etapa se acepta esa deuda parcial para mantener simple el despliegue, sin afirmar que la separación ya es completa.

### Tema 3: Arquitectura en nube y patrones

**Arquitectura actual:** monolito modular, servido por Next.js 16, con PostgreSQL y workers en Docker Compose. Desarrollo ejecuta web, base de datos, worker SMTP, Mailpit y un cliente WhatsApp local. El perfil `prod` existe como configuración, pero no hay un despliegue productivo ni cloud configurado. No se publica Next.js como frontend estático en S3, porque usa renderizado de servidor.

**Componentes:** interfaz por rol; API y sesiones en route handlers; persistencia transaccional y auditoría en PostgreSQL; importadores/exportadores CSV/XLSX; simulador de intercambio MAT; outbox de notificaciones; worker SMTP y revisor horario de riesgo. El cliente `whatsapp-web.js` queda como prueba local con QR, no como canal de producción.

**Patrón aplicado:** *transactional outbox* con procesamiento asíncrono, cercano a una arquitectura basada en eventos. La transición y la notificación pendiente se escriben en la misma transacción; un worker reclama pendientes con `FOR UPDATE SKIP LOCKED`, envía y reintenta fallas. Atiende el problema de no hacer depender la actualización del trámite de la disponibilidad del SMTP. No se implementaron CQRS, Saga, GraphQL ni DDD completo; tampoco hay broker de mensajes separado.

**Costo:** el entorno local no tiene costo de nube. Como orden de magnitud para un piloto cloud de un solo servidor, AWS Lightsail publica un plan Linux de 4 GB por **USD 24/mes**; Amazon SES Essentials publica **USD 0.16 por cada 1,000 correos**. Por ejemplo, cómputo más 1,000 correos rondaría **USD 24.16/mes**, antes de dominio, copias, impuestos u otros consumos. El plan de 4 GB es una referencia que debe validarse con carga real; una sola instancia no ofrece alta disponibilidad. [Precios de Lightsail](https://docs.aws.amazon.com/lightsail/latest/userguide/amazon-lightsail-bundles.html) · [Precios de SES](https://aws.amazon.com/ses/pricing/). WhatsApp no está incluido en el cálculo porque la prueba usa WhatsApp Web local y no el API oficial de producción.

**Control del costo:** comenzar con una instancia y el correo por uso; activar presupuestos y alarmas; medir CPU, memoria, almacenamiento y volumen de correo; mantener desarrollo apagado cuando no se use; y no contratar RDS, Redis o múltiples servicios hasta que disponibilidad o carga lo justifiquen. Las copias externas son necesarias aunque la base esté en la misma máquina.

### Tema 4: Tendencias integradas, pruebas de concepto e IA

| Prueba o tendencia | Hipótesis y resultado observado | Decisión |
|---|---|---|
| UI responsive, PWA y Material UI | Una interfaz común puede servir a alumno y personal desde móvil o escritorio. Hay manifest, navegación adaptable y tema MUI; no hay prueba de usabilidad formal con participantes. | Mantener UI por tarea y rol; validar accesibilidad y comprensión con usuarios en el piloto. |
| Intercambio MAT por archivos | Sin credenciales de MAT/SUM, un CSV simulado permite verificar reglas e importación. La prueba local aplicó un resultado ejecutado y uno observado; la importación actualizó el trámite y registró auditoría. | Mantenerlo como simulador de contrato; no afirmar integración real. |
| Outbox SMTP | Un worker permite enviar sin bloquear el cambio de estado. El worker local inicia como activo y Mailpit está disponible para capturar correos; no se ha certificado entrega a correo institucional real. | Usar Mailpit en desarrollo y configurar SMTP institucional/proveedor para producción. |
| WhatsApp Web local | Chromium y `whatsapp-web.js` permiten iniciar la sesión con QR. El contenedor genera el QR; no hay constancia de que una cuenta se haya vinculado ni de envío real. | Mantener envío apagado por defecto; producción requiere decisión y credenciales para un canal oficial. |
| Importación del padrón CSV | Los códigos pueden validarse sin crear credenciales ficticias. Se cargaron **492** filas con códigos válidos y únicos; el archivo no traía correos. | Usar el padrón para validar el código y completar el nombre al registrarse; cada alumno proporciona su correo institucional y crea su contraseña. |

**Uso de IA:** se utilizó como asistente para proponer y redactar partes de la interfaz MUI, la simulación MAT, workers/configuración local y documentación. Se verificaron las afirmaciones contra el código y los archivos; se corrigió la distinción entre padrón y cuentas de acceso al constatar que el CSV no tenía correos. También se validaron compilación, servicios Docker, endpoints locales y conteo del padrón. La IA no acredita entrevistas, aceptación institucional, entrega de correos externos ni integración con MAT.

### Tema 5: Despliegue, pruebas y resultados

**Entornos y CI/CD:** existe un entorno local reproducible con Docker Compose. El perfil `prod` es una plantilla de ejecución, no evidencia de un despliegue activo. El repositorio no contiene workflow de GitHub Actions, GitLab CI u otro pipeline; hoy la construcción y el arranque se realizan manualmente. El flujo propuesto es: cambio en rama → revisión → build y verificaciones automatizadas → imagen etiquetada → despliegue de staging → aprobación → producción.

**Reversión propuesta:** guardar la etiqueta de la imagen anterior y un `pg_dump` cifrado antes del despliegue; ante fallo, volver a la imagen anterior y restaurar la copia solo si la migración alteró datos de forma incompatible. El esquema actual se crea/ajusta desde la aplicación y no cuenta con migraciones versionadas, por lo que ese mecanismo debe formalizarse antes de producción.

**Verificaciones realizadas:** `npm run build` completó; `docker compose --profile dev config --quiet` pasó; la aplicación y Mailpit respondieron HTTP 200; PostgreSQL quedó saludable; el worker SMTP informó que estaba activo; el cliente WhatsApp produjo el QR; la prueba manual MAT cubrió un caso ejecutado y uno observado; y la importación confirmó 492 códigos válidos y únicos. No hay suite automatizada (`npm test` no está definido), pruebas de carga, aceptación formal, entrega a SMTP externo ni prueba de envío WhatsApp completada.

**Impacto y mantenimiento:** se espera reducir consultas repetidas y mejorar trazabilidad y priorización, pero aún no hay piloto institucional ni métricas antes/después que permitan afirmar impacto medido. El piloto debería medir consultas repetidas, tiempo de resolución, expedientes sin actualizar, errores de importación y avisos entregados. Se propone que Escuela sea responsable funcional de estados y motivos; Matrícula, de formatos y confirmación de ejecución; y TI de despliegue, accesos, copias, secretos y monitoreo. Los requisitos aún señalan a TI como rol por confirmar y no asignan responsables nominales.

## Arquitectura

Se adopta un **monolito modular por capas** en Next.js 16 App Router. Para un piloto de un proceso y un equipo pequeño, ofrece una unidad de despliegue sencilla y mantiene responsabilidades separadas; microservicios agregarían operación sin una necesidad actual.

```text
Interfaz y rutas Next.js (app/, components/)
            │ API REST y sesión firmada
Casos de uso y reglas (app/api/, lib/)
            │
PostgreSQL ─ auditoría ─ cola de correo (Docker)
```

- `app/`: páginas y endpoints REST para sesión, usuarios, trámites, importación, exportación y resumen público.
- `components/`: shell, navegación, tema, iconografía y elementos de estado compartidos.
- `components/providers.js`: tema Material UI compartido; `AppRouterCacheProvider` integra Emotion en el streaming de Next.js App Router.
- `lib/auth.js`, `lib/current-user.js`: cookie de sesión HTTP only, firma HMAC y obtención del usuario autenticado.
- `lib/db.js`: esquema PostgreSQL y operaciones transaccionales, reglas de persistencia y semilla demo.
- `lib/store.js`: estado de presentación en Zustand. Solo persiste el tema; usuarios y trámites se vuelven a cargar desde el servidor.
- `lib/csv.js`: parser CSV compatible con campos entrecomillados.
- `scripts/worker.cjs`: worker de correo con reintentos exponenciales y revisión horaria de trámites aprobados que exceden `RISK_MAX_HOURS`.
- `student_roster`: padrón de códigos y nombres que valida el registro estudiantil. Se carga desde el CSV institucional con `scripts/import-students.cjs`.

Los trámites se guardan en PostgreSQL. Los eventos de auditoría son append-only desde la aplicación y cada transición se valida en servidor bajo transacción. La importación admite `.csv` y `.xlsx`, hasta 2.000 filas y 5 MB; valida identificador, código de alumno y curso antes de insertar. Para importar, el código debe corresponder a un usuario registrado.

### Sistema visual

La interfaz usa Material UI para controles interactivos y un tema institucional centralizado, integrado con Next.js 16 mediante el adaptador oficial de App Router. El azul marino comunica gestión y confianza; el acento vino enlaza con la identidad universitaria, mientras que superficies neutras y foco visible priorizan lectura, jerarquía y accesibilidad. La navegación compartida y los componentes por función mantienen consistencia entre los espacios de alumno, Escuela y Matrícula.

### Simular el intercambio con MAT

Con la cuenta de Matrícula, aprueba una o más solicitudes y abre el panel **Simular intercambio MAT**. Genera una respuesta de prueba con todas las solicitudes ejecutadas o una respuesta mixta con observaciones. El simulador descarga un CSV ficticio; cárgalo en el panel **Importar ejecuciones SUM** para aplicar los resultados. Las ejecuciones pasan a `Ejecutada`; las observadas conservan su estado, guardan el motivo devuelto y quedan auditadas. Cada corrida se registra en `mat_simulations`.

Esto reproduce el contrato de intercambio por archivos y las reglas de la aplicación. No inicia sesión, envía archivos ni consulta el MAT real.

## Arranque con Docker

Requiere Docker Engine y Docker Compose.

```bash
cp .env.example .env
# En despliegue, cambia POSTGRES_PASSWORD y SESSION_SECRET por valores aleatorios únicos.
docker compose --profile dev up --build
```

Abre [http://localhost:3002](http://localhost:3002). PostgreSQL queda disponible únicamente dentro de la red de Compose y sus datos persisten en el volumen `postgres_data`. El esquema se crea y los datos de muestra se cargan la primera vez que la aplicación conecta a la base.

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
| Administración | Valor de `ADMIN_EMAIL` en `.env` |

Las claves de semilla son convertidas a bcrypt al inicializar PostgreSQL. La cuenta de administración se crea con `ADMIN_EMAIL` y `ADMIN_PASSWORD` de `.env`; cámbialos antes del primer despliegue. Las nuevas cuentas requieren clave de 10 caracteres como mínimo. Las claves demo son públicas y deben retirarse o cambiarse antes de exponer el servicio.

Para actualizar el padrón local de alumnos, usa un CSV con encabezados `correo,nombres,apellidos,codigo` y ejecuta `docker compose exec -T dev node scripts/import-students.cjs < "/ruta/al/archivo.csv"`. `correo` puede venir vacío; esos registros forman el padrón y el alumno ingresa su correo institucional y crea su contraseña al registrarse. La carga no inventa credenciales. Una vez poblado el padrón, el registro acepta solo códigos incluidos en él y usa el nombre oficial del archivo.

## Correo y avisos

Los cambios de estado escriben una notificación en `notification_outbox`. El servicio `worker-dev` las envía por SMTP a Mailpit, que las captura para revisión local sin contactar destinatarios reales. No necesita cuenta ni contraseña: abre [http://localhost:8026](http://localhost:8026). El SMTP interno es `mailpit:1025`; los valores `DEV_SMTP_HOST` y `DEV_SMTP_PORT` permiten cambiarlo. En producción configura un proveedor SMTP real con `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` y `SMTP_FROM`.

### WhatsApp local

El perfil de desarrollo incluye un cliente separado con `whatsapp-web.js`, Chromium y autenticación local persistente (`LocalAuth`). Para vincular un número, ejecuta `docker compose --profile dev up -d --build` y sigue `docker compose logs -f whatsapp-dev`; escanea el QR desde WhatsApp → **Dispositivos vinculados** → **Vincular dispositivo**. La sesión queda en el volumen `whatsapp_auth`.

La cuenta puede vincularse sin enviar mensajes. El envío queda pausado por defecto (`WHATSAPP_SEND_ENABLED=false`); después de revisar la cuenta y querer habilitarlo, cambia el valor a `true` en `.env` y recrea el worker con `docker compose --profile dev up -d whatsapp-dev`. Las transiciones y alertas solo se ponen en `whatsapp_outbox` cuando el alumno marcó el consentimiento opcional y registró un teléfono. El worker normaliza números peruanos de nueve dígitos con el prefijo `51`, respeta reintentos y conserva los errores. La biblioteca funciona como cliente de WhatsApp Web para desarrollo local; no forma parte del perfil de producción.

`RISK_MAX_HOURS` controla el umbral de priorización de solicitudes aprobadas (por defecto 48 horas). `CLAIM_DAYS` define el plazo de reclamo tras un rechazo (por defecto 10 días).

## API

- `POST /api/login`, `POST /api/register`, `POST /api/logout`, `GET /api/session`
- `GET /api/tramites`, `POST /api/tramites`, `PATCH /api/tramites`
- `POST /api/tramites/import` (multipart con `file`, o JSON con `rows`)
- `POST /api/tramites/ejecucion` (CSV/XLSX de IDs ejecutados, rol Matrícula)
- `POST /api/simulacion/mat` (genera una respuesta CSV ficticia con base en solicitudes aprobadas, rol Matrícula)
- `POST /api/tramites/bulk` (decisión masiva transaccional, rol Escuela)
- `GET /api/tramites/export` (CSV de solicitudes aprobadas)
- `GET /api/users`, `PATCH /api/users` (gestión de roles y activación, rol admin)
- `GET /api/publico` y página `/publico` (solo agregados)

Los endpoints de trámite requieren sesión; las operaciones de bandeja, decisiones, importación y exportación comprueban rol en el servidor. La contraseña nunca se devuelve al cliente. Los datos de sesión no se guardan en localStorage.

La app publica `app/manifest.js` y un icono para instalarse como PWA. No se cachean páginas privadas ni se ofrece uso offline.

Para respaldar PostgreSQL: `docker exec ta-db-1 pg_dump -U fisi fisi > backup.sql`. Conserva el archivo fuera del volumen del contenedor y ensaya su restauración antes del piloto.

## Desarrollo sin Docker

Requiere Node.js 20.9 o posterior y PostgreSQL 16 accesible. Define `DATABASE_URL` y `SESSION_SECRET` (mínimo 32 caracteres), instala y arranca:

```bash
npm ci
npm run dev
```

El worker se ejecuta por separado con `npm run worker`. Para verificar la compilación de producción: `npm run build`.

## Alcance que requiere coordinación externa

La app procesa Excel y guarda auditoría y correo en la infraestructura local del piloto. La integración con MAT/SUM continúa siendo por archivos; WhatsApp Cloud, inicio de sesión institucional, HTTPS público, copias de seguridad administradas, monitoreo institucional y revisión legal del consentimiento necesitan credenciales o decisiones de la Facultad/TI y no se pueden activar solo con código.
