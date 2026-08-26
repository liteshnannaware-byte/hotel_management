# Multi-Stage Production Dockerfile for SARKAR HOTEL POS System
FROM node:20-alpine AS builder

WORKDIR /app/client
COPY client/package*.json ./
RUN npm install
COPY client/ ./
RUN npm run build

FROM node:20-alpine AS runner

WORKDIR /app
ENV NODE_ENV=production
ENV PORT=5000

# Copy Server Dependencies
WORKDIR /app/server
COPY server/package*.json ./
RUN npm install --only=production
COPY server/ ./

# Copy built frontend assets to client/dist
COPY --from=builder /app/client/dist /app/client/dist

WORKDIR /app/server

EXPOSE 5000

CMD ["node", "index.js"]
