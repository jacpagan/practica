"""Use the existing production OIDC/SSM path; do not transfer long-lived credentials."""
import base64,json,os,re,shlex,subprocess,time
from pathlib import Path
operation=os.environ['OPERATION'];instance=os.environ['INSTANCE_ID'];digest=os.environ.get('EXPECTED_SHA','')
def aws(*args):
 p=subprocess.run(['aws',*args,'--output','json'],capture_output=True,text=True)
 if p.returncode:raise RuntimeError(p.stderr)
 return json.loads(p.stdout)
def ssm(command,timeout=600):
 r=aws('ssm','send-command','--instance-ids',instance,'--document-name','AWS-RunShellScript','--timeout-seconds',str(timeout),'--parameters',json.dumps({'commands':[command]}),'--comment','Puerto Rico isolated static hosting')
 id=r['Command']['CommandId'];last=None
 for _ in range(timeout//5):
  time.sleep(5)
  try:result=aws('ssm','get-command-invocation','--command-id',id,'--instance-id',instance)
  except RuntimeError:continue
  status=result['Status']
  if status!=last:print('SSM:',status,flush=True);last=status
  if status=='Success':print(result.get('StandardOutputContent',''));return
  if status in ['Failed','Cancelled','TimedOut']:raise RuntimeError(result.get('StandardErrorContent','')+result.get('StandardOutputContent',''))
 raise TimeoutError(id)
if operation=='inspect':
 ssm("df -m /; free -m; nginx -V 2>&1 | grep -o -- --with-http_dav_module; nginx -t; curl -fsS --max-time 15 https://practica.jpagan.com/health; curl -fsS --max-time 15 https://quotespeak.jpagan.com/health/; find /etc/nginx/sites-enabled -maxdepth 1 -type l -printf '%f\\n'")
else:
 assert re.fullmatch(r'[0-9a-f]{64}',digest)
 password_hash=''
 if operation=='prepare':
  token=os.environ['UPLOAD_TOKEN'];assert len(token)>=40
  p=subprocess.run(['openssl','passwd','-6','-stdin'],input=token+'\n',text=True,capture_output=True,check=True)
  password_hash=p.stdout.strip();assert password_hash.startswith('$6$')
  zones=aws('route53','list-hosted-zones-by-name','--dns-name','jpagan.com')['HostedZones']
  zone=next(z for z in zones if z['Name']=='jpagan.com.' and not z['Config']['PrivateZone'])
  records=aws('route53','list-resource-record-sets','--hosted-zone-id',zone['Id'])['ResourceRecordSets']
  host=aws('ec2','describe-instances','--instance-ids',instance)['Reservations'][0]['Instances'][0];ip=host['PublicIpAddress']
  existing=[r for r in records if r['Name']=='puertorico.jpagan.com.']
  desired={'Name':'puertorico.jpagan.com.','Type':'A','TTL':300,'ResourceRecords':[{'Value':ip}]}
  if existing:
   assert all(r['Type']=='A' and r.get('ResourceRecords')==desired['ResourceRecords'] for r in existing),'Existing DNS target differs; refusing overwrite'
  else:
   r=aws('route53','change-resource-record-sets','--hosted-zone-id',zone['Id'],'--change-batch',json.dumps({'Comment':'Puerto Rico static presentation on existing shared host','Changes':[{'Action':'CREATE','ResourceRecordSet':desired}]}))
   subprocess.run(['aws','route53','wait','resource-record-sets-changed','--id',r['ChangeInfo']['Id']],check=True)
  print('Existing instance address:',ip)
 script=Path('scripts/puerto-rico/install.sh').read_bytes();encoded=base64.b64encode(script).decode()
 command="install -d -m 755 /opt/puerto-rico; printf %s "+shlex.quote(encoded)+" | base64 -d > /opt/puerto-rico/install.sh; chmod 700 /opt/puerto-rico/install.sh; bash /opt/puerto-rico/install.sh "+shlex.quote(operation)+' '+shlex.quote(digest)+' '+shlex.quote(password_hash)
 assert len(command.encode())<23000
 ssm(command,timeout=1800)
