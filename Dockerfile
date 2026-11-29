FROM node:22-alpine

WORKDIR /app

# Copy package definition files
COPY package.json package-lock.json ./

# Install project dependencies
RUN npm install

# Copy application source code
COPY . .

# Expose Vite development server port
EXPOSE 5173

# Start development server with host flag for container network access
CMD ["npm", "run", "dev", "--", "--host"]
