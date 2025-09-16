@echo off
echo 🚀 Demo Web App Setup Script (Windows)
echo =====================================

:: Colors for Windows
:: Note: Windows doesn't support colored output easily in batch files

echo.
echo ℹ️  Setting up Demo Web Application...

:: Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed. Please install Node.js first.
    echo    Download from: https://nodejs.org/
    pause
    exit /b 1
)

:: Check if npm is installed
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ npm is not installed. Please install Node.js with npm.
    pause
    exit /b 1
)

echo ✅ Node.js and npm are installed

:: Install dependencies
echo.
echo ℹ️  Installing dependencies...
echo.

call npm install
if %errorlevel% neq 0 (
    echo ❌ Failed to install server dependencies
    pause
    exit /b 1
)

cd client
call npm install
if %errorlevel% neq 0 (
    echo ❌ Failed to install client dependencies
    pause
    exit /b 1
)
cd ..

echo ✅ Dependencies installed successfully

:: Create environment file
echo.
echo ℹ️  Setting up environment configuration...

if not exist ".env" (
    copy "env.example" ".env"
    echo ✅ Created .env file from template
    echo ⚠️  Please update .env with your actual configuration
) else (
    echo ℹ️  .env file already exists
)

:: Create necessary directories
echo.
echo ℹ️  Creating necessary directories...

if not exist "logs" mkdir logs
if not exist "data" mkdir data  
if not exist "uploads" mkdir uploads

echo ✅ Directories created

:: Build the application
echo.
echo ℹ️  Building the application...

cd client
call npm run build
if %errorlevel% neq 0 (
    echo ❌ Failed to build client application
    pause
    exit /b 1
)
cd ..

echo ✅ Application built successfully

:: Show completion message
echo.
echo 🎉 Setup completed successfully!
echo.
echo 📝 Next steps:
echo    1. Update .env file with your configuration
echo    2. Run 'npm run dev' to start development server
echo    3. Visit http://localhost:3000 to see the application
echo    4. Visit http://localhost:5000 for API endpoints
echo.
echo 🚀 To start the application:
echo    npm run dev
echo.
echo 📊 To generate traffic:
echo    npm run generate-traffic
echo.
echo 📚 For more information, see README.md
echo.

pause
