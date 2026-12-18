"""Reuse the existing OIDC/SSM route and host for the public static Verbs app."""
import base64
import json
import os
from pathlib import Path
import shlex
import subprocess
import time

INSTANCE = os.environ['INSTANCE_ID']


def aws(*args):
    result = subprocess.run(['aws', *args, '--output', 'json'], capture_output=True, text=True, check=True)
    return json.loads(result.stdout)


def ssm(operation):
    folder = Path(__file__).parent
    command = 'install -d -m 755 /opt/verbs; '
    for filename in ('source_manifest.py', 'install.py'):
        encoded = base64.b64encode((folder / filename).read_bytes()).decode()
        command += f'printf %s {shlex.quote(encoded)} | base64 -d > /opt/verbs/{filename}; '
    command += f'python3 /opt/verbs/install.py {operation}'
    if len(command.encode()) > 23000:
        raise RuntimeError('SSM command too large')
    result = aws('ssm', 'send-command', '--instance-ids', INSTANCE, '--document-name', 'AWS-RunShellScript',
                 '--timeout-seconds', '900', '--parameters', json.dumps({'commands': [command]}),
                 '--comment', 'Isolated Verbs static website deployment')
    command_id = result['Command']['CommandId']
    for _ in range(180):
        time.sleep(5)
        try:
            result = aws('ssm', 'get-command-invocation', '--command-id', command_id, '--instance-id', INSTANCE)
        except subprocess.CalledProcessError:
            continue
        if result['Status'] == 'Success':
            print(result.get('StandardOutputContent', ''), flush=True)
            return
        if result['Status'] in ('Failed', 'Cancelled', 'TimedOut'):
            raise RuntimeError(result.get('StandardErrorContent', '') + result.get('StandardOutputContent', ''))
    raise TimeoutError(command_id)


def main():
    host = aws('ec2', 'describe-instances', '--instance-ids', INSTANCE)['Reservations'][0]['Instances'][0]
    ip = host['PublicIpAddress']
    zones = aws('route53', 'list-hosted-zones-by-name', '--dns-name', 'jpagan.com')['HostedZones']
    zone = next(z for z in zones if z['Name'] == 'jpagan.com.' and not z['Config']['PrivateZone'])
    records = aws('route53', 'list-resource-record-sets', '--hosted-zone-id', zone['Id'])['ResourceRecordSets']
    existing = [r for r in records if r['Name'] == 'verbs.jpagan.com.']
    desired = {'Name': 'verbs.jpagan.com.', 'Type': 'A', 'TTL': 300, 'ResourceRecords': [{'Value': ip}]}
    if len(existing) != 1:
        raise RuntimeError('Unexpected Verbs DNS records')
    old = existing[0]
    expected_cname = old['Type'] == 'CNAME' and [r['Value'].rstrip('.') for r in old.get('ResourceRecords', [])] == ['jacpagan.github.io']
    expected_a = old['Type'] == 'A' and old.get('ResourceRecords') == desired['ResourceRecords']
    if not (expected_cname or expected_a):
        raise RuntimeError('Existing DNS target differs; refusing to overwrite it')
    ssm('bootstrap')
    if expected_cname:
        change = aws('route53', 'change-resource-record-sets', '--hosted-zone-id', zone['Id'],
                     '--change-batch', json.dumps({'Comment': 'Serve Verbs HTTPS on existing static host', 'Changes': [
                         {'Action': 'DELETE', 'ResourceRecordSet': old},
                         {'Action': 'CREATE', 'ResourceRecordSet': desired},
                     ]}))
        subprocess.run(['aws', 'route53', 'wait', 'resource-record-sets-changed', '--id', change['ChangeInfo']['Id']], check=True)
        print('DNS updated. Waiting one prior TTL before certificate validation.', flush=True)
        time.sleep(310)
    print('Existing shared host:', ip, flush=True)
    ssm('activate')


if __name__ == '__main__':
    main()
