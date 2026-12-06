# Build stage: compile TypeScript
FROM node:26-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json tsconfig.build.json ./
COPY src ./src
RUN npm run build

# Run stage: production dependencies, compiled code and migrations only
FROM node:26-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist ./dist
COPY drizzle ./drizzle
USER node
EXPOSE 4000
# Pending migrations first, then the API; exec makes node PID 1 so it receives SIGTERM from docker stop
CMD ["sh", "-c", "node dist/db/migrate.js && exec node dist/index.js"]
