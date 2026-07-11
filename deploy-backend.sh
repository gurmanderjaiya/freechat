#!/bin/bash

# ChatConnect Backend Deployment Script for Oracle Cloud VM
# Run this on your Oracle Cloud VM

set -e

echo "=== ChatConnect Backend Deployment ==="

# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Install PostgreSQL
sudo apt install -y postgresql postgresql-contrib

# Install Redis (optional, for better presence tracking)
sudo apt install -y redis-server
sudo systemctl enable redis-server
sudo systemctl start redis-server

# Configure PostgreSQL
sudo -u postgres psql -c "CREATE USER callingapp WITH PASSWORD 'your_secure_password';"
sudo -u postgres psql -c "CREATE DATABASE calling_app OWNER callingapp;"
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE calling_app TO callingapp;"

# Install PM2 for process management
sudo npm install -g pm2

# Setup application
cd /opt
sudo git clone https://github.com/yourusername/calling-appp.git
cd calling-appp/server

# Install dependencies
npm install

# Setup environment
cat > .env << EOF
DATABASE_URL="postgresql://callingapp:your_secure_password@localhost:5432/calling_app?schema=public"
REDIS_URL="redis://localhost:6379"
JWT_SECRET="$(openssl rand -hex 32)"
JWT_REFRESH_SECRET="$(openssl rand -hex 32)"
JWT_EXPIRES_IN="7d"
JWT_REFRESH_EXPIRES_IN="30d"
PORT=3001
UPLOAD_DIR="uploads"
MAX_FILE_SIZE=52428800
CORS_ORIGIN="https://your-app.pages.dev"
EOF

# Run migrations
npx prisma migrate deploy

# Generate Prisma client
npx prisma generate

# Start with PM2
pm2 start npx --name "chatconnect-api" -- tsx src/index.ts
pm2 save
pm2 startup

# Setup nginx (reverse proxy)
sudo apt install -y nginx

sudo cat > /etc/nginx/sites-available/chatconnect << 'EOF'
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
EOF

sudo ln -s /etc/nginx/sites-available/chatconnect /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx

echo "=== Deployment Complete ==="
echo "Backend is running on port 3001"
echo "Update CORS_ORIGIN in .env with your Cloudflare Pages URL"
