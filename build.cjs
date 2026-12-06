const fs=require('node:fs');
const esbuild=require('esbuild');
const inventory=fs.readFileSync('inventory.js','utf8').split('const Inventory =')[0];
fs.writeFileSync('convex/domain.js',inventory+'\n'+fs.readFileSync('ledger.js','utf8')+'\n'+fs.readFileSync('backup-data.js','utf8')+'\nexport { InventoryData, Ledger, BackupData };\n');
if(fs.existsSync('src/cloud.tsx'))esbuild.buildSync({entryPoints:['src/cloud.tsx'],bundle:true,outfile:'cloud.bundle.js',format:'iife',platform:'browser',target:'es2022',define:{'process.env.NODE_ENV':'"production"','__CONVEX_URL__':JSON.stringify(process.env.PUBLIC_CONVEX_URL||'https://rapid-marten-592.convex.cloud')},minify:true});
