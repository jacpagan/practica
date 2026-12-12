import base64, hashlib, io, json, os, pathlib, shlex, subprocess, tarfile, time
instance = os.environ['INSTANCE_ID']
def aws(*args):
    p = subprocess.run(['aws', *args, '--output', 'json'], capture_output=True, text=True)
    if p.returncode: raise RuntimeError(p.stderr)
    return json.loads(p.stdout)
def ssm(command, timeout=600):
    response = aws('ssm', 'send-command', '--instance-ids', instance, '--document-name', 'AWS-RunShellScript', '--timeout-seconds', str(timeout), '--parameters', json.dumps({'commands':[command]}), '--comment', 'Isolated static songwriting deployment')
    command_id = response['Command']['CommandId']
    for _ in range(timeout//5):
        time.sleep(5)
        try: result = aws('ssm','get-command-invocation','--command-id',command_id,'--instance-id',instance)
        except RuntimeError: continue
        if result['Status']=='Success':
            print(result.get('StandardOutputContent',''))
            return
        if result['Status'] in ['Failed','Cancelled','TimedOut']:
            raise RuntimeError(result.get('StandardErrorContent','')+result.get('StandardOutputContent',''))
    raise TimeoutError(command_id)
# Assert that only the authorized static assets enter the source archive.
root=pathlib.Path('scripts/songwriting')
expected={'index.html','workshop.css','lessons.js','lesson-view.js','lesson-app.js','narration.js'}
assert {p.name for p in (root/'site').iterdir()}==expected
buffer=io.BytesIO()
with tarfile.open(fileobj=buffer,mode='w:gz') as tar:
    for name in sorted(expected):tar.add(root/'site'/name,arcname='site/'+name)
    tar.add(root/'install.sh',arcname='install.sh')
data=buffer.getvalue(); digest=hashlib.sha256(data).hexdigest(); source=base64.b64encode(data).decode()
archive='/tmp/songwriting-'+digest+'.b64'
ssm('install -m 600 /dev/null '+archive)
for offset in range(0,len(source),9000):
    ssm("printf '%s' "+shlex.quote(source[offset:offset+9000])+' >> '+archive)
release='/opt/songwriting/releases/'+digest
script=f"import base64,hashlib,io,tarfile,pathlib; data=base64.b64decode(pathlib.Path('{archive}').read_bytes()); assert hashlib.sha256(data).hexdigest()=='{digest}'; root=pathlib.Path('{release}'); root.mkdir(parents=True,exist_ok=True); tar=tarfile.open(fileobj=io.BytesIO(data)); assert all(not m.name.startswith('/') and '..' not in pathlib.PurePosixPath(m.name).parts and not m.issym() and not m.islnk() for m in tar.getmembers()); tar.extractall(root)"
ssm('python3 -c '+shlex.quote(script))
zones=aws('route53','list-hosted-zones-by-name','--dns-name','jpagan.com')['HostedZones']
zone=next(z for z in zones if z['Name']=='jpagan.com.' and not z['Config']['PrivateZone'])
records=aws('route53','list-resource-record-sets','--hosted-zone-id',zone['Id'])['ResourceRecordSets']
existing=[r for r in records if r['Name']=='songwriting.jpagan.com.']
host=aws('ec2','describe-instances','--instance-ids',instance)['Reservations'][0]['Instances'][0]
ip=host['PublicIpAddress']
desired={'Name':'songwriting.jpagan.com.','Type':'A','TTL':300,'ResourceRecords':[{'Value':ip}]}
if existing and existing != [desired]:raise RuntimeError('Refusing to overwrite an existing DNS record with a different target')
if not existing:
    change=aws('route53','change-resource-record-sets','--hosted-zone-id',zone['Id'],'--change-batch',json.dumps({'Comment':'Static lessons on existing server','Changes':[{'Action':'CREATE','ResourceRecordSet':desired}]}))
    subprocess.run(['aws','route53','wait','resource-record-sets-changed','--id',change['ChangeInfo']['Id']],check=True)
for attempt in range(60):
    try:
        import urllib.request
        req=urllib.request.Request('https://dns.google/resolve?name=songwriting.jpagan.com&type=A')
        answer=json.load(urllib.request.urlopen(req,timeout=10))
        if any(a.get('data')==ip for a in answer.get('Answer',[])):break
    except Exception:pass
    time.sleep(10)
else:raise RuntimeError('DNS propagation not ready; deployment can be retried')
ssm('bash '+release+'/install.sh '+release,timeout=600)
print('Source digest:',digest)
