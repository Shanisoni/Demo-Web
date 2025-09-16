#!/bin/bash

# Demo Web App Deployment Script
# This script helps deploy the application to various platforms

set -e

echo "🚀 Demo Web App Deployment Script"
echo "=================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Functions
print_status() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

print_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

# Check if required tools are installed
check_dependencies() {
    print_status "Checking dependencies..."
    
    if ! command -v node &> /dev/null; then
        print_error "Node.js is not installed"
        exit 1
    fi
    
    if ! command -v npm &> /dev/null; then
        print_error "npm is not installed"
        exit 1
    fi
    
    print_success "Dependencies check passed"
}

# Install all dependencies
install_dependencies() {
    print_status "Installing dependencies..."
    
    npm install
    cd client && npm install && cd ..
    
    print_success "Dependencies installed"
}

# Build the application
build_app() {
    print_status "Building application..."
    
    cd client
    npm run build
    cd ..
    
    print_success "Application built successfully"
}

# Run tests
run_tests() {
    print_status "Running tests..."
    
    npm test
    
    print_success "Tests completed"
}

# Deploy to Vercel
deploy_vercel() {
    print_status "Deploying to Vercel..."
    
    if ! command -v vercel &> /dev/null; then
        print_warning "Vercel CLI not found. Installing..."
        npm install -g vercel
    fi
    
    # Check if .env exists
    if [ ! -f ".env" ]; then
        print_warning "No .env file found. Creating from template..."
        cp env.example .env
        print_warning "Please update .env with your actual configuration"
    fi
    
    vercel --prod
    
    print_success "Deployed to Vercel"
}

# Deploy to Heroku
deploy_heroku() {
    print_status "Deploying to Heroku..."
    
    if ! command -v heroku &> /dev/null; then
        print_error "Heroku CLI not found. Please install it first."
        exit 1
    fi
    
    # Create Procfile if it doesn't exist
    if [ ! -f "Procfile" ]; then
        echo "web: node server/index.js" > Procfile
        print_status "Created Procfile"
    fi
    
    # Initialize git if needed
    if [ ! -d ".git" ]; then
        git init
        git add .
        git commit -m "Initial commit"
    fi
    
    # Create Heroku app if needed
    if ! heroku apps:info &> /dev/null; then
        heroku create demo-web-app-$(date +%s)
    fi
    
    # Set environment variables
    heroku config:set NODE_ENV=production
    heroku config:set LOG_LEVEL=info
    
    # Deploy
    git push heroku main
    
    print_success "Deployed to Heroku"
}

# Setup production environment
setup_production() {
    print_status "Setting up production environment..."
    
    # Create necessary directories
    mkdir -p logs data uploads
    
    # Set proper permissions
    chmod 755 logs data uploads
    
    # Create production .env if it doesn't exist
    if [ ! -f ".env.production" ]; then
        cp env.example .env.production
        print_warning "Please update .env.production with production values"
    fi
    
    print_success "Production environment setup complete"
}

# Start production server
start_production() {
    print_status "Starting production server..."
    
    export NODE_ENV=production
    
    # Use PM2 if available, otherwise use node directly
    if command -v pm2 &> /dev/null; then
        pm2 start server/index.js --name "demo-web-app"
        print_success "Started with PM2"
    else
        print_warning "PM2 not found. Starting with node..."
        node server/index.js
    fi
}

# Show help
show_help() {
    echo "Usage: $0 [COMMAND]"
    echo ""
    echo "Commands:"
    echo "  install     Install all dependencies"
    echo "  build       Build the application"
    echo "  test        Run tests"
    echo "  vercel      Deploy to Vercel"
    echo "  heroku      Deploy to Heroku"
    echo "  setup       Setup production environment"
    echo "  start       Start production server"
    echo "  full        Full deployment (install, build, test)"
    echo "  help        Show this help message"
    echo ""
    echo "Examples:"
    echo "  $0 full           # Complete build and test"
    echo "  $0 vercel         # Deploy to Vercel"
    echo "  $0 setup && $0 start  # Setup and start production"
}

# Main script logic
case "$1" in
    "install")
        check_dependencies
        install_dependencies
        ;;
    "build")
        build_app
        ;;
    "test")
        run_tests
        ;;
    "vercel")
        check_dependencies
        install_dependencies
        build_app
        deploy_vercel
        ;;
    "heroku")
        check_dependencies
        install_dependencies
        build_app
        deploy_heroku
        ;;
    "setup")
        setup_production
        ;;
    "start")
        start_production
        ;;
    "full")
        check_dependencies
        install_dependencies
        build_app
        run_tests
        print_success "Full deployment preparation complete"
        ;;
    "help"|"--help"|"-h")
        show_help
        ;;
    "")
        print_error "No command specified"
        show_help
        exit 1
        ;;
    *)
        print_error "Unknown command: $1"
        show_help
        exit 1
        ;;
esac

print_success "Script completed successfully!"
