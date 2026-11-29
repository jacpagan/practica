#!/usr/bin/env bash
# Only this static site's virtual host/release is changed; never restart app containers.
set -euo pipefail
operation=${1:?};sha=${2:?};password_hash=${3:-}
[[ "$sha" =~ ^[0-9a-f]{64}$ ]]
root=/opt/puerto-rico
domain=puertorico.jpagan.com
conf=/etc/nginx/sites-available/puerto-rico
link=/etc/nginx/sites-enabled/puerto-rico
bootstrap=/etc/nginx/conf.d/puerto-rico-acme.conf
release="$root/releases/$sha"
exec 9>"$root/deploy.lock"
flock -n 9 || { echo 'Puerto Rico deployment already active'; exit 1; }
[[ $(df --output=avail -m / | tail -1) -gt 2500 ]] || { echo 'Insufficient disk headroom'; exit 1; }
[[ $(awk '/MemAvailable:/ {print int($2/1024)}' /proc/meminfo) -gt 128 ]] || { echo 'Insufficient memory headroom'; exit 1; }
nginx -V 2>&1 | grep -q -- --with-http_dav_module
[[ ! -e "$conf" ]] || grep -q '# managed: puerto-rico' "$conf"
[[ ! -e "$bootstrap" ]] || grep -q '# managed: puerto-rico-acme' "$bootstrap"
[[ ! -L "$link" ]] || [[ $(readlink "$link") == "$conf" ]]
install -d -m 755 "$root/releases" /var/www/puerto-rico-acme
curl -fsS --max-time 20 https://practica.jpagan.com/health > "$root/practica-before.json"
curl -fsS --max-time 20 https://quotespeak.jpagan.com/health/ > "$root/quotespeak-before.json"
old_target=$(readlink "$root/current" 2>/dev/null || true)
[[ -z "$old_target" || "$old_target" == "$root/releases/"* ]]
had_config=0
if [[ -f "$conf" ]]; then cp -p "$conf" "$root/nginx.previous";had_config=1;fi
changed=0;success=0
cleanup(){
 rm -f "$bootstrap"
 if [[ "$success" != 1 && "$changed" == 1 ]]; then
  if [[ "$had_config" == 1 ]]; then cp -p "$root/nginx.previous" "$conf";else rm -f "$link" "$conf";fi
  if [[ -n "$old_target" ]]; then ln -sfn "$old_target" "$root/current";elif [[ -L "$root/current" ]];then rm -f "$root/current";fi
 fi
 nginx -t && systemctl reload nginx
}
trap cleanup EXIT
write_config(){
 cat > "$conf" <<'NGINX'
# managed: puerto-rico
server {
 listen 80;
 listen [::]:80;
 server_name puertorico.jpagan.com;
 location /.well-known/acme-challenge/ { root /var/www/puerto-rico-acme; }
 location / { return 301 https://$host$request_uri; }
}
server {
 listen 443 ssl http2;
 listen [::]:443 ssl http2;
 server_name puertorico.jpagan.com;
 ssl_certificate /etc/letsencrypt/live/puertorico.jpagan.com/fullchain.pem;
 ssl_certificate_key /etc/letsencrypt/live/puertorico.jpagan.com/privkey.pem;
 root /opt/puerto-rico/current;
 index index.html;
 autoindex off;
 gzip on;
 gzip_comp_level 4;
 gzip_min_length 1024;
 gzip_types text/css application/javascript application/json text/plain;
 add_header X-Content-Type-Options nosniff always;
 add_header Referrer-Policy strict-origin-when-cross-origin always;
 location ~ /\. { deny all; }
 location / { try_files $uri $uri/ =404; }
NGINX
 if [[ "$operation" == prepare ]]; then
 cat >> "$conf" <<NGINX
 location = /__upload__/$sha.tgz {
  root /opt/puerto-rico;
  auth_basic "Temporary deployment";
  auth_basic_user_file /opt/puerto-rico/upload.htpasswd;
  limit_except PUT { deny all; }
  dav_methods PUT;
  dav_access user:rw;
  create_full_put_path off;
  client_max_body_size 700m;
  client_body_timeout 300s;
  client_body_temp_path /opt/puerto-rico/upload-temp;
  access_log off;
 }
NGINX
 fi
 printf '}\n' >> "$conf"
 chmod 644 "$conf";ln -sfn "$conf" "$link";changed=1
 nginx -t;systemctl reload nginx
}
if [[ "$operation" == prepare ]]; then
 [[ "$password_hash" == '$6$'* ]]
 install -d -o www-data -g www-data -m 750 "$root/__upload__" "$root/upload-temp"
 printf 'publisher:%s\n' "$password_hash" > "$root/upload.htpasswd"
 chown root:www-data "$root/upload.htpasswd";chmod 640 "$root/upload.htpasswd"
 cat > "$bootstrap" <<'NGINX'
# managed: puerto-rico-acme
server {
 listen 80;
 listen [::]:80;
 server_name puertorico.jpagan.com;
 location /.well-known/acme-challenge/ { root /var/www/puerto-rico-acme; }
 location / { return 503; }
}
NGINX
 nginx -t;systemctl reload nginx
 certbot certonly --webroot -w /var/www/puerto-rico-acme --cert-name "$domain" -d "$domain" \
  --non-interactive --keep-until-expiring > "$root/certificate.log" 2>&1 || { tail -30 "$root/certificate.log";exit 1; }
 rm -f "$bootstrap"
 write_config
 echo "HTTPS upload prepared for $domain; source digest $sha"
elif [[ "$operation" == activate ]]; then
 archive="$root/__upload__/$sha.tgz"
 [[ -f "$archive" ]]
 python3 - "$archive" "$sha" "$release" <<'PY'
import hashlib,json,os,sys,tarfile
from pathlib import Path,PurePosixPath
archive,digest,target=sys.argv[1:];h=hashlib.sha256()
with open(archive,'rb') as f:
 for b in iter(lambda:f.read(1024*1024),b''):h.update(b)
assert h.hexdigest()==digest,'Archive digest mismatch'
root=Path(target);root.mkdir(parents=True,exist_ok=True)
with tarfile.open(archive,'r:gz') as tar:
 for m in tar:
  assert not PurePosixPath(m.name).is_absolute() and '..' not in PurePosixPath(m.name).parts
  assert m.isfile() or m.isdir(),'Archive contains nonregular file'
  tar.extract(m,root,set_attrs=False)
for p in root.rglob('*'):p.chmod(0o755 if p.is_dir() else 0o644)
assert (root/'index.html').is_file() and (root/'data/story/story-data.js').is_file()
(root/'health.json').write_text(json.dumps(dict(status='ok',release=digest)))
print('Verified and extracted static site',digest)
PY
 ln -sfn "$release" "$root/current.new";mv -Tf "$root/current.new" "$root/current";changed=1
 write_config
 curl -fsS --max-time 20 --resolve "$domain:443:127.0.0.1" "https://$domain/health.json"
 curl -fsS --max-time 20 --resolve "$domain:443:127.0.0.1" "https://$domain/" > /dev/null
 curl -fsS --max-time 20 https://practica.jpagan.com/health > "$root/practica-after.json"
 curl -fsS --max-time 20 https://quotespeak.jpagan.com/health/ > "$root/quotespeak-after.json"
 rm -f "$root/upload.htpasswd" "$archive"
 printf '%s\n' "$sha" > "$root/deployed-sha"
 echo "Puerto Rico static site deployed: https://$domain/"
else
 exit 2
fi
success=1
