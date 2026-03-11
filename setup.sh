#!/bin/bash
# =============================================================================
# RevealIQ - PlanetHoster NOC Quick Setup Script
# =============================================================================
# This script automates the initial setup process for RevealIQ on PlanetHoster
# Run this script after uploading files to your PlanetHoster NOC instance
# =============================================================================

set -e

echo "========================================"
echo "RevealIQ Setup Script"
echo "========================================"

# Check Node.js version
echo ""
echo "Checking Node.js version..."
node_version=$(node --version)
echo "Node.js version: $node_version"

# Check if required files exist
echo ""
echo "Checking required files..."
if [ ! -f "server.js" ]; then
    echo "ERROR: server.js not found. Make sure you extracted all files."
    exit 1
fi

if [ ! -d ".next" ]; then
    echo "ERROR: .next directory not found. Make sure you extracted all files."
    exit 1
fi

if [ ! -f ".env" ]; then
    echo "WARNING: .env file not found."
    if [ -f ".env.template" ]; then
        echo "Creating .env from .env.template..."
        cp .env.template .env
        echo "Please edit .env with your actual values."
    elif [ -f ".env.example" ]; then
        echo "Creating .env from .env.example..."
        cp .env.example .env
        echo "Please edit .env with your actual values."
    else
        echo "ERROR: No .env template found."
        exit 1
    fi
fi

echo "All required files present."

# Install dependencies
echo ""
echo "Installing dependencies..."
if [ -f "yarn.lock" ]; then
    yarn install --production
else
    npm install --production
fi

# Generate Prisma client
echo ""
echo "Generating Prisma client..."
npx prisma generate

# Database setup prompt
echo ""
echo "========================================"
echo "Database Setup"
echo "========================================"
echo ""
read -p "Do you want to initialize the database schema? (y/n): " init_db
if [ "$init_db" = "y" ] || [ "$init_db" = "Y" ]; then
    echo "Pushing schema to database..."
    npx prisma db push
    echo "Database schema initialized."
    
    read -p "Do you want to seed initial data? (y/n): " seed_db
    if [ "$seed_db" = "y" ] || [ "$seed_db" = "Y" ]; then
        echo "Seeding database..."
        npx tsx scripts/seed.ts
        echo "Database seeded."
    fi
fi

echo ""
echo "========================================"
echo "Setup Complete!"
echo "========================================"
echo ""
echo "Next steps:"
echo "1. Verify your .env file has correct values"
echo "2. In N0C panel, set startup file to: server.js"
echo "3. Start the application from N0C panel"
echo "4. Access your app at your configured domain"
echo ""
echo "Default test credentials (if seeded):"
echo "  Email: john@doe.com"
echo "  Password: johndoe123"
echo ""
