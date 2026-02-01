FROM node:18-alpine

# Install basic networking tools for healthchecks
RUN apk add --no-cache netcat-openbsd

WORKDIR /app

# Copy package files and install dependencies
COPY package*.json ./
RUN npm install

# Copy the rest of the project
COPY . .

# Expose the Hardhat node port
EXPOSE 8545