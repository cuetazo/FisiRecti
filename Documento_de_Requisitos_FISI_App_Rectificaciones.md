**UNIVERSIDAD NACIONAL MAYOR DE SAN MARCOS**

Facultad de Ingeniería de Sistemas e Informática

**DOCUMENTO DE REQUISITOS DE SOFTWARE**

FISI App, primera etapa: Rectificaciones

Versión 1.0

Lima, noviembre de 2026

# 1. INTRODUCCIÓN

## 1.1 Propósito

El presente documento especifica los requisitos de software de la primera etapa de FISI App, restringida al trámite de rectificaciones de matrícula en la Facultad de Ingeniería de Sistemas e Informática. Sirve como acuerdo de referencia entre el equipo del proyecto, la Escuela, la Unidad de Matrícula y el Decanato, y como base para el diseño, la construcción, las pruebas y la validación del piloto.

## 1.2 Alcance

La propuesta general de FISI App contempla otros procesos como canchita y carné. Esta primera etapa se limita a un solo trámite, el de rectificaciones, y comprende cuatro capacidades: el registro de solicitudes con su historial de auditoría, la carga de rectificaciones mediante archivos Excel por parte de la Escuela y Matrícula, un motor de estados que define la etapa de cada solicitud, y el envío de avisos y alertas por correo y WhatsApp, con una revisión de riesgo cada hora.

La aplicación no reemplaza al MAT ni al SUM. Es una capa propia que no se integra con ellos de forma directa: la información ingresa por archivos Excel y la ejecución de retiros e ingresos continúa realizándose en el SUM. Quedan fuera de esta etapa la integración directa con el MAT o el SUM, los procesos distintos de rectificaciones y la gestión académica de los alumnos.

## 1.3 Definiciones, acrónimos y abreviaturas

| **Término** | **Significado** |
| --- | --- |
| FISI | Facultad de Ingeniería de Sistemas e Informática de la UNMSM. |
| UNMSM | Universidad Nacional Mayor de San Marcos. |
| MAT | Sistema institucional en el que se registran y consultan las solicitudes de rectificación según la práctica actual. |
| SUM | Sistema Único de Matrícula, donde la Unidad de Matrícula ejecuta retiros e ingresos. |
| Rectificación | Trámite por el cual un alumno solicita corregir su matrícula mediante retiros o ingresos de cursos o secciones. |
| Delegado | Alumno que difunde información a su grupo. |
| Mesa de partes | Instancia de la Escuela que recibe, aprueba o rechaza solicitudes. |
| Worker | Proceso en segundo plano que envía avisos y alertas. |
| PWA | Aplicación web progresiva, instalable y usable desde el navegador del teléfono. |
| API REST | Interfaz de servicios que usa el frontend para comunicarse con el servidor. |
| SMTP, SES | Protocolo y servicio de envío de correo electrónico. |
| MVP | Producto mínimo viable que se pone a prueba en el piloto. |
| RF, RNF | Requisito funcional y requisito no funcional. |
| Ley 29733 | Ley de Protección de Datos Personales del Perú. |

## 1.4 Referencias

- Presentación Rectificaciones FISI, FISI App, primera etapa.

- Norma ISO/IEC/IEEE 29148, Ingeniería de sistemas y de software, procesos del ciclo de vida, ingeniería de requisitos.

- Ley 29733, Ley de Protección de Datos Personales, y su reglamento.

## 1.5 Organización del documento

La sección 2 describe el contexto, los usuarios y las restricciones. La sección 3 detalla los requisitos funcionales y no funcionales. La sección 4 resume las opciones de despliegue. Las secciones 5 a 7 presentan los riesgos, los criterios de aceptación y la trazabilidad.

# 2. DESCRIPCIÓN GENERAL

## 2.1 Perspectiva del producto

FISI App es una aplicación web independiente, accesible como PWA, que se coloca junto al MAT y al SUM. Recibe los datos de las rectificaciones mediante Excel, mantiene el estado de cada solicitud y comunica los cambios a los alumnos. Se compone de un frontend, una API REST con autenticación y roles, un importador de Excel, un motor de estados, workers de avisos y alertas, una base de datos relacional, una cola de tareas y una capa de observabilidad.

## 2.2 Situación actual y problemática

Hoy el alumno o delegado presenta su solicitud, la Escuela o Matrícula la registra en el MAT y luego la revisa y resuelve. Después de ello, el alumno entra al MAT y no encuentra avisos sobre el avance, por lo que pregunta en la unidad o espera a que se publique la lista. Esto genera tres problemas: los alumnos no saben en qué etapa va su trámite, el MAT es poco interactivo porque no envía mensajes sobre la rectificación, y las mismas consultas se repiten sin respuestas a la vista.

## 2.3 Funciones principales del producto

- Registro de solicitudes de rectificación con historial de auditoría inalterable.

- Importación y validación de archivos Excel, con reporte de errores por fila.

- Motor de estados con decisiones individuales y masivas, y motivo obligatorio.

- Avisos por correo y WhatsApp en cada cambio de estado.

- Revisión de riesgo cada hora y lista priorizada de casos en riesgo.

- Consulta de estado por el alumno y resumen público sin datos personales.

- Exportación de las solicitudes aprobadas en el formato actual de la Escuela.

## 2.4 Partes interesadas y usuarios

| **Parte** | **Rol en el sistema** | **Qué se necesita de ellos** |
| --- | --- | --- |
| Alumnos | Solicitan y consultan su trámite. | Registrar su código del MAT y aceptar avisos. |
| Delegados | Difunden información al grupo. | Compartir el enlace del resumen público en sus grupos. |
| Escuela y Mesa de partes | Aprueban o rechazan solicitudes. | Registrar la decisión con motivo. |
| Unidad de Matrícula | Ejecuta retiros e ingresos en el SUM. | Subir el Excel de ejecución. |
| Decanato y Facultad | Patrocinio institucional. | Carta de apoyo y autorización del piloto. |
| Área de TI (por confirmar) | Soporte técnico. | Servidor, correo institucional y futura integración. |
| Equipo del proyecto | Diseña, construye y mantiene. | Desarrollo, pruebas y soporte. |

## 2.5 Restricciones

- La aplicación no integra el MAT ni el SUM; la entrada de datos es por Excel.

- El piloto cubre un solo proceso, el de rectificaciones.

- El despliegue se realiza con Docker en un solo servidor, ya sea un VPS o un servidor de la facultad, o bien en AWS.

- Se usa software libre, sin licencias, salvo los servicios externos de correo y WhatsApp.

- El tratamiento de datos personales debe cumplir la Ley 29733, con datos mínimos y consentimiento.

- El piloto requiere carta de apoyo y autorización de la facultad.

## 2.6 Supuestos y dependencias

- La Escuela y la Unidad de Matrícula aceptan trabajar con archivos Excel con una estructura acordada.

- El área de TI, por confirmar, proporcionará servidor, correo institucional y apoyo para una futura integración.

- Meta provee la cuenta y las plantillas de WhatsApp en la fase 2, y existe un servicio de correo disponible para el MVP.

- Los alumnos cuentan con un correo vigente y con su código del MAT.

# 3. REQUISITOS ESPECÍFICOS

## 3.1 Interfaces externas

| **Interfaz** | **Descripción** |
| --- | --- |
| Usuario | Aplicación web PWA con pantallas simples para cada rol, usable desde teléfono y computadora. |
| Archivos Excel | Entrada de solicitudes por la Escuela y Matrícula, entrada del Excel de ejecución y salida de aprobadas en el formato actual. |
| Correo | Envío de avisos mediante servidor SMTP o servicio de correo. |
| WhatsApp | Envío de mensajes con plantillas mediante la API Cloud de Meta, en la fase 2. |
| Autenticación | Login de la UNMSM mediante Cognito en la nube, o autenticación propia con roles en el despliegue local. |

## 3.2 Requisitos funcionales

La prioridad se expresa como Esencial, Importante o Deseable. Los requisitos esenciales forman parte del MVP del piloto.

*Tabla 1. Acceso y usuarios*

| **ID** | **Requisito** | **Descripción** | **Prioridad** | **Rol** |
| --- | --- | --- | --- | --- |
| RF01 | Registro de alumno | El alumno registra su código del MAT, su correo y su teléfono, y acepta de forma expresa el tratamiento de sus datos y la recepción de avisos. | Esencial | Alumno |
| RF02 | Autenticación | El sistema exige autenticación para toda función que no sea el resumen público. | Esencial | Todos |
| RF03 | Control por roles | El sistema restringe las funciones según el rol: alumno, delegado, Escuela, Matrícula, Facultad y administrador. | Esencial | Administrador |
| RF04 | Administración de usuarios | El administrador crea, desactiva y asigna roles a los usuarios internos. | Importante | Administrador |

*Tabla 2. Solicitudes*

| **ID** | **Requisito** | **Descripción** | **Prioridad** | **Rol** |
| --- | --- | --- | --- | --- |
| RF05 | Registro de solicitud | El sistema guarda cada solicitud con los datos mínimos necesarios: alumno, curso o sección a retirar o ingresar, periodo y fecha de presentación. | Esencial | Escuela, Matrícula |
| RF06 | Historial de auditoría | El sistema registra cada cambio de una solicitud con usuario, fecha, hora, valor anterior, valor nuevo y motivo. El historial no puede modificarse ni eliminarse. | Esencial | Sistema |
| RF07 | Consulta de estado | El alumno consulta el estado actual de su solicitud y el historial de etapas, sin hacer colas. | Esencial | Alumno |
| RF08 | Bandeja de solicitudes | La Escuela dispone de una bandeja ordenada con filtros por estado, periodo, tipo y antigüedad. | Esencial | Escuela |

*Tabla 3. Carga por Excel*

| **ID** | **Requisito** | **Descripción** | **Prioridad** | **Rol** |
| --- | --- | --- | --- | --- |
| RF09 | Importación de Excel | La Escuela y Matrícula importan los archivos Excel de rectificaciones con la estructura acordada. | Esencial | Escuela, Matrícula |
| RF10 | Validación previa | El sistema valida el archivo antes de aplicarlo: columnas obligatorias, formatos, códigos existentes y duplicados. | Esencial | Sistema |
| RF11 | Reporte de errores por fila | El sistema entrega un reporte que indica fila, columna y motivo de cada error encontrado. | Esencial | Matrícula |
| RF12 | Confirmación de la carga | El usuario revisa un resumen de la validación y confirma la carga. Si no confirma, no se aplica ningún cambio. | Importante | Escuela, Matrícula |
| RF13 | Conservación de archivos | El sistema conserva el archivo cargado, con usuario y fecha, para su verificación posterior. | Importante | Sistema |
| RF14 | Carga repetida | Si un mismo archivo o fila se carga dos veces, el sistema evita crear solicitudes duplicadas. | Importante | Sistema |

*Tabla 4. Motor de estados y decisiones*

| **ID** | **Requisito** | **Descripción** | **Prioridad** | **Rol** |
| --- | --- | --- | --- | --- |
| RF15 | Estados y transiciones | El sistema define los estados de una solicitud y las transiciones permitidas, y rechaza cualquier cambio no permitido. | Esencial | Sistema |
| RF16 | Decisión individual | La Escuela aprueba o rechaza una solicitud y registra el motivo. | Esencial | Escuela |
| RF17 | Decisión masiva | La Escuela aprueba o rechaza un conjunto de solicitudes seleccionadas, con motivo obligatorio. | Esencial | Escuela |
| RF18 | Rechazo con plazo | Al rechazar, el sistema muestra al alumno el motivo y el plazo para reclamar. | Esencial | Escuela, Alumno |
| RF19 | Reclamo | Dentro del plazo, el alumno o la Escuela pueden reabrir una solicitud rechazada para una nueva revisión. | Importante | Alumno, Escuela |
| RF20 | Exportación de aprobadas | El sistema exporta las solicitudes aprobadas en el formato actual de la Escuela. | Esencial | Escuela |
| RF21 | Excel de ejecución | Matrícula sube el Excel con los retiros e ingresos ejecutados en el SUM, y el sistema actualiza el estado de las solicitudes correspondientes. | Esencial | Matrícula |

*Tabla 5. Avisos y alertas*

| **ID** | **Requisito** | **Descripción** | **Prioridad** | **Rol** |
| --- | --- | --- | --- | --- |
| RF22 | Aviso por correo | El sistema envía un correo al alumno en cada cambio de estado de su solicitud. | Esencial | Sistema |
| RF23 | Aviso por WhatsApp | El sistema envía un mensaje de WhatsApp con plantilla aprobada en cada cambio de estado. Corresponde a la fase 2. | Deseable | Sistema |
| RF24 | Consentimiento y baja | El alumno puede consultar y modificar los canales por los que acepta recibir avisos. | Importante | Alumno |
| RF25 | Envío en segundo plano | Los avisos se encolan y los envían workers, con reintentos ante fallas y registro del resultado de cada envío. | Esencial | Sistema |
| RF26 | Revisión de riesgo | Cada hora el sistema revisa las solicitudes y marca como en riesgo las que cumplen las condiciones definidas en la sección 3.5. | Esencial | Sistema |
| RF27 | Alerta de retiro sin ingreso | El sistema alerta al alumno cuando su retiro queda sin el ingreso correspondiente. | Esencial | Sistema, Alumno |
| RF28 | Lista de casos en riesgo | Matrícula dispone de una lista priorizada de casos en riesgo, con el motivo de cada uno. | Esencial | Matrícula |

*Tabla 6. Información pública y de gestión*

| **ID** | **Requisito** | **Descripción** | **Prioridad** | **Rol** |
| --- | --- | --- | --- | --- |
| RF29 | Resumen público | El sistema ofrece un enlace público con el resumen del avance de las rectificaciones, sin datos personales, que los delegados pueden compartir. | Importante | Delegado |
| RF30 | Indicadores de tiempos | El sistema muestra los tiempos medidos entre etapas y el volumen de solicitudes por estado. | Importante | Facultad |
| RF31 | Plantillas de avisos | El administrador configura los textos de los avisos por estado y por canal. | Deseable | Administrador |

## 3.3 Requisitos no funcionales

Los valores numéricos son metas iniciales para el piloto y deben confirmarse con la Facultad y el área de TI.

| **ID** | **Categoría** | **Requisito** |
| --- | --- | --- |
| RNF01 | Seguridad | Comunicación mediante HTTPS, acceso por roles, contraseñas almacenadas con cifrado irreversible y protección de la API contra accesos no autorizados. |
| RNF02 | Privacidad | Se recogen solo los datos mínimos, con consentimiento expreso, conforme a la Ley 29733. El resumen público no contiene datos personales. |
| RNF03 | Auditoría | Todo cambio de estado y toda carga de archivos quedan registrados con usuario y fecha, de forma inalterable. |
| RNF04 | Rendimiento | Las consultas de estado responden en menos de 3 segundos con hasta 500 usuarios concurrentes. La validación de un Excel de 2000 filas termina en menos de 60 segundos. |
| RNF05 | Disponibilidad | Disponibilidad mínima de 99 % durante los periodos de rectificación, con copias de respaldo diarias de la base de datos y de los archivos cargados. |
| RNF06 | Usabilidad | Pantallas simples para cada rol, adaptadas a teléfonos, que permiten consultar el estado en no más de tres pasos. |
| RNF07 | Operabilidad | La Escuela y Matrícula conservan su rutina de trabajo con Excel, sin capacitación extensa. |
| RNF08 | Mantenibilidad | Código modular, documentado y con pruebas automatizadas de las reglas del motor de estados y del importador. |
| RNF09 | Portabilidad | La misma solución se puede desplegar en AWS o en un servidor local con Docker Compose, sin cambios en las reglas de negocio. |
| RNF10 | Observabilidad | Registro centralizado de eventos, métricas del sistema y alarmas ante fallas de envío, de la cola de tareas o de la base de datos. |
| RNF11 | Escalabilidad | La arquitectura permite incorporar otros procesos de la facultad, como canchita y carné, reutilizando autenticación, auditoría y avisos. |
| RNF12 | Fiabilidad de avisos | Un aviso no se pierde si el proveedor de correo o de WhatsApp falla; se reintenta y queda registrado el resultado. |

## 3.4 Estados del trámite

Se propone el siguiente conjunto de estados y transiciones, que debe validarse con la Escuela y con Matrícula antes de la construcción.

| **Estado de origen** | **Estado de destino** | **Responsable** | **Condición** |
| --- | --- | --- | --- |
| Registrada | En revisión | Escuela | Inicio de la revisión de la solicitud. |
| En revisión | Aprobada | Escuela | Decisión con motivo registrado. |
| En revisión | Rechazada | Escuela | Decisión con motivo obligatorio y plazo para reclamar. |
| Rechazada | En revisión | Escuela o alumno | Reclamo presentado dentro del plazo. |
| Aprobada | Ejecutada | Matrícula | Excel de ejecución validado y aplicado. |
| Ejecutada | Cerrada | Sistema | Sin observaciones después de la ejecución. |

## 3.5 Reglas de negocio

- RN01. Toda aprobación o rechazo exige un motivo registrado.

- RN02. Una solicitud solo cambia de estado mediante una transición permitida.

- RN03. Un archivo con errores no se aplica hasta que se corrija o se confirme la exclusión de las filas con error.

- RN04. Una solicitud se marca en riesgo cuando existe un retiro ejecutado sin su ingreso correspondiente, o cuando una solicitud aprobada supera el tiempo máximo configurable sin ejecución.

- RN05. El plazo para reclamar un rechazo es configurable por la Escuela.

- RN06. Solo se envían avisos por los canales que el alumno aceptó.

- RN07. El sistema no modifica datos en el MAT ni en el SUM.

## 3.6 Requisitos de datos

| **Entidad** | **Datos principales** |
| --- | --- |
| Alumno | Código del MAT, nombres, correo, teléfono, consentimiento y canales aceptados. |
| Solicitud | Identificador, alumno, periodo, tipo, cursos o secciones, estado actual, fechas y motivo de decisión. |
| Historial | Solicitud, estado anterior, estado nuevo, usuario, fecha y hora, motivo. |
| Carga de Excel | Archivo, usuario, fecha, resultado de la validación y errores por fila. |
| Aviso | Solicitud, canal, plantilla, fecha de envío, resultado e intentos. |
| Usuario interno | Nombre, rol, estado y registro de acceso. |

# 4. DESPLIEGUE Y ARQUITECTURA

## 4.1 Arquitectura elegida para el piloto

Para el piloto se adopta un **monolito modular por capas** con Next.js App Router. El problema de negocio que guía esta elección es la falta de visibilidad del alumno sobre el avance de su rectificación, que genera consultas repetidas a Escuela y Matrícula. El piloto necesita una fuente única de estado, historial y avisos, pero todavía cubre un proceso acotado y no requiere despliegue distribuido.

La elección mantiene una sola unidad de despliegue y permite separar responsabilidades para evolucionar el producto sin introducir el costo operativo de microservicios. El frontend presenta flujos por rol; la capa de aplicación expone casos de uso y API; el dominio define solicitudes, reglas y transiciones; y la infraestructura implementa persistencia, archivos, correo y tareas en segundo plano.

```text
Presentación web (Next.js App Router)
        ↓ API / casos de uso
Dominio (solicitudes, estados, validación, auditoría)
        ↓ puertos de persistencia y servicios
Infraestructura (PostgreSQL, archivos, cola, correo)
```

La división de componentes de producto es:

| Módulo | Responsabilidad | Componentes principales |
| --- | --- | --- |
| Acceso y usuarios | Registro, autenticación, roles y consentimiento. | Login, registro, administración de usuarios, API de identidad. |
| Solicitudes | Presentación y consulta del trámite e historial. | Formulario, bandeja, detalle, línea de tiempo, auditoría. |
| Importación y exportación | Validación previa, errores por fila y archivos de intercambio. | Cargador, previsualización, confirmación, exportador. |
| Flujo y decisiones | Aplicar transiciones permitidas con motivo y responsable. | Motor de estados, decisiones individuales/masivas, reclamos. |
| Avisos y riesgos | Comunicar cambios y priorizar casos que requieren acción. | Cola, workers, correo, integración futura con WhatsApp, revisión horaria. |
| Transparencia y gestión | Informar avance agregado sin exponer datos personales. | Resumen público e indicadores de tiempos. |

El repositorio implementa actualmente Next.js 16, API de servidor, PostgreSQL mediante Docker Compose, sesiones firmadas en cookie HTTP only, roles en endpoints, importación CSV/XLSX, auditoría en base de datos y una bandeja de salida de correo con worker SMTP. Incluye un simulador local que genera respuestas MAT ficticias en CSV para ensayar el intercambio de archivos; no se conecta al MAT institucional. Los datos de `data/*.json` solo sirven de semilla inicial. WhatsApp, autenticación institucional, HTTPS público, copias de seguridad automatizadas, integración directa MAT/SUM y observabilidad operativa continúan fuera del código activo. Por tanto, la tabla siguiente describe alternativas para la evolución objetivo y no todos sus componentes están instalados en el Compose local. Para mantener compatibilidad con Next.js con renderizado de servidor, el frontend se ejecuta como aplicación Next.js (por ejemplo, contenedor), y no se publica como sitio estático en S3 sin adaptar la aplicación a exportación estática.

El estilo adoptado es una aplicación web responsive, centrada en tareas y por rol: el alumno consulta su expediente y su siguiente paso; Escuela revisa y decide con motivo; Matrícula confirma ejecución; Facultad consulta indicadores agregados. Esta organización reduce la navegación innecesaria y relaciona cada pantalla con el problema de negocio que resuelve.

La solución puede desplegarse de dos maneras con las mismas reglas de negocio. El piloto se plantea en un VPS o en un servidor de la facultad con Docker Compose, y la opción en AWS queda como alternativa de crecimiento.

| **Componente** | **Nube (AWS)** | **Local (Docker)** |
| --- | --- | --- |
| Entrada y HTTPS | Route 53, WAF y CloudFront | Nginx como reverse proxy con HTTPS |
| Frontend | S3 estático | Next.js PWA |
| Autenticación | Cognito, login UNMSM | API REST con autenticación y roles |
| API y workers | ECS Fargate | Contenedores en Docker Compose |
| Base de datos | RDS PostgreSQL en varias zonas | PostgreSQL |
| Cola y caché | SQS y ElastiCache Redis | Redis como cola de tareas |
| Excels cargados | S3 | Volumen local |
| Correo y WhatsApp | SES y Lambda con webhook saliente | Servidor SMTP y bot de WhatsApp |
| Observabilidad | CloudWatch, logs y alarmas | Loki, Prometheus y Grafana |

# 5. FACTIBILIDAD Y RIESGOS

La factibilidad técnica, operativa y económica se considera alta, porque se usa tecnología estándar, el Excel que la oficina ya maneja y software libre. La factibilidad legal e institucional se considera media, pues depende del consentimiento de los datos y de la carta de apoyo de la facultad.

| **ID** | **Riesgo** | **Mitigación** |
| --- | --- | --- |
| R01 | La oficina no actualiza los estados. | Carga por Excel sin cambiar su rutina y piloto respaldado por la facultad. |
| R02 | Incumplimiento de la Ley 29733. | Datos mínimos, consentimiento expreso, acceso por roles y auditoría. |
| R03 | Falta de apoyo institucional. | Carta de apoyo y autorización del piloto por el Decanato. |
| R04 | Indisponibilidad de servidor o correo institucional. | Uso de un VPS y de un servicio de correo externo para el MVP. |
| R05 | Excels con estructura variable. | Plantilla única, validación previa y reporte de errores por fila. |
| R06 | Costo y aprobación de plantillas de WhatsApp. | Dejar WhatsApp para la fase 2 y cubrir el MVP con correo. |
| R07 | Pérdida de datos por falla del servidor. | Copias de respaldo diarias y pruebas de restauración. |

# 6. CRITERIOS DE ACEPTACIÓN DEL PILOTO

- Un alumno registrado consulta el estado de su solicitud y recibe un correo en cada cambio de estado.

- La Escuela importa un Excel de prueba, y el sistema informa los errores por fila antes de aplicar los cambios.

- La Escuela aprueba y rechaza solicitudes de forma masiva, y no puede hacerlo sin registrar un motivo.

- El historial de auditoría muestra todos los cambios de una solicitud y no permite modificarlos.

- Matrícula sube el Excel de ejecución y el sistema actualiza el estado de las solicitudes.

- La revisión horaria detecta un retiro sin ingreso y genera la alerta al alumno y la fila en la lista de casos en riesgo.

- El resumen público no muestra ningún dato personal.

- El sistema se despliega con Docker Compose en un solo servidor y cuenta con registros y métricas visibles.

# 7. TRAZABILIDAD

| **Necesidad o problema** | **Requisitos que lo atienden** |
| --- | --- |
| Los alumnos no saben en qué etapa va su trámite. | RF07, RF15, RF22, RF23 |
| El MAT no envía mensajes sobre la rectificación. | RF22, RF23, RF25, RF27 |
| Las mismas consultas se repiten. | RF07, RF08, RF29 |
| Matrícula necesita un Excel validado antes de aplicarlo. | RF09, RF10, RF11, RF12 |
| La Escuela necesita decidir con orden y con motivo. | RF08, RF16, RF17, RF18, RF20 |
| Detectar casos en riesgo a tiempo. | RF26, RF27, RF28 |
| La Facultad necesita transparencia y datos de gestión. | RF06, RF29, RF30 |
| Cumplimiento legal y seguridad. | RF01, RF02, RF03, RNF01, RNF02, RNF03 |
