# Sistema de Gestión de Reservas de Salas y Laboratorios (Full-Stack)

Plataforma web full-stack orientada a la gestión y reserva de salas de estudio y laboratorios universitarios, desarrollada en equipo con **React 19, Vite, Node.js, Express 5, MySQL y Docker**.

Incluye control de roles, validación de solapamiento de horarios mediante triggers en MySQL, exportación `.ics`, reportes administrativos en PDF, recordatorios automáticos por correo (`node-cron`) e integración opcional con **Google Calendar API v3** y **Microsoft Outlook / Graph API (MSAL)**.

---

## Capturas de pantalla

### Calendario Interactivo y Gestión de Reservas
![Dashboard y Calendario](./docs/screenshots/dashboard.png)

### Administración de Salas y Laboratorios
![Gestión de Espacios](./docs/screenshots/admin_spaces.png)

### Reportes Administrativos y Ocupación
![Reportes Administrativos](./docs/screenshots/admin_reports.png)

---

## Funcionalidades principales

- **Calendario interactivo:** vistas mensual, semanal y diaria con creación, edición y cancelación de reservas.
- **Integridad en base de datos:** triggers en MySQL (`validar_reserva_superpuesta_insert`, `validar_reserva_superpuesta_update`, y actualización automática de estado de sala) que impiden conflictos de horario.
- **Autenticación y roles:** registro con cifrado `bcrypt`, perfiles de usuario con avatar y permisos diferenciados (`Administrador`, `Estudiante`, `Profesor`, `Administrativo`).
- **Administración y reportes:** CRUD de espacios/salas, historial de reservas, salas favoritas y exportación de reportes en PDF (`jsPDF`).
- **Notificaciones y recordatorios:** correos transaccionales (`nodemailer`) y tarea programada (`node-cron`) para recordatorios 24 horas antes de la reserva.
- **Sincronización externa (opcional):** integración con Google Calendar API v3, Microsoft Graph (Outlook) y descarga directa de eventos en formato `.ics`.

---

## Stack tecnológico

- **Frontend:** React 19, Vite, React Router 7, `react-big-calendar`, Axios, jsPDF, Lucide Icons
- **Backend:** Node.js, Express 5, MySQL (`mysql2`), `bcrypt`, `nodemailer`, `node-cron`
- **Base de datos:** MySQL 8 (6 tablas + 4 triggers)
- **Integraciones:** `@react-oauth/google`, `@azure/msal-browser`, `@microsoft/microsoft-graph-client`, `ics`
- **Infraestructura:** Docker, Docker Compose, Nginx y GitHub Actions (GHCR)

---

## Ejecución rápida con Docker (sin claves externas)

Todas las funcionalidades principales (login, roles, reservas, calendario, triggers MySQL, favoritos, administración, reportes PDF y exportación `.ics`) funcionan **sin necesidad de claves de API externas**. Si SMTP, Google OAuth o Microsoft MSAL no están configurados, el sistema opera automáticamente en modo demo seguro.

1. Clona el repositorio:
   ```bash
   git clone https://github.com/vyZenS/reserva-salas-fullstack.git
   cd reserva-salas-fullstack
   ```

2. Levanta los servicios (inicializa automáticamente la base de datos y los datos demo desde `backend/database/schema_and_seed.sql`):
   ```bash
   docker compose up --build
   ```

3. Accede a la aplicación:
   - **Frontend:** [http://localhost:8080](http://localhost:8080)
   - **Backend API:** [http://localhost:3000](http://localhost:3000)

### Credenciales de demostración

| Rol | Correo | Contraseña |
| :--- | :--- | :--- |
| Administrador | `admin@demo.local` | `demo1234` |
| Estudiante | `estudiante@demo.local` | `demo1234` |
| Profesor | `profesor@demo.local` | `demo1234` |
| Administrativo | `administrativo@demo.local` | `demo1234` |

### Habilitar integraciones externas (opcional)
- **SMTP (correos reales):** copia `backend/.env.example` a `backend/.env` y completa `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER` y `EMAIL_PASS`.
- **Google Calendar / Outlook:** copia `frontend/.env.example` a `frontend/.env` y define `VITE_GOOGLE_CLIENT_ID` y/o `VITE_MS_CLIENT_ID`.

---

## Estructura del proyecto

```text
reserva-salas-fullstack/
├── backend/
│   ├── config/db.js                  # Pool de conexiones MySQL
│   ├── database/schema_and_seed.sql  # Esquema, 4 triggers y datos demo
│   ├── routes/                       # auth, salas, reservas, favoritos, reportes
│   ├── utils/                        # mailer (con fallback demo), cron, validadores
│   ├── .env.example
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/               # Dashboard, Calendarios, Admin, Perfil, Modales
│   │   ├── services/                 # API reservas, Google Calendar, Outlook Graph
│   │   └── utils/                    # Exportación iCalendar (.ics)
│   └── .env.example
└── docker-compose.yml
```

---

## Equipo de desarrollo

Proyecto desarrollado de forma colaborativa durante el curso de Proyecto de Software (Universidad de Talca):

- **Vicente Durán Morales** — [@vyZenS](https://github.com/vyZenS)
- **Nicolas Saravia** — [@NaicoSV](https://github.com/NaicoSV)
- **Martina Belén** — [@martinabelen7223-wq](https://github.com/martinabelen7223-wq)
