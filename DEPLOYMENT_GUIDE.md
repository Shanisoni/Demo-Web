# 🚀 Enterprise Deployment Guide

Complete guide for deploying the Demo Web App as a **normal enterprise web application** with **Vercel log draining**.

## 🏢 Enterprise Features Added

### ✅ **Enterprise-Grade Security**
- Advanced rate limiting (API, Auth, Search)
- Speed limiting to prevent abuse
- Comprehensive security headers
- Request ID tracking and correlation
- CORS protection with proper origins

### ✅ **Production Logging**
- Vercel-compatible logger with stdout output
- Automatic log draining to external APIs
- Structured NDJSON format
- Request/response correlation
- Performance monitoring

### ✅ **Enterprise Monitoring**
- Health checks with detailed metrics
- Business event tracking
- Security event monitoring
- Performance metrics
- Error tracking and alerting

## 🚀 Quick Deployment

### **Step 1: Install Dependencies**
```bash
npm install
cd client && npm install && cd ..
```

### **Step 2: Deploy to Vercel**
```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
vercel --prod
```

### **Step 3: Configure Log Draining**
1. Go to Vercel Dashboard → Your Project → Settings
2. Add Environment Variables:
   ```bash
   LOG_DRAIN_URL=https://your-log-server.com/api/logs
   LOG_DRAIN_TOKEN=your-api-key-here
   NODE_ENV=production
   FRONTEND_URL=https://your-app.vercel.app
   ```

3. Set up Log Drain:
   - Go to Functions → Log Drains
   - Add Log Drain with your API endpoint

## 🌐 **Access Your Enterprise App**

- **Website**: https://your-app.vercel.app
- **API**: https://your-app.vercel.app/api/health
- **Health Check**: https://your-app.vercel.app/health

## 📊 **Enterprise Logging**

### **Log Types Generated**
- **HTTP Requests**: All API calls with timing
- **Business Events**: User actions, purchases, registrations
- **Security Events**: Auth attempts, rate limiting
- **Performance Metrics**: Response times, memory usage
- **Application Events**: Health checks, errors

### **Log Format (NDJSON)**
```json
{
  "timestamp": "2024-01-15T10:30:00.123Z",
  "level": "info",
  "message": "HTTP Request",
  "service": "demo-web-app",
  "environment": "production",
  "vercel": true,
  "region": "iad1",
  "deployment": "demo-web-app.vercel.app",
  "type": "http_request",
  "method": "GET",
  "url": "/api/products",
  "statusCode": 200,
  "responseTime": 45,
  "requestId": "req_456"
}
```

## 🔧 **Enterprise Configuration**

### **Rate Limiting**
- **API**: 100 requests per 15 minutes
- **Auth**: 5 attempts per 15 minutes  
- **Search**: 20 searches per 5 minutes
- **Speed**: Slow down after 50 requests

### **Security Headers**
- Content Security Policy
- X-Frame-Options: DENY
- X-Content-Type-Options: nosniff
- X-XSS-Protection: 1; mode=block
- HSTS with preload

### **CORS Configuration**
- Production: Your Vercel domain
- Development: localhost:3000
- Credentials: Enabled
- Methods: GET, POST, PUT, DELETE, PATCH, OPTIONS

## 📈 **Monitoring & Analytics**

### **Built-in Metrics**
- Request/response times
- Error rates and types
- User activity patterns
- Business event tracking
- Security event monitoring

### **Health Check Endpoint**
```bash
curl https://your-app.vercel.app/health
```

Returns:
```json
{
  "status": "healthy",
  "timestamp": "2024-01-15T10:30:00.123Z",
  "uptime": 3600,
  "environment": "production",
  "memory": {...},
  "region": "iad1",
  "deployment": "demo-web-app.vercel.app"
}
```

## 🎯 **Testing Enterprise Features**

### **1. Rate Limiting Test**
```bash
# Test API rate limiting
for i in {1..110}; do
  curl https://your-app.vercel.app/api/products
done
```

### **2. Security Headers Test**
```bash
curl -I https://your-app.vercel.app/api/products
```

### **3. Log Generation Test**
```bash
# Generate traffic
npm run generate-traffic
```

### **4. Health Check Test**
```bash
curl https://your-app.vercel.app/health
```

## 🔍 **Troubleshooting**

### **Common Issues**

1. **Logs not draining**
   - Check LOG_DRAIN_URL and LOG_DRAIN_TOKEN
   - Verify Vercel Log Drain configuration
   - Check function logs: `vercel logs --follow`

2. **Rate limiting too strict**
   - Adjust limits in `server/middleware/enterprise.js`
   - Redeploy: `vercel --prod`

3. **CORS errors**
   - Update FRONTEND_URL environment variable
   - Check CORS configuration in `server/index.js`

### **Debug Commands**
```bash
# View Vercel logs
vercel logs --follow

# Check deployment status
vercel ls

# View function logs
vercel logs --follow --function=server/index.js
```

## 📚 **API Documentation**

### **Authentication Endpoints**
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user

### **Product Endpoints**
- `GET /api/products` - List products (with filtering)
- `GET /api/products/:id` - Get product details
- `GET /api/products/categories/list` - Get categories
- `GET /api/products/featured/list` - Get featured products

### **E-commerce Endpoints**
- `GET /api/cart` - Get user's cart
- `POST /api/cart/items` - Add item to cart
- `PUT /api/cart/items/:id` - Update item quantity
- `DELETE /api/cart/items/:id` - Remove item from cart
- `POST /api/orders` - Create new order
- `GET /api/orders` - Get user's orders

### **Blog Endpoints**
- `GET /api/blog` - List blog posts
- `GET /api/blog/:slug` - Get blog post
- `GET /api/blog/:id/comments` - Get post comments
- `POST /api/blog/:id/comments` - Add comment

### **Analytics Endpoints**
- `POST /api/analytics/track` - Track page view
- `POST /api/analytics/events` - Track custom event
- `GET /api/analytics/dashboard` - Get analytics data

## 🎉 **Success!**

Your **enterprise-grade demo web application** is now deployed with:

✅ **Production-ready security**  
✅ **Comprehensive logging**  
✅ **Vercel log draining**  
✅ **Rate limiting and monitoring**  
✅ **Health checks and metrics**  
✅ **Real-time log forwarding**  

The application behaves like a **normal enterprise web application** with all the logging and monitoring capabilities you need for your log product demonstration! 🚀

## 📞 **Support**

- Check the full [README.md](README.md) for detailed documentation
- Review [vercel-log-drain.md](vercel-log-drain.md) for log draining setup
- Check Vercel function logs for debugging
- Monitor your log ingestion API for received logs
