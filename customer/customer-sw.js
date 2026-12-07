(()=>{var l={projectId:"deyoni-pos-2026",appId:"1:817275229876:web:65b2a6e5952eb175ade9e1",storageBucket:"deyoni-pos-2026.firebasestorage.app",apiKey:"AIzaSyCNE4QgivVdGK-BrWOmWAGOsqVvrBrpZtk",authDomain:"deyoni-pos-2026.firebaseapp.com",messagingSenderId:"817275229876",projectNumber:"817275229876",version:"2"};var Qt="deyoni-customer-shell-v1",Yt=["./","index.html","customer-icon-192.png","customer-icon-512.png","customer-icon.svg","assets/banner-salawat.webp","assets/banner-dhikr.webp","assets/banner-developer.webp","payment-pdf.js","app-dialog.js","app-update.js","customer.html","customer.css","customer.bundle.js","app-icon-192.png","app-icon-512.png","app-icon.svg"];self.addEventListener("install",e=>{self.skipWaiting()});self.addEventListener("activate",e=>{e.waitUntil(self.clients.claim())});self.addEventListener("fetch",e=>{let t=new URL(e.request.url);e.request.method!=="GET"||t.origin!==self.location.origin||!Yt.some(n=>t.pathname===new URL(n,self.location.href).pathname)||e.respondWith(fetch(e.request).then(n=>{if(n.ok){let r=n.clone();caches.open(Qt).then(i=>i.put(e.request,r))}return n}).catch(async()=>await caches.match(e.request)||new Response("\u0645\u0627\u0643\u0648 \u0627\u062A\u0635\u0627\u0644 \u0628\u0627\u0644\u0625\u0646\u062A\u0631\u0646\u062A. \u0627\u062A\u0635\u0644 \u0648\u0628\u0639\u062F\u064A\u0646 \u0627\u0641\u062A\u062D \u062F\u064A\u0648\u0646\u064A \u0645\u0646 \u062C\u062F\u064A\u062F.",{status:503,headers:{"Content-Type":"text/plain; charset=utf-8"}})))});var Xt="deyoni-push:https://rapid-marten-592.convex.cloud",Zt;function $e(){return Zt??=new Promise((e,t)=>{let n=indexedDB.open(Xt,1);n.onupgradeneeded=()=>{n.result.createObjectStore("bindings",{keyPath:"shop"}),n.result.createObjectStore("shown",{keyPath:"key"}).createIndex("by_expiry","expiresAt")},n.onsuccess=()=>e(n.result),n.onerror=()=>t(Error("PUSH_STORAGE"))})}async function te(e){let t=await $e();return new Promise((n,r)=>{let i=t.transaction("bindings").objectStore("bindings").get(e);i.onsuccess=()=>n(i.result),i.onerror=()=>r(Error("PUSH_STORAGE"))})}async function je(e){let t=await $e();return new Promise((n,r)=>{let i=Date.now(),o=t.transaction("shown","readwrite"),s=o.objectStore("shown"),c=!1,u=s.get(e);u.onsuccess=()=>{(!u.result||u.result.expiresAt<=i)&&(c=!0,s.put({key:e,expiresAt:i+30*864e5}))};let a=s.index("by_expiry").openCursor(IDBKeyRange.upperBound(i)),A=0;a.onsuccess=()=>{let m=a.result;m&&A++<100&&(m.delete(),m.continue())},o.oncomplete=()=>n(c),o.onerror=()=>r(Error("PUSH_STORAGE"))})}async function H(e,t){if(!e||typeof e.shop!="string"||typeof e.eventId!="string"||typeof e.deviceId!="string")return;let n=await te(e.shop);if(!n||n.deviceId!==e.deviceId)return;let r=await fetch("https://rapid-marten-592.convex.cloud".replace(".convex.cloud",".convex.site")+"/push/resolve",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({shop:e.shop,token:n.token,deviceId:n.deviceId,eventId:e.eventId}),signal:AbortSignal.timeout(15e3)});if(!r.ok)return;let i=await r.json();if(!i||typeof i.title!="string"||typeof i.body!="string"||typeof i.transactionId!="string"||(await te(e.shop))?.token!==n.token||!await je(e.shop+":"+e.eventId+":"+e.deviceId))return;let o=new URL("customer.html",t.scope);o.searchParams.set("shop",e.shop),o.searchParams.set("purchase",i.transactionId),await t.showNotification(i.title,{body:i.body,tag:"deyoni-purchase-"+e.eventId,icon:new URL("customer-icon-192.png?v=1.14.3",t.scope).href,badge:new URL("customer-icon-192.png?v=1.14.3",t.scope).href,data:{shop:e.shop,url:o.href}})}var He=()=>{};var We=function(e){let t=[],n=0;for(let r=0;r<e.length;r++){let i=e.charCodeAt(r);i<128?t[n++]=i:i<2048?(t[n++]=i>>6|192,t[n++]=i&63|128):(i&64512)===55296&&r+1<e.length&&(e.charCodeAt(r+1)&64512)===56320?(i=65536+((i&1023)<<10)+(e.charCodeAt(++r)&1023),t[n++]=i>>18|240,t[n++]=i>>12&63|128,t[n++]=i>>6&63|128,t[n++]=i&63|128):(t[n++]=i>>12|224,t[n++]=i>>6&63|128,t[n++]=i&63|128)}return t},en=function(e){let t=[],n=0,r=0;for(;n<e.length;){let i=e[n++];if(i<128)t[r++]=String.fromCharCode(i);else if(i>191&&i<224){let o=e[n++];t[r++]=String.fromCharCode((i&31)<<6|o&63)}else if(i>239&&i<365){let o=e[n++],s=e[n++],c=e[n++],u=((i&7)<<18|(o&63)<<12|(s&63)<<6|c&63)-65536;t[r++]=String.fromCharCode(55296+(u>>10)),t[r++]=String.fromCharCode(56320+(u&1023))}else{let o=e[n++],s=e[n++];t[r++]=String.fromCharCode((i&15)<<12|(o&63)<<6|s&63)}}return t.join("")},Ke={byteToCharMap_:null,charToByteMap_:null,byteToCharMapWebSafe_:null,charToByteMapWebSafe_:null,ENCODED_VALS_BASE:"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",get ENCODED_VALS(){return this.ENCODED_VALS_BASE+"+/="},get ENCODED_VALS_WEBSAFE(){return this.ENCODED_VALS_BASE+"-_."},HAS_NATIVE_SUPPORT:typeof atob=="function",encodeByteArray(e,t){if(!Array.isArray(e))throw Error("encodeByteArray takes an array as a parameter");this.init_();let n=t?this.byteToCharMapWebSafe_:this.byteToCharMap_,r=[];for(let i=0;i<e.length;i+=3){let o=e[i],s=i+1<e.length,c=s?e[i+1]:0,u=i+2<e.length,a=u?e[i+2]:0,A=o>>2,m=(o&3)<<4|c>>4,$=(c&15)<<2|a>>6,j=a&63;u||(j=64,s||($=64)),r.push(n[A],n[m],n[$],n[j])}return r.join("")},encodeString(e,t){return this.HAS_NATIVE_SUPPORT&&!t?btoa(e):this.encodeByteArray(We(e),t)},decodeString(e,t){return this.HAS_NATIVE_SUPPORT&&!t?atob(e):en(this.decodeStringToByteArray(e,t))},decodeStringToByteArray(e,t){this.init_();let n=t?this.charToByteMapWebSafe_:this.charToByteMap_,r=[];for(let i=0;i<e.length;){let o=n[e.charAt(i++)],c=i<e.length?n[e.charAt(i)]:0;++i;let a=i<e.length?n[e.charAt(i)]:64;++i;let m=i<e.length?n[e.charAt(i)]:64;if(++i,o==null||c==null||a==null||m==null)throw new ne;let $=o<<2|c>>4;if(r.push($),a!==64){let j=c<<4&240|a>>2;if(r.push(j),m!==64){let Gt=a<<6&192|m;r.push(Gt)}}}return r},init_(){if(!this.byteToCharMap_){this.byteToCharMap_={},this.charToByteMap_={},this.byteToCharMapWebSafe_={},this.charToByteMapWebSafe_={};for(let e=0;e<this.ENCODED_VALS.length;e++)this.byteToCharMap_[e]=this.ENCODED_VALS.charAt(e),this.charToByteMap_[this.byteToCharMap_[e]]=e,this.byteToCharMapWebSafe_[e]=this.ENCODED_VALS_WEBSAFE.charAt(e),this.charToByteMapWebSafe_[this.byteToCharMapWebSafe_[e]]=e,e>=this.ENCODED_VALS_BASE.length&&(this.charToByteMap_[this.ENCODED_VALS_WEBSAFE.charAt(e)]=e,this.charToByteMapWebSafe_[this.ENCODED_VALS.charAt(e)]=e)}}},ne=class extends Error{constructor(){super(...arguments),this.name="DecodeBase64StringError"}},tn=function(e){let t=We(e);return Ke.encodeByteArray(t,!0)},re=function(e){return tn(e).replace(/\./g,"")},ze=function(e){try{return Ke.decodeString(e,!0)}catch(t){console.error("base64Decode failed: ",t)}return null};function nn(){if(typeof self<"u")return self;if(typeof window<"u")return window;if(typeof global<"u")return global;throw new Error("Unable to locate global object.")}var rn=()=>nn().__FIREBASE_DEFAULTS__,on=()=>{if(typeof process>"u"||typeof process.env>"u")return;let e=process.env.__FIREBASE_DEFAULTS__;if(e)return JSON.parse(e)},sn=()=>{if(typeof document>"u")return;let e;try{e=document.cookie.match(/__FIREBASE_DEFAULTS__=([^;]+)/)}catch{return}let t=e&&ze(e[1]);return t&&JSON.parse(t)},an=()=>{try{return He()||rn()||on()||sn()}catch(e){console.info(`Unable to get __FIREBASE_DEFAULTS__ due to: ${e}`);return}};var ie=()=>an()?.config;var V=class{constructor(){this.reject=()=>{},this.resolve=()=>{},this.promise=new Promise((t,n)=>{this.resolve=t,this.reject=n})}wrapCallback(t){return(n,r)=>{n?this.reject(n):this.resolve(r),typeof t=="function"&&(this.promise.catch(()=>{}),t.length===1?t(n):t(n,r))}}};function W(){try{return typeof indexedDB=="object"}catch{return!1}}function K(){return new Promise((e,t)=>{try{let n=!0,r="validate-browser-context-for-indexeddb-analytics-module",i=self.indexedDB.open(r);i.onsuccess=()=>{i.result.close(),n||self.indexedDB.deleteDatabase(r),e(!0)},i.onupgradeneeded=()=>{n=!1},i.onerror=()=>{t(i.error?.message||"")}}catch(n){t(n)}})}var cn="FirebaseError",w=class e extends Error{constructor(t,n,r){super(n),this.code=t,this.customData=r,this.name=cn,Object.setPrototypeOf(this,e.prototype),Error.captureStackTrace&&Error.captureStackTrace(this,y.prototype.create)}},y=class{constructor(t,n,r){this.service=t,this.serviceName=n,this.errors=r}create(t,...n){let r=n[0]||{},i=`${this.service}/${t}`,o=this.errors[t],s=o?un(o,r):"Error",c=`${this.serviceName}: ${s} (${i}).`;return new w(i,c,r)}};function un(e,t){try{let n=0,r="";for(;n<e.length;){let i=e.indexOf("{$",n);if(i===-1){r+=e.substring(n);break}let o=e.indexOf("}",i+2);if(o===-1){r+=e.substring(n);break}let s=e.substring(i+2,o),c=t[s];r+=e.substring(n,i)+(c!=null?String(c):`<${s}?>`),n=o+1}return r}catch{return e}}function z(e,t){if(e===t)return!0;let n=Object.keys(e),r=Object.keys(t);for(let i of n){if(!r.includes(i))return!1;let o=e[i],s=t[i];if(Ve(o)&&Ve(s)){if(!z(o,s))return!1}else if(o!==s)return!1}for(let i of r)if(!n.includes(i))return!1;return!0}function Ve(e){return e!==null&&typeof e=="object"}var Ao=14400*1e3;function oe(e){return e&&e._delegate?e._delegate:e}var h=class{constructor(t,n,r){this.name=t,this.instanceFactory=n,this.type=r,this.multipleInstances=!1,this.serviceProps={},this.instantiationMode="LAZY",this.onInstanceCreated=null}setInstantiationMode(t){return this.instantiationMode=t,this}setMultipleInstances(t){return this.multipleInstances=t,this}setServiceProps(t){return this.serviceProps=t,this}setInstanceCreatedCallback(t){return this.onInstanceCreated=t,this}};var T="[DEFAULT]";var se=class{constructor(t,n){this.name=t,this.container=n,this.component=null,this.instances=new Map,this.instancesDeferred=new Map,this.instancesOptions=new Map,this.onInitCallbacks=new Map}get(t){let n=this.normalizeInstanceIdentifier(t);if(!this.instancesDeferred.has(n)){let r=new V;if(this.instancesDeferred.set(n,r),this.isInitialized(n)||this.shouldAutoInitialize())try{let i=this.getOrInitializeService({instanceIdentifier:n});i&&r.resolve(i)}catch{}}return this.instancesDeferred.get(n).promise}getImmediate(t){let n=this.normalizeInstanceIdentifier(t?.identifier),r=t?.optional??!1;if(this.isInitialized(n)||this.shouldAutoInitialize())try{return this.getOrInitializeService({instanceIdentifier:n})}catch(i){if(r)return null;throw i}else{if(r)return null;throw Error(`Service ${this.name} is not available`)}}getComponent(){return this.component}setComponent(t){if(t.name!==this.name)throw Error(`Mismatching Component ${t.name} for Provider ${this.name}.`);if(this.component)throw Error(`Component for ${this.name} has already been provided`);if(this.component=t,!!this.shouldAutoInitialize()){if(dn(t))try{this.getOrInitializeService({instanceIdentifier:T})}catch{}for(let[n,r]of this.instancesDeferred.entries()){let i=this.normalizeInstanceIdentifier(n);try{let o=this.getOrInitializeService({instanceIdentifier:i});r.resolve(o)}catch{}}}}clearInstance(t=T){this.instancesDeferred.delete(t),this.instancesOptions.delete(t),this.instances.delete(t)}async delete(){let t=Array.from(this.instances.values());await Promise.all([...t.filter(n=>"INTERNAL"in n).map(n=>n.INTERNAL.delete()),...t.filter(n=>"_delete"in n).map(n=>n._delete())])}isComponentSet(){return this.component!=null}isInitialized(t=T){return this.instances.has(t)}getOptions(t=T){return this.instancesOptions.get(t)||{}}initialize(t={}){let{options:n={}}=t,r=this.normalizeInstanceIdentifier(t.instanceIdentifier);if(this.isInitialized(r))throw Error(`${this.name}(${r}) has already been initialized`);if(!this.isComponentSet())throw Error(`Component ${this.name} has not been registered yet`);let i=this.getOrInitializeService({instanceIdentifier:r,options:n});for(let[o,s]of this.instancesDeferred.entries()){let c=this.normalizeInstanceIdentifier(o);r===c&&s.resolve(i)}return i}onInit(t,n){let r=this.normalizeInstanceIdentifier(n),i=this.onInitCallbacks.get(r)??new Set;i.add(t),this.onInitCallbacks.set(r,i);let o=this.instances.get(r);return o&&t(o,r),()=>{i.delete(t)}}invokeOnInitCallbacks(t,n){let r=this.onInitCallbacks.get(n);if(r)for(let i of r)try{i(t,n)}catch{}}getOrInitializeService({instanceIdentifier:t,options:n={}}){let r=this.instances.get(t);if(!r&&this.component&&(r=this.component.instanceFactory(this.container,{instanceIdentifier:fn(t),options:n}),this.instances.set(t,r),this.instancesOptions.set(t,n),this.invokeOnInitCallbacks(r,t),this.component.onInstanceCreated))try{this.component.onInstanceCreated(this.container,t,r)}catch{}return r||null}normalizeInstanceIdentifier(t=T){return this.component?this.component.multipleInstances?t:T:t}shouldAutoInitialize(){return!!this.component&&this.component.instantiationMode!=="EXPLICIT"}};function fn(e){return e===T?void 0:e}function dn(e){return e.instantiationMode==="EAGER"}var q=class{constructor(t){this.name=t,this.providers=new Map}addComponent(t){let n=this.getProvider(t.name);if(n.isComponentSet())throw new Error(`Component ${t.name} has already been registered with ${this.name}`);n.setComponent(t)}addOrOverwriteComponent(t){this.getProvider(t.name).isComponentSet()&&this.providers.delete(t.name),this.addComponent(t)}getProvider(t){if(this.providers.has(t))return this.providers.get(t);let n=new se(t,this);return this.providers.set(t,n),n}getProviders(){return Array.from(this.providers.values())}};var ln=[],f;(function(e){e[e.DEBUG=0]="DEBUG",e[e.VERBOSE=1]="VERBOSE",e[e.INFO=2]="INFO",e[e.WARN=3]="WARN",e[e.ERROR=4]="ERROR",e[e.SILENT=5]="SILENT"})(f||(f={}));var hn={debug:f.DEBUG,verbose:f.VERBOSE,info:f.INFO,warn:f.WARN,error:f.ERROR,silent:f.SILENT},pn=f.INFO,gn={[f.DEBUG]:"log",[f.VERBOSE]:"log",[f.INFO]:"info",[f.WARN]:"warn",[f.ERROR]:"error"},bn=(e,t,...n)=>{if(t<e.logLevel)return;let r=new Date().toISOString(),i=gn[t];if(i)console[i](`[${r}]  ${e.name}:`,...n);else throw new Error(`Attempted to log a message with an invalid logType (value: ${t})`)},G=class{constructor(t){this.name=t,this._logLevel=pn,this._logHandler=bn,this._userLogHandler=null,ln.push(this)}get logLevel(){return this._logLevel}set logLevel(t){if(!(t in f))throw new TypeError(`Invalid value "${t}" assigned to \`logLevel\``);this._logLevel=t}setLogLevel(t){this._logLevel=typeof t=="string"?hn[t]:t}get logHandler(){return this._logHandler}set logHandler(t){if(typeof t!="function")throw new TypeError("Value assigned to `logHandler` must be a function");this._logHandler=t}get userLogHandler(){return this._userLogHandler}set userLogHandler(t){this._userLogHandler=t}debug(...t){this._userLogHandler&&this._userLogHandler(this,f.DEBUG,...t),this._logHandler(this,f.DEBUG,...t)}log(...t){this._userLogHandler&&this._userLogHandler(this,f.VERBOSE,...t),this._logHandler(this,f.VERBOSE,...t)}info(...t){this._userLogHandler&&this._userLogHandler(this,f.INFO,...t),this._logHandler(this,f.INFO,...t)}warn(...t){this._userLogHandler&&this._userLogHandler(this,f.WARN,...t),this._logHandler(this,f.WARN,...t)}error(...t){this._userLogHandler&&this._userLogHandler(this,f.ERROR,...t),this._logHandler(this,f.ERROR,...t)}};var mn=(e,t)=>t.some(n=>e instanceof n),qe,Ge;function wn(){return qe||(qe=[IDBDatabase,IDBObjectStore,IDBIndex,IDBCursor,IDBTransaction])}function yn(){return Ge||(Ge=[IDBCursor.prototype.advance,IDBCursor.prototype.continue,IDBCursor.prototype.continuePrimaryKey])}var Je=new WeakMap,ce=new WeakMap,Qe=new WeakMap,ae=new WeakMap,fe=new WeakMap;function _n(e){let t=new Promise((n,r)=>{let i=()=>{e.removeEventListener("success",o),e.removeEventListener("error",s)},o=()=>{n(p(e.result)),i()},s=()=>{r(e.error),i()};e.addEventListener("success",o),e.addEventListener("error",s)});return t.then(n=>{n instanceof IDBCursor&&Je.set(n,e)}).catch(()=>{}),fe.set(t,e),t}function En(e){if(ce.has(e))return;let t=new Promise((n,r)=>{let i=()=>{e.removeEventListener("complete",o),e.removeEventListener("error",s),e.removeEventListener("abort",s)},o=()=>{n(),i()},s=()=>{r(e.error||new DOMException("AbortError","AbortError")),i()};e.addEventListener("complete",o),e.addEventListener("error",s),e.addEventListener("abort",s)});ce.set(e,t)}var ue={get(e,t,n){if(e instanceof IDBTransaction){if(t==="done")return ce.get(e);if(t==="objectStoreNames")return e.objectStoreNames||Qe.get(e);if(t==="store")return n.objectStoreNames[1]?void 0:n.objectStore(n.objectStoreNames[0])}return p(e[t])},set(e,t,n){return e[t]=n,!0},has(e,t){return e instanceof IDBTransaction&&(t==="done"||t==="store")?!0:t in e}};function Ye(e){ue=e(ue)}function Sn(e){return e===IDBDatabase.prototype.transaction&&!("objectStoreNames"in IDBTransaction.prototype)?function(t,...n){let r=e.call(J(this),t,...n);return Qe.set(r,t.sort?t.sort():[t]),p(r)}:yn().includes(e)?function(...t){return e.apply(J(this),t),p(Je.get(this))}:function(...t){return p(e.apply(J(this),t))}}function In(e){return typeof e=="function"?Sn(e):(e instanceof IDBTransaction&&En(e),mn(e,wn())?new Proxy(e,ue):e)}function p(e){if(e instanceof IDBRequest)return _n(e);if(ae.has(e))return ae.get(e);let t=In(e);return t!==e&&(ae.set(e,t),fe.set(t,e)),t}var J=e=>fe.get(e);function D(e,t,{blocked:n,upgrade:r,blocking:i,terminated:o}={}){let s=indexedDB.open(e,t),c=p(s);return r&&s.addEventListener("upgradeneeded",u=>{r(p(s.result),u.oldVersion,u.newVersion,p(s.transaction),u)}),n&&s.addEventListener("blocked",u=>n(u.oldVersion,u.newVersion,u)),c.then(u=>{o&&u.addEventListener("close",()=>o()),i&&u.addEventListener("versionchange",a=>i(a.oldVersion,a.newVersion,a))}).catch(()=>{}),c}function x(e,{blocked:t}={}){let n=indexedDB.deleteDatabase(e);return t&&n.addEventListener("blocked",r=>t(r.oldVersion,r)),p(n).then(()=>{})}var vn=["get","getKey","getAll","getAllKeys","count"],An=["put","add","delete","clear"],de=new Map;function Xe(e,t){if(!(e instanceof IDBDatabase&&!(t in e)&&typeof t=="string"))return;if(de.get(t))return de.get(t);let n=t.replace(/FromIndex$/,""),r=t!==n,i=An.includes(n);if(!(n in(r?IDBIndex:IDBObjectStore).prototype)||!(i||vn.includes(n)))return;let o=async function(s,...c){let u=this.transaction(s,i?"readwrite":"readonly"),a=u.store;return r&&(a=a.index(c.shift())),(await Promise.all([a[n](...c),i&&u.done]))[0]};return de.set(t,o),o}Ye(e=>({...e,get:(t,n,r)=>Xe(t,n)||e.get(t,n,r),has:(t,n)=>!!Xe(t,n)||e.has(t,n)}));var he=class{constructor(t){this.container=t}getPlatformInfoString(){return this.container.getProviders().map(n=>{if(Tn(n)){let r=n.getImmediate();return`${r.library}/${r.version}`}else return null}).filter(n=>n).join(" ")}};function Tn(e){return e.getComponent()?.type==="VERSION"}var pe="@firebase/app",Ze="0.16.7";var E=new G("@firebase/app"),Dn="@firebase/app-compat",Cn="@firebase/analytics-compat",kn="@firebase/analytics",On="@firebase/app-check-compat",Rn="@firebase/app-check",Nn="@firebase/auth",xn="@firebase/auth-compat",Mn="@firebase/crashlytics",Bn="@firebase/database",Ln="@firebase/data-connect",Pn="@firebase/database-compat",Fn="@firebase/functions",Un="@firebase/functions-compat",$n="@firebase/installations",jn="@firebase/installations-compat",Hn="@firebase/messaging",Vn="@firebase/messaging-compat",Wn="@firebase/performance",Kn="@firebase/performance-compat",zn="@firebase/remote-config",qn="@firebase/remote-config-compat",Gn="@firebase/storage",Jn="@firebase/storage-compat",Qn="@firebase/firestore",Yn="@firebase/ai",Xn="@firebase/firestore-compat",Zn="firebase";var ge="[DEFAULT]",er={[pe]:"fire-core",[Dn]:"fire-core-compat",[kn]:"fire-analytics",[Cn]:"fire-analytics-compat",[Rn]:"fire-app-check",[On]:"fire-app-check-compat",[Nn]:"fire-auth",[xn]:"fire-auth-compat",[Mn]:"fire-cls",[Bn]:"fire-rtdb",[Ln]:"fire-data-connect",[Pn]:"fire-rtdb-compat",[Fn]:"fire-fn",[Un]:"fire-fn-compat",[$n]:"fire-iid",[jn]:"fire-iid-compat",[Hn]:"fire-fcm",[Vn]:"fire-fcm-compat",[Wn]:"fire-perf",[Kn]:"fire-perf-compat",[zn]:"fire-rc",[qn]:"fire-rc-compat",[Gn]:"fire-gcs",[Jn]:"fire-gcs-compat",[Qn]:"fire-fst",[Xn]:"fire-fst-compat",[Yn]:"fire-vertex","fire-js":"fire-js",[Zn]:"fire-js-all"};var Q=new Map,tr=new Map,be=new Map;function et(e,t){try{e.container.addComponent(t)}catch(n){E.debug(`Component ${t.name} failed to register with FirebaseApp ${e.name}`,n)}}function v(e){let t=e.name;if(be.has(t))return E.debug(`There were multiple attempts to register component ${t}.`),!1;be.set(t,e);for(let n of Q.values())et(n,e);for(let n of tr.values())et(n,e);return!0}function B(e,t){let n=e.container.getProvider("heartbeat").getImmediate({optional:!0});return n&&n.triggerHeartbeat(),e.container.getProvider(t)}var nr={"no-app":"No Firebase App '{$appName}' has been created - call initializeApp() first","bad-app-name":"Illegal App name: '{$appName}'","duplicate-app":"Firebase App named '{$appName}' already exists with different {$mismatchedParam}. Existing: '{$oldValue}'. New: '{$newValue}'.","app-deleted":"Firebase App named '{$appName}' already deleted","server-app-deleted":"Firebase Server App has been deleted","no-options":"Need to provide options, when not being deployed to hosting via source.","invalid-app-argument":"firebase.{$appName}() takes either no argument or a Firebase App instance.","invalid-log-argument":"First argument to `onLog` must be null or a function.","idb-open":"Error thrown when opening IndexedDB. Original error: {$originalErrorMessage}.","idb-get":"Error thrown when reading from IndexedDB. Original error: {$originalErrorMessage}.","idb-set":"Error thrown when writing to IndexedDB. Original error: {$originalErrorMessage}.","idb-delete":"Error thrown when deleting from IndexedDB. Original error: {$originalErrorMessage}.","finalization-registry-not-supported":"FirebaseServerApp deleteOnDeref field defined but the JS runtime does not support FinalizationRegistry.","invalid-server-app-environment":"FirebaseServerApp is not for use in browser environments."},_=new y("app","Firebase",nr);var me=class{constructor(t,n,r){this._isDeleted=!1,this._options={...t},this._config={...n},this._name=n.name,this._automaticDataCollectionEnabled=n.automaticDataCollectionEnabled,this._container=r,this.container.addComponent(new h("app",()=>this,"PUBLIC"))}get automaticDataCollectionEnabled(){return this.checkDestroyed(),this._automaticDataCollectionEnabled}set automaticDataCollectionEnabled(t){this.checkDestroyed(),this._automaticDataCollectionEnabled=t}get name(){return this.checkDestroyed(),this._name}get options(){return this.checkDestroyed(),this._options}get config(){return this.checkDestroyed(),this._config}get container(){return this._container}get isDeleted(){return this._isDeleted}set isDeleted(t){this._isDeleted=t}checkDestroyed(){if(this.isDeleted)throw _.create("app-deleted",{appName:this._name})}};function _e(e,t={}){let n=e;typeof t!="object"&&(t={name:t});let r={name:ge,automaticDataCollectionEnabled:!0,...t},i=r.name;if(typeof i!="string"||!i)throw _.create("bad-app-name",{appName:String(i)});if(n||(n=ie()),!n)throw _.create("no-options");let o=Q.get(i);if(o)if(z(n,o.options)){if(z(r,o.config))return o;throw _.create("duplicate-app",{appName:i,mismatchedParam:"config",oldValue:JSON.stringify(o.config),newValue:JSON.stringify(r)})}else throw _.create("duplicate-app",{appName:i,mismatchedParam:"options",oldValue:JSON.stringify(o.options),newValue:JSON.stringify(n)});let s=new q(i);for(let u of be.values())s.addComponent(u);let c=new me(n,r,s);return Q.set(i,c),c}function Ee(e=ge){let t=Q.get(e);if(!t&&e===ge&&ie())return _e();if(!t)throw _.create("no-app",{appName:e});return t}function I(e,t,n){let r=er[e]??e;n&&(r+=`-${n}`);let i=r.match(/\s|\//),o=t.match(/\s|\//);if(i||o){let s=[`Unable to register library "${r}" with version "${t}":`];i&&s.push(`library name "${r}" contains illegal characters (whitespace or "/")`),i&&o&&s.push("and"),o&&s.push(`version name "${t}" contains illegal characters (whitespace or "/")`),E.warn(s.join(" "));return}v(new h(`${r}-version`,()=>({library:r,version:t}),"VERSION"))}var rr="firebase-heartbeat-database",ir=1,M="firebase-heartbeat-store",le=null;function it(){return le||(le=D(rr,ir,{upgrade:(e,t)=>{switch(t){case 0:try{e.createObjectStore(M)}catch(n){console.warn(n)}}}}).catch(e=>{throw _.create("idb-open",{originalErrorMessage:e.message})})),le}async function or(e){try{let n=(await it()).transaction(M),r=await n.objectStore(M).get(ot(e));return await n.done,r}catch(t){if(t instanceof w)E.warn(t.message);else{let n=_.create("idb-get",{originalErrorMessage:t?.message});E.warn(n.message)}}}async function tt(e,t){try{let r=(await it()).transaction(M,"readwrite");await r.objectStore(M).put(t,ot(e)),await r.done}catch(n){if(n instanceof w)E.warn(n.message);else{let r=_.create("idb-set",{originalErrorMessage:n?.message});E.warn(r.message)}}}function ot(e){return`${e.name}!${e.options.appId}`}var sr=1024,ar=30,we=class{constructor(t){this.container=t,this._heartbeatsCache=null;let n=this.container.getProvider("app").getImmediate();this._storage=new ye(n),this._heartbeatsCachePromise=this._storage.read().then(r=>(this._heartbeatsCache=r,r))}async triggerHeartbeat(){try{let n=this.container.getProvider("platform-logger").getImmediate().getPlatformInfoString(),r=nt();if(this._heartbeatsCache?.heartbeats==null&&(this._heartbeatsCache=await this._heartbeatsCachePromise,this._heartbeatsCache?.heartbeats==null)||this._heartbeatsCache.lastSentHeartbeatDate===r||this._heartbeatsCache.heartbeats.some(i=>i.date===r))return;if(this._heartbeatsCache.heartbeats.push({date:r,agent:n}),this._heartbeatsCache.heartbeats.length>ar){let i=ur(this._heartbeatsCache.heartbeats);this._heartbeatsCache.heartbeats.splice(i,1)}return this._storage.overwrite(this._heartbeatsCache)}catch(t){E.warn(t)}}async getHeartbeatsHeader(){try{if(this._heartbeatsCache===null&&await this._heartbeatsCachePromise,this._heartbeatsCache?.heartbeats==null||this._heartbeatsCache.heartbeats.length===0)return"";let t=nt(),{heartbeatsToSend:n,unsentEntries:r}=cr(this._heartbeatsCache.heartbeats),i=re(JSON.stringify({version:2,heartbeats:n}));return this._heartbeatsCache.lastSentHeartbeatDate=t,r.length>0?(this._heartbeatsCache.heartbeats=r,await this._storage.overwrite(this._heartbeatsCache)):(this._heartbeatsCache.heartbeats=[],this._storage.overwrite(this._heartbeatsCache)),i}catch(t){return E.warn(t),""}}};function nt(){return new Date().toISOString().substring(0,10)}function cr(e,t=sr){let n=[],r=e.slice();for(let i of e){let o=n.find(s=>s.agent===i.agent);if(o){if(o.dates.push(i.date),rt(n)>t){o.dates.pop();break}}else if(n.push({agent:i.agent,dates:[i.date]}),rt(n)>t){n.pop();break}r=r.slice(1)}return{heartbeatsToSend:n,unsentEntries:r}}var ye=class{constructor(t){this.app=t,this._canUseIndexedDBPromise=this.runIndexedDBEnvironmentCheck()}async runIndexedDBEnvironmentCheck(){return W()?K().then(()=>!0).catch(()=>!1):!1}async read(){if(await this._canUseIndexedDBPromise){let n=await or(this.app);return n?.heartbeats?n:{heartbeats:[]}}else return{heartbeats:[]}}async overwrite(t){if(await this._canUseIndexedDBPromise){let r=await this.read();return tt(this.app,{lastSentHeartbeatDate:t.lastSentHeartbeatDate??r.lastSentHeartbeatDate,heartbeats:t.heartbeats})}else return}async add(t){if(await this._canUseIndexedDBPromise){let r=await this.read();return tt(this.app,{lastSentHeartbeatDate:t.lastSentHeartbeatDate??r.lastSentHeartbeatDate,heartbeats:[...r.heartbeats,...t.heartbeats]})}else return}};function rt(e){return re(JSON.stringify({version:2,heartbeats:e})).length}function ur(e){if(e.length===0)return-1;let t=0,n=e[0].date;for(let r=1;r<e.length;r++)e[r].date<n&&(n=e[r].date,t=r);return t}function fr(e){v(new h("platform-logger",t=>new he(t),"PRIVATE")),v(new h("heartbeat",t=>new we(t),"PRIVATE")),I(pe,Ze,e),I(pe,Ze,"esm2020"),I("fire-js","")}fr("");var dr="firebase",lr="13.4.0";I(dr,lr,"app");var ct="@firebase/installations",Ae="0.6.24";var ut=1e4,ft=`w:${Ae}`,dt="FIS_v2",hr="https://firebaseinstallations.googleapis.com/v1",pr=3600*1e3,gr="installations",br="Installations";var mr={"missing-app-config-values":'Missing App configuration value: "{$valueName}"',"not-registered":"Firebase Installation is not registered.","installation-not-found":"Firebase Installation not found.","request-failed":'{$requestName} request failed with error "{$serverCode} {$serverStatus}: {$serverMessage}"',"app-offline":"Could not process request. Application offline.","delete-pending-registration":"Can't delete installation while there is a pending registration request."},k=new y(gr,br,mr);function lt(e){return e instanceof w&&e.code.includes("request-failed")}function ht({projectId:e}){return`${hr}/projects/${e}/installations`}function pt(e){return{token:e.token,requestStatus:2,expiresIn:yr(e.expiresIn),creationTime:Date.now()}}async function gt(e,t){let r=(await t.json()).error;return k.create("request-failed",{requestName:e,serverCode:r.code,serverMessage:r.message,serverStatus:r.status})}function bt({apiKey:e}){return new Headers({"Content-Type":"application/json",Accept:"application/json","x-goog-api-key":e})}function wr(e,{refreshToken:t}){let n=bt(e);return n.append("Authorization",_r(t)),n}async function mt(e){let t=await e();return t.status>=500&&t.status<600?e():t}function yr(e){return Number(e.replace("s","000"))}function _r(e){return`${dt} ${e}`}async function Er({appConfig:e,heartbeatServiceProvider:t},{fid:n}){let r=ht(e),i=bt(e),o=t.getImmediate({optional:!0});if(o){let a=await o.getHeartbeatsHeader();a&&i.append("x-firebase-client",a)}let s={fid:n,authVersion:dt,appId:e.appId,sdkVersion:ft},c={method:"POST",headers:i,body:JSON.stringify(s)},u=await mt(()=>fetch(r,c));if(u.ok){let a=await u.json();return{fid:a.fid||n,registrationStatus:2,refreshToken:a.refreshToken,authToken:pt(a.authToken)}}else throw await gt("Create Installation",u)}function wt(e){return new Promise(t=>{setTimeout(t,e)})}function Sr(e){return btoa(String.fromCharCode(...e)).replace(/\+/g,"-").replace(/\//g,"_")}var Ir=/^[cdef][\w-]{21}$/,ve="";function vr(){try{let e=new Uint8Array(17);(self.crypto||self.msCrypto).getRandomValues(e),e[0]=112+e[0]%16;let n=Ar(e);return Ir.test(n)?n:ve}catch{return ve}}function Ar(e){return Sr(e).substr(0,22)}function X(e){return`${e.appName}!${e.appId}`}var yt=new Map;function _t(e,t){let n=X(e);Et(n,t),Tr(n,t)}function Et(e,t){let n=yt.get(e);if(n)for(let r of n)r(t)}function Tr(e,t){let n=Dr();n&&n.postMessage({key:e,fid:t}),Cr()}var C=null;function Dr(){return!C&&"BroadcastChannel"in self&&(C=new BroadcastChannel("[Firebase] FID Change"),C.onmessage=e=>{Et(e.data.key,e.data.fid)}),C}function Cr(){yt.size===0&&C&&(C.close(),C=null)}var kr="firebase-installations-database",Or=1,O="firebase-installations-store",Se=null;function Te(){return Se||(Se=D(kr,Or,{upgrade:(e,t)=>{switch(t){case 0:e.createObjectStore(O)}}})),Se}async function Y(e,t){let n=X(e),i=(await Te()).transaction(O,"readwrite"),o=i.objectStore(O),s=await o.get(n);return await o.put(t,n),await i.done,(!s||s.fid!==t.fid)&&_t(e,t.fid),t}async function St(e){let t=X(e),r=(await Te()).transaction(O,"readwrite");await r.objectStore(O).delete(t),await r.done}async function Z(e,t){let n=X(e),i=(await Te()).transaction(O,"readwrite"),o=i.objectStore(O),s=await o.get(n),c=t(s);return c===void 0?await o.delete(n):await o.put(c,n),await i.done,c&&(!s||s.fid!==c.fid)&&_t(e,c.fid),c}async function De(e){let t,n=await Z(e.appConfig,r=>{let i=Rr(r),o=Nr(e,i);return t=o.registrationPromise,o.installationEntry});return n.fid===ve?{installationEntry:await t}:{installationEntry:n,registrationPromise:t}}function Rr(e){let t=e||{fid:vr(),registrationStatus:0};return It(t)}function Nr(e,t){if(t.registrationStatus===0){if(!navigator.onLine){let i=Promise.reject(k.create("app-offline"));return{installationEntry:t,registrationPromise:i}}let n={fid:t.fid,registrationStatus:1,registrationTime:Date.now()},r=xr(e,n);return{installationEntry:n,registrationPromise:r}}else return t.registrationStatus===1?{installationEntry:t,registrationPromise:Mr(e)}:{installationEntry:t}}async function xr(e,t){try{let n=await Er(e,t);return Y(e.appConfig,n)}catch(n){throw lt(n)&&n.customData.serverCode===409?await St(e.appConfig):await Y(e.appConfig,{fid:t.fid,registrationStatus:0}),n}}async function Mr(e){let t=await st(e.appConfig);for(;t.registrationStatus===1;)await wt(100),t=await st(e.appConfig);if(t.registrationStatus===0){let{installationEntry:n,registrationPromise:r}=await De(e);return r||n}return t}function st(e){return Z(e,t=>{if(!t)throw k.create("installation-not-found");return It(t)})}function It(e){return Br(e)?{fid:e.fid,registrationStatus:0}:e}function Br(e){return e.registrationStatus===1&&e.registrationTime+ut<Date.now()}async function Lr({appConfig:e,heartbeatServiceProvider:t},n){let r=Pr(e,n),i=wr(e,n),o=t.getImmediate({optional:!0});if(o){let a=await o.getHeartbeatsHeader();a&&i.append("x-firebase-client",a)}let s={installation:{sdkVersion:ft,appId:e.appId}},c={method:"POST",headers:i,body:JSON.stringify(s)},u=await mt(()=>fetch(r,c));if(u.ok){let a=await u.json();return pt(a)}else throw await gt("Generate Auth Token",u)}function Pr(e,{fid:t}){return`${ht(e)}/${t}/authTokens:generate`}async function Ce(e,t=!1){let n,r=await Z(e.appConfig,o=>{if(!vt(o))throw k.create("not-registered");let s=o.authToken;if(!t&&$r(s))return o;if(s.requestStatus===1)return n=Fr(e,t),o;{if(!navigator.onLine)throw k.create("app-offline");let c=Hr(o);return n=Ur(e,c),c}});return n?await n:r.authToken}async function Fr(e,t){let n=await at(e.appConfig);for(;n.authToken.requestStatus===1;)await wt(100),n=await at(e.appConfig);let r=n.authToken;return r.requestStatus===0?Ce(e,t):r}function at(e){return Z(e,t=>{if(!vt(t))throw k.create("not-registered");let n=t.authToken;return Vr(n)?{...t,authToken:{requestStatus:0}}:t})}async function Ur(e,t){try{let n=await Lr(e,t),r={...t,authToken:n};return await Y(e.appConfig,r),n}catch(n){if(lt(n)&&(n.customData.serverCode===401||n.customData.serverCode===404))await St(e.appConfig);else{let r={...t,authToken:{requestStatus:0}};await Y(e.appConfig,r)}throw n}}function vt(e){return e!==void 0&&e.registrationStatus===2}function $r(e){return e.requestStatus===2&&!jr(e)}function jr(e){let t=Date.now();return t<e.creationTime||e.creationTime+e.expiresIn<t+pr}function Hr(e){let t={requestStatus:1,requestTime:Date.now()};return{...e,authToken:t}}function Vr(e){return e.requestStatus===1&&e.requestTime+ut<Date.now()}async function Wr(e){let t=e,{installationEntry:n,registrationPromise:r}=await De(t);return r?r.catch(console.error):Ce(t).catch(console.error),n.fid}async function Kr(e,t=!1){let n=e;return await zr(n),(await Ce(n,t)).token}async function zr(e){let{registrationPromise:t}=await De(e);t&&await t}function qr(e){if(!e||!e.options)throw Ie("App Configuration");if(!e.name)throw Ie("App Name");let t=["projectId","apiKey","appId"];for(let n of t)if(!e.options[n])throw Ie(n);return{appName:e.name,projectId:e.options.projectId,apiKey:e.options.apiKey,appId:e.options.appId}}function Ie(e){return k.create("missing-app-config-values",{valueName:e})}var At="installations",Gr="installations-internal",Jr=e=>{let t=e.getProvider("app").getImmediate(),n=qr(t),r=B(t,"heartbeat");return{app:t,appConfig:n,heartbeatServiceProvider:r,_delete:()=>Promise.resolve()}},Qr=e=>{let t=e.getProvider("app").getImmediate(),n=B(t,At).getImmediate();return{getId:()=>Wr(n),getToken:i=>Kr(n,i)}};function Yr(){v(new h(At,Jr,"PUBLIC")),v(new h(Gr,Qr,"PRIVATE"))}Yr();I(ct,Ae);I(ct,Ae,"esm2020");var Ne="BDOU99-h67HcA6JeFXHbSNMu7e2yNNu3RzoMj8TM4W88jITfq7ZmPvIM1Iv-4_l2LxQcYwhqby2xGpWwzjfAnG4",Xr="https://fcmregistrations.googleapis.com/v1",Ft="FCM_MSG",Zr="google.c.a.c_id",Tt=1e3,Dt=3,Ut=864e5,ei=5e3,ti=1249,ni=3,ri=1,ee;(function(e){e[e.DATA_MESSAGE=1]="DATA_MESSAGE",e[e.DISPLAY_NOTIFICATION=3]="DISPLAY_NOTIFICATION"})(ee||(ee={}));var P;(function(e){e.PUSH_RECEIVED="push-received",e.NOTIFICATION_CLICKED="notification-clicked",e.FID_REGISTERED="fid-registered"})(P||(P={}));function g(e){let t=new Uint8Array(e);return btoa(String.fromCharCode(...t)).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_")}function $t(e){let t="=".repeat((4-e.length%4)%4),n=(e+t).replace(/\-/g,"+").replace(/_/g,"/"),r=atob(n),i=new Uint8Array(r.length);for(let o=0;o<r.length;++o)i[o]=r.charCodeAt(o);return i}var ke="fcm_token_details_db",ii=5,Ct="fcm_token_object_Store";async function oi(e){if("databases"in indexedDB&&!(await indexedDB.databases()).map(o=>o.name).includes(ke))return null;let t=null;return(await D(ke,ii,{upgrade:async(r,i,o,s)=>{if(i<2||!r.objectStoreNames.contains(Ct))return;let c=s.objectStore(Ct),u=await c.index("fcmSenderId").get(e);if(await c.clear(),!!u){if(i===2){let a=u;if(!a.auth||!a.p256dh||!a.endpoint)return;t={token:a.fcmToken,createTime:a.createTime??Date.now(),subscriptionOptions:{auth:a.auth,p256dh:a.p256dh,endpoint:a.endpoint,swScope:a.swScope,vapidKey:typeof a.vapidKey=="string"?a.vapidKey:g(a.vapidKey)}}}else if(i===3){let a=u;t={token:a.fcmToken,createTime:a.createTime,subscriptionOptions:{auth:g(a.auth),p256dh:g(a.p256dh),endpoint:a.endpoint,swScope:a.swScope,vapidKey:g(a.vapidKey)}}}else if(i===4){let a=u;t={token:a.fcmToken,createTime:a.createTime,subscriptionOptions:{auth:g(a.auth),p256dh:g(a.p256dh),endpoint:a.endpoint,swScope:a.swScope,vapidKey:g(a.vapidKey)}}}}}})).close(),await x(ke),await x("fcm_vapid_details_db"),await x("undefined"),si(t)?t:null}function si(e){if(!e||!e.subscriptionOptions)return!1;let{subscriptionOptions:t}=e;return typeof e.createTime=="number"&&e.createTime>0&&typeof e.token=="string"&&e.token.length>0&&typeof t.auth=="string"&&t.auth.length>0&&typeof t.p256dh=="string"&&t.p256dh.length>0&&typeof t.endpoint=="string"&&t.endpoint.length>0&&typeof t.swScope=="string"&&t.swScope.length>0&&typeof t.vapidKey=="string"&&t.vapidKey.length>0}var ai={"missing-app-config-values":'Missing App configuration value: "{$valueName}"',"only-available-in-window":"This method is available in a Window context.","only-available-in-sw":"This method is available in a service worker context.","permission-default":"The notification permission was not granted and dismissed instead.","permission-blocked":"The notification permission was not granted and blocked instead.","unsupported-browser":"This browser doesn't support the API's required to use the Firebase SDK.","indexed-db-unsupported":"This browser doesn't support indexedDb.open() (ex. Safari iFrame, Firefox Private Browsing, etc)","failed-service-worker-registration":"We are unable to register the default service worker. {$browserErrorMessage}","token-subscribe-failed":"A problem occurred while subscribing the user to FCM: {$errorInfo}","token-subscribe-no-token":"FCM returned no token when subscribing the user to push.","fid-registration-failed":"A problem occurred while creating an FCM registration via FID: {$errorInfo}","fid-unregister-failed":"A problem occurred while unregistering the FCM registration via FID: {$errorInfo}","fid-registration-idb-schema-unavailable":"Unable to read or persist FID registration metadata because the messaging IndexedDB schema is unavailable (for example, the database could not be upgraded to the latest version).","token-unsubscribe-failed":"A problem occurred while unsubscribing the user from FCM: {$errorInfo}","token-update-failed":"A problem occurred while updating the user from FCM: {$errorInfo}","token-update-no-token":"FCM returned no token when updating the user to push.","use-sw-after-get-token":"The useServiceWorker() method may only be called once and must be called before calling getToken() to ensure your service worker is used.","invalid-sw-registration":"The input to useServiceWorker() must be a ServiceWorkerRegistration.","invalid-bg-handler":"The input to setBackgroundMessageHandler() must be a function.","invalid-vapid-key":"The public VAPID key must be a string.","use-vapid-key-after-get-token":"The usePublicVapidKey() method may only be called once and must be called before calling getToken() to ensure your VAPID key is used.","invalid-on-registered-handler":"No onRegistered callback handler was provided or registered. Implement onRegistered() before register()."},d=new y("messaging","Messaging",ai);var kt="firebase-messaging-database",Ot=2,S="firebase-messaging-store",b="firebase-messaging-fid-registration-store",ci={openDB:D,deleteDB:x},Rt=ci,L=null;function ui(e,t,n){switch(t){case 0:if(e.createObjectStore(S),n===1)break;case 1:n===2&&e.createObjectStore(b)}}function Nt(e){return{upgrade:(t,n)=>{ui(t,n,e)},blocked:()=>{},blocking:(t,n,r)=>{L=null,r.target?.close()},terminated:()=>{L=null}}}function R(){return L||(L=Rt.openDB(kt,Ot,Nt(2)).catch(()=>Rt.openDB(kt,Ot-1,Nt(1)))),L}function jt(e,t){return e.objectStoreNames.contains(t)}function xe(e){if(!jt(e,b))throw d.create("fid-registration-idb-schema-unavailable")}async function Me(e){let t=N(e),r=await(await R()).transaction(S).objectStore(S).get(t);if(r)return r;{let i=await oi(e.appConfig.senderId);if(i)return await Be(e,i),i}}async function Be(e,t){let n=N(e),r=await R(),i=[S],o=jt(r,b);o&&i.push(b);let s=r.transaction(i,"readwrite");return await s.objectStore(S).put(t,n),o&&await s.objectStore(b).delete(n),await s.done,t}async function fi(e){let t=N(e),r=(await R()).transaction(S,"readwrite");await r.objectStore(S).delete(t),await r.done}async function Le(e){let t=N(e),n=await R();return xe(n),await n.transaction(b).objectStore(b).get(t)}async function di(e,t){let n=N(e),r=await R();xe(r);let i=r.transaction([S,b],"readwrite");return await i.objectStore(b).put(t,n),await i.objectStore(S).delete(n),await i.done,t}async function li(e){let t=N(e),n=await R();xe(n);let r=n.transaction(b,"readwrite");await r.objectStore(b).delete(t),await r.done}function N({appConfig:e}){return e.appId}var hi="0.13.3";var pi=3,gi=1e3;async function bi(e,t){let n=await U(e),r=Pe(t,e.appConfig.appName,!1),i={method:"POST",headers:n,body:JSON.stringify(r)},o;try{o=await(await fetch(F(e.appConfig),i)).json()}catch(s){throw d.create("token-subscribe-failed",{errorInfo:s?.toString()})}if(o.error){let s=o.error.message;throw d.create("token-subscribe-failed",{errorInfo:s})}if(!o.token)throw d.create("token-subscribe-no-token");return o.token}async function mi(e,t){let n=await U(e),r=Pe(t,e.appConfig.appName,!0),i={method:"POST",headers:n,body:JSON.stringify(r)},o;try{o=await Si(()=>fetch(F(e.appConfig),i),pi,gi)}catch(u){throw d.create("fid-registration-failed",{errorInfo:u?.toString()})}if(o.ok)return{responseFid:await yi(o)};let s;try{s=await o.json()}catch{throw d.create("fid-registration-failed",{errorInfo:o.statusText})}let c=s.error?.message??o.statusText;throw d.create("fid-registration-failed",{errorInfo:c})}async function wi(e,t){let r={method:"DELETE",headers:await U(e)},i;try{i=await fetch(`${F(e.appConfig)}/${t}`,r)}catch(o){throw d.create("fid-unregister-failed",{errorInfo:o?.toString()})}if(!i.ok)try{throw(await i.json()).error?.message??i.statusText}catch(o){throw d.create("fid-unregister-failed",{errorInfo:typeof o=="string"&&o||i.statusText||o?.toString()})}}async function yi(e){let t=await e.text();if(!t.trim())throw d.create("fid-registration-failed",{errorInfo:"CreateRegistration succeeded but response body is empty"});let n;try{n=JSON.parse(t)}catch{throw d.create("fid-registration-failed",{errorInfo:"CreateRegistration succeeded but response body is not valid JSON"})}let r=n.name;if(typeof r!="string"||r.length===0)throw d.create("fid-registration-failed",{errorInfo:"CreateRegistration succeeded but response did not include a non-empty name"});return _i(r)}var xt="/registrations/";function _i(e){let t=e.indexOf(xt);if(t!==-1){let n=e.slice(t+xt.length);if(n.length>0)return n}throw d.create("fid-registration-failed",{errorInfo:"CreateRegistration succeeded but response name is not a valid registration resource name"})}async function Ei(e,t){let n=await U(e),r=Pe(t.subscriptionOptions,e.appConfig.appName,!1),i={method:"PATCH",headers:n,body:JSON.stringify(r)},o;try{o=await(await fetch(`${F(e.appConfig)}/${t.token}`,i)).json()}catch(s){throw d.create("token-update-failed",{errorInfo:s?.toString()})}if(o.error){let s=o.error.message;throw d.create("token-update-failed",{errorInfo:s})}if(!o.token)throw d.create("token-update-no-token");return o.token}async function Ht(e,t){let r={method:"DELETE",headers:await U(e)};try{let o=await(await fetch(`${F(e.appConfig)}/${t}`,r)).json();if(o.error){let s=o.error.message;throw d.create("token-unsubscribe-failed",{errorInfo:s})}}catch(i){throw d.create("token-unsubscribe-failed",{errorInfo:i?.toString()})}}async function Si(e,t,n){let r;for(let i=0;i<t;i++)try{return await e()}catch(o){if(r=o,i<t-1){let s=n*Math.pow(2,i);await new Promise(c=>setTimeout(c,s))}}throw r}function F({projectId:e}){return`${Xr}/projects/${e}/registrations`}async function U({appConfig:e,installations:t}){let n=await t.getToken();return new Headers({"Content-Type":"application/json",Accept:"application/json","x-goog-api-key":e.apiKey,"x-goog-firebase-installations-auth":`FIS ${n}`})}function Ii(e,t){try{if(/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(e))return new URL(e).host}catch{}try{if(typeof self<"u"&&self.location?.href)return new URL(e,self.location.origin).host}catch{}return typeof self<"u"&&self.location?.host?self.location.host:t}function Pe({p256dh:e,auth:t,endpoint:n,vapidKey:r,swScope:i},o,s){let c={web:{origin:Ii(i,o),endpoint:n,auth:t,p256dh:e}};return s&&(c.fcm_sdk_version=hi),r!==Ne&&(c.web.applicationPubKey=r),c}var vi=10080*60*1e3;async function Ai(e){let t=await ki(e.swRegistration,e.vapidKey),n={vapidKey:e.vapidKey,swScope:e.swRegistration.scope,endpoint:t.endpoint,auth:g(t.getKey("auth")),p256dh:g(t.getKey("p256dh"))},r=await Me(e.firebaseDependencies);if(r){if(Oi(r.subscriptionOptions,n))return Date.now()>=r.createTime+vi?Ci(e,{token:r.token,createTime:Date.now(),subscriptionOptions:n}):r.token;try{await Ht(e.firebaseDependencies,r.token)}catch(i){console.warn(i)}return Bt(e.firebaseDependencies,n)}else return Bt(e.firebaseDependencies,n)}async function Ti(e,t){await Ht(e.firebaseDependencies,t.token),await fi(e.firebaseDependencies),await Vt(e.firebaseDependencies)}async function Di(e){let n=(await Le(e.firebaseDependencies).catch(()=>{}))?.fid;n&&await wi(e.firebaseDependencies,n),await Vt(e.firebaseDependencies),n&&Ni(e,n)}async function Mt(e){let t=await Me(e.firebaseDependencies);t?await Ti(e,t):await Di(e);let n=await e.swRegistration.pushManager.getSubscription();return n?n.unsubscribe():!0}async function Ci(e,t){try{let n=await Ei(e.firebaseDependencies,t),r={...t,token:n,createTime:Date.now()};return await Be(e.firebaseDependencies,r),n}catch(n){throw n}}async function Bt(e,t){let r={token:await bi(e,t),createTime:Date.now(),subscriptionOptions:t};return await Be(e,r),r.token}async function ki(e,t){let n=await e.pushManager.getSubscription();return n||e.pushManager.subscribe({userVisibleOnly:!0,applicationServerKey:$t(t)})}function Oi(e,t){let n=t.vapidKey===e.vapidKey,r=t.endpoint===e.endpoint,i=t.auth===e.auth,o=t.p256dh===e.p256dh;return n&&r&&i&&o}async function Vt(e){try{await li(e)}catch{}}function Ri(e,t){let n=e.onRegisteredHandler;n&&(typeof n=="function"?n(t):n.next(t))}function Ni(e,t){let n=e.onUnregisteredHandler;n&&(typeof n=="function"?n(t):n.next(t))}async function xi(e,t){t?e.vapidKey=t:e.vapidKey||(e.vapidKey=Ne)}var Lt=3;async function Mi(e,t){let n=await Bi(e.swRegistration,e.vapidKey),r={vapidKey:e.vapidKey,swScope:e.swRegistration.scope,endpoint:n.endpoint,auth:g(n.getKey("auth")),p256dh:g(n.getKey("p256dh"))},i=e.firebaseDependencies.installations;for(let o=0;o<Lt;o++){let{responseFid:s}=await mi(e.firebaseDependencies,r);if(s===t)return;o<Lt-1&&await i.getToken(!0)}throw d.create("fid-registration-failed",{errorInfo:"CreateRegistration response FID does not match Firebase Installation ID"})}async function Bi(e,t){let n=await e.pushManager.getSubscription();return n||e.pushManager.subscribe({userVisibleOnly:!0,applicationServerKey:$t(t)})}async function Li(e){let t=await Le(e.firebaseDependencies).catch(()=>{});if(!t)return;await xi(e,t.vapidKey);let n=await e.firebaseDependencies.installations.getId();return await Mi(e,n),await di(e.firebaseDependencies,{fid:n,lastRegisterTime:Date.now(),vapidKey:e.vapidKey}),Ri(e,n),n}function Pi(e){let t={from:e.from,collapseKey:e.collapse_key,messageId:e.fcmMessageId};return Fi(t,e),Ui(t,e),$i(t,e),t}function Fi(e,t){if(!t.notification)return;e.notification={};let n=t.notification.title;n&&(e.notification.title=n);let r=t.notification.body;r&&(e.notification.body=r);let i=t.notification.image;i&&(e.notification.image=i);let o=t.notification.icon;o&&(e.notification.icon=o)}function Ui(e,t){t.data&&(e.data=t.data)}function $i(e,t){if(!t.fcmOptions&&!t.notification?.click_action)return;e.fcmOptions={};let n=t.fcmOptions?.link??t.notification?.click_action;n&&(e.fcmOptions.link=n);let r=t.fcmOptions?.analytics_label;r&&(e.fcmOptions.analyticsLabel=r)}function ji(e){return typeof e=="object"&&!!e&&Zr in e}function Hi(e){return new Promise(t=>{setTimeout(t,e)})}var Vi="https://play.google.com/log?format=json_proto3",Wt=0,Wi=Xi("AzSCbw63g1R0nCw85jG8","Iaya3yLKwmgvh7cF0q4");function Ki(e){e.logQueue.state==="stopped"&&e.logEvents.length>0&&Fe(e,Wt)}function Fe(e,t){if(e.logQueue.state==="scheduled"&&clearTimeout(e.logQueue.timerId),e.logQueue={state:"stopped"},!e.deliveryMetricsExportedToBigQueryEnabled){e.logEvents=[];return}e.logQueue={state:"scheduled",timerId:setTimeout(async()=>{if(e.logQueue={state:"flushing"},!e.logEvents.length)return Fe(e,Ut);await zi(e)},t)}}async function zi(e){let t=e.logEvents;e.logEvents=[];for(let n=0,r=t.length;n<r;n+=Tt){let i=t.slice(n,n+Tt);if(!i.length)break;let o=Yi(i),s=0,c={};do{try{if(c=await fetch(Vi.concat("&key=",Wi),{method:"POST",body:JSON.stringify(o)}),c.ok||!c.ok&&!Pt(c))break;if(!c.ok&&Pt(c))throw new Error("a retriable Non-200 code is returned in fetch to Firelog endpoint. Retry")}catch{if(s===Dt)break}let u;try{u=Number((await c.json()).nextRequestWaitMillis)}catch{u=ei}await new Promise(a=>setTimeout(a,u)),s++}while(s<Dt)}Fe(e,e.logEvents.length?Wt:Ut)}function Pt(e){let t=e.status;return t===429||t===500||t===503||t===504}async function qi(e,t){let n=Gi(t,await e.firebaseDependencies.installations.getId());Ji(e,n,t.productId),Ki(e)}function Gi(e,t){let n={};return e.from&&(n.project_number=e.from),e.fcmMessageId&&(n.message_id=e.fcmMessageId),n.instance_id=t,e.notification?n.message_type=ee.DISPLAY_NOTIFICATION.toString():n.message_type=ee.DATA_MESSAGE.toString(),n.sdk_platform=ni.toString(),n.package_name=self.origin.replace(/(^\w+:|^)\/\//,""),e.collapse_key&&(n.collapse_key=e.collapse_key),n.event=ri.toString(),e.fcmOptions?.analytics_label&&(n.analytics_label=e.fcmOptions?.analytics_label),n}function Ji(e,t,n){let r={};r.event_time_ms=Math.floor(Date.now()).toString(),r.source_extension_json_proto3=JSON.stringify({messaging_client_event:t}),n&&(r.compliance_data=Qi(n)),e.logEvents.push(r)}function Qi(e){return{privacy_context:{prequest:{origin_associated_product_id:e}}}}function Yi(e){let t={};return t.log_source=ti.toString(),t.log_event=e,t}function Xi(e,t){let n=[];for(let r=0;r<e.length;r++)n.push(e.charAt(r)),r<t.length&&n.push(t.charAt(r));return n.join("")}async function Zi(e,t){t.swRegistration||(t.swRegistration=self.registration);let{newSubscription:n}=e;if(!n){await Mt(t);return}if(await Le(t.firebaseDependencies).catch(()=>{})){let o=await Li(t).catch(()=>{});if(o){let s=await Ue();Kt(s)&&so(s,o)}return}let i=await Me(t.firebaseDependencies);await Mt(t),t.vapidKey=i?.subscriptionOptions?.vapidKey??Ne,await Ai(t)}async function eo(e,t){let n=ro(e);if(!n)return;t.deliveryMetricsExportedToBigQueryEnabled&&await qi(t,n);let r=await Ue();if(Kt(r))return oo(r,n);if(n.notification&&await ao(no(n)),!!t&&t.onBackgroundMessageHandler){let i=Pi(n);typeof t.onBackgroundMessageHandler=="function"?await t.onBackgroundMessageHandler(i):t.onBackgroundMessageHandler.next(i)}}async function to(e){let t=e.notification?.data?.[Ft];if(t){if(e.action)return}else return;e.stopImmediatePropagation(),e.notification.close();let n=co(t);if(!n)return;let r=new URL(n,self.location.href),i=new URL(self.location.origin);if(r.host!==i.host)return;let o=await io(r);if(o?o=await o.focus():(o=await self.clients.openWindow(n),await Hi(3e3)),!!o)return t.messageType=P.NOTIFICATION_CLICKED,t.isFirebaseMessaging=!0,o.postMessage(t)}function no(e){let t={...e.notification};return t.data={[Ft]:e},t}function ro({data:e}){if(!e)return null;try{return e.json()}catch{return null}}async function io(e){let t=await Ue();for(let n of t){let r=new URL(n.url,self.location.href);if(e.host===r.host)return n}return null}function Kt(e){return e.some(t=>t.visibilityState==="visible"&&!t.url.startsWith("chrome-extension://"))}function oo(e,t){t.isFirebaseMessaging=!0,t.messageType=P.PUSH_RECEIVED;for(let n of e)n.postMessage(t)}function so(e,t){let n={isFirebaseMessaging:!0,messageType:P.FID_REGISTERED,fid:t};for(let r of e)r.postMessage(n)}function Ue(){return self.clients.matchAll({type:"window",includeUncontrolled:!0})}function ao(e){let{actions:t}=e,{maxActions:n}=Notification;return t&&n&&t.length>n&&console.warn(`This browser only supports ${n} actions. The remaining actions will not be displayed.`),self.registration.showNotification(e.title??"",e)}function co(e){let t=e.fcmOptions?.link??e.notification?.click_action;return t||(ji(e.data)?self.location.origin:null)}function uo(e){if(!e||!e.options)throw Oe("App Configuration Object");if(!e.name)throw Oe("App Name");let t=["projectId","apiKey","appId","messagingSenderId"],{options:n}=e;for(let r of t)if(!n[r])throw Oe(r);return{appName:e.name,projectId:n.projectId,apiKey:n.apiKey,appId:n.appId,senderId:n.messagingSenderId}}function Oe(e){return d.create("missing-app-config-values",{valueName:e})}var Re=class{constructor(t,n,r){this.deliveryMetricsExportedToBigQueryEnabled=!1,this.onBackgroundMessageHandler=null,this.onMessageHandler=null,this.onRegisteredHandler=null,this.onUnregisteredHandler=null,this._registerNotifyChain=Promise.resolve(),this._fidChangeUnsubscribe=null,this.logEvents=[],this.logQueue={state:"stopped"};let i=uo(t);this.firebaseDependencies={app:t,appConfig:i,installations:n,analyticsProvider:r}}_delete(){return this._fidChangeUnsubscribe&&(this._fidChangeUnsubscribe(),this._fidChangeUnsubscribe=null),this.logQueue.state==="scheduled"&&clearTimeout(this.logQueue.timerId),this.logQueue={state:"stopped"},Promise.resolve()}};var fo=e=>{let t=new Re(e.getProvider("app").getImmediate(),e.getProvider("installations-internal").getImmediate(),e.getProvider("analytics-internal"));return self.addEventListener("push",n=>{n.waitUntil(eo(n,t))}),self.addEventListener("pushsubscriptionchange",n=>{n.waitUntil(Zi(n,t))}),self.addEventListener("notificationclick",n=>{n.waitUntil(to(n))}),t};function lo(){v(new h("messaging-sw",fo,"PUBLIC"))}async function ho(){return W()&&await K()&&"PushManager"in self&&"Notification"in self&&ServiceWorkerRegistration.prototype.hasOwnProperty("showNotification")&&PushSubscription.prototype.hasOwnProperty("getKey")}function po(e,t){if(self.document!==void 0)throw d.create("only-available-in-sw");return e.onBackgroundMessageHandler=t,()=>{e.onBackgroundMessageHandler=null}}function zt(e=Ee()){return ho().then(t=>{if(!t)throw d.create("unsupported-browser")},t=>{throw d.create("indexed-db-unsupported")}),B(oe(e),"messaging-sw").getImmediate()}function qt(e,t){return e=oe(e),po(e,t)}lo();self.addEventListener("push",e=>{let t;try{t=e.data?.json()}catch{return}t?.data?.eventId&&t?.data?.shop&&(e.stopImmediatePropagation(),e.waitUntil(H(t.data,self.registration).catch(()=>{})))});self.addEventListener("message",e=>{e.data?.type==="DEYONI_PURCHASE_PUSH"&&e.waitUntil(H(e.data.data,self.registration).catch(()=>{}))});self.addEventListener("notificationclick",e=>{let t=e.notification.data;if(!t?.shop||!t?.url)return;let n=new URL(t.url,self.registration.scope);n.origin!==self.location.origin||n.pathname!==new URL("customer.html",self.registration.scope).pathname||n.searchParams.get("shop")!==t.shop||(e.stopImmediatePropagation(),e.notification.close(),e.waitUntil((async()=>{let r=await self.clients.matchAll({type:"window",includeUncontrolled:!0});for(let i of r){let o=new URL(i.url);if(o.origin===n.origin&&o.pathname===n.pathname&&o.searchParams.get("shop")===t.shop){await i.navigate(n.href),await i.focus();return}}await self.clients.openWindow(n.href)})()))});if(l.projectId){let e=zt(_e(l));qt(e,t=>H(t.data,self.registration).catch(()=>{}))}})();
/*! Bundled license information:

@firebase/util/dist/index.esm.js:
@firebase/util/dist/index.esm.js:
@firebase/util/dist/index.esm.js:
@firebase/util/dist/index.esm.js:
@firebase/util/dist/index.esm.js:
@firebase/util/dist/index.esm.js:
@firebase/util/dist/index.esm.js:
@firebase/util/dist/index.esm.js:
@firebase/util/dist/index.esm.js:
@firebase/util/dist/index.esm.js:
@firebase/util/dist/index.esm.js:
@firebase/logger/dist/esm/index.esm.js:
@firebase/messaging/dist/esm/index.sw.esm.js:
@firebase/messaging/dist/esm/index.sw.esm.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/util/dist/index.esm.js:
@firebase/util/dist/index.esm.js:
  (**
   * @license
   * Copyright 2022 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/util/dist/index.esm.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2021 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/util/dist/index.esm.js:
@firebase/component/dist/esm/index.esm.js:
@firebase/app/dist/esm/index.esm.js:
@firebase/app/dist/esm/index.esm.js:
@firebase/app/dist/esm/index.esm.js:
@firebase/app/dist/esm/index.esm.js:
@firebase/installations/dist/esm/index.esm.js:
@firebase/installations/dist/esm/index.esm.js:
@firebase/installations/dist/esm/index.esm.js:
@firebase/installations/dist/esm/index.esm.js:
  (**
   * @license
   * Copyright 2019 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/util/dist/index.esm.js:
firebase/app/dist/esm/index.esm.js:
@firebase/installations/dist/esm/index.esm.js:
@firebase/messaging/dist/esm/index.sw.esm.js:
  (**
   * @license
   * Copyright 2020 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/util/dist/index.esm.js:
  (**
   * @license
   * Copyright 2021 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2025 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/util/dist/index.esm.js:
  (**
   * @license
   * Copyright 2025 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/app/dist/esm/index.esm.js:
  (**
   * @license
   * Copyright 2019 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2023 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/app/dist/esm/index.esm.js:
  (**
   * @license
   * Copyright 2021 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2019 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2026 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/installations/dist/esm/index.esm.js:
  (**
   * @license
   * Copyright 2019 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2020 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/messaging/dist/esm/index.sw.esm.js:
  (**
   * @license
   * Copyright 2019 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2018 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License"); you may not use this file except
   * in compliance with the License. You may obtain a copy of the License at
   *
   * http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software distributed under the License
   * is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express
   * or implied. See the License for the specific language governing permissions and limitations under
   * the License.
   *)
  (**
   * @license
   * Copyright 2017 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2020 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2026 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/messaging/dist/esm/index.sw.esm.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2019 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2020 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/messaging/dist/esm/index.sw.esm.js:
  (**
   * @license
   * Copyright 2026 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
*/
