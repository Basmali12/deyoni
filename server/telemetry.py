"""Read-only host/WAHA telemetry. No account data or phone numbers are exported."""
import json,os,re,subprocess,time,urllib.request
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
BASE=Path('/opt/deyoni-whatsapp')
def command(*args):return subprocess.check_output(args,text=True,timeout=15)
def atomic(path,data):
 tmp=path.with_suffix('.tmp');tmp.write_text(json.dumps(data));tmp.chmod(0o600);tmp.replace(path)
def size_bytes(text):
 match=re.match(r'([\d.]+)\s*([A-Za-z]+)',text.strip())
 if not match:return 0
 units={'B':1,'kB':1000,'MB':1000**2,'GB':1000**3,'KiB':1024,'MiB':1024**2,'GiB':1024**3}
 return int(float(match[1])*units.get(match[2],1))
def ticks():
 values=list(map(int,Path('/proc/stat').read_text().splitlines()[0].split()[1:]));return sum(values[:8]),values[3]+values[4]
def cpu_percent(before,after):return max(0,min(100,100*(1-(after[1]-before[1])/max(1,after[0]-before[0]))))
def session_summary(sessions):
 states=[str(x.get('status','UNKNOWN')) for x in sessions];numbers=set()
 for x in sessions:
  if x.get('status')=='WORKING':
   value=str((x.get('me') or {}).get('id','')).split('@')[0].split(':')[0]
   if value:numbers.add(value)
 return states,numbers

def read_sessions(info):
 name=info['Name'].lstrip('/');tenant=name.removeprefix('deyoni-wa-')
 result={'container':name,'engine':'UNKNOWN','states':[]};numbers=set()
 try:
  env=dict(x.split('=',1) for x in info['Config']['Env'] if '=' in x);result['engine']=env.get('WHATSAPP_DEFAULT_ENGINE','WEBJS')
  path=BASE/'tenants'/tenant/'config.json';cfg=json.loads(path.read_text())
  ip=next(x['IPAddress'] for x in info['NetworkSettings']['Networks'].values() if x.get('IPAddress'))
  request=urllib.request.Request('http://'+ip+':3000/api/sessions',headers={'X-Api-Key':cfg['apiKey']})
  with urllib.request.urlopen(request,timeout=1.5) as response:sessions=json.load(response)
  result['states'],numbers=session_summary(sessions)
 except Exception:result['states']=['UNREACHABLE']
 return result,numbers

def collect():
 before=ticks();started=time.time()
 raw=command('docker','stats','--no-stream','--format','{{json .}}');stats={}
 for line in raw.splitlines():
  row=json.loads(line);parts=row['MemUsage'].split('/');stats[row['Name']]={'cpuPercentOneCore':float(row['CPUPerc'].rstrip('%')),'workingSetBytes':size_bytes(parts[0]),'memoryLimitBytes':size_bytes(parts[-1])}
 ids=command('docker','ps','-q','--filter','label=deyoni.managed=true').split();infos=json.loads(command('docker','inspect',*ids)) if ids else []
 containers=[];numbers=set()
 with ThreadPoolExecutor(max_workers=4) as pool:
  for summary,found in pool.map(read_sessions,infos):summary.update(stats.get(summary['container'],{}));containers.append(summary);numbers.update(found)
 mem={x.split(':')[0]:int(x.split(':')[1].split()[0])*1024 for x in Path('/proc/meminfo').read_text().splitlines() if x.startswith(('MemTotal:','MemAvailable:'))}
 return {'updatedAt':int(time.time()*1000),'cpuCores':os.cpu_count(),'hostCpuPercent':round(cpu_percent(before,ticks()),2),'memoryTotalBytes':mem['MemTotal'],'memoryAvailableBytes':mem['MemAvailable'],'connectedNumbers':len(numbers),'connectedSessions':sum(x['states'].count('WORKING') for x in containers),'managedRunningContainers':len(containers),'failedContainers':[x['container'] for x in containers if 'FAILED' in x['states']],'containers':containers,'collectionSeconds':round(time.time()-started,2)}

def main():
 history=[];events=[];previous=None;streak=0
 path=BASE/'telemetry.json'
 if path.exists():
  try:
   old=json.loads(path.read_text());history=old.get('history',[]);events=old.get('events',[]);previous=old
  except Exception:pass
 while True:
  started=time.monotonic()
  try:
   snapshot=collect();streak=streak+1 if snapshot['hostCpuPercent']>=80 else 0;snapshot['pressure']={'lowMemory':snapshot['memoryAvailableBytes']<1536*1048576,'sustainedHighCpu':streak>=3}
   if previous:
    if snapshot['connectedNumbers']>previous.get('connectedNumbers',0):events.append({'at':snapshot['updatedAt'],'kind':'connected_numbers_increased','before':previous.get('connectedNumbers',0),'after':snapshot['connectedNumbers'],'cpuPercent':snapshot['hostCpuPercent'],'availableBytes':snapshot['memoryAvailableBytes']})
    added=set(snapshot['failedContainers'])-set(previous.get('failedContainers',[]))
    if added:events.append({'at':snapshot['updatedAt'],'kind':'new_failed_sessions','containers':sorted(added)})
    for flag,value in snapshot['pressure'].items():
     if value and not previous.get('pressure',{}).get(flag):events.append({'at':snapshot['updatedAt'],'kind':flag,'cpuPercent':snapshot['hostCpuPercent'],'availableBytes':snapshot['memoryAvailableBytes']})
   history.append({k:snapshot[k] for k in ['updatedAt','hostCpuPercent','memoryAvailableBytes','connectedNumbers','connectedSessions']})
   snapshot['history']=history[-240:];snapshot['events']=events[-1000:];snapshot['monitorIntervalSeconds']=60;atomic(path,snapshot);previous=snapshot
  except Exception as error:
   atomic(BASE/'telemetry-error.json',{'updatedAt':int(time.time()*1000),'error':type(error).__name__})
  time.sleep(max(1,60-(time.monotonic()-started)))
if __name__=='__main__':main()
