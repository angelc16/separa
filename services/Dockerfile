# Feeder + keeper de Separa (Railway detecta este Dockerfile con Root Directory = services).
FROM oven/bun:1.3.14
WORKDIR /app
COPY package.json package-lock.json ./
RUN bun install --production
COPY src ./src
ENV NODE_ENV=production
CMD ["bun", "run", "src/worker.ts"]
