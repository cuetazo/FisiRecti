# ---------- Base ----------
FROM node:20-alpine AS base
WORKDIR /app
ENV PUPPETEER_SKIP_DOWNLOAD=true

# ---------- Desarrollo (hot reload) ----------
FROM base AS dev
RUN apk add --no-cache chromium nss freetype harfbuzz ca-certificates ttf-freefont
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
EXPOSE 3000
CMD ["npm", "run", "dev"]

# ---------- Build ----------
FROM base AS build
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# ---------- Producción ----------
FROM node:20-alpine AS prod
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build /app/public ./public
COPY --from=build /app/data ./data
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/scripts/worker.cjs ./scripts/worker.cjs
COPY --from=build /app/node_modules/nodemailer ./node_modules/nodemailer
EXPOSE 3000
CMD ["node", "server.js"]
