#!/bin/bash

# Ubuntu 24.04 VPS Build Script for Github Html Preview Extension
set -e

echo "--- Starting Build Process ---"

# 1. Check for .env file
if [ ! -f .env ]; then
    echo "Error: .env file not found!"
    echo "Please create a .env file based on .env.example and configure your domains."
    exit 1
fi

# 2. Install Node.js and npm if not present (Ubuntu 24.04)
if ! command -v node &> /dev/null; then
    echo "Node.js not found. Installing Node.js..."
    apt update
    apt install -y nodejs npm
fi

# 3. Install dependencies
echo "Installing npm dependencies..."
npm install
npm install dotenv --save-dev
chown -R $SUDO_USER:$SUDO_USER .

# 4. Build the extension
echo "Building the extension..."
npm run build

if [ -d "dist" ]; then
    echo "--- Build Successful! ---"
    echo "The extension is ready in the 'dist' directory."
    echo "You can now download the 'dist' folder to your local machine and load it into Chrome."
else
    echo "Error: Build failed, 'dist' directory not created."
    exit 1
fi
