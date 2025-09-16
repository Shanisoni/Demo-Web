# 🚀 Vercel Log Drain Configuration

This guide shows how to set up Vercel log draining for the Demo Web App to forward logs to your external log ingestion API.

## 📋 Prerequisites

1. Vercel account with the project deployed
2. External log ingestion API endpoint
3. API key for authentication

## 🔧 Setup Steps

### 1. Deploy to Vercel

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy the project
vercel --prod
```

### 2. Configure Environment Variables

In your Vercel dashboard, add these environment variables:

```bash
# Log Drain Configuration
LOG_DRAIN_URL=https://your-log-server.com/api/logs
LOG_DRAIN_TOKEN=your-api-key-here

# Application Configuration
NODE_ENV=production
LOG_LEVEL=info

# Frontend URL (for CORS)
FRONTEND_URL=https://your-app.vercel.app

# Optional: Additional logging
LOG_FORWARDING_ENABLED=true
LOG_FORWARDING_URL=https://your-log-server.com/api/logs
LOG_FORWARDING_API_KEY=your-api-key-here
```

### 3. Vercel Log Drain Setup

#### Option A: Using Vercel CLI

```bash
# Create a log drain
vercel logs --follow

# Or create a custom log drain
vercel logs --follow --format=json | curl -X POST \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d @- \
  https://your-log-server.com/api/logs
```

#### Option B: Using Vercel Dashboard

1. Go to your project in Vercel dashboard
2. Navigate to **Settings** → **Functions**
3. Scroll down to **Log Drains**
4. Click **Add Log Drain**
5. Configure:
   - **Name**: Demo Web App Logs
   - **URL**: `https://your-log-server.com/api/logs`
   - **Secret**: Your API key
   - **Sample Rate**: 100% (or adjust as needed)

### 4. Custom Log Drain Implementation

The application includes a custom log drain that automatically forwards logs when deployed on Vercel:

```javascript
// server/utils/vercelLogger.js
// Automatically detects Vercel environment and forwards logs
```

## 📊 Log Format

Logs are sent in NDJSON format with the following structure:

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
  "userAgent": "Mozilla/5.0...",
  "ip": "192.168.1.1",
  "userId": "user_123",
  "requestId": "req_456"
}
```

## 🔍 Log Types

The application generates these types of logs:

### HTTP Requests
- All API calls with timing and metadata
- Request/response headers
- User agent and IP information
- Response times and status codes

### Business Events
- User registrations and logins
- Product views and purchases
- Cart operations
- Blog post views and comments
- Search queries

### Security Events
- Authentication attempts
- Rate limit violations
- Suspicious activities
- Access control violations

### Performance Metrics
- Response times
- Database query times
- Memory usage
- Error rates

### Application Events
- Health checks
- Startup/shutdown events
- Configuration changes
- System alerts

## 🚀 Testing Log Draining

### 1. Deploy and Test

```bash
# Deploy to Vercel
vercel --prod

# Test the application
curl https://your-app.vercel.app/health

# Generate traffic
npm run generate-traffic
```

### 2. Monitor Logs

```bash
# View Vercel logs
vercel logs --follow

# Check your log ingestion API
curl -H "Authorization: Bearer YOUR_API_KEY" \
  https://your-log-server.com/api/logs
```

### 3. Verify Log Forwarding

Check your log ingestion API to ensure logs are being received with the correct format.

## 🔧 Troubleshooting

### Common Issues

1. **Logs not appearing in your API**
   - Check LOG_DRAIN_URL and LOG_DRAIN_TOKEN
   - Verify your API endpoint is accessible
   - Check Vercel function logs for errors

2. **Rate limiting issues**
   - Adjust batch size and flush interval
   - Check your API rate limits
   - Monitor Vercel function execution time

3. **Log format issues**
   - Verify your API accepts NDJSON format
   - Check Content-Type headers
   - Validate JSON structure

### Debug Commands

```bash
# Check Vercel function logs
vercel logs --follow

# Test log drain endpoint
curl -X POST \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d '{"test": "log"}' \
  https://your-log-server.com/api/logs

# Monitor application health
curl https://your-app.vercel.app/health
```

## 📈 Monitoring and Alerting

### Set up monitoring for:

1. **Log Volume**: Track log ingestion rates
2. **Error Rates**: Monitor application errors
3. **Performance**: Track response times
4. **Security**: Monitor security events
5. **Business Metrics**: Track user activities

### Recommended Alerts:

- High error rates (>5%)
- Slow response times (>2s)
- Security event spikes
- Log ingestion failures
- High memory usage

## 🎯 Production Considerations

1. **Log Retention**: Configure appropriate retention policies
2. **Sampling**: Adjust log sampling rates for high-volume deployments
3. **Filtering**: Filter out noise logs in production
4. **Aggregation**: Set up log aggregation and analysis
5. **Backup**: Ensure log data is backed up

## 📚 Additional Resources

- [Vercel Log Drains Documentation](https://vercel.com/docs/concepts/functions/log-drains)
- [Vercel Environment Variables](https://vercel.com/docs/concepts/projects/environment-variables)
- [Vercel Functions Monitoring](https://vercel.com/docs/concepts/functions/monitoring)

---

**Your Demo Web App is now configured for enterprise-grade log draining on Vercel!** 🚀

All logs will be automatically forwarded to your external log ingestion API in real-time, providing comprehensive observability for your application.
