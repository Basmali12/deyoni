"""Private server-to-server bridge. Each merchant gets an isolated WAHA Core container."""
import base64,hashlib,hmac,json,os,secrets,subprocess,threading,time,urllib.request,urllib.error
from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer

ROOT=Path('/opt/deyoni-whatsapp/tenants')
IMAGE='devlikeapro/waha@sha256:64aa714ae0c25441e2e94f2bcc91ad2174656c5598d7861be4052c9fe5b53022'
SECRET=os.environ['BRIDGE_SECRET']
locks={};locks_guard=threading.Lock()
def lock_for(tenant):
    with locks_guard:return locks.setdefault(tenant,threading.RLock())
def command(*args):return subprocess.run(args,check=True,text=True,capture_output=True,timeout=40).stdout.strip()
def write_json(path,value):
    temp=path.with_suffix('.tmp');temp.write_text(json.dumps(value));temp.chmod(0o600);temp.replace(path)
def phone(value):
    n=str(value)
    if not n.isascii() or not n.isdigit() or not 8<=len(n)<=15 or n.startswith('0'):raise ValueError('رقم الهاتف غير صحيح.')
    return n
def config(tenant):
    directory=ROOT/tenant;path=directory/'config.json'
    return directory,json.loads(path.read_text()) if path.exists() else None
def inspect(name):
    try:return json.loads(command('docker','inspect',name))[0]
    except subprocess.CalledProcessError:return None
def upstream(tenant,path,method='GET',data=None,image=False):
    directory,c=config(tenant)
    info=inspect('deyoni-wa-'+tenant)
    if not info or not info['State']['Running']:raise ValueError('جلسة واتساب متوقفة. اضغط تفعيل الربط.')
    ip=next(n['IPAddress'] for n in info['NetworkSettings']['Networks'].values() if n['IPAddress'])
    headers={'X-Api-Key':c['apiKey'],'Content-Type':'application/json','Accept':'image/png' if image else 'application/json'}
    request=urllib.request.Request('http://'+ip+':3000'+path,method=method,headers=headers,data=json.dumps(data).encode() if data is not None else None)
    with urllib.request.urlopen(request,timeout=35) as response:
        raw=response.read(2*1024*1024)
        return raw if image else (json.loads(raw) if raw else {})
def state(tenant):
    directory,c=config(tenant)
    if c is None:return {'status':'STOPPED','phone':None}
    try:
        info=upstream(tenant,'/api/sessions/default')
        return {'status':info.get('status','STOPPED'),'phone':(info.get('me') or {}).get('id','').split('@')[0].split(':')[0] or None}
    except urllib.error.HTTPError as error:
        if error.code==404:return {'status':'STOPPED','phone':None}
        raise
def provision(tenant,number):
    directory,c=config(tenant);name='deyoni-wa-'+tenant
    if c is None:
        available=int(next(line.split()[1] for line in Path('/proc/meminfo').read_text().splitlines() if line.startswith('MemAvailable:')))*1024
        if available<1536*1024*1024:raise ValueError('موارد السيرفر المتاحة لا تكفي لبدء جلسة جديدة حالياً.')
        directory.mkdir(mode=0o700,parents=True,exist_ok=True)
        for folder in ['sessions','media']:(directory/folder).mkdir(mode=0o700,exist_ok=True)
        c={'apiKey':secrets.token_hex(32),'password':secrets.token_hex(24),'phone':number,'attempts':{}}
        write_json(directory/'config.json',c)
        env=directory/'.env';env.write_text('WAHA_API_KEY='+c['apiKey']+'\nWAHA_DASHBOARD_USERNAME=admin\nWAHA_DASHBOARD_PASSWORD='+c['password']+'\nWHATSAPP_SWAGGER_USERNAME=admin\nWHATSAPP_SWAGGER_PASSWORD='+c['password']+'\nWHATSAPP_DEFAULT_ENGINE=NOWEB\nWAHA_PRINT_QR=False\n');env.chmod(0o600)
    info=inspect(name)
    if not info:
        command('docker','run','-d','--name',name,'--label','deyoni.managed=true','--restart','unless-stopped','--memory','1g','--memory-swap','1g','--cpus','0.75','--pids-limit','512','--shm-size','256m','--log-opt','max-size=10m','--log-opt','max-file=3','--env-file',str(directory/'.env'),'-v',str(directory/c.get('sessionFolder','sessions'))+':/app/.sessions','-v',str(directory/'media')+':/app/.media',IMAGE)
    elif not info['State']['Running']:command('docker','start',name)
    for _ in range(20):
        try:
            status=state(tenant);break
        except (OSError,ValueError,StopIteration):time.sleep(1)
    else:raise ValueError('الجلسة بدأت، انتظر قليلاً ثم حدّث الحالة.')
    if status['status']=='WORKING' and status['phone']!=number:raise ValueError('الجلسة مربوطة برقم مختلف. افصلها من واتساب قبل تغيير الرقم.')
    c['phone']=number;write_json(directory/'config.json',c)
    if status['status']=='STOPPED':
        try:upstream(tenant,'/api/sessions','POST',{'name':'default','start':True})
        except urllib.error.HTTPError as error:
            if error.code not in (409,422):raise
            upstream(tenant,'/api/sessions/default/start','POST',{})
    elif status['status']=='FAILED':
        upstream(tenant,'/api/sessions/default/restart','POST',{})
    return state(tenant)
def handle(tenant,operation,data):
    directory,c=config(tenant)
    if operation=='status':return state(tenant)
    if operation=='activate':return provision(tenant,phone(data.get('phone')))
    current=state(tenant)
    if operation in ('pair','qr'):
        if current['status']!='SCAN_QR_CODE':return current
        if operation=='pair':return upstream(tenant,'/api/default/auth/request-code','POST',{'phoneNumber':phone(data.get('phone'))})
        return {'qr':'data:image/png;base64,'+base64.b64encode(upstream(tenant,'/api/default/auth/qr?format=image',image=True)).decode()}
    if operation=='test':
        if current['status']!='WORKING' or current['phone']!=c['phone']:raise ValueError('أكمل ربط نفس رقم المحل قبل التجربة.')
        recipient=phone(data.get('recipient'));request_id=str(data.get('requestId',''))
        if not 16<=len(request_id)<=80 or not all(x.isalnum() or x=='-' for x in request_id):raise ValueError('طلب تجربة غير صحيح.')
        if request_id in c['attempts']:return c['attempts'][request_id]
        if time.time()-c.get('lastAttempt',0)<180:raise ValueError('انتظر ثلاث دقائق بين رسالتين من نفس الرقم.')
        text=data.get('text','')
        if not isinstance(text,str) or not text or len(text)>500:raise ValueError('رسالة التجربة غير صالحة.')
        c['lastAttempt']=time.time();c['attempts'][request_id]={'status':'UNKNOWN'};write_json(directory/'config.json',c)
        try:
            result=upstream(tenant,'/api/sendText','POST',{'session':'default','chatId':recipient+'@c.us','text':text})
            outcome={'status':'ACCEPTED','messageId':str(result.get('id',''))}
        except Exception:
            # An interrupted response must never trigger an automatic duplicate send.
            outcome={'status':'UNKNOWN'}
        c['attempts'][request_id]=outcome;write_json(directory/'config.json',c);return outcome
    raise ValueError('عملية غير متاحة.')
class Handler(BaseHTTPRequestHandler):
    def do_POST(self):
        expected='Bearer '+SECRET
        if not hmac.compare_digest(self.headers.get('Authorization',''),expected):return self.reply(401,{'error':'Unauthorized'})
        try:
            length=int(self.headers.get('Content-Length','0'))
            if not 0<length<=10000:raise ValueError('طلب غير صالح.')
            data=json.loads(self.rfile.read(length));merchant=data.get('merchant','')
            if not isinstance(merchant,str) or not 10<=len(merchant)<=100:raise ValueError('حساب غير صالح.')
            tenant=hashlib.sha256(merchant.encode()).hexdigest()[:24]
            operation=self.path.removeprefix('/').split('?')[0]
            with lock_for(tenant):result=handle(tenant,operation,data)
            self.reply(200,result)
        except ValueError as error:self.reply(400,{'error':str(error)})
        except Exception:self.reply(503,{'error':'خدمة واتساب غير جاهزة. حدّث الحالة بعد قليل.'})
    def do_GET(self):self.reply(401,{'error':'Unauthorized'})
    def reply(self,status,data):
        raw=json.dumps(data,ensure_ascii=False).encode();self.send_response(status);self.send_header('Content-Type','application/json; charset=utf-8');self.send_header('Content-Length',str(len(raw)));self.send_header('Cache-Control','no-store');self.end_headers();self.wfile.write(raw)
    def log_message(self,*args):pass
if __name__=='__main__':ThreadingHTTPServer(('127.0.0.1',8790),Handler).serve_forever()
