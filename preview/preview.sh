#!/usr/bin/env bash
# Local preview: phpMyAdmin + MariaDB with sample data in one rootless pod, theme and enhancer mounted from the repo.
# Usage: [PMA_AUTH=cookie] preview/preview.sh up|down|logs   (then open http://127.0.0.1:8099/)
# Cookie mode shows the login page; the root password is written to preview/.db-password.
set -euo pipefail
cd "$(dirname "$0")/.."

: "${PMA_IMAGE:=docker.io/library/phpmyadmin:5.2.3-apache}"
: "${DB_IMAGE:=docker.io/library/mariadb:11.8}"
: "${PORT:=8099}"
: "${USER_CONFIG:=preview/config.user.inc.php}"
pod=pma-vellum

case "${1:-up}" in
  up)
    [[ -f dist/vellum/theme.json ]] || bash scripts/build.sh
    podman pod rm -f --ignore "$pod" >/dev/null
    podman pod create --name "$pod" -p "127.0.0.1:$PORT:80" >/dev/null
    pass=$(openssl rand -hex 16)
    auth=(-e PMA_USER=root -e PMA_PASSWORD="$pass")
    if [[ ${PMA_AUTH:-config} == cookie ]]; then
      auth=()
      (umask 077; printf '%s\n' "$pass" > preview/.db-password)
    fi
    podman run -d --pod "$pod" --name "$pod-db" -e MARIADB_ROOT_PASSWORD="$pass" \
      -v "$PWD/preview/seed.sql:/docker-entrypoint-initdb.d/seed.sql:ro" "$DB_IMAGE" >/dev/null
    podman run -d --pod "$pod" --name "$pod-pma" \
      -e PMA_HOST=127.0.0.1 "${auth[@]}" \
      -v "$PWD/dist/vellum:/var/www/html/themes/vellum:ro" \
      -v "$PWD/enhancer/config.header.inc.php:/var/www/html/config.header.inc.php:ro" \
      -v "$(realpath "$USER_CONFIG"):/etc/phpmyadmin/config.user.inc.php:ro" \
      "$PMA_IMAGE" >/dev/null
    for _ in $(seq 60); do
      podman exec "$pod-db" mariadb -uroot -p"$pass" -e 'SELECT 1 FROM shop.orders LIMIT 1' &>/dev/null && break
      sleep 1
    done
    echo "http://127.0.0.1:$PORT/"
    ;;
  down) podman pod rm -f --ignore "$pod" >/dev/null ;;
  logs) podman logs --tail 50 "$pod-pma" ;;
  *) sed -n '2,/^set -/{/^set -/!p}' "$0"; exit 2 ;;
esac
