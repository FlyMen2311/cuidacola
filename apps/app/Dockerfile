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
# Expo inlines EXPO_PUBLIC_* while building, so the address of the API and the Google button are decided
# here, not at run time: an image is built for one environment.
ARG EXPO_PUBLIC_API_URL=http://localhost:3000
ENV EXPO_PUBLIC_API_URL=$EXPO_PUBLIC_API_URL
ARG EXPO_PUBLIC_GOOGLE_SIGN_IN=false
ENV EXPO_PUBLIC_GOOGLE_SIGN_IN=$EXPO_PUBLIC_GOOGLE_SIGN_IN
RUN --mount=type=cache,id=pnpm-store,target=/pnpm-store pnpm install --offline --frozen-lockfile --filter app...
RUN pnpm --filter app build
# Only what the server needs to run, without the build tools.
RUN --mount=type=cache,id=pnpm-store,target=/pnpm-store --mount=type=cache,id=pnpm-metadata,target=/pnpm-cache pnpm --filter app deploy --prod --prefer-offline /out

# The web is rendered on the server (spec 005): Node, not nginx.
FROM node:24-slim
# The server renders the pages at run time and reads these from its environment, while the browser bundle
# has them inlined: both must say the same or the page does not match what the browser draws and React
# refuses to hydrate it. So the image carries the values it was built with.
ARG EXPO_PUBLIC_API_URL=http://localhost:3000
ARG EXPO_PUBLIC_GOOGLE_SIGN_IN=false
ENV EXPO_PUBLIC_API_URL=$EXPO_PUBLIC_API_URL EXPO_PUBLIC_GOOGLE_SIGN_IN=$EXPO_PUBLIC_GOOGLE_SIGN_IN
ENV NODE_ENV=production PORT=8080
WORKDIR /app
COPY --from=build /out/node_modules ./node_modules
COPY --from=build /repo/apps/app/dist ./dist
COPY --from=build /repo/apps/app/server.mjs ./server.mjs
COPY --from=build /repo/apps/app/app-links.mjs ./app-links.mjs
COPY --from=build /repo/apps/app/precompressed.mjs ./precompressed.mjs
USER node
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --retries=5 CMD node -e "fetch('http://127.0.0.1:8080/healthz').then((r)=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "server.mjs"]
