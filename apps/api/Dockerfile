FROM node:24-slim AS build
RUN npm install -g pnpm@12.29.0
# Dependency install scripts skip developer-only setup (git hooks) when they see CI.
ENV CI=true
# The store (packages) and the metadata of the registry live in caches that outlive the build, so each is
# downloaded once. `pnpm deploy` cannot run offline: it needs the metadata, which the second cache keeps.
# pnpm 12 reads only `pnpm_config_*` (the `npm_config_*` names are ignored and the store ends up outside the cache).
ENV pnpm_config_store_dir=/pnpm-store pnpm_config_cache_dir=/pnpm-cache
WORKDIR /repo
# Dependencies come from the lockfile alone: a change in the code does not download them again.
COPY pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=pnpm-store,target=/pnpm-store pnpm fetch
COPY . .
RUN --mount=type=cache,id=pnpm-store,target=/pnpm-store pnpm install --offline --frozen-lockfile --filter api...
RUN pnpm --filter api build
RUN --mount=type=cache,id=pnpm-store,target=/pnpm-store --mount=type=cache,id=pnpm-metadata,target=/pnpm-cache pnpm --filter api --prod deploy --legacy --prefer-offline /out && cp -r apps/api/dist apps/api/drizzle /out/

FROM node:24-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /out .
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --retries=5 \
  CMD node -e "fetch('http://127.0.0.1:3000/v1/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "dist/main.js"]
