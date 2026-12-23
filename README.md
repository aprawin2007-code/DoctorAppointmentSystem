# MediBook — Doctor Appointment Booking System

A full-stack **Doctor Appointment Booking System** built as a monorepo with a **Spring Boot 3** REST API (`/backend`) and a **React + Vite + Tailwind CSS** web client (`/frontend`), backed by **MySQL 8**.

---

## Tech Stack

- **Backend (`/backend`):** Java 17, Spring Boot 3.3.4, Maven, Spring Web, Spring Data JPA, Spring Security + JWT (`jjwt` 0.12.6, BCrypt), Bean Validation, Lombok, MySQL Connector/J
- **Database:** MySQL 8 (`doctor_booking_db`) with `spring.jpa.hibernate.ddl-auto=update`
- **Frontend (`/frontend`):** React 18, Vite 5, Tailwind CSS 3, React Router DOM 6, Axios, Lucide React icons

---

## Key Features

- **Clean Production Start:** Zero demo accounts and zero demo data are seeded.
- **One-Time First Admin Setup:** When no Admin account exists yet, the `/register` page lets you create your own initial Admin account. Once created, public Admin registration closes automatically.
- **Dynamic Global Currency & Money Settings (Admin):**
  - Admins can pick any currency preset (**US Dollar `$`, Indian Rupee `₹`, Euro `€`, British Pound `£`, Japanese Yen `¥`, UAE Dirham `AED`, Saudi Riyal `SAR`, Canadian Dollar `C$`, Australian Dollar `A$`**) or define a **custom currency name/code/symbol**.
  - Admins can set the **Money Value / Conversion Rate** multiplier (`1` for direct display, or a conversion multiplier such as `84`) and save it to MySQL (`app_settings`).
  - Changes update immediately across **all modules**: Home Page, Doctor Details, Patient Dashboard, Doctor Dashboard, and Admin Console.
  - Admins can also edit individual doctors' consultation fees directly.

---

## Quick Start

### 1. Create the MySQL 8 Database

```sql
CREATE DATABASE IF NOT EXISTS doctor_booking_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

### 2. Configure Database Credentials

In `backend/src/main/resources/application.properties` (or override via `DB_USERNAME` / `DB_PASSWORD` environment variables):

```properties
spring.datasource.url=${DB_URL:jdbc:mysql://localhost:3306/doctor_booking_db?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC}
spring.datasource.username=${DB_USERNAME:root}
spring.datasource.password=${DB_PASSWORD:YOUR_MYSQL_PASSWORD}
```

### 3. Run the Spring Boot Backend

From the project root:

```powershell
java -jar backend\target\doctor-booking-backend-1.0.0.jar
```

*(Or rebuild with Maven: `mvn -f backend/pom.xml clean package -DskipTests`)*

### 4. Run the React Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

### 5. First-Time Setup

1. Click **Create Account** (`/register`).
2. Since the database starts empty, select the **Admin** role and create your real administrator account.
3. Sign in to the **Admin Console** to:
   - Configure your preferred currency & money conversion rate under **Currency & Money**.
   - Add real doctors (each receives a default Mon–Fri schedule that the doctor can customize).
4. Patients and doctors can register and book appointments right away.

---

## REST API Reference

### Auth
- `POST /api/auth/register` — Register as `PATIENT`, `DOCTOR`, or initial `ADMIN` (only allowed when no admin exists yet)
- `POST /api/auth/login` — Authenticate and receive JWT

### Settings
- `GET /api/settings` — Public active currency settings & `hasAdmin` flag
- `PUT /api/admin/settings` — Update global currency name, code, symbol, and conversion rate (`ADMIN`)

### Doctors
- `GET /api/doctors?specialization=` — List doctors (public)
- `GET /api/doctors/{id}` — Doctor details and weekly schedule (public)
- `GET /api/doctors/{id}/slots?date=YYYY-MM-DD` — Open time slots excluding non-cancelled bookings (public)
- `GET /api/doctors/me` — Logged-in doctor's own profile (`DOCTOR`)
- `PUT /api/doctors/{id}` — Update doctor profile & consultation fee (`DOCTOR` owner or `ADMIN`)
- `POST /api/doctors/{id}/availability` — Add weekly availability window (`DOCTOR` owner or `ADMIN`)
- `DELETE /api/doctors/{id}/availability/{availabilityId}` — Remove availability window (`DOCTOR` owner or `ADMIN`)

### Appointments
- `POST /api/appointments` — Book a slot (`PATIENT`)
- `GET /api/appointments/patient` — Current patient's appointments (`PATIENT`)
- `GET /api/appointments/doctor` — Current doctor's appointments (`DOCTOR`)
- `PATCH /api/appointments/{id}/status` — Update appointment status

### Admin
- `GET /api/admin/stats` — System overview counts (`ADMIN`)
- `GET /api/admin/appointments` — All appointments (`ADMIN`)
- `GET /api/admin/patients` — All patients (`ADMIN`)
- `POST /api/admin/doctors` — Add a doctor (`ADMIN`)
- `DELETE /api/admin/doctors/{id}` — Remove a doctor (`ADMIN`)
