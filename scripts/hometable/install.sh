#!/usr/bin/env bash
set -euo pipefail
operation=${1:?};sha=${2:?};password_hash=${3:-}
[[ "$sha" =~ ^[0-9a-f]{64}$ ]]
root=/opt/hometable;domain=hometable.jpagan.com;conf=/etc/nginx/sites-available/hometable;link=/etc/nginx/sites-enabled/hometable;bootstrap=/etc/nginx/conf.d/hometable-acme.conf;release="$root/releases/$sha"
exec 9>"$root/deploy.lock";flock -n 9 || { echo 'HomeTable deployment active';exit 1; }
[[ $(df --output=avail -m /|tail -1) -gt 1800 ]] || { echo 'Insufficient disk';exit 1; }
[[ $(awk '/MemAvailable:/{print int($2/1024)}' /proc/meminfo) -gt 160 ]] || { echo 'Insufficient memory';exit 1; }
docker --version;docker compose version;nginx -V 2>&1|grep -q -- --with-http_dav_module
[[ ! -e "$conf" ]]||grep -q '# managed: hometable' "$conf";[[ ! -L "$link" ]]||[[ $(readlink "$link") == "$conf" ]]
install -d -m 755 "$root/releases" /var/www/hometable-acme
old_target=$(readlink "$root/current" 2>/dev/null||true);had=0;[[ ! -f "$conf" ]]||{ cp -p "$conf" "$root/nginx.previous";had=1; }
changed=0;success=0
cleanup(){ rm -f "$bootstrap";if [[ "$success" != 1 && "$changed" == 1 ]];then if [[ "$had" == 1 ]];then cp -p "$root/nginx.previous" "$conf";else rm -f "$link" "$conf";fi;[[ -z "$old_target" ]]||ln -sfn "$old_target" "$root/current";fi;nginx -t&&systemctl reload nginx; }
trap cleanup EXIT
write_config(){
 cat > "$conf" <<'NGINX'
# managed: hometable
server { listen 80; listen [::]:80; server_name hometable.jpagan.com; location /.well-known/acme-challenge/ { root /var/www/hometable-acme; } location / { return 301 https://$host$request_uri; } }
server {
 listen 443 ssl http2; listen [::]:443 ssl http2; server_name hometable.jpagan.com;
 ssl_certificate /etc/letsencrypt/live/hometable.jpagan.com/fullchain.pem;
 ssl_certificate_key /etc/letsencrypt/live/hometable.jpagan.com/privkey.pem;
 client_max_body_size 4m;
 add_header X-Content-Type-Options nosniff always;
 add_header Referrer-Policy strict-origin-when-cross-origin always;
 location / { proxy_pass http://127.0.0.1:8137; proxy_set_header Host $host; proxy_set_header X-Real-IP $remote_addr; proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for; proxy_set_header X-Forwarded-Proto https; }
NGINX
 if [[ "$operation" == prepare ]];then cat >> "$conf" <<NGINX
 location ~ ^/__upload__/$sha\.(tgz|env)$ { root /opt/hometable; auth_basic "Temporary deployment"; auth_basic_user_file /opt/hometable/upload.htpasswd; limit_except PUT { deny all; } dav_methods PUT; dav_access user:rw; client_max_body_size 50m; client_body_temp_path /opt/hometable/upload-temp; access_log off; }
NGINX
 fi
 printf '}\n' >> "$conf";chmod 644 "$conf";ln -sfn "$conf" "$link";changed=1;nginx -t;systemctl reload nginx
}
if [[ "$operation" == prepare ]];then
 [[ "$password_hash" == '$6$'* ]];install -d -o www-data -g www-data -m 750 "$root/__upload__" "$root/upload-temp"
 printf 'publisher:%s\n' "$password_hash" > "$root/upload.htpasswd";chown root:www-data "$root/upload.htpasswd";chmod 640 "$root/upload.htpasswd"
 cat > "$bootstrap" <<'NGINX'
# managed: hometable-acme
server { listen 80; listen [::]:80; server_name hometable.jpagan.com; location /.well-known/acme-challenge/ { root /var/www/hometable-acme; } location / { return 503; } }
NGINX
 nginx -t;systemctl reload nginx;certbot certonly --webroot -w /var/www/hometable-acme --cert-name "$domain" -d "$domain" --non-interactive --keep-until-expiring
 rm -f "$bootstrap";write_config;echo "HTTPS upload prepared for $domain"
elif [[ "$operation" == activate ]];then
 archive="$root/__upload__/$sha.tgz";envfile="$root/__upload__/$sha.env";[[ -f "$archive" && -f "$envfile" ]];chmod 600 "$envfile"
 actual=$(sha256sum "$archive"|cut -d' ' -f1);[[ "$actual" == "$sha" ]]
 install -d -m 755 "$release";tar -xzf "$archive" -C "$release";[[ -f "$release/docker-compose.yml" && -f "$release/manage.py" ]]
 cp "$envfile" "$root/.env";chmod 600 "$root/.env";ln -sfn "$release" "$root/current.new";mv -Tf "$root/current.new" "$root/current";changed=1
 cd "$root/current";docker compose --env-file "$root/.env" build;docker compose --env-file "$root/.env" up -d --remove-orphans
 write_config
 for _ in {1..30};do curl -fsS --max-time 5 http://127.0.0.1:8137/accounts/login/ >/dev/null&&break;sleep 2;done
 curl -fsS --max-time 10 --resolve "$domain:443:127.0.0.1" "https://$domain/accounts/login/" >/dev/null
 curl -fsS --max-time 15 https://puertorico.jpagan.com/health.json >/dev/null;curl -fsS --max-time 15 https://quotespeak.jpagan.com/health/ >/dev/null
 rm -f "$root/upload.htpasswd" "$archive" "$envfile";printf '%s\n' "$sha" > "$root/deployed-sha";echo "HomeTable deployed: https://$domain/"
else exit 2;fi
success=1
