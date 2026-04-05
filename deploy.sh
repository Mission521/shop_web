#!/usr/bin/env bash
set -euo pipefail

APP_NAME="${APP_NAME:-second-hand-platform}"
REMOTE_HOST="${REMOTE_HOST:-example.com}"
REMOTE_USER="${REMOTE_USER:-deploy}"
REMOTE_ROOT="${REMOTE_ROOT:-/var/www/${APP_NAME}}"
DOMAIN="${DOMAIN:-example.com}"
CERT_DIR="/etc/letsencrypt/live/${DOMAIN}"
SSH_SOCKET="${HOME}/.ssh/${APP_NAME}.sock"

require_cmd() {
  if ! command -v "$1" >/dev/null 2>&1; then
    echo "Missing command: $1"
    exit 1
  fi
}

echo "[1/6] checking local environment"
require_cmd ssh
require_cmd rsync
require_cmd npm

if ! command -v nginx >/dev/null 2>&1; then
  echo "Local nginx not found. This script only checks local build tools; remote nginx will be validated over SSH."
fi

echo "[2/6] building frontend and backend"
npm install
npm run build

echo "[3/6] creating ssh multiplexed channel"
ssh -o ControlMaster=auto -o ControlPersist=10m -o ControlPath="${SSH_SOCKET}" -MNf "${REMOTE_USER}@${REMOTE_HOST}" || true

echo "[4/6] preparing remote directories"
ssh -o ControlPath="${SSH_SOCKET}" "${REMOTE_USER}@${REMOTE_HOST}" "mkdir -p '${REMOTE_ROOT}/web' '${REMOTE_ROOT}/api' '${REMOTE_ROOT}/shared'"

echo "[5/6] syncing build artifacts"
rsync -az --delete -e "ssh -o ControlPath=${SSH_SOCKET}" apps/web/dist/ "${REMOTE_USER}@${REMOTE_HOST}:${REMOTE_ROOT}/web/"
rsync -az --delete -e "ssh -o ControlPath=${SSH_SOCKET}" apps/api/dist/ "${REMOTE_USER}@${REMOTE_HOST}:${REMOTE_ROOT}/api/"

echo "[6/6] updating nginx and certificate configuration"
ssh -o ControlPath="${SSH_SOCKET}" "${REMOTE_USER}@${REMOTE_HOST}" "bash -s" <<EOF
set -euo pipefail
if ! command -v nginx >/dev/null 2>&1; then
  echo 'Remote nginx not installed'
  exit 1
fi

CERT_CONFIG=""
if [ -d "${CERT_DIR}" ]; then
  CERT_CONFIG="
    ssl_certificate ${CERT_DIR}/fullchain.pem;
    ssl_certificate_key ${CERT_DIR}/privkey.pem;
  "
fi

sudo tee /etc/nginx/conf.d/${APP_NAME}.conf >/dev/null <<NGINX
server {
  listen 80;
  listen 443 ssl http2;
  server_name ${DOMAIN};
  ${CERT_CONFIG}

  root ${REMOTE_ROOT}/web;
  index index.html;

  location / {
    try_files \$uri \$uri/ /index.html;
  }

  location /api/ {
    proxy_pass http://127.0.0.1:4000/;
    proxy_http_version 1.1;
    proxy_set_header Host \$host;
    proxy_set_header X-Real-IP \$remote_addr;
    proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
  }

  location /socket.io/ {
    proxy_pass http://127.0.0.1:4000/socket.io/;
    proxy_http_version 1.1;
    proxy_set_header Upgrade \$http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host \$host;
  }
}
NGINX

sudo nginx -t
sudo systemctl reload nginx
EOF

ssh -O exit -o ControlPath="${SSH_SOCKET}" "${REMOTE_USER}@${REMOTE_HOST}" || true
echo "Deployment complete"
