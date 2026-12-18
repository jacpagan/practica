"""Install only the Verbs static virtual host; existing apps remain running."""
import fcntl
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import urllib.request

ROOT = Path('/opt/verbs')
DOMAIN = 'verbs.jpagan.com'
CONF = Path('/etc/nginx/sites-available/verbs.jpagan.com')
LINK = Path('/etc/nginx/sites-enabled/verbs.jpagan.com')
ACME = Path('/var/www/verbs-acme')
MARKER = '# managed: verbs-static'


def run(*args):
    subprocess.run(args, check=True)


def config(tls):
    http = f'''{MARKER}
server {{
 listen 80;
 listen [::]:80;
 server_name {DOMAIN};
 location /.well-known/acme-challenge/ {{ root {ACME}; }}
'''
    if tls:
        http += ''' location / { return 301 https://$host$request_uri; }
}
'''
        http += f'''server {{
 listen 443 ssl http2;
 listen [::]:443 ssl http2;
 server_name {DOMAIN};
 ssl_certificate /etc/letsencrypt/live/{DOMAIN}/fullchain.pem;
 ssl_certificate_key /etc/letsencrypt/live/{DOMAIN}/privkey.pem;
'''
    return http + f''' root {ROOT}/current;
 index index.html;
 autoindex off;
 gzip on;
 gzip_types text/css application/javascript application/json text/plain;
 add_header X-Content-Type-Options nosniff always;
 add_header Referrer-Policy strict-origin-when-cross-origin always;
 location / {{ try_files $uri $uri/ =404; }}
}}
'''


def write_config(tls):
    old = CONF.read_bytes() if CONF.exists() else None
    if old is not None and not old.startswith(MARKER.encode()):
        raise RuntimeError('Refusing to modify an unrecognized nginx configuration')
    if LINK.is_symlink() and LINK.resolve() != CONF:
        raise RuntimeError('Refusing to modify a foreign nginx link')
    if LINK.exists() and not LINK.is_symlink():
        raise RuntimeError('Unexpected non-link nginx configuration')
    CONF.write_text(config(tls))
    CONF.chmod(0o644)
    if not LINK.is_symlink():
        LINK.symlink_to(CONF)
    try:
        run('nginx', '-t')
        run('systemctl', 'reload', 'nginx')
    except Exception:
        if old is None:
            LINK.unlink(missing_ok=True)
            CONF.unlink(missing_ok=True)
        else:
            CONF.write_bytes(old)
        run('nginx', '-t')
        run('systemctl', 'reload', 'nginx')
        raise


def main():
    from source_manifest import SOURCE, FILES
    operation = sys.argv[1]
    if operation not in ('bootstrap', 'activate'):
        raise ValueError(operation)
    ROOT.mkdir(mode=0o755, exist_ok=True)
    with (ROOT / 'deploy.lock').open('w') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        if shutil.disk_usage(ROOT).free < 1024 ** 3:
            raise RuntimeError('Less than 1 GiB disk headroom')
        run('nginx', '-t')
        release = ROOT / 'releases' / SOURCE
        if operation == 'bootstrap':
            release.mkdir(parents=True, exist_ok=True)
            for name, digest in FILES.items():
                url = f'https://raw.githubusercontent.com/jacpagan/verbs/{SOURCE}/{name}'
                with urllib.request.urlopen(url, timeout=60) as response:
                    data = response.read()
                if hashlib.sha256(data).hexdigest() != digest:
                    raise RuntimeError(f'Checksum mismatch: {name}')
                target = release / name
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(data)
                target.chmod(0o644)
            (release / 'health.json').write_text(json.dumps({'status': 'ok', 'source': SOURCE}))
            for directory in release.rglob('*'):
                if directory.is_dir():
                    directory.chmod(0o755)
            ACME.mkdir(parents=True, exist_ok=True)
            current = ROOT / 'current'
            if current.exists() and (not current.is_symlink() or not str(current.resolve()).startswith(str(ROOT / 'releases') + '/')):
                raise RuntimeError('Unexpected release path')
            temporary = ROOT / 'current.new'
            temporary.unlink(missing_ok=True)
            temporary.symlink_to(release)
            os.replace(temporary, current)
            write_config(Path(f'/etc/letsencrypt/live/{DOMAIN}/fullchain.pem').exists())
            print('Verified static source and prepared isolated HTTP virtual host', flush=True)
        else:
            if not (release / 'index.html').is_file():
                raise RuntimeError('Bootstrap release is missing')
            run('certbot', 'certonly', '--webroot', '-w', str(ACME), '--cert-name', DOMAIN,
                '-d', DOMAIN, '--non-interactive', '--keep-until-expiring',
                '--deploy-hook', 'nginx -t && systemctl reload nginx')
            write_config(True)
            for path in ('/', '/spanish/', '/french/', '/health.json'):
                # nginx reload returns before every worker adopts the new certificate.
                run('curl', '-fsS', '--max-time', '20', '--retry', '5', '--retry-delay', '2',
                    '--retry-all-errors', '--retry-max-time', '20', '--resolve', f'{DOMAIN}:443:127.0.0.1',
                    f'https://{DOMAIN}{path}', '-o', '/dev/null')
            print(f'Verified HTTPS: https://{DOMAIN}/ source {SOURCE}', flush=True)


if __name__ == '__main__':
    main()
