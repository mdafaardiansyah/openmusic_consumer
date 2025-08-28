# OpenMusic Consumer Service

> **Layanan Consumer Independen untuk OpenMusic API**

OpenMusic Consumer adalah layanan terpisah yang berfungsi sebagai consumer untuk memproses export playlist dari [OpenMusic API](https://github.com/mdafaardiansyah/Dicoding-Proyek-OpenMusic-API) melalui message queue RabbitMQ dan mengirimkan hasil export via email.

## 🏗️ Arsitektur Sistem

### Gambaran Umum
Sistem OpenMusic terdiri dari dua komponen utama yang saling terintegrasi:

1. **OpenMusic API (Producer)** - RESTful API utama untuk mengelola data musik
2. **OpenMusic Consumer (Service ini)** - Layanan background processing untuk export playlist

### Diagram Arsitektur
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Client App    │    │  OpenMusic API  │    │ OpenMusic       │
│                 │───▶│   (Producer)    │───▶│ Consumer        │
│ Web/Mobile App  │    │                 │    │ (This Service)  │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                │                        │
                                ▼                        ▼
                       ┌─────────────────┐    ┌─────────────────┐
                       │   PostgreSQL    │    │   Email SMTP    │
                       │   Database      │    │   Service       │
                       └─────────────────┘    └─────────────────┘
                                ▲                        │
                                │                        ▼
                       ┌─────────────────┐    ┌─────────────────┐
                       │    RabbitMQ     │    │   End User      │
                       │ Message Broker  │    │   Email Box     │
                       └─────────────────┘    └─────────────────┘
```

## 🎯 Tujuan Pemisahan Layanan

### 1. **Separation of Concerns**
- **API Service**: Fokus pada operasi CRUD dan business logic utama
- **Consumer Service**: Khusus menangani background processing dan email delivery

### 2. **Scalability & Performance**
- Export playlist adalah operasi yang memakan waktu dan resources
- Pemisahan mencegah blocking pada API utama
- Dapat di-scale secara independen sesuai kebutuhan

### 3. **Reliability & Fault Tolerance**
- Jika consumer service down, API utama tetap berjalan normal
- Message queue memastikan tidak ada data yang hilang
- Retry mechanism untuk failed processing

### 4. **Maintainability**
- Codebase terpisah memudahkan maintenance
- Deployment independen
- Testing dan debugging lebih focused

## 🔄 Integrasi RabbitMQ sebagai Message Broker

### Alur Kerja Message Queue
```
1. User Request Export ──▶ OpenMusic API
                            │
2. API Validates Request ───┘
                            │
3. Publish Message ─────────▶ RabbitMQ Queue
                            │
4. Return Response ─────────┘
   (Export in Progress)
                            │
5. Consumer Receives ───────▶ OpenMusic Consumer
                            │
6. Process & Send Email ────┘
                            │
7. Acknowledge Message ─────▶ RabbitMQ
```

### Konfigurasi Queue
- **Queue Name**: `export:playlists`
- **Durability**: `true` (persistent queue)
- **Prefetch**: `1` (process one message at a time)
- **Acknowledgment**: Manual (after successful processing)

## ⚙️ Konfigurasi Koneksi RabbitMQ

### 1. Setup Environment Variables
Buat file `.env` berdasarkan `.env.example`:

```bash
# RabbitMQ Configuration
RABBITMQ_SERVER=amqp://username:password@host:port

# Database Configuration (Same as OpenMusic API)
PGUSER=your_database_user
PGPASSWORD=your_database_password
PGDATABASE=your_database_name
PGHOST=your_database_host
PGPORT=5432

# SMTP Configuration
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASSWORD=your_app_password

# Application Configuration
MAIL_FROM=OpenMusic API <noreply@openmusic.com>
MAIL_SUBJECT=Exported Playlist
```

### 2. RabbitMQ Connection String Format
```
amqp://[username:password@]hostname[:port][/vhost]
```

**Contoh:**
- Local: `amqp://localhost`
- Remote: `amqp://admin:password123@rabbitmq.example.com:5672`
- Cloud: `amqp://user:pass@cloud-rabbitmq.com:5672/production`

## 📋 Contoh Payload Message

### Message yang Dikirim dari OpenMusic API
```json
{
  "playlistId": "playlist-Qbax5Oy7L8WKf74l",
  "targetEmail": "user@example.com"
}
```

### Response Data yang Dikirim via Email
```json
{
  "playlist": {
    "id": "playlist-Qbax5Oy7L8WKf74l",
    "name": "My Favorite Songs",
    "songs": [
      {
        "id": "song-Qbax5Oy7L8WKf74l",
        "title": "Bohemian Rhapsody",
        "performer": "Queen"
      },
      {
        "id": "song-Rbax6Py8M9XLg85m",
        "title": "Imagine",
        "performer": "John Lennon"
      }
    ]
  }
}
```

## 🚀 Instalasi dan Menjalankan

### Prerequisites
- Node.js (v14 atau lebih tinggi)
- RabbitMQ Server
- PostgreSQL Database (shared dengan OpenMusic API)
- SMTP Email Service

### 1. Install Dependencies
```bash
npm install
```

### 2. Konfigurasi Environment
```bash
cp .env.example .env
# Edit .env dengan konfigurasi yang sesuai
```

### 3. Menjalankan Service

**Development Mode:**
```bash
npm run start:dev
```

**Production Mode:**
```bash
npm start
```

**Linting:**
```bash
npm run lint
```

## 📁 Struktur Project

```
openmusic_consumer/
├── src/
│   ├── consumer.js          # Main consumer service
│   ├── MailSender.js        # Email service handler
│   └── PlaylistsService.js  # Database service
├── .env.example             # Environment template
├── .gitignore              # Git ignore rules
├── package.json            # Dependencies & scripts
└── README.md              # Documentation
```

## 🔧 Komponen Utama

### 1. Consumer Service (`consumer.js`)
- Mengelola koneksi RabbitMQ
- Memproses message dari queue
- Koordinasi antara database dan email service

### 2. Playlists Service (`PlaylistsService.js`)
- Koneksi ke PostgreSQL database
- Query playlist dan songs data
- Data formatting untuk export

### 3. Mail Sender (`MailSender.js`)
- SMTP email configuration
- Email template dan formatting
- Attachment handling

## 🔗 Hubungan dengan OpenMusic API

### Database Sharing
Consumer service mengakses database yang sama dengan OpenMusic API untuk:
- Membaca data playlist
- Mengambil informasi songs
- Memastikan data consistency

### Message Flow
1. **OpenMusic API** menerima request export dari user
2. **API** memvalidasi request dan user authorization
3. **API** mengirim message ke RabbitMQ queue
4. **Consumer Service** memproses message secara asynchronous
5. **Consumer** mengirim email dengan hasil export

## 📊 Monitoring dan Logging

### Console Logging
Service menyediakan detailed logging untuk:
- RabbitMQ connection status
- Message processing progress
- Email delivery status
- Error handling dan debugging

### Log Output Example
```
Connecting to RabbitMQ: amqp://localhost
Connected to RabbitMQ successfully
Channel created successfully
Queue 'export:playlists' asserted successfully
Prefetch set to 1
Received message: YES
Processing export for playlist: playlist-Qbax5Oy7L8WKf74l
Target email: user@example.com
Retrieved playlist: My Favorite Songs with 15 songs
Email sent successfully
```

## 🛠️ Dependencies

### Production Dependencies
- **amqplib** (^0.10.3): RabbitMQ client untuk Node.js
- **dotenv** (^16.0.3): Environment variables management
- **nodemailer** (^6.9.1): Email sending library
- **pg** (^8.11.3): PostgreSQL client

### Development Dependencies
- **eslint** (^8.35.0): Code linting dan formatting
- **nodemon** (^2.0.20): Development auto-restart

## 🔒 Security Considerations

- Environment variables untuk sensitive data
- Database connection dengan proper credentials
- Email authentication dengan app passwords
- Message acknowledgment untuk data integrity
- Input validation untuk message payload

## 🤝 Kontribusi

Layanan ini merupakan bagian dari submission Dicoding "Belajar Fundamental Back-End dengan JavaScript". Untuk kontribusi atau pertanyaan, silakan merujuk ke repository utama [OpenMusic API](https://github.com/mdafaardiansyah/Dicoding-Proyek-OpenMusic-API).

---

**Related Repository:** [OpenMusic API - Main Service](https://github.com/mdafaardiansyah/Dicoding-Proyek-OpenMusic-API)