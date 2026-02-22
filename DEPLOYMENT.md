# Deployment Guide

This guide covers deploying both the **Backend Server** and the **Browser Extension** for the FlashTip project.

---

## 📋 Table of Contents

1. [Backend Deployment](#backend-deployment)
2. [Extension Deployment](#extension-deployment)
3. [Environment Configuration](#environment-configuration)
4. [Post-Deployment Checklist](#post-deployment-checklist)

---

## 🚀 Backend Deployment

The backend is a Node.js/Express server that handles Solana transactions, creator lookups, and tip recording.

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- A deployment platform account (see options below)

### Option 1: Deploy to Railway

1. **Install Railway CLI** (optional, or use web interface):
   ```bash
   npm i -g @railway/cli
   railway login
   ```

2. **Initialize Railway project**:
   ```bash
   cd backend
   railway init
   ```

3. **Set environment variables** in Railway dashboard:
   - `PORT` (optional, Railway auto-assigns)
   - `NODE_ENV=production`

4. **Deploy**:
   ```bash
   railway up
   ```
   Or connect your GitHub repo and enable auto-deploy.

5. **Get your backend URL** (e.g., `https://your-app.railway.app`)

### Option 2: Deploy to Render

1. **Create a new Web Service** on [Render](https://render.com)

2. **Connect your repository** or deploy from:
   - Build Command: `cd backend && npm install`
   - Start Command: `cd backend && npm run dev` (or `node server.js`)

3. **Set environment variables**:
   - `NODE_ENV=production`
   - `PORT` (Render auto-assigns, but you can set it)

4. **Deploy** - Render will automatically deploy on every push to main branch

5. **Get your backend URL** (e.g., `https://your-app.onrender.com`)

### Option 3: Deploy to Heroku

1. **Install Heroku CLI**:
   ```bash
   npm install -g heroku
   heroku login
   ```

2. **Create Heroku app**:
   ```bash
   cd backend
   heroku create your-app-name
   ```

3. **Set environment variables**:
   ```bash
   heroku config:set NODE_ENV=production
   ```

4. **Deploy**:
   ```bash
   git push heroku main
   ```

5. **Get your backend URL** (e.g., `https://your-app-name.herokuapp.com`)

### Option 4: Deploy to VPS (DigitalOcean, AWS EC2, etc.)

1. **SSH into your server**

2. **Install Node.js**:
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
   sudo apt-get install -y nodejs
   ```

3. **Clone your repository**:
   ```bash
   git clone <your-repo-url>
   cd backend_hacklytics/backend
   ```

4. **Install dependencies**:
   ```bash
   npm install --production
   ```

5. **Set up environment variables** (create `.env` file):
   ```env
   PORT=3001
   NODE_ENV=production
   ```

6. **Use PM2 for process management**:
   ```bash
   npm install -g pm2
   pm2 start server.js --name flashtip-backend
   pm2 save
   pm2 startup  # Follow instructions to enable auto-start on reboot
   ```

7. **Set up Nginx reverse proxy** (optional but recommended):
   ```nginx
   server {
       listen 80;
       server_name your-domain.com;

       location / {
           proxy_pass http://localhost:3001;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```

8. **Set up SSL with Let's Encrypt**:
   ```bash
   sudo apt install certbot python3-certbot-nginx
   sudo certbot --nginx -d your-domain.com
   ```

### Option 5: Deploy to Vercel (Serverless)

1. **Install Vercel CLI**:
   ```bash
   npm i -g vercel
   ```

2. **Create `vercel.json` in backend folder**:
   ```json
   {
     "version": 2,
     "builds": [
       {
         "src": "server.js",
         "use": "@vercel/node"
       }
     ],
     "routes": [
       {
         "src": "/(.*)",
         "dest": "server.js"
       }
     ]
   }
   ```

3. **Deploy**:
   ```bash
   cd backend
   vercel
   ```

### Database Setup (Production)

⚠️ **Important**: The current backend uses in-memory storage. For production, you should set up a database.

**Recommended: PostgreSQL with Supabase or Railway PostgreSQL**

1. **Create a PostgreSQL database** (via Supabase, Railway, or your VPS)

2. **Install database dependencies**:
   ```bash
   cd backend
   npm install pg
   ```

3. **Update `server.js`** to use PostgreSQL instead of in-memory Maps

4. **Set database environment variables**:
   ```env
   DATABASE_URL=postgresql://user:password@host:port/database
   ```

---

## 🌐 Extension Deployment

The extension is a Chrome/Edge browser extension (Manifest V3) that works on YouTube.

### Prerequisites

- Chrome Web Store Developer account ($5 one-time fee)
- Or use Edge Add-ons (free)

### Step 1: Update Backend URL

Before deploying, update the backend URL in the extension:

1. **Edit `src/content.js`**:
   ```javascript
   // Change from:
   const BACKEND_URL = "http://localhost:3001";
   
   // To your production backend URL:
   const BACKEND_URL = "https://your-backend-url.com";
   ```

2. **Update `manifest.json`**:
   ```json
   "host_permissions": [
     "https://www.youtube.com/*",
     "https://your-backend-url.com/*"  // Update this
   ]
   ```

### Step 2: Prepare Extension Package

1. **Create a production build folder** (optional, but recommended):
   ```bash
   # Create a clean directory
   mkdir extension-build
   
   # Copy necessary files
   cp manifest.json extension-build/
   cp -r src extension-build/
   ```

2. **Remove development files** (if any):
   - Remove any `.env` files
   - Remove test files
   - Ensure no localhost URLs remain

3. **Create a ZIP file**:
   ```bash
   # On Windows (PowerShell):
   Compress-Archive -Path manifest.json,src -DestinationPath extension.zip
   
   # On Mac/Linux:
   zip -r extension.zip manifest.json src/
   ```

### Step 3: Deploy to Chrome Web Store

1. **Go to [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)**

2. **Click "New Item"**

3. **Upload your ZIP file**

4. **Fill in store listing**:
   - Name: "Tip with SOL" (or your preferred name)
   - Description: Describe your extension
   - Screenshots: Add screenshots of the extension in action
   - Icons: Use the icons from `src/icons/`
   - Category: Productivity or Social & Communication

5. **Set visibility**:
   - Unlisted: For testing (only people with link can install)
   - Public: For public release

6. **Submit for review** (takes 1-3 business days)

### Step 4: Deploy to Edge Add-ons (Alternative)

1. **Go to [Edge Add-ons Developer Dashboard](https://partner.microsoft.com/dashboard/microsoftedge/overview)**

2. **Submit your extension** (similar process to Chrome)

3. **Edge accepts Chrome extensions**, so you can use the same package

### Step 5: Self-Hosting Extension (Advanced)

If you don't want to use Chrome Web Store:

1. **Host extension files** on your server or GitHub Pages

2. **Users install via Developer Mode**:
   - Go to `chrome://extensions/`
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select the extension folder

⚠️ **Note**: Self-hosted extensions require users to enable Developer Mode, which shows a warning.

---

## ⚙️ Environment Configuration

### Backend Environment Variables

Create a `.env` file in the `backend` folder (or set in your deployment platform):

```env
# Server Configuration
PORT=3001
NODE_ENV=production

# Database (if using PostgreSQL)
DATABASE_URL=postgresql://user:password@host:port/database

# Solana Network
SOLANA_NETWORK=devnet  # or mainnet-beta for production
SOLANA_RPC_URL=https://api.devnet.solana.com  # or mainnet RPC

# JWT Secret (if using authentication)
JWT_SECRET=your-secret-key-here

# CORS Origins (comma-separated)
ALLOWED_ORIGINS=https://www.youtube.com,chrome-extension://your-extension-id
```

### Extension Configuration

Update these files before building:

1. **`src/content.js`**: Update `BACKEND_URL`
2. **`manifest.json`**: Update `host_permissions` with your backend URL

---

## ✅ Post-Deployment Checklist

### Backend

- [ ] Backend is accessible via HTTPS
- [ ] CORS is configured correctly
- [ ] Environment variables are set
- [ ] Database is connected (if using one)
- [ ] Health endpoint works: `GET /api/health`
- [ ] Server logs are being monitored
- [ ] SSL certificate is valid (if using custom domain)

### Extension

- [ ] Backend URL is updated in `src/content.js`
- [ ] `manifest.json` has correct `host_permissions`
- [ ] Extension is published to Chrome Web Store (or Edge)
- [ ] Extension ID is noted (for future updates)
- [ ] Test extension with production backend
- [ ] Verify Solana transactions work on Devnet/Mainnet

### Testing

1. **Test backend endpoints**:
   ```bash
   # Health check
   curl https://your-backend-url.com/api/health
   
   # Creator lookup
   curl https://your-backend-url.com/api/creator/ChannelName
   ```

2. **Test extension**:
   - Install extension from store
   - Visit a YouTube video
   - Verify tip button appears
   - Test a small tip transaction

3. **Monitor logs**:
   - Check backend logs for errors
   - Check browser console for extension errors

---

## 🔄 Updating After Deployment

### Backend Updates

1. **Push changes to your repository**
2. **Redeploy** (auto-deploys if configured, or manually trigger)
3. **Verify** the new version is running

### Extension Updates

1. **Update version** in `manifest.json`:
   ```json
   "version": "1.0.1"
   ```

2. **Update backend URL** if changed

3. **Create new ZIP** with updated files

4. **Upload to Chrome Web Store**:
   - Go to your extension in Developer Dashboard
   - Click "Upload new package"
   - Upload the new ZIP
   - Submit for review (updates are usually faster)

---

## 🐛 Troubleshooting

### Backend Issues

**CORS Errors**:
- Ensure your backend URL is in the extension's `host_permissions`
- Check CORS middleware configuration in `server.js`

**Connection Refused**:
- Verify backend is running
- Check firewall/security group settings
- Verify PORT environment variable

**Database Connection Issues**:
- Check `DATABASE_URL` is correct
- Verify database is accessible from your server
- Check database credentials

### Extension Issues

**Extension Not Loading**:
- Check browser console for errors
- Verify manifest.json is valid (use Chrome's extension validator)
- Ensure all required files are included

**Backend Connection Fails**:
- Verify `BACKEND_URL` in `content.js` is correct
- Check `host_permissions` in `manifest.json`
- Ensure backend CORS allows extension origin

**Phantom Wallet Not Detected**:
- User needs to install Phantom extension
- Extension checks for `window.solana` object

---

## 📚 Additional Resources

- [Chrome Extension Documentation](https://developer.chrome.com/docs/extensions/)
- [Solana Web3.js Documentation](https://solana-labs.github.io/solana-web3.js/)
- [Express.js Deployment Guide](https://expressjs.com/en/advanced/best-practice-production.html)
- [Railway Documentation](https://docs.railway.app/)
- [Render Documentation](https://render.com/docs)

---

## 🔒 Security Considerations

1. **Use HTTPS** for backend (required for production)
2. **Validate all inputs** on backend
3. **Rate limiting** - Consider adding rate limiting to prevent abuse
4. **Authentication** - Protect admin endpoints (like `/api/creator` POST)
5. **Environment variables** - Never commit `.env` files
6. **Database security** - Use connection pooling and prepared statements
7. **CORS** - Only allow necessary origins

---

## 📝 Notes

- The backend currently uses **Solana Devnet**. For production, switch to **Mainnet**.
- In-memory storage will be lost on server restart. **Use a database for production**.
- Consider adding monitoring (e.g., Sentry, LogRocket) for production.
- Set up automated backups if using a database.

---

**Good luck with your deployment! 🚀**
