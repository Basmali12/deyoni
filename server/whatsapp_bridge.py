"""Private server-to-server bridge. Each merchant gets an isolated WAHA Core container."""
import re,base64,hashlib,hmac,json,os,secrets,subprocess,threading,time,urllib.request,urllib.error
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
    n=str(value).strip().translate(str.maketrans('٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹','01234567890123456789'))
    n=re.sub(r'[\s()+-]','',n)
    if n.startswith('00'):n=n[2:]
    if re.fullmatch(r'07\d{9}',n):n='964'+n[1:]
    elif re.fullmatch(r'7\d{9}',n):n='964'+n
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
def pending_pair(tenant):
    directory,c=config(tenant)
    if not c:return None
    path=(directory/c.get('sessionFolder','sessions')/'noweb/default/creds.json').resolve()
    if not path.is_relative_to(directory.resolve()):raise ValueError('مسار جلسة واتساب غير صالح.')
    if not path.exists():return None
    data=json.loads(path.read_text())
    if data.get('registered') is False and data.get('me') and data.get('pairingCode') and not data.get('account'):
        return path,data
    return None

def recover_pending_pair(tenant):
    pending=pending_pair(tenant)
    if not pending:return
    path,data=pending;directory,_=config(tenant)
    backups=directory/'pending-pair-backups';backups.mkdir(mode=0o700,exist_ok=True)
    write_json(backups/(str(time.time_ns())+'-'+secrets.token_hex(4)+'.json'),data)
    # Baileys writes me before registration; retaining it makes the next connection try login.
    cleaned={key:value for key,value in data.items() if key not in ('me','pairingCode')}
    write_json(path,cleaned)

def provision(tenant,number):
    directory,c=config(tenant);name='deyoni-wa-'+tenant
    if c is None:
        available=int(next(line.split()[1] for line in Path('/proc/meminfo').read_text().splitlines() if line.startswith('MemAvailable:')))*1024
        if available<1536*1024*1024:raise ValueError('موارد السيرفر المتاحة لا تكفي لبدء جلسة جديدة حالياً.')
        directory.mkdir(mode=0o700,parents=True,exist_ok=True)
        for folder in ['sessions','media']:(directory/folder).mkdir(mode=0o700,exist_ok=True)
        c={'apiKey':secrets.token_hex(32),'password':secrets.token_hex(24),'phone':number,'attempts':{}}
        write_json(directory/'config.json',c)
        env=directory/'.env';env.write_text('WAHA_API_KEY='+c['apiKey']+'\nWAHA_DASHBOARD_USERNAME=admin\nWAHA_DASHBOARD_PASSWORD='+c['password']+'\nWHATSAPP_SWAGGER_USERNAME=admin\nWHATSAPP_SWAGGER_PASSWORD='+c['password']+'\nWHATSAPP_DEFAULT_ENGINE=NOWEB\nWAHA_PRINT_QR=False\nWAHA_NOWEB_WA_VERSION=auto-web\n');env.chmod(0o600)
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
    if status['status'] in ('STOPPED','FAILED','SCAN_QR_CODE') and pending_pair(tenant):
        if status['status']!='STOPPED':upstream(tenant,'/api/sessions/default/stop','POST',{})
        recover_pending_pair(tenant)
        try:upstream(tenant,'/api/sessions/default/start','POST',{})
        except urllib.error.HTTPError as error:
            if error.code!=404:raise
            upstream(tenant,'/api/sessions','POST',{'name':'default','start':True})
        return state(tenant)
    if status['status']=='STOPPED':
        try:upstream(tenant,'/api/sessions','POST',{'name':'default','start':True})
        except urllib.error.HTTPError as error:
            if error.code not in (409,422):raise
            upstream(tenant,'/api/sessions/default/start','POST',{})
    elif status['status'] in ('FAILED','SCAN_QR_CODE'):
        upstream(tenant,'/api/sessions/default/restart','POST',{})
    return state(tenant)
def fresh_link(tenant,number):
    directory,c=config(tenant)
    if c and state(tenant)['status'] in ('FAILED','STOPPED'):
        # Explicit re-link after phone-side logout; never resets a working connection.
        auth=(directory/c.get('sessionFolder','sessions')/'noweb/default/creds.json').resolve()
        if not auth.is_relative_to(directory.resolve()):raise ValueError('مسار جلسة واتساب غير صالح.')
        if auth.exists():
            backups=directory/'relink-backups';backups.mkdir(mode=0o700,exist_ok=True)
            write_json(backups/(str(time.time_ns())+'-'+secrets.token_hex(4)+'.json'),json.loads(auth.read_text()))
        try:upstream(tenant,'/api/sessions/default/logout','POST',{})
        except urllib.error.HTTPError as error:
            if error.code!=404:raise
    return provision(tenant,number)

def send(tenant,data,receipt=False):
    directory,c=config(tenant)
    recipient=phone(data.get('recipient'));request_id=str(data.get('requestId',''))
    if not 16<=len(request_id)<=80 or not all(x.isalnum() or x=='-' for x in request_id):raise ValueError('طلب إرسال غير صحيح.')
    text=data.get('text','')
    if not isinstance(text,str) or not text or len(text)>1000:raise ValueError('الرسالة غير صالحة.')
    # Reconciliation must return the durable outcome even when the session is now offline.
    if c and request_id in c.get('attempts',{}):return c['attempts'][request_id]
    attempt_file=directory/'attempts'/(request_id+'.json')
    if attempt_file.exists():return json.loads(attempt_file.read_text())
    current=state(tenant)
    expected=phone(data.get('senderPhone')) if receipt else (c or {}).get('phone')
    if not c or current['status']!='WORKING' or current['phone']!=c['phone'] or current['phone']!=expected:
        if receipt:return {'status':'WAITING','retryAfterMs':30000,'reason':'NOT_LINKED'}
        raise ValueError('أكمل ربط نفس رقم المحل قبل التجربة.')
    # One physical sender may be linked by more than one merchant. Its gap is shared.
    with lock_for('sender:'+expected):
        senders=ROOT/'_senders';senders.mkdir(mode=0o700,exist_ok=True)
        rate_file=senders/(expected+'.json')
        rate=json.loads(rate_file.read_text()) if rate_file.exists() else {}
        remaining=180-(time.time()-max(rate.get('lastAttempt',0),c.get('lastAttempt',0)))
        if remaining>0:
            if receipt:return {'status':'WAITING','retryAfterMs':int(remaining*1000)+1000,'reason':'RATE_LIMIT'}
            raise ValueError('انتظر ثلاث دقائق بين رسالتين من نفس الرقم.')
        attempt_file.parent.mkdir(mode=0o700,exist_ok=True)
        write_json(attempt_file,{'status':'UNKNOWN'})
        c['lastAttempt']=time.time();write_json(directory/'config.json',c)
        write_json(rate_file,{'lastAttempt':c['lastAttempt']})
        try:
            result=upstream(tenant,'/api/sendText','POST',{'session':'default','chatId':recipient+'@c.us','text':text})
            outcome={'status':'ACCEPTED','messageId':str(result.get('id') or (result.get('key') or {}).get('id') or '')}
        except Exception:
            # An interrupted provider response is never automatically sent again.
            outcome={'status':'UNKNOWN'}
        write_json(attempt_file,outcome);return outcome

def handle(tenant,operation,data):
    if operation=='metrics':
        path=ROOT.parent/'telemetry.json'
        if not path.exists():raise ValueError('قياسات السيرفر بعد ما تجهّزت.')
        return json.loads(path.read_text())
    directory,c=config(tenant)
    if operation=='status':return state(tenant)
    if operation=='activate':return (fresh_link if data.get('relink') is True else provision)(tenant,phone(data.get('phone')))
    if operation in ('test','receipt'):return send(tenant,data,operation=='receipt')
    current=state(tenant)
    if operation in ('pair','qr'):
        if operation=='qr' and c and current['status'] in ('FAILED','STOPPED'):
            current=fresh_link(tenant,c['phone'])
        if current['status']!='SCAN_QR_CODE':return current
        if operation=='pair':return upstream(tenant,'/api/default/auth/request-code','POST',{'phoneNumber':phone(data.get('phone'))})
        return {'qr':'data:image/png;base64,'+base64.b64encode(upstream(tenant,'/api/default/auth/qr?format=image',image=True)).decode()}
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
