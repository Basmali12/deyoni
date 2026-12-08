const fs=require('node:fs');
const esbuild=require('esbuild');
const inventory=fs.readFileSync('inventory.js','utf8').split('const Inventory =')[0];
fs.writeFileSync('convex/domain.js',inventory+'\n'+fs.readFileSync('ledger.js','utf8')+'\n'+fs.readFileSync('backup-data.js','utf8')+'\nexport { InventoryData, Ledger, BackupData };\n');
const convexUrl=process.env.PUBLIC_CONVEX_URL||(process.argv.includes('--preview')?'https://tame-lapwing-470.convex.cloud':'https://rapid-marten-592.convex.cloud');
const firebase=JSON.parse(fs.readFileSync('firebase-public.json','utf8')),firebaseConfig=convexUrl.includes('tame-lapwing-470')?firebase.development:firebase.production;
const define={'process.env.NODE_ENV':'"production"','__CONVEX_URL__':JSON.stringify(convexUrl),'__FIREBASE_CONFIG__':JSON.stringify(firebaseConfig),'__FIREBASE_VAPID__':JSON.stringify(firebase.vapidKey||'')};
for(const entry of ['cloud','customer','admin'])if(fs.existsSync('src/'+entry+'.tsx'))esbuild.buildSync({entryPoints:['src/'+entry+'.tsx'],bundle:true,outfile:entry+'.bundle.js',format:'iife',platform:'browser',target:'es2022',define,minify:true});
esbuild.buildSync({entryPoints:['src/customer-worker.ts'],bundle:true,outfile:'customer-sw.js',format:'iife',platform:'browser',target:'es2022',define,minify:true});

const version=require('./package.json').version;
const crypto=require('node:crypto');
const releaseFiles=['app-update.js','customer-sw.js','styles.css','theme.css','cloud.css','customer.css','admin.css',...fs.readdirSync('assets').filter(f=>f.endsWith('.webp')).map(f=>'assets/'+f),...fs.readdirSync('.').filter(f=>f.endsWith('.js'))].filter((v,i,a)=>a.indexOf(v)===i).sort();
const hash=crypto.createHash('sha256').update(version);for(const file of releaseFiles)hash.update(fs.readFileSync(file));const build=hash.digest('hex').slice(0,12);
fs.writeFileSync('version.json',JSON.stringify({version,build})+'\n');
for(const name of ['index.html','customer.html','admin/index.html']){let html=fs.readFileSync(name,'utf8');html=html.replace(/name="app-version" content="[^"]*"/,'name="app-version" content="'+version+'"').replace(/name="app-build" content="[^"]*"/,'name="app-build" content="'+build+'"').replace(/\?v=[0-9a-z.-]+/g,'?v='+version+'-'+build);fs.writeFileSync(name,html);}

require('./build-apps.cjs');
