# syntax=docker/dockerfile:1
# www.mgopee.me: static site built with Vite, served by unprivileged nginx.

# ---- build (runs on the build machine's own architecture; the output is plain files)
FROM --platform=$BUILDPLATFORM node:26-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY . .
ARG GIT_SHA=""
# true: refresh data/resume.json and data/blog.json from the Resume repo and the blog feed
# (falls back to the committed copies if a fetch fails).
ARG REFRESH_DATA=true
RUN if [ "$REFRESH_DATA" = "true" ]; then node scripts/fetch-data.mjs; fi \
 && GIT_SHA="$GIT_SHA" npm run build

# ---- runtime
FROM nginxinc/nginx-unprivileged:alpine
USER root
# ca-certificates: verify blog.mgopee.page for the /feed.xml proxy. apk upgrade: pick up OS fixes.
RUN apk upgrade --no-cache && apk add --no-cache ca-certificates \
 && mkdir -p /etc/nginx/snippets
COPY nginx/default.conf /etc/nginx/conf.d/default.conf
COPY nginx/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY --from=build /app/dist /usr/share/nginx/html
ARG GIT_SHA=""
LABEL org.opencontainers.image.title="mgopee.me" \
      org.opencontainers.image.source="https://github.com/Nissaar/portfolio" \
      org.opencontainers.image.revision="$GIT_SHA"
USER 101
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
