"""Operate HomeTable through the existing OIDC/SSM route."""
import base64,json,os,re,shlex,subprocess,time
from pathlib import Path
operation=os.environ['OPERATION'];instance=os.environ['INSTANCE_ID'];digest=os.environ.get('EXPECTED_SHA','')
def aws(*args):
 p=subprocess.run(['aws',*args,'--output','json'],capture_output=True,text=True)
 if p.returncode:raise RuntimeError(p.stderr)
 return json.loads(p.stdout)
def ssm(command,timeout=1800):
 r=aws('ssm','send-command','--instance-ids',instance,'--document-name','AWS-RunShellScript','--timeout-seconds',str(timeout),'--parameters',json.dumps({'commands':[command]}),'--comment','HomeTable isolated deployment')
 cid=r['Command']['CommandId'];last=None
 for _ in range(timeout//5):
  time.sleep(5)
  try:result=aws('ssm','get-command-invocation','--command-id',cid,'--instance-id',instance)
  except RuntimeError:continue
  if result['Status']!=last:print('SSM:',result['Status'],flush=True);last=result['Status']
  if result['Status']=='Success':print(result.get('StandardOutputContent',''));return
  if result['Status'] in ['Failed','Cancelled','TimedOut']:raise RuntimeError(result.get('StandardErrorContent','')+result.get('StandardOutputContent',''))
 raise TimeoutError(cid)
if operation=='inspect':
 ssm("df -m /; free -m; docker --version; docker compose version; nginx -t; docker ps --filter publish=8137 --format '{{.ID}} {{.Names}} {{.Status}}'; cid=$(docker ps -q --filter publish=8137 | head -1); if [ -n \"$cid\" ]; then docker logs --tail 120 \"$cid\" 2>&1; fi; curl -fsS --max-time 15 https://puertorico.jpagan.com/health.json; curl -fsS --max-time 15 https://quotespeak.jpagan.com/health/")
else:
 assert re.fullmatch(r'[0-9a-f]{64}',digest)
 password_hash=''
 if operation=='prepare':
  token=os.environ['UPLOAD_TOKEN'];assert len(token)>=40
  password_hash=subprocess.run(['openssl','passwd','-6','-stdin'],input=token+'\n',text=True,capture_output=True,check=True).stdout.strip()
  zone=next(z for z in aws('route53','list-hosted-zones-by-name','--dns-name','jpagan.com')['HostedZones'] if z['Name']=='jpagan.com.' and not z['Config']['PrivateZone'])
  records=aws('route53','list-resource-record-sets','--hosted-zone-id',zone['Id'])['ResourceRecordSets']
  ip=aws('ec2','describe-instances','--instance-ids',instance)['Reservations'][0]['Instances'][0]['PublicIpAddress']
  existing=[r for r in records if r['Name']=='hometable.jpagan.com.'];desired={'Name':'hometable.jpagan.com.','Type':'A','TTL':300,'ResourceRecords':[{'Value':ip}]}
  if existing:assert all(r['Type']=='A' and r.get('ResourceRecords')==desired['ResourceRecords'] for r in existing),'Existing DNS differs; refusing overwrite'
  else:
   change=aws('route53','change-resource-record-sets','--hosted-zone-id',zone['Id'],'--change-batch',json.dumps({'Comment':'HomeTable on existing shared host','Changes':[{'Action':'CREATE','ResourceRecordSet':desired}]}))
   subprocess.run(['aws','route53','wait','resource-record-sets-changed','--id',change['ChangeInfo']['Id']],check=True)
  print('Existing instance address:',ip)
 script=Path('scripts/hometable/install.sh').read_bytes();encoded=base64.b64encode(script).decode()
 command="install -d -m 755 /opt/hometable; printf %s "+shlex.quote(encoded)+" | base64 -d > /opt/hometable/install.sh; chmod 700 /opt/hometable/install.sh; bash /opt/hometable/install.sh "+shlex.quote(operation)+' '+shlex.quote(digest)+' '+shlex.quote(password_hash)
 assert len(command.encode())<23000
 ssm(command)

