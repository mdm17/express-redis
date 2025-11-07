# Express TypeScript Boilerplate

Boilerplate project untuk Express.js dengan TypeScript.

## Prerequisites

- Node.js (v16 atau lebih tinggi)
- npm atau yarn

## Installation

1. Install dependencies:
```bash
npm install
```

2. Copy file environment:
```bash
cp .env.example .env
```

3. Edit file `.env` sesuai kebutuhan

## Development

Jalankan server dalam mode development:
```bash
npm run dev
```

Server akan berjalan di `http://localhost:3000` (atau sesuai PORT di .env)

## Build

Build project untuk production:
```bash
npm run build
```

## Production

Jalankan server production:
```bash
npm start
```

## Database Migration

Proyek ini menggunakan sistem migration dengan Sequelize dan Umzug untuk mengelola perubahan database.

### Menjalankan Migration

Jalankan semua pending migrations:
```bash
npm run migrate
```

### Membuat Migration Baru

Buat file migration baru:
```bash
npm run migrate:create <migration-name>
```

Contoh:
```bash
npm run migrate:create add-user-table
npm run migrate:create add-email-column-to-users
```

### Melihat Status Migration

Cek status migrations (executed dan pending):
```bash
npm run migrate:status
```

### Undo Migration

Membatalkan migration terakhir:
```bash
npm run migrate:undo
```

### Catatan Migration

- Migration files harus dimulai dengan timestamp (format: `YYYYMMDDHHMMSS-nama-migration.ts`)
- Migration **tidak** akan otomatis dijalankan saat server start di production/build mode
- Migration harus dijalankan secara manual menggunakan `npm run migrate` (development) atau `node dist/migrations/run.js` (production/build)
- File migration disimpan di `src/migrations/`
- Tabel `sequelize_meta` digunakan untuk tracking migrations yang sudah dijalankan

## Project Structure

```
.
├── src/
│   ├── config/
│   │   └── database.ts    # Database configuration
│   ├── migrations/        # Database migration files
│   │   ├── run.ts        # Run migrations script
│   │   ├── undo.ts       # Undo migrations script
│   │   ├── status.ts     # Check migration status
│   │   ├── create.ts     # Create new migration
│   │   └── migrate.ts    # Migration runner (used by server)
│   ├── models/           # Sequelize models
│   │   └── Log.ts        # Log model
│   ├── middleware/       # Express middleware
│   │   └── logger.ts     # Request logging middleware
│   ├── app.ts            # Express app configuration
│   └── index.ts          # Entry point aplikasi
├── dist/                 # Compiled JavaScript (generated)
├── package.json
├── tsconfig.json
└── README.md
```

## API Endpoints

### Public Endpoints
- `GET /` - Welcome message
- `GET /health` - Health check endpoint
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user and get JWT token
- `POST /api/logs` - Log a request

### Protected Endpoints (Require JWT Token)
- `GET /api/auth/profile` - Get user profile
- `GET /api/usage/top` - Get top usage statistics

Lihat dokumentasi lengkap di `/api-docs` (Swagger UI) setelah server berjalan.

## Docker

Proyek ini menyediakan Dockerfile dan docker-compose untuk memudahkan deployment.

### Prerequisites

- Docker (v20.10 atau lebih tinggi)
- Docker Compose (v2.0 atau lebih tinggi)

### Production dengan Docker Compose

1. Buat file `.env` dari contoh (opsional, bisa juga set langsung di docker-compose.yml):
```bash
cp .docker-compose.env.example .env
```

2. Edit file `.env` sesuai kebutuhan (terutama password dan secret keys)

3. Build dan jalankan semua services:
```bash
docker-compose up -d
```

4. Jalankan migration (setelah container berjalan):
```bash
docker-compose exec app node dist/migrations/run.js
```

5. Akses aplikasi di `http://localhost:3000`
6. Akses Swagger docs di `http://localhost:3000/api-docs`

### Development dengan Docker Compose

Untuk development, gunakan docker-compose.dev.yml yang hanya menjalankan database dan Redis:

1. Jalankan database dan Redis:
```bash
docker-compose -f docker-compose.dev.yml up -d
```

2. Jalankan aplikasi secara lokal:
```bash
npm install
npm run dev
```

### Docker Commands

**Build image:**
```bash
docker-compose build
```

**Start services:**
```bash
docker-compose up -d
```

**Stop services:**
```bash
docker-compose down
```

**Stop services dan hapus volumes:**
```bash
docker-compose down -v
```

**View logs:**
```bash
docker-compose logs -f app
```

**Execute command di container:**
```bash
# Run migration
docker-compose exec app node dist/migrations/run.js

# Check migration status
docker-compose exec app node dist/migrations/status.js
```

**Rebuild dan restart:**
```bash
docker-compose up -d --build
```

### Services

- **app**: Express API application (port 3000)
- **postgres**: PostgreSQL database (port 5432)
- **redis**: Redis cache (port 6379)

### Environment Variables

Lihat file `.docker-compose.env.example` untuk daftar environment variables yang tersedia.

## Testing dengan cURL

Berikut adalah contoh penggunaan API dengan cURL untuk testing:

### 1. Register User Dummy

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john.doe@example.com"
  }'
```

**Response yang diharapkan:**
```json
{
  "status": "success",
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "client_id": "client_xxx_xxx",
    "name": "John Doe",
    "email": "john.doe@example.com",
    "api_key": "sk_xxx_xxx"
  }
}
```

**Penting:** Simpan `api_key` dan `client_id` dari response untuk digunakan di langkah berikutnya.

### 2. Login User

Gunakan `api_key` dan `client_id` yang didapat dari register, atau gunakan `email` dan `api_key`:

**Opsi 1: Login dengan client_id dan api_key**
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "client_id": "client_xxx_xxx",
    "api_key": "sk_xxx_xxx"
  }'
```

**Opsi 2: Login dengan email dan api_key**
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john.doe@example.com",
    "api_key": "sk_xxx_xxx"
  }'
```

**Response yang diharapkan:**
```json
{
  "status": "success",
  "message": "Login successful",
  "data": {
    "id": 1,
    "client_id": "client_xxx_xxx",
    "name": "John Doe",
    "email": "john.doe@example.com",
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**Penting:** Simpan `token` (JWT) dari response untuk digunakan di endpoint yang memerlukan autentikasi.

### 3. Get User Profile (Protected Endpoint)

Gunakan JWT token yang didapat dari login:

**Opsi 1: Menggunakan Authorization header**
```bash
curl -X GET http://localhost:3000/api/auth/profile \
  -H "Authorization: Bearer YOUR_JWT_TOKEN_HERE"
```

**Opsi 2: Menggunakan query parameter**
```bash
curl -X GET "http://localhost:3000/api/auth/profile?token=YOUR_JWT_TOKEN_HERE"
```

**Response yang diharapkan:**
```json
{
  "status": "success",
  "data": {
    "id": 1,
    "client_id": "client_xxx_xxx",
    "name": "John Doe",
    "email": "john.doe@example.com"
  }
}
```

## License

ISC

