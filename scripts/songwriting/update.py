"""Deploy the checked-out static site using the existing GitHub OIDC/SSM access."""
import hashlib
import json
import os
import pathlib
import re
import shlex
import subprocess
import time

sha = subprocess.check_output(['git', 'rev-parse', 'HEAD'], text=True).strip()
assert re.fullmatch(r'[0-9a-f]{40}', sha)
script = pathlib.Path('scripts/songwriting/activate_release.py')
digest = hashlib.sha256(script.read_bytes()).hexdigest()
remote = '/tmp/songwriting-activate-' + sha + '.py'
url = 'https://raw.githubusercontent.com/jacpagan/practica/' + sha + '/scripts/songwriting/activate_release.py'
command = 'curl -fsSL --max-time 90 ' + shlex.quote(url) + ' -o ' + shlex.quote(remote)
command += ' && printf %s ' + shlex.quote(digest + '  ' + remote + '\n') + ' | sha256sum -c -'
command += ' && python3 ' + shlex.quote(remote) + ' ' + shlex.quote(sha)

def aws(*args):
    result = subprocess.run(['aws', *args, '--output', 'json'], capture_output=True, text=True)
    if result.returncode:
        raise RuntimeError(result.stderr)
    return json.loads(result.stdout)

instance = os.environ['INSTANCE_ID']
response = aws('ssm', 'send-command', '--instance-ids', instance, '--document-name', 'AWS-RunShellScript',
               '--timeout-seconds', '600', '--parameters', json.dumps({'commands': [command]}),
               '--comment', 'Songwriting static audio and iPhone gestures update')
command_id = response['Command']['CommandId']
for _ in range(120):
    time.sleep(5)
    result = aws('ssm', 'get-command-invocation', '--command-id', command_id, '--instance-id', instance)
    if result['Status'] == 'Success':
        print(result.get('StandardOutputContent', ''))
        break
    if result['Status'] in ['Failed', 'Cancelled', 'TimedOut']:
        raise RuntimeError(result.get('StandardErrorContent', '') + result.get('StandardOutputContent', ''))
else:
    raise TimeoutError(command_id)
