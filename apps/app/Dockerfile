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
# Expo inlines EXPO_PUBLIC_* while building, so the Google button is decided here, not at run time.
ARG EXPO_PUBLIC_GOOGLE_SIGN_IN=false
ENV EXPO_PUBLIC_GOOGLE_SIGN_IN=$EXPO_PUBLIC_GOOGLE_SIGN_IN
RUN --mount=type=cache,id=pnpm-store,target=/pnpm-store pnpm install --offline --frozen-lockfile --filter app...
RUN pnpm --filter app build
# Only what the server needs to run, without the build tools.
RUN --mount=type=cache,id=pnpm-store,target=/pnpm-store pnpm --filter app deploy --prod /out

# The web is rendered on the server (spec 005): Node, not nginx.
FROM node:24-slim
ENV NODE_ENV=production PORT=8080
WORKDIR /app
COPY --from=build /out/node_modules ./node_modules
COPY --from=build /repo/apps/app/dist ./dist
COPY --from=build /repo/apps/app/server.mjs ./server.mjs
USER node
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --retries=5 CMD node -e "fetch('http://127.0.0.1:8080/healthz').then((r)=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "server.mjs"]
