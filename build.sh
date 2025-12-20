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
    echo "Node.js not found. Attempting to install Node.js via apt."

    # Wait for other apt/dpkg processes to finish, but don't wait forever
    max_wait=120
    waited=0
    interval=3
    while pgrep -x apt >/dev/null 2>&1 || pgrep -x apt-get >/dev/null 2>&1 || pgrep -x dpkg >/dev/null 2>&1; do
        if [ "$waited" -ge "$max_wait" ]; then
            echo "Timed out waiting for apt/dpkg lock. Please retry later or install Node.js manually."
            exit 1
        fi
        echo "Waiting for other package managers to finish... ($waited/$max_wait)"
        sleep $interval
        waited=$((waited + interval))
    done

    export DEBIAN_FRONTEND=noninteractive
    apt-get update -y
    apt-get install -y --no-install-recommends nodejs npm || {
        echo "apt install failed. Falling back to installing Node via nvm for the non-root user."

        # Try to install nvm+node for the non-root user (do not run nvm as root)
        if command -v curl >/dev/null 2>&1; then
            user="${SUDO_USER:-$(whoami)}"
            if [ "$user" = "root" ]; then
                echo "Cannot install nvm as root. Please install Node.js manually and re-run this script."
                exit 1
            fi

            su - "$user" -c "export NVM_DIR=\"\$HOME/.nvm\" && \
                curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.5/install.sh | bash && \
                . \"\$HOME/.nvm/nvm.sh\" && nvm install --lts"
        else
            echo "curl not found. Please install Node.js manually and re-run this script."
            exit 1
        fi
    }
fi

# 3. Install dependencies
echo "Installing npm dependencies..."
user="${SUDO_USER:-$(whoami)}"
project_dir=$(pwd)

# Install as the non-root user when possible to avoid permission issues
if [ "$user" != "root" ]; then
    echo "Running npm install as user: $user in $project_dir"
    su - "$user" -c "cd \"$project_dir\" && npm install --no-audit --no-fund"
    su - "$user" -c "cd \"$project_dir\" && npm install dotenv --save-dev --no-audit --no-fund"
else
    npm install --no-audit --no-fund
    npm install dotenv --save-dev --no-audit --no-fund
fi

# Ensure files are owned by the intended user
chown -R "$user":"$user" .

# 4. Build the extension
echo "Building the extension..."
if [ "$user" != "root" ]; then
    echo "Running build as user: $user"
    su - "$user" -c "cd \"$project_dir\" && npm run build"
else
    npm run build
fi

if [ -d "dist" ]; then
    echo "--- Build Successful! ---"
    echo "The extension is ready in the 'dist' directory."
    echo "You can now download the 'dist' folder to your local machine and load it into Chrome."
else
    echo "Error: Build failed, 'dist' directory not created."
    exit 1
fi
