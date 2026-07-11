# Build
npm run build

# Deploy to Cloudflare Pages
# Option 1: Using Wrangler CLI
npx wrangler pages deploy dist --project-name=chatconnect

# Option 2: Connect GitHub repo in Cloudflare Dashboard
# - Go to Cloudflare Pages
# - Create new project
# - Connect to GitHub
# - Set build command: cd client && npm install && npm run build
# - Set build output directory: client/dist
# - Set environment variables if needed
