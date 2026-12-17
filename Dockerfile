# syntax=docker/dockerfile:1

# Estágio base: Node 26 + pnpm. O Node 26 não traz mais o corepack, então o
# pnpm é instalado pelo npm na mesma versão do campo "packageManager".
FROM node:26-alpine AS base
RUN apk add --no-cache libc6-compat && npm install -g pnpm@12.29.0

# Estágio 1: Instalação de dependências
FROM base AS deps
WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

# Estágio 2: Compilação da aplicação
FROM base AS builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Argumentos de build para variáveis NEXT_PUBLIC (injetadas pelo Coolify)
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_CURRENT_YEAR
ARG NEXT_PUBLIC_CURRENT_SEMESTER

ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL
ENV NEXT_PUBLIC_CURRENT_YEAR=$NEXT_PUBLIC_CURRENT_YEAR
ENV NEXT_PUBLIC_CURRENT_SEMESTER=$NEXT_PUBLIC_CURRENT_SEMESTER
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production

RUN pnpm build

# Estágio 3: Imagem final de execução mínima
FROM node:26-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Cria usuário não-root por segurança
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

# Copia arquivos públicos e o bundle standalone otimizado
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

CMD ["node", "server.js"]
