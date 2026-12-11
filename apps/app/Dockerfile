FROM node:24-slim AS build
RUN npm install -g pnpm@12.29.0
# Dependency install scripts skip developer-only setup (git hooks) when they see CI.
ENV CI=true
WORKDIR /repo
COPY . .
RUN pnpm install --frozen-lockfile --filter app...
RUN pnpm --filter app build

FROM nginxinc/nginx-unprivileged:1.30-alpine
COPY apps/app/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repo/apps/app/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --retries=5 CMD wget -q -O /dev/null http://127.0.0.1:8080/
