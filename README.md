# TaskFlow — Task & Project Management Board

TaskFlow adalah aplikasi web Fullstack JavaScript bergaya Trello/Linear versi ringkas untuk mengelola project, kolom Kanban board (**To Do**, **In Progress**, **Done**), dan task dengan prioritas serta tenggat waktu.

Dibangun dengan arsitektur monorepo terpisah: `backend/` (Express + Sequelize + PostgreSQL) dan `frontend/` (React + Vite).

---

## Tech Stack

**Backend (`backend/`)**
- Node.js & Express.js
- PostgreSQL (`pg`, `pg-hstore`)
- Sequelize ORM (`sequelize`, `sequelize-cli` untuk migrations & seeders)
- Autentikasi JWT (`jsonwebtoken`) & Hashing Password (`bcryptjs`)
- CORS & Dotenv

**Frontend (`frontend/`)**
- React.js (Vite)
- React Router DOM
- Axios (dengan request interceptor Bearer JWT)
- Modern CSS (tema clean minimal ala Linear)

---

## Struktur Folder

```text
Task & Project Management Board/
├── backend/
│   ├── config/             # Konfigurasi koneksi PostgreSQL Sequelize
│   ├── controllers/        # Logika auth, project, board, task
│   ├── middleware/         # JWT auth middleware & error handler
│   ├── migrations/         # Skema tabel Sequelize CLI
│   ├── models/             # Model User, Project, Board, Task & relasi
│   ├── routes/             # Endpoint REST API
│   ├── seeders/            # Data demo (1 user, 1 project, 3 board, 5 task)
│   ├── .env.example
│   ├── .sequelizerc
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── api/            # axiosClient.js dengan JWT interceptor
│   │   ├── components/     # Navbar, Modal, BoardColumn, TaskCard, dll.
│   │   ├── context/        # AuthContext (useState, useEffect)
│   │   ├── pages/          # LoginPage, RegisterPage, ProjectsPage, BoardPage
│   │   ├── styles/         # CSS modern minimal ala Linear
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── docs/
│   └── api-collection.json # Koleksi Postman v2.1 / Bruno
├── .gitignore
└── README.md
```

---

## Relasi Database

```text
User (1) ──< Project (N) ──< Board (N) ──< Task (N)
```

- `users`: `id`, `name`, `email` (unique), `password_hash`
- `projects`: `id`, `user_id` (FK), `name`, `description`
- `boards`: `id`, `project_id` (FK), `title`, `position`
- `tasks`: `id`, `board_id` (FK), `title`, `description`, `priority` (`low` | `medium` | `high`), `due_date`, `position`

---

## Panduan Setup Lokal (Windows CMD)

### Prasyarat
- [Node.js](https://nodejs.org/) v18+ (sudah termasuk `npm`)
- [PostgreSQL](https://www.postgresql.org/) aktif di lokal (port default `5432`)

### 1. Buat Database PostgreSQL
Buka **Windows CMD** atau **pgAdmin**, lalu buat database `taskflow_db`:
```cmd
psql -U postgres -c "CREATE DATABASE taskflow_db;"
```

### 2. Setup & Jalankan Backend
```cmd
cd backend
npm install
copy .env.example .env
```
Sesuaikan nilai `DB_USER`, `DB_PASSWORD`, `DB_NAME`, dan `JWT_SECRET` di file `backend\.env`.

Jalankan migrasi dan seeder:
```cmd
npm run db:migrate
npm run db:seed
```

Jalankan server backend (default port `5000`):
```cmd
npm run dev
```
API aktif di `http://localhost:5000/api`.

### 3. Setup & Jalankan Frontend
Buka jendela **Windows CMD** baru dari folder root project:
```cmd
cd frontend
npm install
copy .env.example .env
npm run dev
```
Aplikasi frontend aktif di `http://localhost:5173`.

### Akun Demo (dari Seeder)
- **Email:** `demo@taskflow.app`
- **Password:** `password123`

---

## Daftar Endpoint REST API

Base URL: `http://localhost:5000/api`  
Semua endpoint selain `/health` dan `/auth/*` wajib menyertakan header `Authorization: Bearer <token>`.

| Method | Endpoint | Auth | Deskripsi |
| :--- | :--- | :---: | :--- |
| `GET` | `/health` | Tidak | Cek status server API |
| `POST` | `/auth/register` | Tidak | Registrasi pengguna baru |
| `POST` | `/auth/login` | Tidak | Login & dapatkan JWT token |
| `GET` | `/auth/me` | Ya | Ambil profil pengguna yang sedang login |
| `GET` | `/projects` | Ya | Daftar semua project milik user |
| `POST` | `/projects` | Ya | Buat project baru (beserta 3 kolom default) |
| `GET` | `/projects/:id` | Ya | Detail project lengkap dengan boards & tasks |
| `PUT` | `/projects/:id` | Ya | Perbarui nama/deskripsi project |
| `DELETE` | `/projects/:id` | Ya | Hapus project beserta boards & tasks |
| `GET` | `/projects/:projectId/boards` | Ya | Daftar board & task pada project |
| `POST` | `/projects/:projectId/boards` | Ya | Tambah kolom board baru |
| `PUT` | `/projects/:projectId/boards/:boardId` | Ya | Perbarui judul/posisi board |
| `DELETE` | `/projects/:projectId/boards/:boardId` | Ya | Hapus kolom board beserta task di dalamnya |
| `POST` | `/tasks` | Ya | Buat task baru |
| `GET` | `/tasks/:id` | Ya | Ambil detail satu task |
| `PUT` | `/tasks/:id` | Ya | Perbarui data task |
| `PATCH` | `/tasks/:id/move` | Ya | Pindahkan task antar board/kolom & atur posisi |
| `DELETE` | `/tasks/:id` | Ya | Hapus task |

Untuk pengujian langsung, impor file `docs/api-collection.json` ke **Postman** atau **Bruno**.
