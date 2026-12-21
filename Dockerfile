FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json* ./
COPY server/package.json ./server/
COPY client/package.json ./client/
COPY prisma ./prisma/

RUN npm install

COPY . .
RUN npx prisma generate
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/package.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/server/dist ./server/dist
COPY --from=builder /app/server/src/generated ./server/src/generated
COPY --from=builder /app/client/dist ./client/dist

RUN mkdir -p /app/data /app/uploads

EXPOSE 5000
CMD ["sh", "-c", "npx prisma migrate deploy && node server/dist/index.js"]
