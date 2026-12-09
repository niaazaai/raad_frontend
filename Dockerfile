############################
# ======== Builder ========
############################

FROM oven/bun:1-alpine AS builder
WORKDIR /app

COPY package.json bun.lock* ./
RUN bun install --frozen-lockfile 2>/dev/null || bun install

COPY . .

ARG VITE_APP_NAME="Raad Institute"
ARG VITE_APP_URL
# Optional; defaults in app code are same-host /login and /register.
ARG VITE_PORTAL_LOGIN_URL
ARG VITE_PORTAL_REGISTER_URL
ENV VITE_APP_NAME=$VITE_APP_NAME
ENV VITE_APP_URL=$VITE_APP_URL
ENV VITE_PORTAL_LOGIN_URL=$VITE_PORTAL_LOGIN_URL
ENV VITE_PORTAL_REGISTER_URL=$VITE_PORTAL_REGISTER_URL

RUN bun run build

############################
# ======== Runner =========
############################

FROM nginx:stable-alpine AS runner

RUN apk add --no-cache curl \
    && rm -f /etc/nginx/conf.d/default.conf

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

# Vite keeps host modes. Marketing files copied as 600/700 are unreadable by nginx (403).
RUN find /usr/share/nginx/html -type d -exec chmod 755 {} \; \
    && find /usr/share/nginx/html -type f -exec chmod 644 {} \;

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD curl -fsS http://localhost/ >/dev/null || exit 1

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
