# 🚀 Quick Start Guide

Get the Demo Web App up and running in minutes!

## Prerequisites

- Node.js 18+ installed
- npm or yarn package manager

## 1-Minute Setup

### Windows Users
```bash
# Run the setup script
setup.bat
```

### Mac/Linux Users  
```bash
# Make deploy script executable
chmod +x scripts/deploy.sh

# Run full setup
./scripts/deploy.sh full
```

### Manual Setup
```bash
# Install dependencies
npm run install-all

# Copy environment file
cp env.example .env

# Start development server
npm run dev
```

## 🌐 Access the Application

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000
- **Health Check**: http://localhost:5000/health

## 📊 Generate Traffic (Optional)

In a separate terminal:
```bash
npm run generate-traffic
```

This will simulate realistic user behavior and generate logs.

## 🔧 Configuration

Edit `.env` file to customize:

```bash
# Log forwarding (replace with your API)
LOG_FORWARDING_URL=https://your-log-server.com/api/logs
LOG_FORWARDING_API_KEY=your-api-key

# Enable/disable features
LOG_FORWARDING_ENABLED=true
LOG_LEVEL=info
```

## 📝 Default Demo Users

The system generates demo users automatically. You can also use:
- **Email**: demo@demoshop.com  
- **Password**: demo123

## 🎯 Key Features to Test

1. **E-commerce Flow**
   - Browse products → Add to cart → Checkout → Place order

2. **Blog Experience**  
   - Read posts → Leave comments → Browse categories

3. **User Management**
   - Register → Login → Update profile → View orders

4. **Analytics**
   - All actions generate detailed logs
   - Check `/logs` directory for log files
   - Monitor console for forwarded logs

## 🚀 Deploy to Production

### Vercel (Recommended)
```bash
npm install -g vercel
vercel --prod
```

### Other Platforms
```bash
# Build for production
npm run build

# Start production server  
npm start
```

## 📚 Need Help?

- Check the full [README.md](README.md) for detailed documentation
- Review the API endpoints in the README
- Check the logs directory for debugging

## 🎉 You're All Set!

Your demo e-commerce and blog website is now running with comprehensive logging and analytics. Every user action generates structured logs that can be forwarded to your log analysis system.

Happy coding! 🚀
