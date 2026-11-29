#!/usr/bin/env bash
set -euo pipefail
release=$1
[[ "$release" =~ ^/opt/songwriting/releases/[0-9a-f]{64}$ ]]
root=/opt/songwriting
config=/etc/nginx/sites-available/songwriting.jpagan.com
link=/etc/nginx/sites-enabled/songwriting.jpagan.com
mkdir -p "$root"
[[ $(df -Pm /opt | awk 'NR==2 {print $4}') -gt 500 ]]
for url in https://practica.jpagan.com/health https://quotespeak.jpagan.com/health/ https://jpagan.com; do curl -fsS --max-time 25 "$url" >/dev/null; done
if [[ -e "$config" ]] && ! grep -q '# managed-songwriting-site' "$config"; then echo 'Unmanaged nginx config exists'; exit 1; fi
old_current=$(readlink "$root/current" || true)
had_config=false
if [[ -f "$config" ]]; then cp "$config" "$root/nginx.previous"; had_config=true; fi
rollback() {
 if $had_config; then cp "$root/nginx.previous" "$config"; else rm -f "$link" "$config"; fi
 if [[ -n "$old_current" ]]; then ln -sfn "$old_current" "$root/current"; fi
 nginx -t && systemctl reload nginx
}
trap rollback ERR
chmod -R a+rX "$release/site"
ln -sfn "$release/site" "$root/current"
cat > "$config" <<'NGINX'
# managed-songwriting-site
server {
 listen 80;
 server_name songwriting.jpagan.com;
 root /opt/songwriting/current;
 location / { try_files $uri $uri/ =404; }
}
NGINX
ln -sfn "$config" "$link"
nginx -t
systemctl reload nginx
certbot certonly --webroot -w /opt/songwriting/current --non-interactive --agree-tos --register-unsafely-without-email --cert-name songwriting.jpagan.com -d songwriting.jpagan.com
cat > "$config" <<'NGINX'
# managed-songwriting-site
server {
 listen 80;
 server_name songwriting.jpagan.com;
 location /.well-known/acme-challenge/ { root /opt/songwriting/current; }
 location / { return 301 https://$host$request_uri; }
}
server {
 listen 443 ssl http2;
 server_name songwriting.jpagan.com;
 ssl_certificate /etc/letsencrypt/live/songwriting.jpagan.com/fullchain.pem;
 ssl_certificate_key /etc/letsencrypt/live/songwriting.jpagan.com/privkey.pem;
 root /opt/songwriting/current;
 index index.html;
 add_header X-Content-Type-Options nosniff always;
 add_header Referrer-Policy same-origin always;
 add_header X-Frame-Options DENY always;
 location / { try_files $uri $uri/ =404; }
 location = /index.html { add_header Cache-Control 'no-cache'; }
}
NGINX
nginx -t
systemctl reload nginx
# nginx reload switches workers asynchronously. Require a valid certificate and content.
ready=false
for attempt in $(seq 1 20); do
 if curl -fsS --max-time 10 --resolve songwriting.jpagan.com:443:127.0.0.1 https://songwriting.jpagan.com/ -o "$root/release-check.html" && grep -q 'Songwriting lessons' "$root/release-check.html"; then ready=true; break; fi
 sleep 1
done
$ready
for url in https://practica.jpagan.com/health https://quotespeak.jpagan.com/health/ https://jpagan.com; do curl -fsS --max-time 25 "$url" >/dev/null; done
trap - ERR
printf 'Songwriting deployed: https://songwriting.jpagan.com\n'
