(()=>{var l={projectId:"deyoni-pos-2026",appId:"1:817275229876:web:65b2a6e5952eb175ade9e1",storageBucket:"deyoni-pos-2026.firebasestorage.app",apiKey:"AIzaSyCNE4QgivVdGK-BrWOmWAGOsqVvrBrpZtk",authDomain:"deyoni-pos-2026.firebaseapp.com",messagingSenderId:"817275229876",projectNumber:"817275229876",version:"2"};var Xt="deyoni-customer-shell-v1",Zt=["./","index.html","customer-icon-192.png","customer-icon-512.png","customer-icon.svg","assets/banner-salawat.webp","assets/banner-dhikr.webp","assets/banner-developer.webp","payment-pdf.js","app-dialog.js","app-update.js","customer.html","customer.css","customer.bundle.js","app-icon-192.png","app-icon-512.png","app-icon.svg"];self.addEventListener("install",e=>{self.skipWaiting()});self.addEventListener("activate",e=>{e.waitUntil(self.clients.claim())});self.addEventListener("fetch",e=>{let t=new URL(e.request.url);e.request.method!=="GET"||t.origin!==self.location.origin||!Zt.some(n=>t.pathname===new URL(n,self.location.href).pathname)||e.respondWith(fetch(e.request).then(n=>{if(n.ok){let r=n.clone();caches.open(Xt).then(i=>i.put(e.request,r))}return n}).catch(async()=>await caches.match(e.request)||new Response("\u0645\u0627\u0643\u0648 \u0627\u062A\u0635\u0627\u0644 \u0628\u0627\u0644\u0625\u0646\u062A\u0631\u0646\u062A. \u0627\u062A\u0635\u0644 \u0648\u0628\u0639\u062F\u064A\u0646 \u0627\u0641\u062A\u062D \u062F\u064A\u0648\u0646\u064A \u0645\u0646 \u062C\u062F\u064A\u062F.",{status:503,headers:{"Content-Type":"text/plain; charset=utf-8"}})))});var en="deyoni-push:https://rapid-marten-592.convex.cloud",tn;function V(){return tn??=new Promise((e,t)=>{let n=indexedDB.open(en,1);n.onupgradeneeded=()=>{n.result.createObjectStore("bindings",{keyPath:"shop"}),n.result.createObjectStore("shown",{keyPath:"key"}).createIndex("by_expiry","expiresAt")},n.onsuccess=()=>e(n.result),n.onerror=()=>t(Error("PUSH_STORAGE"))})}async function re(e){let t=await V();return new Promise((n,r)=>{let i=t.transaction("bindings").objectStore("bindings").get(e);i.onsuccess=()=>n(i.result),i.onerror=()=>r(Error("PUSH_STORAGE"))})}async function w(e,t){try{let n=await V();return await new Promise((r,i)=>{let o=n.transaction("shown",t?"readwrite":"readonly"),s=o.objectStore("shown"),c="diagnostic:"+e,u=null,a=t?s.put({key:c,stage:t,at:Date.now(),expiresAt:Date.now()+864e5}):s.get(c);a.onsuccess=()=>{t||(u=a.result)},o.oncomplete=()=>r(u),o.onerror=()=>i(Error("PUSH_STORAGE"))})}catch{return null}}async function He(e){let t=await V();await new Promise((n,r)=>{let i=t.transaction("shown","readwrite");i.objectStore("shown").delete(e),i.oncomplete=()=>n(),i.onerror=()=>r(Error("PUSH_STORAGE"))})}async function Ve(e){let t=await V();return new Promise((n,r)=>{let i=Date.now(),o=t.transaction("shown","readwrite"),s=o.objectStore("shown"),c=!1,u=s.get(e);u.onsuccess=()=>{(!u.result||u.result.expiresAt<=i)&&(c=!0,s.put({key:e,expiresAt:i+30*864e5}))};let a=s.index("by_expiry").openCursor(IDBKeyRange.upperBound(i)),T=0;a.onsuccess=()=>{let m=a.result;m&&T++<100&&(m.delete(),m.continue())},o.oncomplete=()=>n(c),o.onerror=()=>r(Error("PUSH_STORAGE"))})}async function W(e,t){if(!e||typeof e.shop!="string"||typeof e.eventId!="string"||typeof e.deviceId!="string")return;await w(e.shop,"RECEIVED");let n=await re(e.shop);if(!n||n.deviceId!==e.deviceId){await w(e.shop,"BINDING_MISSING");return}let r;try{r=await fetch("https://rapid-marten-592.convex.cloud".replace(".convex.cloud",".convex.site")+"/push/resolve",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({shop:e.shop,token:n.token,deviceId:n.deviceId,eventId:e.eventId}),signal:AbortSignal.timeout(15e3)})}catch{await w(e.shop,"NETWORK_FAILED");return}if(!r.ok){await w(e.shop,"ACCOUNT_REJECTED");return}let i=await r.json();if(!i||typeof i.title!="string"||typeof i.body!="string"||typeof i.transactionId!="string"){await w(e.shop,"EVENT_REJECTED");return}if((await re(e.shop))?.token!==n.token)return;let o=e.shop+":"+e.eventId+":"+e.deviceId;if(!await Ve(o)){await w(e.shop,"ALREADY_SHOWN");return}let s=new URL("customer.html",t.scope);s.searchParams.set("shop",e.shop),s.searchParams.set("purchase",i.transactionId);try{await t.showNotification(i.title,{body:i.body,tag:"deyoni-purchase-"+e.eventId,icon:new URL("customer-icon-192.png?v=1.14.3",t.scope).href,badge:new URL("customer-icon-192.png?v=1.14.3",t.scope).href,data:{shop:e.shop,url:s.href}}),await w(e.shop,"SHOWN")}catch{await He(o),await w(e.shop,"DISPLAY_FAILED")}}var We=()=>{};var ze=function(e){let t=[],n=0;for(let r=0;r<e.length;r++){let i=e.charCodeAt(r);i<128?t[n++]=i:i<2048?(t[n++]=i>>6|192,t[n++]=i&63|128):(i&64512)===55296&&r+1<e.length&&(e.charCodeAt(r+1)&64512)===56320?(i=65536+((i&1023)<<10)+(e.charCodeAt(++r)&1023),t[n++]=i>>18|240,t[n++]=i>>12&63|128,t[n++]=i>>6&63|128,t[n++]=i&63|128):(t[n++]=i>>12|224,t[n++]=i>>6&63|128,t[n++]=i&63|128)}return t},nn=function(e){let t=[],n=0,r=0;for(;n<e.length;){let i=e[n++];if(i<128)t[r++]=String.fromCharCode(i);else if(i>191&&i<224){let o=e[n++];t[r++]=String.fromCharCode((i&31)<<6|o&63)}else if(i>239&&i<365){let o=e[n++],s=e[n++],c=e[n++],u=((i&7)<<18|(o&63)<<12|(s&63)<<6|c&63)-65536;t[r++]=String.fromCharCode(55296+(u>>10)),t[r++]=String.fromCharCode(56320+(u&1023))}else{let o=e[n++],s=e[n++];t[r++]=String.fromCharCode((i&15)<<12|(o&63)<<6|s&63)}}return t.join("")},qe={byteToCharMap_:null,charToByteMap_:null,byteToCharMapWebSafe_:null,charToByteMapWebSafe_:null,ENCODED_VALS_BASE:"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",get ENCODED_VALS(){return this.ENCODED_VALS_BASE+"+/="},get ENCODED_VALS_WEBSAFE(){return this.ENCODED_VALS_BASE+"-_."},HAS_NATIVE_SUPPORT:typeof atob=="function",encodeByteArray(e,t){if(!Array.isArray(e))throw Error("encodeByteArray takes an array as a parameter");this.init_();let n=t?this.byteToCharMapWebSafe_:this.byteToCharMap_,r=[];for(let i=0;i<e.length;i+=3){let o=e[i],s=i+1<e.length,c=s?e[i+1]:0,u=i+2<e.length,a=u?e[i+2]:0,T=o>>2,m=(o&3)<<4|c>>4,$=(c&15)<<2|a>>6,H=a&63;u||(H=64,s||($=64)),r.push(n[T],n[m],n[$],n[H])}return r.join("")},encodeString(e,t){return this.HAS_NATIVE_SUPPORT&&!t?btoa(e):this.encodeByteArray(ze(e),t)},decodeString(e,t){return this.HAS_NATIVE_SUPPORT&&!t?atob(e):nn(this.decodeStringToByteArray(e,t))},decodeStringToByteArray(e,t){this.init_();let n=t?this.charToByteMapWebSafe_:this.charToByteMap_,r=[];for(let i=0;i<e.length;){let o=n[e.charAt(i++)],c=i<e.length?n[e.charAt(i)]:0;++i;let a=i<e.length?n[e.charAt(i)]:64;++i;let m=i<e.length?n[e.charAt(i)]:64;if(++i,o==null||c==null||a==null||m==null)throw new ie;let $=o<<2|c>>4;if(r.push($),a!==64){let H=c<<4&240|a>>2;if(r.push(H),m!==64){let Qt=a<<6&192|m;r.push(Qt)}}}return r},init_(){if(!this.byteToCharMap_){this.byteToCharMap_={},this.charToByteMap_={},this.byteToCharMapWebSafe_={},this.charToByteMapWebSafe_={};for(let e=0;e<this.ENCODED_VALS.length;e++)this.byteToCharMap_[e]=this.ENCODED_VALS.charAt(e),this.charToByteMap_[this.byteToCharMap_[e]]=e,this.byteToCharMapWebSafe_[e]=this.ENCODED_VALS_WEBSAFE.charAt(e),this.charToByteMapWebSafe_[this.byteToCharMapWebSafe_[e]]=e,e>=this.ENCODED_VALS_BASE.length&&(this.charToByteMap_[this.ENCODED_VALS_WEBSAFE.charAt(e)]=e,this.charToByteMapWebSafe_[this.ENCODED_VALS.charAt(e)]=e)}}},ie=class extends Error{constructor(){super(...arguments),this.name="DecodeBase64StringError"}},rn=function(e){let t=ze(e);return qe.encodeByteArray(t,!0)},oe=function(e){return rn(e).replace(/\./g,"")},Ge=function(e){try{return qe.decodeString(e,!0)}catch(t){console.error("base64Decode failed: ",t)}return null};function on(){if(typeof self<"u")return self;if(typeof window<"u")return window;if(typeof global<"u")return global;throw new Error("Unable to locate global object.")}var sn=()=>on().__FIREBASE_DEFAULTS__,an=()=>{if(typeof process>"u"||typeof process.env>"u")return;let e=process.env.__FIREBASE_DEFAULTS__;if(e)return JSON.parse(e)},cn=()=>{if(typeof document>"u")return;let e;try{e=document.cookie.match(/__FIREBASE_DEFAULTS__=([^;]+)/)}catch{return}let t=e&&Ge(e[1]);return t&&JSON.parse(t)},un=()=>{try{return We()||sn()||an()||cn()}catch(e){console.info(`Unable to get __FIREBASE_DEFAULTS__ due to: ${e}`);return}};var se=()=>un()?.config;var K=class{constructor(){this.reject=()=>{},this.resolve=()=>{},this.promise=new Promise((t,n)=>{this.resolve=t,this.reject=n})}wrapCallback(t){return(n,r)=>{n?this.reject(n):this.resolve(r),typeof t=="function"&&(this.promise.catch(()=>{}),t.length===1?t(n):t(n,r))}}};function z(){try{return typeof indexedDB=="object"}catch{return!1}}function q(){return new Promise((e,t)=>{try{let n=!0,r="validate-browser-context-for-indexeddb-analytics-module",i=self.indexedDB.open(r);i.onsuccess=()=>{i.result.close(),n||self.indexedDB.deleteDatabase(r),e(!0)},i.onupgradeneeded=()=>{n=!1},i.onerror=()=>{t(i.error?.message||"")}}catch(n){t(n)}})}var fn="FirebaseError",y=class e extends Error{constructor(t,n,r){super(n),this.code=t,this.customData=r,this.name=fn,Object.setPrototypeOf(this,e.prototype),Error.captureStackTrace&&Error.captureStackTrace(this,_.prototype.create)}},_=class{constructor(t,n,r){this.service=t,this.serviceName=n,this.errors=r}create(t,...n){let r=n[0]||{},i=`${this.service}/${t}`,o=this.errors[t],s=o?dn(o,r):"Error",c=`${this.serviceName}: ${s} (${i}).`;return new y(i,c,r)}};function dn(e,t){try{let n=0,r="";for(;n<e.length;){let i=e.indexOf("{$",n);if(i===-1){r+=e.substring(n);break}let o=e.indexOf("}",i+2);if(o===-1){r+=e.substring(n);break}let s=e.substring(i+2,o),c=t[s];r+=e.substring(n,i)+(c!=null?String(c):`<${s}?>`),n=o+1}return r}catch{return e}}function G(e,t){if(e===t)return!0;let n=Object.keys(e),r=Object.keys(t);for(let i of n){if(!r.includes(i))return!1;let o=e[i],s=t[i];if(Ke(o)&&Ke(s)){if(!G(o,s))return!1}else if(o!==s)return!1}for(let i of r)if(!n.includes(i))return!1;return!0}function Ke(e){return e!==null&&typeof e=="object"}var Do=14400*1e3;function ae(e){return e&&e._delegate?e._delegate:e}var h=class{constructor(t,n,r){this.name=t,this.instanceFactory=n,this.type=r,this.multipleInstances=!1,this.serviceProps={},this.instantiationMode="LAZY",this.onInstanceCreated=null}setInstantiationMode(t){return this.instantiationMode=t,this}setMultipleInstances(t){return this.multipleInstances=t,this}setServiceProps(t){return this.serviceProps=t,this}setInstanceCreatedCallback(t){return this.onInstanceCreated=t,this}};var D="[DEFAULT]";var ce=class{constructor(t,n){this.name=t,this.container=n,this.component=null,this.instances=new Map,this.instancesDeferred=new Map,this.instancesOptions=new Map,this.onInitCallbacks=new Map}get(t){let n=this.normalizeInstanceIdentifier(t);if(!this.instancesDeferred.has(n)){let r=new K;if(this.instancesDeferred.set(n,r),this.isInitialized(n)||this.shouldAutoInitialize())try{let i=this.getOrInitializeService({instanceIdentifier:n});i&&r.resolve(i)}catch{}}return this.instancesDeferred.get(n).promise}getImmediate(t){let n=this.normalizeInstanceIdentifier(t?.identifier),r=t?.optional??!1;if(this.isInitialized(n)||this.shouldAutoInitialize())try{return this.getOrInitializeService({instanceIdentifier:n})}catch(i){if(r)return null;throw i}else{if(r)return null;throw Error(`Service ${this.name} is not available`)}}getComponent(){return this.component}setComponent(t){if(t.name!==this.name)throw Error(`Mismatching Component ${t.name} for Provider ${this.name}.`);if(this.component)throw Error(`Component for ${this.name} has already been provided`);if(this.component=t,!!this.shouldAutoInitialize()){if(hn(t))try{this.getOrInitializeService({instanceIdentifier:D})}catch{}for(let[n,r]of this.instancesDeferred.entries()){let i=this.normalizeInstanceIdentifier(n);try{let o=this.getOrInitializeService({instanceIdentifier:i});r.resolve(o)}catch{}}}}clearInstance(t=D){this.instancesDeferred.delete(t),this.instancesOptions.delete(t),this.instances.delete(t)}async delete(){let t=Array.from(this.instances.values());await Promise.all([...t.filter(n=>"INTERNAL"in n).map(n=>n.INTERNAL.delete()),...t.filter(n=>"_delete"in n).map(n=>n._delete())])}isComponentSet(){return this.component!=null}isInitialized(t=D){return this.instances.has(t)}getOptions(t=D){return this.instancesOptions.get(t)||{}}initialize(t={}){let{options:n={}}=t,r=this.normalizeInstanceIdentifier(t.instanceIdentifier);if(this.isInitialized(r))throw Error(`${this.name}(${r}) has already been initialized`);if(!this.isComponentSet())throw Error(`Component ${this.name} has not been registered yet`);let i=this.getOrInitializeService({instanceIdentifier:r,options:n});for(let[o,s]of this.instancesDeferred.entries()){let c=this.normalizeInstanceIdentifier(o);r===c&&s.resolve(i)}return i}onInit(t,n){let r=this.normalizeInstanceIdentifier(n),i=this.onInitCallbacks.get(r)??new Set;i.add(t),this.onInitCallbacks.set(r,i);let o=this.instances.get(r);return o&&t(o,r),()=>{i.delete(t)}}invokeOnInitCallbacks(t,n){let r=this.onInitCallbacks.get(n);if(r)for(let i of r)try{i(t,n)}catch{}}getOrInitializeService({instanceIdentifier:t,options:n={}}){let r=this.instances.get(t);if(!r&&this.component&&(r=this.component.instanceFactory(this.container,{instanceIdentifier:ln(t),options:n}),this.instances.set(t,r),this.instancesOptions.set(t,n),this.invokeOnInitCallbacks(r,t),this.component.onInstanceCreated))try{this.component.onInstanceCreated(this.container,t,r)}catch{}return r||null}normalizeInstanceIdentifier(t=D){return this.component?this.component.multipleInstances?t:D:t}shouldAutoInitialize(){return!!this.component&&this.component.instantiationMode!=="EXPLICIT"}};function ln(e){return e===D?void 0:e}function hn(e){return e.instantiationMode==="EAGER"}var J=class{constructor(t){this.name=t,this.providers=new Map}addComponent(t){let n=this.getProvider(t.name);if(n.isComponentSet())throw new Error(`Component ${t.name} has already been registered with ${this.name}`);n.setComponent(t)}addOrOverwriteComponent(t){this.getProvider(t.name).isComponentSet()&&this.providers.delete(t.name),this.addComponent(t)}getProvider(t){if(this.providers.has(t))return this.providers.get(t);let n=new ce(t,this);return this.providers.set(t,n),n}getProviders(){return Array.from(this.providers.values())}};var pn=[],f;(function(e){e[e.DEBUG=0]="DEBUG",e[e.VERBOSE=1]="VERBOSE",e[e.INFO=2]="INFO",e[e.WARN=3]="WARN",e[e.ERROR=4]="ERROR",e[e.SILENT=5]="SILENT"})(f||(f={}));var gn={debug:f.DEBUG,verbose:f.VERBOSE,info:f.INFO,warn:f.WARN,error:f.ERROR,silent:f.SILENT},bn=f.INFO,mn={[f.DEBUG]:"log",[f.VERBOSE]:"log",[f.INFO]:"info",[f.WARN]:"warn",[f.ERROR]:"error"},wn=(e,t,...n)=>{if(t<e.logLevel)return;let r=new Date().toISOString(),i=mn[t];if(i)console[i](`[${r}]  ${e.name}:`,...n);else throw new Error(`Attempted to log a message with an invalid logType (value: ${t})`)},Q=class{constructor(t){this.name=t,this._logLevel=bn,this._logHandler=wn,this._userLogHandler=null,pn.push(this)}get logLevel(){return this._logLevel}set logLevel(t){if(!(t in f))throw new TypeError(`Invalid value "${t}" assigned to \`logLevel\``);this._logLevel=t}setLogLevel(t){this._logLevel=typeof t=="string"?gn[t]:t}get logHandler(){return this._logHandler}set logHandler(t){if(typeof t!="function")throw new TypeError("Value assigned to `logHandler` must be a function");this._logHandler=t}get userLogHandler(){return this._userLogHandler}set userLogHandler(t){this._userLogHandler=t}debug(...t){this._userLogHandler&&this._userLogHandler(this,f.DEBUG,...t),this._logHandler(this,f.DEBUG,...t)}log(...t){this._userLogHandler&&this._userLogHandler(this,f.VERBOSE,...t),this._logHandler(this,f.VERBOSE,...t)}info(...t){this._userLogHandler&&this._userLogHandler(this,f.INFO,...t),this._logHandler(this,f.INFO,...t)}warn(...t){this._userLogHandler&&this._userLogHandler(this,f.WARN,...t),this._logHandler(this,f.WARN,...t)}error(...t){this._userLogHandler&&this._userLogHandler(this,f.ERROR,...t),this._logHandler(this,f.ERROR,...t)}};var yn=(e,t)=>t.some(n=>e instanceof n),Je,Qe;function _n(){return Je||(Je=[IDBDatabase,IDBObjectStore,IDBIndex,IDBCursor,IDBTransaction])}function En(){return Qe||(Qe=[IDBCursor.prototype.advance,IDBCursor.prototype.continue,IDBCursor.prototype.continuePrimaryKey])}var Ye=new WeakMap,fe=new WeakMap,Xe=new WeakMap,ue=new WeakMap,le=new WeakMap;function Sn(e){let t=new Promise((n,r)=>{let i=()=>{e.removeEventListener("success",o),e.removeEventListener("error",s)},o=()=>{n(p(e.result)),i()},s=()=>{r(e.error),i()};e.addEventListener("success",o),e.addEventListener("error",s)});return t.then(n=>{n instanceof IDBCursor&&Ye.set(n,e)}).catch(()=>{}),le.set(t,e),t}function In(e){if(fe.has(e))return;let t=new Promise((n,r)=>{let i=()=>{e.removeEventListener("complete",o),e.removeEventListener("error",s),e.removeEventListener("abort",s)},o=()=>{n(),i()},s=()=>{r(e.error||new DOMException("AbortError","AbortError")),i()};e.addEventListener("complete",o),e.addEventListener("error",s),e.addEventListener("abort",s)});fe.set(e,t)}var de={get(e,t,n){if(e instanceof IDBTransaction){if(t==="done")return fe.get(e);if(t==="objectStoreNames")return e.objectStoreNames||Xe.get(e);if(t==="store")return n.objectStoreNames[1]?void 0:n.objectStore(n.objectStoreNames[0])}return p(e[t])},set(e,t,n){return e[t]=n,!0},has(e,t){return e instanceof IDBTransaction&&(t==="done"||t==="store")?!0:t in e}};function Ze(e){de=e(de)}function vn(e){return e===IDBDatabase.prototype.transaction&&!("objectStoreNames"in IDBTransaction.prototype)?function(t,...n){let r=e.call(Y(this),t,...n);return Xe.set(r,t.sort?t.sort():[t]),p(r)}:En().includes(e)?function(...t){return e.apply(Y(this),t),p(Ye.get(this))}:function(...t){return p(e.apply(Y(this),t))}}function An(e){return typeof e=="function"?vn(e):(e instanceof IDBTransaction&&In(e),yn(e,_n())?new Proxy(e,de):e)}function p(e){if(e instanceof IDBRequest)return Sn(e);if(ue.has(e))return ue.get(e);let t=An(e);return t!==e&&(ue.set(e,t),le.set(t,e)),t}var Y=e=>le.get(e);function C(e,t,{blocked:n,upgrade:r,blocking:i,terminated:o}={}){let s=indexedDB.open(e,t),c=p(s);return r&&s.addEventListener("upgradeneeded",u=>{r(p(s.result),u.oldVersion,u.newVersion,p(s.transaction),u)}),n&&s.addEventListener("blocked",u=>n(u.oldVersion,u.newVersion,u)),c.then(u=>{o&&u.addEventListener("close",()=>o()),i&&u.addEventListener("versionchange",a=>i(a.oldVersion,a.newVersion,a))}).catch(()=>{}),c}function M(e,{blocked:t}={}){let n=indexedDB.deleteDatabase(e);return t&&n.addEventListener("blocked",r=>t(r.oldVersion,r)),p(n).then(()=>{})}var Tn=["get","getKey","getAll","getAllKeys","count"],Dn=["put","add","delete","clear"],he=new Map;function et(e,t){if(!(e instanceof IDBDatabase&&!(t in e)&&typeof t=="string"))return;if(he.get(t))return he.get(t);let n=t.replace(/FromIndex$/,""),r=t!==n,i=Dn.includes(n);if(!(n in(r?IDBIndex:IDBObjectStore).prototype)||!(i||Tn.includes(n)))return;let o=async function(s,...c){let u=this.transaction(s,i?"readwrite":"readonly"),a=u.store;return r&&(a=a.index(c.shift())),(await Promise.all([a[n](...c),i&&u.done]))[0]};return he.set(t,o),o}Ze(e=>({...e,get:(t,n,r)=>et(t,n)||e.get(t,n,r),has:(t,n)=>!!et(t,n)||e.has(t,n)}));var ge=class{constructor(t){this.container=t}getPlatformInfoString(){return this.container.getProviders().map(n=>{if(Cn(n)){let r=n.getImmediate();return`${r.library}/${r.version}`}else return null}).filter(n=>n).join(" ")}};function Cn(e){return e.getComponent()?.type==="VERSION"}var be="@firebase/app",tt="0.16.7";var S=new Q("@firebase/app"),kn="@firebase/app-compat",On="@firebase/analytics-compat",Rn="@firebase/analytics",Nn="@firebase/app-check-compat",xn="@firebase/app-check",Mn="@firebase/auth",Bn="@firebase/auth-compat",Ln="@firebase/crashlytics",Pn="@firebase/database",Fn="@firebase/data-connect",Un="@firebase/database-compat",jn="@firebase/functions",$n="@firebase/functions-compat",Hn="@firebase/installations",Vn="@firebase/installations-compat",Wn="@firebase/messaging",Kn="@firebase/messaging-compat",zn="@firebase/performance",qn="@firebase/performance-compat",Gn="@firebase/remote-config",Jn="@firebase/remote-config-compat",Qn="@firebase/storage",Yn="@firebase/storage-compat",Xn="@firebase/firestore",Zn="@firebase/ai",er="@firebase/firestore-compat",tr="firebase";var me="[DEFAULT]",nr={[be]:"fire-core",[kn]:"fire-core-compat",[Rn]:"fire-analytics",[On]:"fire-analytics-compat",[xn]:"fire-app-check",[Nn]:"fire-app-check-compat",[Mn]:"fire-auth",[Bn]:"fire-auth-compat",[Ln]:"fire-cls",[Pn]:"fire-rtdb",[Fn]:"fire-data-connect",[Un]:"fire-rtdb-compat",[jn]:"fire-fn",[$n]:"fire-fn-compat",[Hn]:"fire-iid",[Vn]:"fire-iid-compat",[Wn]:"fire-fcm",[Kn]:"fire-fcm-compat",[zn]:"fire-perf",[qn]:"fire-perf-compat",[Gn]:"fire-rc",[Jn]:"fire-rc-compat",[Qn]:"fire-gcs",[Yn]:"fire-gcs-compat",[Xn]:"fire-fst",[er]:"fire-fst-compat",[Zn]:"fire-vertex","fire-js":"fire-js",[tr]:"fire-js-all"};var X=new Map,rr=new Map,we=new Map;function nt(e,t){try{e.container.addComponent(t)}catch(n){S.debug(`Component ${t.name} failed to register with FirebaseApp ${e.name}`,n)}}function A(e){let t=e.name;if(we.has(t))return S.debug(`There were multiple attempts to register component ${t}.`),!1;we.set(t,e);for(let n of X.values())nt(n,e);for(let n of rr.values())nt(n,e);return!0}function L(e,t){let n=e.container.getProvider("heartbeat").getImmediate({optional:!0});return n&&n.triggerHeartbeat(),e.container.getProvider(t)}var ir={"no-app":"No Firebase App '{$appName}' has been created - call initializeApp() first","bad-app-name":"Illegal App name: '{$appName}'","duplicate-app":"Firebase App named '{$appName}' already exists with different {$mismatchedParam}. Existing: '{$oldValue}'. New: '{$newValue}'.","app-deleted":"Firebase App named '{$appName}' already deleted","server-app-deleted":"Firebase Server App has been deleted","no-options":"Need to provide options, when not being deployed to hosting via source.","invalid-app-argument":"firebase.{$appName}() takes either no argument or a Firebase App instance.","invalid-log-argument":"First argument to `onLog` must be null or a function.","idb-open":"Error thrown when opening IndexedDB. Original error: {$originalErrorMessage}.","idb-get":"Error thrown when reading from IndexedDB. Original error: {$originalErrorMessage}.","idb-set":"Error thrown when writing to IndexedDB. Original error: {$originalErrorMessage}.","idb-delete":"Error thrown when deleting from IndexedDB. Original error: {$originalErrorMessage}.","finalization-registry-not-supported":"FirebaseServerApp deleteOnDeref field defined but the JS runtime does not support FinalizationRegistry.","invalid-server-app-environment":"FirebaseServerApp is not for use in browser environments."},E=new _("app","Firebase",ir);var ye=class{constructor(t,n,r){this._isDeleted=!1,this._options={...t},this._config={...n},this._name=n.name,this._automaticDataCollectionEnabled=n.automaticDataCollectionEnabled,this._container=r,this.container.addComponent(new h("app",()=>this,"PUBLIC"))}get automaticDataCollectionEnabled(){return this.checkDestroyed(),this._automaticDataCollectionEnabled}set automaticDataCollectionEnabled(t){this.checkDestroyed(),this._automaticDataCollectionEnabled=t}get name(){return this.checkDestroyed(),this._name}get options(){return this.checkDestroyed(),this._options}get config(){return this.checkDestroyed(),this._config}get container(){return this._container}get isDeleted(){return this._isDeleted}set isDeleted(t){this._isDeleted=t}checkDestroyed(){if(this.isDeleted)throw E.create("app-deleted",{appName:this._name})}};function Se(e,t={}){let n=e;typeof t!="object"&&(t={name:t});let r={name:me,automaticDataCollectionEnabled:!0,...t},i=r.name;if(typeof i!="string"||!i)throw E.create("bad-app-name",{appName:String(i)});if(n||(n=se()),!n)throw E.create("no-options");let o=X.get(i);if(o)if(G(n,o.options)){if(G(r,o.config))return o;throw E.create("duplicate-app",{appName:i,mismatchedParam:"config",oldValue:JSON.stringify(o.config),newValue:JSON.stringify(r)})}else throw E.create("duplicate-app",{appName:i,mismatchedParam:"options",oldValue:JSON.stringify(o.options),newValue:JSON.stringify(n)});let s=new J(i);for(let u of we.values())s.addComponent(u);let c=new ye(n,r,s);return X.set(i,c),c}function Ie(e=me){let t=X.get(e);if(!t&&e===me&&se())return Se();if(!t)throw E.create("no-app",{appName:e});return t}function v(e,t,n){let r=nr[e]??e;n&&(r+=`-${n}`);let i=r.match(/\s|\//),o=t.match(/\s|\//);if(i||o){let s=[`Unable to register library "${r}" with version "${t}":`];i&&s.push(`library name "${r}" contains illegal characters (whitespace or "/")`),i&&o&&s.push("and"),o&&s.push(`version name "${t}" contains illegal characters (whitespace or "/")`),S.warn(s.join(" "));return}A(new h(`${r}-version`,()=>({library:r,version:t}),"VERSION"))}var or="firebase-heartbeat-database",sr=1,B="firebase-heartbeat-store",pe=null;function st(){return pe||(pe=C(or,sr,{upgrade:(e,t)=>{switch(t){case 0:try{e.createObjectStore(B)}catch(n){console.warn(n)}}}}).catch(e=>{throw E.create("idb-open",{originalErrorMessage:e.message})})),pe}async function ar(e){try{let n=(await st()).transaction(B),r=await n.objectStore(B).get(at(e));return await n.done,r}catch(t){if(t instanceof y)S.warn(t.message);else{let n=E.create("idb-get",{originalErrorMessage:t?.message});S.warn(n.message)}}}async function rt(e,t){try{let r=(await st()).transaction(B,"readwrite");await r.objectStore(B).put(t,at(e)),await r.done}catch(n){if(n instanceof y)S.warn(n.message);else{let r=E.create("idb-set",{originalErrorMessage:n?.message});S.warn(r.message)}}}function at(e){return`${e.name}!${e.options.appId}`}var cr=1024,ur=30,_e=class{constructor(t){this.container=t,this._heartbeatsCache=null;let n=this.container.getProvider("app").getImmediate();this._storage=new Ee(n),this._heartbeatsCachePromise=this._storage.read().then(r=>(this._heartbeatsCache=r,r))}async triggerHeartbeat(){try{let n=this.container.getProvider("platform-logger").getImmediate().getPlatformInfoString(),r=it();if(this._heartbeatsCache?.heartbeats==null&&(this._heartbeatsCache=await this._heartbeatsCachePromise,this._heartbeatsCache?.heartbeats==null)||this._heartbeatsCache.lastSentHeartbeatDate===r||this._heartbeatsCache.heartbeats.some(i=>i.date===r))return;if(this._heartbeatsCache.heartbeats.push({date:r,agent:n}),this._heartbeatsCache.heartbeats.length>ur){let i=dr(this._heartbeatsCache.heartbeats);this._heartbeatsCache.heartbeats.splice(i,1)}return this._storage.overwrite(this._heartbeatsCache)}catch(t){S.warn(t)}}async getHeartbeatsHeader(){try{if(this._heartbeatsCache===null&&await this._heartbeatsCachePromise,this._heartbeatsCache?.heartbeats==null||this._heartbeatsCache.heartbeats.length===0)return"";let t=it(),{heartbeatsToSend:n,unsentEntries:r}=fr(this._heartbeatsCache.heartbeats),i=oe(JSON.stringify({version:2,heartbeats:n}));return this._heartbeatsCache.lastSentHeartbeatDate=t,r.length>0?(this._heartbeatsCache.heartbeats=r,await this._storage.overwrite(this._heartbeatsCache)):(this._heartbeatsCache.heartbeats=[],this._storage.overwrite(this._heartbeatsCache)),i}catch(t){return S.warn(t),""}}};function it(){return new Date().toISOString().substring(0,10)}function fr(e,t=cr){let n=[],r=e.slice();for(let i of e){let o=n.find(s=>s.agent===i.agent);if(o){if(o.dates.push(i.date),ot(n)>t){o.dates.pop();break}}else if(n.push({agent:i.agent,dates:[i.date]}),ot(n)>t){n.pop();break}r=r.slice(1)}return{heartbeatsToSend:n,unsentEntries:r}}var Ee=class{constructor(t){this.app=t,this._canUseIndexedDBPromise=this.runIndexedDBEnvironmentCheck()}async runIndexedDBEnvironmentCheck(){return z()?q().then(()=>!0).catch(()=>!1):!1}async read(){if(await this._canUseIndexedDBPromise){let n=await ar(this.app);return n?.heartbeats?n:{heartbeats:[]}}else return{heartbeats:[]}}async overwrite(t){if(await this._canUseIndexedDBPromise){let r=await this.read();return rt(this.app,{lastSentHeartbeatDate:t.lastSentHeartbeatDate??r.lastSentHeartbeatDate,heartbeats:t.heartbeats})}else return}async add(t){if(await this._canUseIndexedDBPromise){let r=await this.read();return rt(this.app,{lastSentHeartbeatDate:t.lastSentHeartbeatDate??r.lastSentHeartbeatDate,heartbeats:[...r.heartbeats,...t.heartbeats]})}else return}};function ot(e){return oe(JSON.stringify({version:2,heartbeats:e})).length}function dr(e){if(e.length===0)return-1;let t=0,n=e[0].date;for(let r=1;r<e.length;r++)e[r].date<n&&(n=e[r].date,t=r);return t}function lr(e){A(new h("platform-logger",t=>new ge(t),"PRIVATE")),A(new h("heartbeat",t=>new _e(t),"PRIVATE")),v(be,tt,e),v(be,tt,"esm2020"),v("fire-js","")}lr("");var hr="firebase",pr="13.4.0";v(hr,pr,"app");var ft="@firebase/installations",De="0.6.24";var dt=1e4,lt=`w:${De}`,ht="FIS_v2",gr="https://firebaseinstallations.googleapis.com/v1",br=3600*1e3,mr="installations",wr="Installations";var yr={"missing-app-config-values":'Missing App configuration value: "{$valueName}"',"not-registered":"Firebase Installation is not registered.","installation-not-found":"Firebase Installation not found.","request-failed":'{$requestName} request failed with error "{$serverCode} {$serverStatus}: {$serverMessage}"',"app-offline":"Could not process request. Application offline.","delete-pending-registration":"Can't delete installation while there is a pending registration request."},O=new _(mr,wr,yr);function pt(e){return e instanceof y&&e.code.includes("request-failed")}function gt({projectId:e}){return`${gr}/projects/${e}/installations`}function bt(e){return{token:e.token,requestStatus:2,expiresIn:Er(e.expiresIn),creationTime:Date.now()}}async function mt(e,t){let r=(await t.json()).error;return O.create("request-failed",{requestName:e,serverCode:r.code,serverMessage:r.message,serverStatus:r.status})}function wt({apiKey:e}){return new Headers({"Content-Type":"application/json",Accept:"application/json","x-goog-api-key":e})}function _r(e,{refreshToken:t}){let n=wt(e);return n.append("Authorization",Sr(t)),n}async function yt(e){let t=await e();return t.status>=500&&t.status<600?e():t}function Er(e){return Number(e.replace("s","000"))}function Sr(e){return`${ht} ${e}`}async function Ir({appConfig:e,heartbeatServiceProvider:t},{fid:n}){let r=gt(e),i=wt(e),o=t.getImmediate({optional:!0});if(o){let a=await o.getHeartbeatsHeader();a&&i.append("x-firebase-client",a)}let s={fid:n,authVersion:ht,appId:e.appId,sdkVersion:lt},c={method:"POST",headers:i,body:JSON.stringify(s)},u=await yt(()=>fetch(r,c));if(u.ok){let a=await u.json();return{fid:a.fid||n,registrationStatus:2,refreshToken:a.refreshToken,authToken:bt(a.authToken)}}else throw await mt("Create Installation",u)}function _t(e){return new Promise(t=>{setTimeout(t,e)})}function vr(e){return btoa(String.fromCharCode(...e)).replace(/\+/g,"-").replace(/\//g,"_")}var Ar=/^[cdef][\w-]{21}$/,Te="";function Tr(){try{let e=new Uint8Array(17);(self.crypto||self.msCrypto).getRandomValues(e),e[0]=112+e[0]%16;let n=Dr(e);return Ar.test(n)?n:Te}catch{return Te}}function Dr(e){return vr(e).substr(0,22)}function ee(e){return`${e.appName}!${e.appId}`}var Et=new Map;function St(e,t){let n=ee(e);It(n,t),Cr(n,t)}function It(e,t){let n=Et.get(e);if(n)for(let r of n)r(t)}function Cr(e,t){let n=kr();n&&n.postMessage({key:e,fid:t}),Or()}var k=null;function kr(){return!k&&"BroadcastChannel"in self&&(k=new BroadcastChannel("[Firebase] FID Change"),k.onmessage=e=>{It(e.data.key,e.data.fid)}),k}function Or(){Et.size===0&&k&&(k.close(),k=null)}var Rr="firebase-installations-database",Nr=1,R="firebase-installations-store",ve=null;function Ce(){return ve||(ve=C(Rr,Nr,{upgrade:(e,t)=>{switch(t){case 0:e.createObjectStore(R)}}})),ve}async function Z(e,t){let n=ee(e),i=(await Ce()).transaction(R,"readwrite"),o=i.objectStore(R),s=await o.get(n);return await o.put(t,n),await i.done,(!s||s.fid!==t.fid)&&St(e,t.fid),t}async function vt(e){let t=ee(e),r=(await Ce()).transaction(R,"readwrite");await r.objectStore(R).delete(t),await r.done}async function te(e,t){let n=ee(e),i=(await Ce()).transaction(R,"readwrite"),o=i.objectStore(R),s=await o.get(n),c=t(s);return c===void 0?await o.delete(n):await o.put(c,n),await i.done,c&&(!s||s.fid!==c.fid)&&St(e,c.fid),c}async function ke(e){let t,n=await te(e.appConfig,r=>{let i=xr(r),o=Mr(e,i);return t=o.registrationPromise,o.installationEntry});return n.fid===Te?{installationEntry:await t}:{installationEntry:n,registrationPromise:t}}function xr(e){let t=e||{fid:Tr(),registrationStatus:0};return At(t)}function Mr(e,t){if(t.registrationStatus===0){if(!navigator.onLine){let i=Promise.reject(O.create("app-offline"));return{installationEntry:t,registrationPromise:i}}let n={fid:t.fid,registrationStatus:1,registrationTime:Date.now()},r=Br(e,n);return{installationEntry:n,registrationPromise:r}}else return t.registrationStatus===1?{installationEntry:t,registrationPromise:Lr(e)}:{installationEntry:t}}async function Br(e,t){try{let n=await Ir(e,t);return Z(e.appConfig,n)}catch(n){throw pt(n)&&n.customData.serverCode===409?await vt(e.appConfig):await Z(e.appConfig,{fid:t.fid,registrationStatus:0}),n}}async function Lr(e){let t=await ct(e.appConfig);for(;t.registrationStatus===1;)await _t(100),t=await ct(e.appConfig);if(t.registrationStatus===0){let{installationEntry:n,registrationPromise:r}=await ke(e);return r||n}return t}function ct(e){return te(e,t=>{if(!t)throw O.create("installation-not-found");return At(t)})}function At(e){return Pr(e)?{fid:e.fid,registrationStatus:0}:e}function Pr(e){return e.registrationStatus===1&&e.registrationTime+dt<Date.now()}async function Fr({appConfig:e,heartbeatServiceProvider:t},n){let r=Ur(e,n),i=_r(e,n),o=t.getImmediate({optional:!0});if(o){let a=await o.getHeartbeatsHeader();a&&i.append("x-firebase-client",a)}let s={installation:{sdkVersion:lt,appId:e.appId}},c={method:"POST",headers:i,body:JSON.stringify(s)},u=await yt(()=>fetch(r,c));if(u.ok){let a=await u.json();return bt(a)}else throw await mt("Generate Auth Token",u)}function Ur(e,{fid:t}){return`${gt(e)}/${t}/authTokens:generate`}async function Oe(e,t=!1){let n,r=await te(e.appConfig,o=>{if(!Tt(o))throw O.create("not-registered");let s=o.authToken;if(!t&&Hr(s))return o;if(s.requestStatus===1)return n=jr(e,t),o;{if(!navigator.onLine)throw O.create("app-offline");let c=Wr(o);return n=$r(e,c),c}});return n?await n:r.authToken}async function jr(e,t){let n=await ut(e.appConfig);for(;n.authToken.requestStatus===1;)await _t(100),n=await ut(e.appConfig);let r=n.authToken;return r.requestStatus===0?Oe(e,t):r}function ut(e){return te(e,t=>{if(!Tt(t))throw O.create("not-registered");let n=t.authToken;return Kr(n)?{...t,authToken:{requestStatus:0}}:t})}async function $r(e,t){try{let n=await Fr(e,t),r={...t,authToken:n};return await Z(e.appConfig,r),n}catch(n){if(pt(n)&&(n.customData.serverCode===401||n.customData.serverCode===404))await vt(e.appConfig);else{let r={...t,authToken:{requestStatus:0}};await Z(e.appConfig,r)}throw n}}function Tt(e){return e!==void 0&&e.registrationStatus===2}function Hr(e){return e.requestStatus===2&&!Vr(e)}function Vr(e){let t=Date.now();return t<e.creationTime||e.creationTime+e.expiresIn<t+br}function Wr(e){let t={requestStatus:1,requestTime:Date.now()};return{...e,authToken:t}}function Kr(e){return e.requestStatus===1&&e.requestTime+dt<Date.now()}async function zr(e){let t=e,{installationEntry:n,registrationPromise:r}=await ke(t);return r?r.catch(console.error):Oe(t).catch(console.error),n.fid}async function qr(e,t=!1){let n=e;return await Gr(n),(await Oe(n,t)).token}async function Gr(e){let{registrationPromise:t}=await ke(e);t&&await t}function Jr(e){if(!e||!e.options)throw Ae("App Configuration");if(!e.name)throw Ae("App Name");let t=["projectId","apiKey","appId"];for(let n of t)if(!e.options[n])throw Ae(n);return{appName:e.name,projectId:e.options.projectId,apiKey:e.options.apiKey,appId:e.options.appId}}function Ae(e){return O.create("missing-app-config-values",{valueName:e})}var Dt="installations",Qr="installations-internal",Yr=e=>{let t=e.getProvider("app").getImmediate(),n=Jr(t),r=L(t,"heartbeat");return{app:t,appConfig:n,heartbeatServiceProvider:r,_delete:()=>Promise.resolve()}},Xr=e=>{let t=e.getProvider("app").getImmediate(),n=L(t,Dt).getImmediate();return{getId:()=>zr(n),getToken:i=>qr(n,i)}};function Zr(){A(new h(Dt,Yr,"PUBLIC")),A(new h(Qr,Xr,"PRIVATE"))}Zr();v(ft,De);v(ft,De,"esm2020");var Me="BDOU99-h67HcA6JeFXHbSNMu7e2yNNu3RzoMj8TM4W88jITfq7ZmPvIM1Iv-4_l2LxQcYwhqby2xGpWwzjfAnG4",ei="https://fcmregistrations.googleapis.com/v1",jt="FCM_MSG",ti="google.c.a.c_id",Ct=1e3,kt=3,$t=864e5,ni=5e3,ri=1249,ii=3,oi=1,ne;(function(e){e[e.DATA_MESSAGE=1]="DATA_MESSAGE",e[e.DISPLAY_NOTIFICATION=3]="DISPLAY_NOTIFICATION"})(ne||(ne={}));var F;(function(e){e.PUSH_RECEIVED="push-received",e.NOTIFICATION_CLICKED="notification-clicked",e.FID_REGISTERED="fid-registered"})(F||(F={}));function g(e){let t=new Uint8Array(e);return btoa(String.fromCharCode(...t)).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_")}function Ht(e){let t="=".repeat((4-e.length%4)%4),n=(e+t).replace(/\-/g,"+").replace(/_/g,"/"),r=atob(n),i=new Uint8Array(r.length);for(let o=0;o<r.length;++o)i[o]=r.charCodeAt(o);return i}var Re="fcm_token_details_db",si=5,Ot="fcm_token_object_Store";async function ai(e){if("databases"in indexedDB&&!(await indexedDB.databases()).map(o=>o.name).includes(Re))return null;let t=null;return(await C(Re,si,{upgrade:async(r,i,o,s)=>{if(i<2||!r.objectStoreNames.contains(Ot))return;let c=s.objectStore(Ot),u=await c.index("fcmSenderId").get(e);if(await c.clear(),!!u){if(i===2){let a=u;if(!a.auth||!a.p256dh||!a.endpoint)return;t={token:a.fcmToken,createTime:a.createTime??Date.now(),subscriptionOptions:{auth:a.auth,p256dh:a.p256dh,endpoint:a.endpoint,swScope:a.swScope,vapidKey:typeof a.vapidKey=="string"?a.vapidKey:g(a.vapidKey)}}}else if(i===3){let a=u;t={token:a.fcmToken,createTime:a.createTime,subscriptionOptions:{auth:g(a.auth),p256dh:g(a.p256dh),endpoint:a.endpoint,swScope:a.swScope,vapidKey:g(a.vapidKey)}}}else if(i===4){let a=u;t={token:a.fcmToken,createTime:a.createTime,subscriptionOptions:{auth:g(a.auth),p256dh:g(a.p256dh),endpoint:a.endpoint,swScope:a.swScope,vapidKey:g(a.vapidKey)}}}}}})).close(),await M(Re),await M("fcm_vapid_details_db"),await M("undefined"),ci(t)?t:null}function ci(e){if(!e||!e.subscriptionOptions)return!1;let{subscriptionOptions:t}=e;return typeof e.createTime=="number"&&e.createTime>0&&typeof e.token=="string"&&e.token.length>0&&typeof t.auth=="string"&&t.auth.length>0&&typeof t.p256dh=="string"&&t.p256dh.length>0&&typeof t.endpoint=="string"&&t.endpoint.length>0&&typeof t.swScope=="string"&&t.swScope.length>0&&typeof t.vapidKey=="string"&&t.vapidKey.length>0}var ui={"missing-app-config-values":'Missing App configuration value: "{$valueName}"',"only-available-in-window":"This method is available in a Window context.","only-available-in-sw":"This method is available in a service worker context.","permission-default":"The notification permission was not granted and dismissed instead.","permission-blocked":"The notification permission was not granted and blocked instead.","unsupported-browser":"This browser doesn't support the API's required to use the Firebase SDK.","indexed-db-unsupported":"This browser doesn't support indexedDb.open() (ex. Safari iFrame, Firefox Private Browsing, etc)","failed-service-worker-registration":"We are unable to register the default service worker. {$browserErrorMessage}","token-subscribe-failed":"A problem occurred while subscribing the user to FCM: {$errorInfo}","token-subscribe-no-token":"FCM returned no token when subscribing the user to push.","fid-registration-failed":"A problem occurred while creating an FCM registration via FID: {$errorInfo}","fid-unregister-failed":"A problem occurred while unregistering the FCM registration via FID: {$errorInfo}","fid-registration-idb-schema-unavailable":"Unable to read or persist FID registration metadata because the messaging IndexedDB schema is unavailable (for example, the database could not be upgraded to the latest version).","token-unsubscribe-failed":"A problem occurred while unsubscribing the user from FCM: {$errorInfo}","token-update-failed":"A problem occurred while updating the user from FCM: {$errorInfo}","token-update-no-token":"FCM returned no token when updating the user to push.","use-sw-after-get-token":"The useServiceWorker() method may only be called once and must be called before calling getToken() to ensure your service worker is used.","invalid-sw-registration":"The input to useServiceWorker() must be a ServiceWorkerRegistration.","invalid-bg-handler":"The input to setBackgroundMessageHandler() must be a function.","invalid-vapid-key":"The public VAPID key must be a string.","use-vapid-key-after-get-token":"The usePublicVapidKey() method may only be called once and must be called before calling getToken() to ensure your VAPID key is used.","invalid-on-registered-handler":"No onRegistered callback handler was provided or registered. Implement onRegistered() before register()."},d=new _("messaging","Messaging",ui);var Rt="firebase-messaging-database",Nt=2,I="firebase-messaging-store",b="firebase-messaging-fid-registration-store",fi={openDB:C,deleteDB:M},xt=fi,P=null;function di(e,t,n){switch(t){case 0:if(e.createObjectStore(I),n===1)break;case 1:n===2&&e.createObjectStore(b)}}function Mt(e){return{upgrade:(t,n)=>{di(t,n,e)},blocked:()=>{},blocking:(t,n,r)=>{P=null,r.target?.close()},terminated:()=>{P=null}}}function N(){return P||(P=xt.openDB(Rt,Nt,Mt(2)).catch(()=>xt.openDB(Rt,Nt-1,Mt(1)))),P}function Vt(e,t){return e.objectStoreNames.contains(t)}function Be(e){if(!Vt(e,b))throw d.create("fid-registration-idb-schema-unavailable")}async function Le(e){let t=x(e),r=await(await N()).transaction(I).objectStore(I).get(t);if(r)return r;{let i=await ai(e.appConfig.senderId);if(i)return await Pe(e,i),i}}async function Pe(e,t){let n=x(e),r=await N(),i=[I],o=Vt(r,b);o&&i.push(b);let s=r.transaction(i,"readwrite");return await s.objectStore(I).put(t,n),o&&await s.objectStore(b).delete(n),await s.done,t}async function li(e){let t=x(e),r=(await N()).transaction(I,"readwrite");await r.objectStore(I).delete(t),await r.done}async function Fe(e){let t=x(e),n=await N();return Be(n),await n.transaction(b).objectStore(b).get(t)}async function hi(e,t){let n=x(e),r=await N();Be(r);let i=r.transaction([I,b],"readwrite");return await i.objectStore(b).put(t,n),await i.objectStore(I).delete(n),await i.done,t}async function pi(e){let t=x(e),n=await N();Be(n);let r=n.transaction(b,"readwrite");await r.objectStore(b).delete(t),await r.done}function x({appConfig:e}){return e.appId}var gi="0.13.3";var bi=3,mi=1e3;async function wi(e,t){let n=await j(e),r=Ue(t,e.appConfig.appName,!1),i={method:"POST",headers:n,body:JSON.stringify(r)},o;try{o=await(await fetch(U(e.appConfig),i)).json()}catch(s){throw d.create("token-subscribe-failed",{errorInfo:s?.toString()})}if(o.error){let s=o.error.message;throw d.create("token-subscribe-failed",{errorInfo:s})}if(!o.token)throw d.create("token-subscribe-no-token");return o.token}async function yi(e,t){let n=await j(e),r=Ue(t,e.appConfig.appName,!0),i={method:"POST",headers:n,body:JSON.stringify(r)},o;try{o=await vi(()=>fetch(U(e.appConfig),i),bi,mi)}catch(u){throw d.create("fid-registration-failed",{errorInfo:u?.toString()})}if(o.ok)return{responseFid:await Ei(o)};let s;try{s=await o.json()}catch{throw d.create("fid-registration-failed",{errorInfo:o.statusText})}let c=s.error?.message??o.statusText;throw d.create("fid-registration-failed",{errorInfo:c})}async function _i(e,t){let r={method:"DELETE",headers:await j(e)},i;try{i=await fetch(`${U(e.appConfig)}/${t}`,r)}catch(o){throw d.create("fid-unregister-failed",{errorInfo:o?.toString()})}if(!i.ok)try{throw(await i.json()).error?.message??i.statusText}catch(o){throw d.create("fid-unregister-failed",{errorInfo:typeof o=="string"&&o||i.statusText||o?.toString()})}}async function Ei(e){let t=await e.text();if(!t.trim())throw d.create("fid-registration-failed",{errorInfo:"CreateRegistration succeeded but response body is empty"});let n;try{n=JSON.parse(t)}catch{throw d.create("fid-registration-failed",{errorInfo:"CreateRegistration succeeded but response body is not valid JSON"})}let r=n.name;if(typeof r!="string"||r.length===0)throw d.create("fid-registration-failed",{errorInfo:"CreateRegistration succeeded but response did not include a non-empty name"});return Si(r)}var Bt="/registrations/";function Si(e){let t=e.indexOf(Bt);if(t!==-1){let n=e.slice(t+Bt.length);if(n.length>0)return n}throw d.create("fid-registration-failed",{errorInfo:"CreateRegistration succeeded but response name is not a valid registration resource name"})}async function Ii(e,t){let n=await j(e),r=Ue(t.subscriptionOptions,e.appConfig.appName,!1),i={method:"PATCH",headers:n,body:JSON.stringify(r)},o;try{o=await(await fetch(`${U(e.appConfig)}/${t.token}`,i)).json()}catch(s){throw d.create("token-update-failed",{errorInfo:s?.toString()})}if(o.error){let s=o.error.message;throw d.create("token-update-failed",{errorInfo:s})}if(!o.token)throw d.create("token-update-no-token");return o.token}async function Wt(e,t){let r={method:"DELETE",headers:await j(e)};try{let o=await(await fetch(`${U(e.appConfig)}/${t}`,r)).json();if(o.error){let s=o.error.message;throw d.create("token-unsubscribe-failed",{errorInfo:s})}}catch(i){throw d.create("token-unsubscribe-failed",{errorInfo:i?.toString()})}}async function vi(e,t,n){let r;for(let i=0;i<t;i++)try{return await e()}catch(o){if(r=o,i<t-1){let s=n*Math.pow(2,i);await new Promise(c=>setTimeout(c,s))}}throw r}function U({projectId:e}){return`${ei}/projects/${e}/registrations`}async function j({appConfig:e,installations:t}){let n=await t.getToken();return new Headers({"Content-Type":"application/json",Accept:"application/json","x-goog-api-key":e.apiKey,"x-goog-firebase-installations-auth":`FIS ${n}`})}function Ai(e,t){try{if(/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(e))return new URL(e).host}catch{}try{if(typeof self<"u"&&self.location?.href)return new URL(e,self.location.origin).host}catch{}return typeof self<"u"&&self.location?.host?self.location.host:t}function Ue({p256dh:e,auth:t,endpoint:n,vapidKey:r,swScope:i},o,s){let c={web:{origin:Ai(i,o),endpoint:n,auth:t,p256dh:e}};return s&&(c.fcm_sdk_version=gi),r!==Me&&(c.web.applicationPubKey=r),c}var Ti=10080*60*1e3;async function Di(e){let t=await Ri(e.swRegistration,e.vapidKey),n={vapidKey:e.vapidKey,swScope:e.swRegistration.scope,endpoint:t.endpoint,auth:g(t.getKey("auth")),p256dh:g(t.getKey("p256dh"))},r=await Le(e.firebaseDependencies);if(r){if(Ni(r.subscriptionOptions,n))return Date.now()>=r.createTime+Ti?Oi(e,{token:r.token,createTime:Date.now(),subscriptionOptions:n}):r.token;try{await Wt(e.firebaseDependencies,r.token)}catch(i){console.warn(i)}return Pt(e.firebaseDependencies,n)}else return Pt(e.firebaseDependencies,n)}async function Ci(e,t){await Wt(e.firebaseDependencies,t.token),await li(e.firebaseDependencies),await Kt(e.firebaseDependencies)}async function ki(e){let n=(await Fe(e.firebaseDependencies).catch(()=>{}))?.fid;n&&await _i(e.firebaseDependencies,n),await Kt(e.firebaseDependencies),n&&Mi(e,n)}async function Lt(e){let t=await Le(e.firebaseDependencies);t?await Ci(e,t):await ki(e);let n=await e.swRegistration.pushManager.getSubscription();return n?n.unsubscribe():!0}async function Oi(e,t){try{let n=await Ii(e.firebaseDependencies,t),r={...t,token:n,createTime:Date.now()};return await Pe(e.firebaseDependencies,r),n}catch(n){throw n}}async function Pt(e,t){let r={token:await wi(e,t),createTime:Date.now(),subscriptionOptions:t};return await Pe(e,r),r.token}async function Ri(e,t){let n=await e.pushManager.getSubscription();return n||e.pushManager.subscribe({userVisibleOnly:!0,applicationServerKey:Ht(t)})}function Ni(e,t){let n=t.vapidKey===e.vapidKey,r=t.endpoint===e.endpoint,i=t.auth===e.auth,o=t.p256dh===e.p256dh;return n&&r&&i&&o}async function Kt(e){try{await pi(e)}catch{}}function xi(e,t){let n=e.onRegisteredHandler;n&&(typeof n=="function"?n(t):n.next(t))}function Mi(e,t){let n=e.onUnregisteredHandler;n&&(typeof n=="function"?n(t):n.next(t))}async function Bi(e,t){t?e.vapidKey=t:e.vapidKey||(e.vapidKey=Me)}var Ft=3;async function Li(e,t){let n=await Pi(e.swRegistration,e.vapidKey),r={vapidKey:e.vapidKey,swScope:e.swRegistration.scope,endpoint:n.endpoint,auth:g(n.getKey("auth")),p256dh:g(n.getKey("p256dh"))},i=e.firebaseDependencies.installations;for(let o=0;o<Ft;o++){let{responseFid:s}=await yi(e.firebaseDependencies,r);if(s===t)return;o<Ft-1&&await i.getToken(!0)}throw d.create("fid-registration-failed",{errorInfo:"CreateRegistration response FID does not match Firebase Installation ID"})}async function Pi(e,t){let n=await e.pushManager.getSubscription();return n||e.pushManager.subscribe({userVisibleOnly:!0,applicationServerKey:Ht(t)})}async function Fi(e){let t=await Fe(e.firebaseDependencies).catch(()=>{});if(!t)return;await Bi(e,t.vapidKey);let n=await e.firebaseDependencies.installations.getId();return await Li(e,n),await hi(e.firebaseDependencies,{fid:n,lastRegisterTime:Date.now(),vapidKey:e.vapidKey}),xi(e,n),n}function Ui(e){let t={from:e.from,collapseKey:e.collapse_key,messageId:e.fcmMessageId};return ji(t,e),$i(t,e),Hi(t,e),t}function ji(e,t){if(!t.notification)return;e.notification={};let n=t.notification.title;n&&(e.notification.title=n);let r=t.notification.body;r&&(e.notification.body=r);let i=t.notification.image;i&&(e.notification.image=i);let o=t.notification.icon;o&&(e.notification.icon=o)}function $i(e,t){t.data&&(e.data=t.data)}function Hi(e,t){if(!t.fcmOptions&&!t.notification?.click_action)return;e.fcmOptions={};let n=t.fcmOptions?.link??t.notification?.click_action;n&&(e.fcmOptions.link=n);let r=t.fcmOptions?.analytics_label;r&&(e.fcmOptions.analyticsLabel=r)}function Vi(e){return typeof e=="object"&&!!e&&ti in e}function Wi(e){return new Promise(t=>{setTimeout(t,e)})}var Ki="https://play.google.com/log?format=json_proto3",zt=0,zi=eo("AzSCbw63g1R0nCw85jG8","Iaya3yLKwmgvh7cF0q4");function qi(e){e.logQueue.state==="stopped"&&e.logEvents.length>0&&je(e,zt)}function je(e,t){if(e.logQueue.state==="scheduled"&&clearTimeout(e.logQueue.timerId),e.logQueue={state:"stopped"},!e.deliveryMetricsExportedToBigQueryEnabled){e.logEvents=[];return}e.logQueue={state:"scheduled",timerId:setTimeout(async()=>{if(e.logQueue={state:"flushing"},!e.logEvents.length)return je(e,$t);await Gi(e)},t)}}async function Gi(e){let t=e.logEvents;e.logEvents=[];for(let n=0,r=t.length;n<r;n+=Ct){let i=t.slice(n,n+Ct);if(!i.length)break;let o=Zi(i),s=0,c={};do{try{if(c=await fetch(Ki.concat("&key=",zi),{method:"POST",body:JSON.stringify(o)}),c.ok||!c.ok&&!Ut(c))break;if(!c.ok&&Ut(c))throw new Error("a retriable Non-200 code is returned in fetch to Firelog endpoint. Retry")}catch{if(s===kt)break}let u;try{u=Number((await c.json()).nextRequestWaitMillis)}catch{u=ni}await new Promise(a=>setTimeout(a,u)),s++}while(s<kt)}je(e,e.logEvents.length?zt:$t)}function Ut(e){let t=e.status;return t===429||t===500||t===503||t===504}async function Ji(e,t){let n=Qi(t,await e.firebaseDependencies.installations.getId());Yi(e,n,t.productId),qi(e)}function Qi(e,t){let n={};return e.from&&(n.project_number=e.from),e.fcmMessageId&&(n.message_id=e.fcmMessageId),n.instance_id=t,e.notification?n.message_type=ne.DISPLAY_NOTIFICATION.toString():n.message_type=ne.DATA_MESSAGE.toString(),n.sdk_platform=ii.toString(),n.package_name=self.origin.replace(/(^\w+:|^)\/\//,""),e.collapse_key&&(n.collapse_key=e.collapse_key),n.event=oi.toString(),e.fcmOptions?.analytics_label&&(n.analytics_label=e.fcmOptions?.analytics_label),n}function Yi(e,t,n){let r={};r.event_time_ms=Math.floor(Date.now()).toString(),r.source_extension_json_proto3=JSON.stringify({messaging_client_event:t}),n&&(r.compliance_data=Xi(n)),e.logEvents.push(r)}function Xi(e){return{privacy_context:{prequest:{origin_associated_product_id:e}}}}function Zi(e){let t={};return t.log_source=ri.toString(),t.log_event=e,t}function eo(e,t){let n=[];for(let r=0;r<e.length;r++)n.push(e.charAt(r)),r<t.length&&n.push(t.charAt(r));return n.join("")}async function to(e,t){t.swRegistration||(t.swRegistration=self.registration);let{newSubscription:n}=e;if(!n){await Lt(t);return}if(await Fe(t.firebaseDependencies).catch(()=>{})){let o=await Fi(t).catch(()=>{});if(o){let s=await $e();qt(s)&&co(s,o)}return}let i=await Le(t.firebaseDependencies);await Lt(t),t.vapidKey=i?.subscriptionOptions?.vapidKey??Me,await Di(t)}async function no(e,t){let n=oo(e);if(!n)return;t.deliveryMetricsExportedToBigQueryEnabled&&await Ji(t,n);let r=await $e();if(qt(r))return ao(r,n);if(n.notification&&await uo(io(n)),!!t&&t.onBackgroundMessageHandler){let i=Ui(n);typeof t.onBackgroundMessageHandler=="function"?await t.onBackgroundMessageHandler(i):t.onBackgroundMessageHandler.next(i)}}async function ro(e){let t=e.notification?.data?.[jt];if(t){if(e.action)return}else return;e.stopImmediatePropagation(),e.notification.close();let n=fo(t);if(!n)return;let r=new URL(n,self.location.href),i=new URL(self.location.origin);if(r.host!==i.host)return;let o=await so(r);if(o?o=await o.focus():(o=await self.clients.openWindow(n),await Wi(3e3)),!!o)return t.messageType=F.NOTIFICATION_CLICKED,t.isFirebaseMessaging=!0,o.postMessage(t)}function io(e){let t={...e.notification};return t.data={[jt]:e},t}function oo({data:e}){if(!e)return null;try{return e.json()}catch{return null}}async function so(e){let t=await $e();for(let n of t){let r=new URL(n.url,self.location.href);if(e.host===r.host)return n}return null}function qt(e){return e.some(t=>t.visibilityState==="visible"&&!t.url.startsWith("chrome-extension://"))}function ao(e,t){t.isFirebaseMessaging=!0,t.messageType=F.PUSH_RECEIVED;for(let n of e)n.postMessage(t)}function co(e,t){let n={isFirebaseMessaging:!0,messageType:F.FID_REGISTERED,fid:t};for(let r of e)r.postMessage(n)}function $e(){return self.clients.matchAll({type:"window",includeUncontrolled:!0})}function uo(e){let{actions:t}=e,{maxActions:n}=Notification;return t&&n&&t.length>n&&console.warn(`This browser only supports ${n} actions. The remaining actions will not be displayed.`),self.registration.showNotification(e.title??"",e)}function fo(e){let t=e.fcmOptions?.link??e.notification?.click_action;return t||(Vi(e.data)?self.location.origin:null)}function lo(e){if(!e||!e.options)throw Ne("App Configuration Object");if(!e.name)throw Ne("App Name");let t=["projectId","apiKey","appId","messagingSenderId"],{options:n}=e;for(let r of t)if(!n[r])throw Ne(r);return{appName:e.name,projectId:n.projectId,apiKey:n.apiKey,appId:n.appId,senderId:n.messagingSenderId}}function Ne(e){return d.create("missing-app-config-values",{valueName:e})}var xe=class{constructor(t,n,r){this.deliveryMetricsExportedToBigQueryEnabled=!1,this.onBackgroundMessageHandler=null,this.onMessageHandler=null,this.onRegisteredHandler=null,this.onUnregisteredHandler=null,this._registerNotifyChain=Promise.resolve(),this._fidChangeUnsubscribe=null,this.logEvents=[],this.logQueue={state:"stopped"};let i=lo(t);this.firebaseDependencies={app:t,appConfig:i,installations:n,analyticsProvider:r}}_delete(){return this._fidChangeUnsubscribe&&(this._fidChangeUnsubscribe(),this._fidChangeUnsubscribe=null),this.logQueue.state==="scheduled"&&clearTimeout(this.logQueue.timerId),this.logQueue={state:"stopped"},Promise.resolve()}};var ho=e=>{let t=new xe(e.getProvider("app").getImmediate(),e.getProvider("installations-internal").getImmediate(),e.getProvider("analytics-internal"));return self.addEventListener("push",n=>{n.waitUntil(no(n,t))}),self.addEventListener("pushsubscriptionchange",n=>{n.waitUntil(to(n,t))}),self.addEventListener("notificationclick",n=>{n.waitUntil(ro(n))}),t};function po(){A(new h("messaging-sw",ho,"PUBLIC"))}async function go(){return z()&&await q()&&"PushManager"in self&&"Notification"in self&&ServiceWorkerRegistration.prototype.hasOwnProperty("showNotification")&&PushSubscription.prototype.hasOwnProperty("getKey")}function bo(e,t){if(self.document!==void 0)throw d.create("only-available-in-sw");return e.onBackgroundMessageHandler=t,()=>{e.onBackgroundMessageHandler=null}}function Gt(e=Ie()){return go().then(t=>{if(!t)throw d.create("unsupported-browser")},t=>{throw d.create("indexed-db-unsupported")}),L(ae(e),"messaging-sw").getImmediate()}function Jt(e,t){return e=ae(e),bo(e,t)}po();self.addEventListener("push",e=>{let t;try{t=e.data?.json()}catch{return}t?.data?.eventId&&t?.data?.shop&&(e.stopImmediatePropagation(),e.waitUntil(W(t.data,self.registration).catch(()=>{})))});self.addEventListener("message",e=>{e.data?.type==="DEYONI_PURCHASE_PUSH"&&e.waitUntil(W(e.data.data,self.registration).catch(()=>{}))});self.addEventListener("notificationclick",e=>{let t=e.notification.data;if(!t?.shop||!t?.url)return;let n=new URL(t.url,self.registration.scope);n.origin!==self.location.origin||n.pathname!==new URL("customer.html",self.registration.scope).pathname||n.searchParams.get("shop")!==t.shop||(e.stopImmediatePropagation(),e.notification.close(),e.waitUntil((async()=>{let r=await self.clients.matchAll({type:"window",includeUncontrolled:!0});for(let i of r){let o=new URL(i.url);if(o.origin===n.origin&&o.pathname===n.pathname&&o.searchParams.get("shop")===t.shop){await i.navigate(n.href),await i.focus();return}}await self.clients.openWindow(n.href)})()))});if(l.projectId){let e=Gt(Se(l));Jt(e,t=>W(t.data,self.registration).catch(()=>{}))}})();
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
