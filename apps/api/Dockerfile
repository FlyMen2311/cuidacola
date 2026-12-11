FROM node:24-slim AS build
RUN npm install -g pnpm@12.29.0
# Dependency install scripts skip developer-only setup (git hooks) when they see CI.
ENV CI=true
WORKDIR /repo
COPY . .
RUN pnpm install --frozen-lockfile --filter api...
RUN pnpm --filter api build
RUN pnpm --filter api --prod deploy --legacy /out && cp -r apps/api/dist apps/api/drizzle /out/

FROM node:24-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /out .
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --retries=5 \
  CMD node -e "fetch('http://127.0.0.1:3000/v1/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "dist/main.js"]
