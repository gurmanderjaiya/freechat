# ChatConnect - Messaging & Calling App

A full-featured messaging and calling application with text chat, voice calls, video calls, online status, read receipts, and file sharing.

## Architecture

```
GitHub
      │
      ├───────────┴────────────┐
      │                        │
      ▼                        ▼
Cloudflare Pages            Oracle Cloud VM
(React + Vite)         (Express + Socket.IO)
                               │
                               ▼
                        PostgreSQL
```

## Features

- **Real-time messaging** with Socket.IO
- **Voice & Video calls** via WebRTC
- **Online status** tracking
- **Read receipts** (double checkmarks)
- **Typing indicators**
- **File sharing** (images, videos, documents)
- **Contact management**
- **PWA support** (installable on mobile)

## Tech Stack

| Layer | Technology | Hosting |
|-------|-----------|---------|
| Frontend | React 18, Vite, TailwindCSS | Cloudflare Pages |
| Backend | Node.js, Express, Socket.IO | Oracle Cloud VM |
| Database | PostgreSQL (Prisma ORM) | Oracle Cloud VM |
| Cache | Redis (optional) | Oracle Cloud VM |

## Local Development

### Prerequisites
- Node.js 18+
- PostgreSQL (or SQLite for quick start)
- Redis (optional)

### Setup

```bash
# Clone the repo
git clone https://github.com/yourusername/calling-appp.git
cd calling-appp

# Install dependencies
npm install
cd server && npm install
cd ../client && npm install

# Setup database (SQLite for local dev)
cd server
cp .env.example .env  # or create .env with:
# DATABASE_URL="file:./dev.db"
# JWT_SECRET="dev-secret"
# JWT_REFRESH_SECRET="dev-refresh-secret"
# CORS_ORIGIN="http://localhost:5173"

npx prisma migrate dev --name init

# Start development servers
cd ..
npm run dev
```

### Local URLs
- Frontend: http://localhost:5173
- Backend: http://localhost:3001

## Deployment

### Frontend (Cloudflare Pages)

1. Push code to GitHub
2. Go to [Cloudflare Pages](https://dash.cloudflare.com/)
3. Create new project → Connect to GitHub
4. Set build settings:
   - Build command: `cd client && npm install && npm run build`
   - Build output directory: `client/dist`
5. Add environment variable:
   - `VITE_API_URL` = `https://your-backend-domain.com`

### Backend (Oracle Cloud VM)

1. SSH into your Oracle Cloud VM
2. Run the deployment script:
   ```bash
   curl -sL https://raw.githubusercontent.com/yourusername/calling-appp/main/deploy-backend.sh | bash
   ```
3. Or manually:
   ```bash
   # Install Node.js, PostgreSQL, Redis
   sudo apt update && sudo apt upgrade -y
   curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
   sudo apt install -y nodejs postgresql redis-server nginx

   # Setup database
   sudo -u postgres psql -c "CREATE USER callingapp WITH PASSWORD 'your_password';"
   sudo -u postgres psql -c "CREATE DATABASE calling_app OWNER callingapp;"

   # Clone and setup app
   cd /opt
   sudo git clone https://github.com/yourusername/calling-appp.git
   cd calling-appp/server
   npm install
   npx prisma migrate deploy

   # Configure .env with your database credentials and CORS_ORIGIN
   # Start with PM2
   pm2 start npx --name "chatconnect-api" -- tsx src/index.ts
   pm2 save && pm2 startup
   ```

4. Configure Nginx reverse proxy (see `deploy-backend.sh`)
5. Setup SSL with Let's Encrypt:
   ```bash
   sudo apt install certbot python3-certbot-nginx
   sudo certbot --nginx -d your-domain.com
   ```

## Environment Variables

### Server (.env)
```env
DATABASE_URL="postgresql://user:pass@localhost:5432/calling_app?schema=public"
REDIS_URL="redis://localhost:6379"
JWT_SECRET="your-secret-key"
JWT_REFRESH_SECRET="your-refresh-secret"
JWT_EXPIRES_IN="7d"
JWT_REFRESH_EXPIRES_IN="30d"
PORT=3001
CORS_ORIGIN="https://your-app.pages.dev"
```

### Client (.env.production)
```env
VITE_API_URL=https://your-backend-domain.com
```

## API Endpoints

### Auth
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `POST /api/auth/refresh` - Refresh token
- `GET /api/auth/me` - Get current user
- `GET /api/auth/search?q=` - Search users

### Conversations
- `GET /api/conversations` - List conversations
- `POST /api/conversations` - Create conversation
- `GET /api/conversations/:id` - Get conversation

### Messages
- `GET /api/messages/:conversationId` - Get messages
- `POST /api/messages/:conversationId/read` - Mark as read

### Contacts
- `GET /api/contacts` - List contacts
- `POST /api/contacts` - Add contact
- `DELETE /api/contacts/:contactId` - Remove contact

### Uploads
- `POST /api/uploads` - Upload file

## Socket Events

### Client → Server
- `message:send` - Send message
- `message:read` - Mark as read
- `typing:start` / `typing:stop` - Typing indicators
- `call:initiate` - Start a call
- `call:accept` - Accept call
- `call:reject` - Reject call
- `call:end` - End call
- `signal:ice` / `signal:sdp` - WebRTC signaling

### Server → Client
- `message:new` - New message received
- `message:read` - Messages read
- `user:online` / `user:offline` - Presence
- `call:incoming` - Incoming call
- `call:accepted` / `call:rejected` / `call:ended` - Call status
