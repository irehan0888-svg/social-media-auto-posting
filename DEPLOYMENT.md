# ContentMachine 365 - Deployment Guide

This guide covers deploying ContentMachine 365 to production.

## Prerequisites

- Domain name (e.g., `contentmachine.com`)
- SSL certificates (Let's Encrypt or paid)
- Stripe account for payments
- AWS account (or S3-compatible storage)
- Social Media Developer accounts for OAuth

## Environment Variables

### Backend (.env)

```bash
# App Settings
PROJECT_NAME="ContentMachine 365"
API_V1_STR="/api/v1"

# Security (generate with: openssl rand -hex 32)
SECRET_KEY="your-super-secret-key-here"
ACCESS_TOKEN_EXPIRE_MINUTES=10080
ALGORITHM="HS256"

# Database
DATABASE_URL="postgresql://postgres:secure_password@localhost:5432/contentmachine"

# Redis
REDIS_URL="redis://:secure_redis_password@localhost:6379/0"

# AI Providers
OPENAI_API_KEY="sk-..."
ANTHROPIC_API_KEY="sk-ant-..."

# Storage (AWS S3)
AWS_ACCESS_KEY_ID="AKIA..."
AWS_SECRET_ACCESS_KEY="..."
S3_BUCKET_NAME="contentmachine-media"
AWS_REGION="us-east-1"

# Stripe
STRIPE_SECRET_KEY="sk_live_..."
STRIPE_PUBLISHABLE_KEY="pk_live_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
STRIPE_PRICE_STARTER_MONTHLY="price_..."
STRIPE_PRICE_STARTER_YEARLY="price_..."
STRIPE_PRICE_PROFESSIONAL_MONTHLY="price_..."
STRIPE_PRICE_PROFESSIONAL_YEARLY="price_..."
STRIPE_PRICE_AGENCY_MONTHLY="price_..."
STRIPE_PRICE_AGENCY_YEARLY="price_..."

# Social Media OAuth
FACEBOOK_APP_ID="..."
FACEBOOK_APP_SECRET="..."
INSTAGRAM_APP_ID="..."
INSTAGRAM_APP_SECRET="..."
LINKEDIN_CLIENT_ID="..."
LINKEDIN_CLIENT_SECRET="..."
TWITTER_CLIENT_ID="..."
TWITTER_CLIENT_SECRET="..."
PINTEREST_CLIENT_ID="..."
PINTEREST_CLIENT_SECRET="..."
GOOGLE_CLIENT_ID="..."
GOOGLE_CLIENT_SECRET="..."
```

### Frontend (.env.production)

```bash
BACKEND_URL=https://api.yourdomain.com
NEXT_PUBLIC_BACKEND_URL=https://api.yourdomain.com
```

## Production Deployment with Docker

### 1. Prepare the Server

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Create app directory
mkdir -p /opt/contentmachine
cd /opt/contentmachine
```

### 2. Clone Repository

```bash
git clone https://github.com/yourusername/contentmachine-365.git
cd contentmachine-365
```

### 3. Configure Environment

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.production

# Edit with your production values
nano backend/.env
nano frontend/.env.production
```

### 4. SSL Certificates

```bash
# Using Let's Encrypt
sudo apt install certbot
sudo certbot certonly --standalone -d yourdomain.com -d www.yourdomain.com

# Copy certificates for nginx
mkdir -p nginx/ssl
sudo cp /etc/letsencrypt/live/yourdomain.com/fullchain.pem nginx/ssl/
sudo cp /etc/letsencrypt/live/yourdomain.com/privkey.pem nginx/ssl/
sudo chown -R $USER:$USER nginx/ssl/
```

### 5. Nginx Configuration

Update `nginx/nginx.conf` with your domain:

```nginx
server_name yourdomain.com www.yourdomain.com;
```

### 6. Deploy

```bash
# Build and start all services
docker-compose -f docker-compose.prod.yml up -d --build

# Check logs
docker-compose -f docker-compose.prod.yml logs -f
```

### 7. Initialize Database

```bash
# Run migrations
docker-compose -f docker-compose.prod.yml exec backend alembic upgrade head

# Create default plans
docker-compose -f docker-compose.prod.yml exec backend python -c "
from app.db.session import SessionLocal
from app.services.billing_service import initialize_plans
db = SessionLocal()
initialize_plans(db)
"
```

### 7. Set up Stripe Webhooks

In Stripe Dashboard:
1. Go to Developers > Webhooks
2. Add endpoint: `https://api.yourdomain.com/api/v1/billing/webhook`
3. Select events:
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_succeeded`
   - `invoice.payment_failed`
4. Copy signing secret to `STRIPE_WEBHOOK_SECRET`

### 8. Configure Social Media OAuth

For each platform, add these redirect URIs:

- **Facebook/Instagram**: `https://api.yourdomain.com/api/v1/social/callback/facebook`
- **LinkedIn**: `https://api.yourdomain.com/api/v1/social/callback/linkedin`
- **Twitter/X**: `https://api.yourdomain.com/api/v1/social/callback/twitter`
- **Pinterest**: `https://api.yourdomain.com/api/v1/social/callback/pinterest`
- **YouTube**: `https://api.yourdomain.com/api/v1/social/callback/youtube`

## Production Checklist

### Security
- [ ] Strong SECRET_KEY generated
- [ ] Database password secured
- [ ] Redis password set
- [ ] CORS origins restricted to your domain
- [ ] SSL/TLS certificates installed
- [ ] Security headers configured
- [ ] Rate limiting enabled
- [ ] Stripe webhook secret configured
- [ ] Environment files not in git

### Performance
- [ ] Database indexes created
- [ ] Redis caching configured
- [ ] CDN for static assets
- [ ] Gzip compression enabled
- [ ] Database connection pooling
- [ ] Background workers scaled

### Monitoring
- [ ] Health check endpoint: `/health`
- [ ] Log aggregation (ELK/Datadog)
- [ ] Error tracking (Sentry)
- [ ] Uptime monitoring
- [ ] Database backup schedule

## Database Backups

```bash
# Automated backup script
cat > /opt/backup.sh << 'EOF'
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
docker exec contentmachine-postgres-prod pg_dump -U postgres contentmachine | gzip > /backups/contentmachine_$DATE.sql.gz
# Keep only last 30 days
find /backups -name "contentmachine_*.sql.gz" -mtime +30 -delete
EOF

chmod +x /opt/backup.sh

# Add to crontab (daily at 2 AM)
echo "0 2 * * * /opt/backup.sh" | crontab -
```

## Scaling

### Horizontal Scaling

```yaml
# docker-compose.prod.yml
deploy:
  replicas: 3
  resources:
    limits:
      memory: 1G
    reservations:
      memory: 512M
```

### Celery Workers

```bash
# Scale workers based on queue depth
docker-compose -f docker-compose.prod.yml up -d --scale celery-worker=3
```

## Mobile App Build (EAS)

```bash
cd mobile
npm install -g eas-cli
eas login
eas build:configure
eas build --platform all
```

## Desktop App Build (Tauri)

```bash
cd desktop
npm install
npm run tauri:build
```

## Health Checks

```bash
# Check all services
curl https://api.yourdomain.com/health
curl https://yourdomain.com/

# Check individual services
docker-compose -f docker-compose.prod.yml ps
docker-compose -f docker-compose.prod.yml logs backend
docker-compose -f docker-compose.prod.yml logs celery-worker
docker-compose -f docker-compose.prod.yml logs celery-beat
```

## Troubleshooting

### Common Issues

1. **Database connection failed**
   - Check DATABASE_URL
   - Ensure PostgreSQL is healthy

2. **Redis connection failed**
   - Check REDIS_URL and password
   - Ensure Redis is healthy

3. **Stripe webhook failing**
   - Verify webhook URL accessible
   - Check STRIPE_WEBHOOK_SECRET matches

4. **OAuth redirect mismatch**
   - Verify redirect URIs in developer consoles
   - Check HTTPS vs HTTP

5. **Celery tasks not executing**
   - Check Redis connection
   - Check worker logs: `docker logs contentmachine-celery-prod`

## Rollback Procedure

```bash
# Rollback to previous version
docker-compose -f docker-compose.prod.yml pull
docker-compose -f docker-compose.prod.yml up -d --scale backend=0
# Wait for new containers
docker-compose -f docker-compose.prod.yml up -d --scale backend=2
# Remove old
docker-compose -f docker-compose.prod.yml up -d --scale backend=1
```

## Support

For deployment issues:
- Check logs: `docker-compose logs -f [service]`
- Monitor resource usage: `docker stats`
- Database queries: `docker exec -it contentmachine-postgres-prod psql -U postgres -d contentmachine`