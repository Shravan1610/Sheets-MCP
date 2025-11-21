#!/bin/bash

# Google Sheets MCP Setup Script
# This script helps you set up the Google Sheets MCP Server step by step

set -e

echo "================================================"
echo "Google Sheets MCP Server Setup"
echo "================================================"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if credentials.json exists
echo "Step 1: Checking for credentials.json..."
if [ ! -f "credentials.json" ]; then
    echo -e "${RED}❌ credentials.json not found!${NC}"
    echo ""
    echo "Please follow these steps:"
    echo "1. Go to https://console.cloud.google.com"
    echo "2. Create or select a project"
    echo "3. Enable Google Sheets API"
    echo "4. Create OAuth Desktop App credentials"
    echo "5. Download and save as credentials.json"
    echo ""
    exit 1
else
    echo -e "${GREEN}✅ credentials.json found${NC}"
fi

# Check if Node.js is installed
echo ""
echo "Step 2: Checking for Node.js..."
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js not found!${NC}"
    echo "Please install Node.js 18+ from https://nodejs.org"
    exit 1
else
    NODE_VERSION=$(node -v)
    echo -e "${GREEN}✅ Node.js ${NODE_VERSION} found${NC}"
fi

# Install npm dependencies
echo ""
echo "Step 3: Installing dependencies..."
if [ ! -d "node_modules" ]; then
    npm install
    echo -e "${GREEN}✅ Dependencies installed${NC}"
else
    echo -e "${GREEN}✅ Dependencies already installed${NC}"
fi

# Check if token.json exists
echo ""
echo "Step 4: Checking for token.json..."
if [ ! -f "token.json" ]; then
    echo -e "${YELLOW}⚠️  token.json not found${NC}"
    echo ""
    echo "Running authentication script..."
    echo ""
    node auth.js
else
    echo -e "${GREEN}✅ token.json found${NC}"
    echo ""
    read -p "Do you want to re-authenticate? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        node auth.js
    fi
fi

# Check if Docker is installed
echo ""
echo "Step 5: Checking for Docker..."
if ! command -v docker &> /dev/null; then
    echo -e "${RED}❌ Docker not found!${NC}"
    echo "Please install Docker Desktop from https://www.docker.com/products/docker-desktop"
    exit 1
else
    DOCKER_VERSION=$(docker --version)
    echo -e "${GREEN}✅ ${DOCKER_VERSION}${NC}"
fi

# Build Docker image
echo ""
echo "Step 6: Building Docker image..."
read -p "Build Docker image now? (Y/n): " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Nn]$ ]]; then
    docker build -t google-sheets-mcp .
    echo -e "${GREEN}✅ Docker image built successfully${NC}"
else
    echo -e "${YELLOW}⚠️  Skipped Docker build${NC}"
fi

# Create MCP catalog directory
echo ""
echo "Step 7: Setting up MCP catalog..."
mkdir -p ~/.docker/mcp/catalogs

# Check OS for correct path
if [[ "$OSTYPE" == "darwin"* ]]; then
    MCP_PATH="$HOME/.docker/mcp"
    CLAUDE_CONFIG="$HOME/Library/Application Support/Claude/claude_desktop_config.json"
elif [[ "$OSTYPE" == "msys" || "$OSTYPE" == "win32" ]]; then
    MCP_PATH="$HOME\\.docker\\mcp"
    CLAUDE_CONFIG="$APPDATA\\Claude\\claude_desktop_config.json"
else
    MCP_PATH="$HOME/.docker/mcp"
    CLAUDE_CONFIG="$HOME/.config/Claude/claude_desktop_config.json"
fi

# Create catalog file
cat > ~/.docker/mcp/catalogs/custom.yaml << 'EOF'
version: 2
name: custom
displayName: Custom MCP Servers

registry:
  google-sheets:
    description: "Google Sheets integration with OAuth"
    title: "Google Sheets"
    type: server
    dateAdded: "2025-01-01T00:00:00Z"
    image: google-sheets-mcp:latest
    ref: ""
    tools:
      - name: read_sheet
      - name: write_sheet
      - name: append_sheet
      - name: create_sheet
      - name: create_spreadsheet
      - name: get_spreadsheet_info
      - name: clear_range
      - name: format_cells
    metadata:
      category: productivity
      tags:
        - spreadsheets
        - google
        - data
EOF

echo -e "${GREEN}✅ MCP catalog created${NC}"

# Print next steps
echo ""
echo "================================================"
echo -e "${GREEN}Setup Complete!${NC}"
echo "================================================"
echo ""
echo "Next steps:"
echo ""
echo "1. Configure Claude Desktop:"
echo "   Edit: $CLAUDE_CONFIG"
echo ""
echo "   Add the MCP gateway configuration (see GUIDE.md)"
echo ""
echo "2. Restart Claude Desktop completely"
echo ""
echo "3. Test with Claude:"
echo "   \"What Google Sheets tools do you have?\""
echo ""
echo "For detailed instructions, see GUIDE.md"
echo ""
