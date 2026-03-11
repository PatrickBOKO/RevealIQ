# RevealIQ - PlanetHoster NOC Deployment Guide

## Table of Contents
1. [Prerequisites](#prerequisites)
2. [Deployment Package Contents](#deployment-package-contents)
3. [Step-by-Step Deployment](#step-by-step-deployment)
4. [Environment Variables Configuration](#environment-variables-configuration)
5. [Database Setup](#database-setup)
6. [Post-Deployment Configuration](#post-deployment-configuration)
7. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### PlanetHoster NOC Requirements
- **Node.js Version**: 18.x or higher (recommended: 20.x LTS)
- **Database**: PostgreSQL 14+ (can use PlanetHoster's managed PostgreSQL or external)
- **Memory**: Minimum 512MB RAM allocated
- **Disk Space**: At least 500MB for application

### Required Services
- PostgreSQL database (included in most NOC plans)
- Domain with SSL certificate (Let's Encrypt available on PlanetHoster)

---

## Deployment Package Contents

```
revealiq-deploy/
├── .next/                  # Next.js compiled application
│   ├── server/            # Server-side rendering files
│   └── static/            # Static assets (JS, CSS)
├── public/                # Public assets (icons, manifest)
│   ├── icons/            # PWA icons
│   └── manifest.json     # PWA manifest
├── server.js             # Next.js standalone server entry point
├── package.json          # Node.js dependencies
├── .env.example          # Environment variables template
└── DEPLOYMENT_GUIDE.md   # This file
```

---

## Step-by-Step Deployment

### Step 1: Access PlanetHoster NOC Dashboard

1. Log in to your PlanetHoster account
2. Navigate to **N0C** (Node Optimized Cloud) panel
3. Select your application or create a new Node.js application

### Step 2: Upload Application Files

**Option A: Using File Manager**
1. Open File Manager in N0C panel
2. Navigate to your application root directory
3. Upload the entire `revealiq-deploy.zip` package
4. Extract the archive

**Option B: Using SFTP**
```bash
# Connect via SFTP
sftp your_username@your_domain.com

# Navigate to app directory
cd /path/to/your/app

# Upload files
put -r revealiq-deploy/*
```

**Option C: Using Git (if configured)**
```bash
git clone your-repository-url .
```

### Step 3: Install Dependencies

In N0C terminal or SSH:

```bash
# Navigate to app directory
cd /path/to/your/app

# Install production dependencies
npm install --production

# Or using yarn
yarn install --production
```

### Step 4: Configure Environment Variables

1. Copy the environment template:
```bash
cp .env.example .env
```

2. Edit `.env` with your actual values (see [Environment Variables](#environment-variables-configuration))

**Using N0C Environment Variables Panel:**
1. Go to **Settings** > **Environment Variables**
2. Add each variable from `.env.example`
3. Save changes

### Step 5: Generate Prisma Client

```bash
# Generate Prisma client for database access
npx prisma generate
```

### Step 6: Database Migration

```bash
# Push schema to database (creates tables)
npx prisma db push

# (Optional) Seed initial data
npm run db:seed
# or
npx tsx scripts/seed.ts
```

### Step 7: Configure Node.js Application in N0C

1. Go to **Node.js App** section in N0C
2. Set the following:
   - **Node.js Version**: 20.x (or latest LTS)
   - **Application Mode**: Production
   - **Application URL**: Your domain
   - **Application Root**: Path to your app directory
   - **Application Startup File**: `server.js`
   - **Port**: 3000 (or as assigned by PlanetHoster)

### Step 8: Start the Application

1. Click **Run** or **Start** in N0C Node.js panel
2. Monitor the logs for any startup errors
3. Access your application at your configured domain

---

## Environment Variables Configuration

### Required Variables

| Variable | Description | Example |
|----------|-------------|----------|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://user:pass@host:5432/db` |
| `NEXTAUTH_SECRET` | Session encryption key (32+ chars) | Generated via `openssl rand -base64 32` |
| `NEXTAUTH_URL` | Your production URL | `https://yourdomain.com` |
| `NODE_ENV` | Environment mode | `production` |

### Optional Variables (for full functionality)

| Variable | Description | Service |
|----------|-------------|--------|
| `ABACUSAI_API_KEY` | Email notifications API | Abacus.AI |
| `WEB_APP_ID` | Application identifier | Abacus.AI |
| `NOTIF_ID_*` | Notification type IDs | Abacus.AI |
| `AWS_*` | S3 storage configuration | AWS S3 |
| `PAYFAST_*` | Payment gateway config | PayFast |

### Generating NEXTAUTH_SECRET

```bash
# On Linux/Mac
openssl rand -base64 32

# Or using Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

---

## Database Setup

### Option 1: PlanetHoster Managed PostgreSQL

1. In N0C, go to **Databases** > **PostgreSQL**
2. Create a new database
3. Note the connection details:
   - Host: Usually `localhost` or internal IP
   - Port: `5432`
   - Database name
   - Username
   - Password

4. Construct your `DATABASE_URL`:
```
postgresql://username:password@localhost:5432/database_name?connect_timeout=15
```

### Option 2: External PostgreSQL (e.g., Neon, Supabase, Railway)

1. Create a PostgreSQL database on your provider
2. Get the connection string
3. Add `?connect_timeout=15` if not present
4. Set as `DATABASE_URL`

### Database Schema Initialization

```bash
# Push schema to database
npx prisma db push

# Verify tables were created
npx prisma studio
```

### Seed Initial Data (Optional)

```bash
# Create default admin user and sample data
npx tsx scripts/seed.ts
```

Default credentials after seeding:
- **Email**: john@doe.com
- **Password**: johndoe123

---

## Post-Deployment Configuration

### SSL/HTTPS Setup

1. In N0C, go to **Security** > **SSL Certificates**
2. Enable **Let's Encrypt** for free SSL
3. Ensure your domain points to PlanetHoster nameservers
4. Update `NEXTAUTH_URL` to use `https://`

### Domain Configuration

1. Point your domain's A record to PlanetHoster IP
2. Or configure nameservers to PlanetHoster's
3. Wait for DNS propagation (up to 48 hours)

### PWA (Progressive Web App) Setup

The app includes PWA support. Ensure:
- SSL is enabled (required for service workers)
- `public/manifest.json` is accessible
- `public/icons/` contains app icons

### PayFast Webhook Configuration

For payment processing:
1. Log in to PayFast dashboard
2. Go to **Settings** > **Integration**
3. Set Notify URL: `https://yourdomain.com/api/payments/webhook`
4. Set Cancel URL: `https://yourdomain.com/billing?cancelled=true`
5. Set Return URL: `https://yourdomain.com/billing?success=true`

---

## Application Features

### Core Features
- **Dashboard**: KPIs, charts, follow-up lists
- **Pipeline Management**: Kanban board, deal tracking
- **CRM**: Contacts and Organizations management
- **Import**: CSV data import
- **Multi-language**: English, French, Spanish
- **PWA**: Installable on mobile devices

### Enterprise Features
- **Workspace Isolation**: Multi-tenant data separation
- **Settings Page**: Profile, language, notifications, security
- **Password Reset**: Email-based password recovery
- **Payment Notifications**: Email confirmations for payments
- **Billing**: PayFast integration with subscription plans

---

## Troubleshooting

### Application Won't Start

1. **Check logs in N0C panel**
2. **Verify environment variables**:
```bash
node -e "console.log(process.env.DATABASE_URL ? 'DB OK' : 'DB MISSING')"
```
3. **Check Node.js version**:
```bash
node --version  # Should be 18+
```

### Database Connection Errors

1. **Test connection**:
```bash
npx prisma db pull
```

2. **Check DATABASE_URL format**:
   - Ensure no special characters are unescaped
   - Verify host, port, credentials

3. **Check firewall/network**:
   - Ensure database port is accessible
   - Whitelist PlanetHoster IPs if using external DB

### Authentication Issues

1. **Verify NEXTAUTH_URL** matches your actual domain
2. **Check NEXTAUTH_SECRET** is set and consistent
3. **Clear browser cookies** and retry

### Static Files Not Loading

1. Verify `.next/static/` exists
2. Check `public/` folder is present
3. Ensure file permissions allow read access

### Common Error Codes

| Error | Cause | Solution |
|-------|-------|----------|
| `ECONNREFUSED` | Database unreachable | Check DATABASE_URL, firewall |
| `NEXTAUTH_URL required` | Missing env var | Set NEXTAUTH_URL |
| `404 on static files` | Missing .next/static | Re-upload or rebuild |
| `500 Internal Error` | Runtime error | Check N0C logs |

---

## Maintenance Commands

### Restart Application
```bash
# Via N0C panel: Click Restart
# Or via PM2 (if configured)
pm2 restart all
```

### View Logs
```bash
# Check N0C Application Logs panel
# Or if using PM2
pm2 logs
```

### Update Application
```bash
# Stop application first
# Upload new build files
# Run prisma generate (if schema changed)
npx prisma generate
npx prisma db push
# Start application
```

### Database Backup
```bash
# Using pg_dump
pg_dump -U username database_name > backup.sql

# Or via PlanetHoster backup tools
```

---

## Support

For PlanetHoster-specific issues:
- **Documentation**: https://www.planethoster.com/en/Knowledge-Base
- **Support**: Contact PlanetHoster support

For RevealIQ application issues:
- Check application logs in N0C panel
- Review this deployment guide
- Verify all environment variables are set correctly

---

## Quick Reference

### Minimum Required Commands
```bash
# 1. Upload files to server
# 2. Install dependencies
npm install --production

# 3. Configure environment
cp .env.example .env
# Edit .env with your values

# 4. Setup database
npx prisma generate
npx prisma db push

# 5. Start (via N0C panel)
# Entry point: server.js
```

### Health Check Endpoints
- Home: `https://yourdomain.com/`
- Login: `https://yourdomain.com/login`
- API Test: `https://yourdomain.com/api/auth/providers`
