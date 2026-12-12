FROM node:24-slim AS build
RUN npm install -g pnpm@12.29.0
# Dependency install scripts skip developer-only setup (git hooks) when they see CI.
ENV CI=true
# The store lives in a cache that outlives the build, so packages are downloaded once.
ENV npm_config_store_dir=/pnpm-store
WORKDIR /repo
# Dependencies come from the lockfile alone: a change in the code does not download them again.
COPY pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=pnpm-store,target=/pnpm-store pnpm fetch
COPY . .
RUN --mount=type=cache,id=pnpm-store,target=/pnpm-store pnpm install --offline --frozen-lockfile --filter api...
RUN pnpm --filter api build
RUN --mount=type=cache,id=pnpm-store,target=/pnpm-store pnpm --filter api --prod deploy --legacy /out && cp -r apps/api/dist apps/api/drizzle /out/

FROM node:24-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /out .
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --retries=5 \
  CMD node -e "fetch('http://127.0.0.1:3000/v1/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "dist/main.js"]
