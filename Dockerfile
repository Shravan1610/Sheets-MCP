# Use Node.js slim image
FROM node:20-slim

# Set working directory
WORKDIR /app

# Set environment variables for runtime (will set NODE_ENV=production after build)
ENV TOKEN_PATH=/app/token.json
ENV CREDENTIALS_PATH=/app/credentials.json

# Copy package files first for better caching
COPY package*.json ./
COPY tsconfig.json ./

# Install ALL dependencies (including dev for build)
RUN npm ci

# Copy source code
COPY src/ ./src/

# Copy authentication files
COPY credentials.json token.json ./

# Build TypeScript
RUN npm run build

# Remove dev dependencies after build and set production mode
RUN npm prune --production
ENV NODE_ENV=production

# Create non-root user (use different UID to avoid conflicts)
RUN useradd -m -u 1001 mcpuser && \
    chown -R mcpuser:mcpuser /app

# Switch to non-root user
USER mcpuser

# Run the server
CMD ["node", "dist/index.js"]
