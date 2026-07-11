# ChatConnect - Messaging & Calling App

A full-featured messaging and calling application with text chat, voice calls, video calls, online status, read receipts, and file sharing.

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

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, TailwindCSS |
| Backend | Node.js, Express, Socket.IO |
| Database | PostgreSQL (Prisma ORM) |
| Cache | Redis |
| Calling | WebRTC |

## Prerequisites

- Node.js 18+
- PostgreSQL
- Redis

## Setup

### 1. Install dependencies

```bash
npm install
cd server && npm install
cd ../client && npm install
```

### 2. Configure environment

Edit `server/.env` with your database credentials:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/calling_app?schema=public"
REDIS_URL="redis://localhost:6379"
JWT_SECRET="your-secret-key"
```

### 3. Setup database

```bash
cd server
npx prisma migrate dev --name init
```

### 4. Start development servers

```bash
# Terminal 1 - Backend
cd server && npm run dev

# Terminal 2 - Frontend
cd client && npm run dev
```

### 5. Open the app

Visit http://localhost:5173

## Project Structure

```
calling appp/
├── server/                 # Backend
│   ├── prisma/            # Database schema
│   └── src/
│       ├── config/        # Database, Redis, env
│       ├── middleware/     # Auth, error handling
│       ├── routes/        # REST API
│       ├── services/      # Business logic
│       └── socket/        # WebSocket handlers
├── client/                 # Frontend
│   └── src/
│       ├── components/    # React components
│       ├── contexts/      # Auth, Socket, Call
│       ├── pages/         # Page components
│       └── types/         # TypeScript types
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
