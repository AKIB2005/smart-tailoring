import http from 'node:http';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { readFile, mkdir } from 'node:fs/promises';
import { openSync, closeSync, unlinkSync, writeFileSync, readFileSync } from 'node:fs';
import { dirname, resolve, extname, sep } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { ZodError } from 'zod';
import { PilotStore, StaleWriteError } from './store.mjs';
import { BackupManager, counts } from './backup.mjs';

if(process.versions.node!=='26.12.1')throw new Error('Pilot requires Node.js 26.12.1');
const root=resolve(process.env.SMART_TAILOR_STATIC_DIR || resolve(dirname(fileURLToPath(import.meta.url)),'..','dist'));
const port=Number(process.env.SMART_TAILOR_PORT || 4173);
if(!Number.isInteger(port)||port<1||port>65535)throw new Error('Invalid port');
const dataDir=resolve(process.env.LOCALAPPDATA || resolve(homedir(),'AppData','Local'),'SmartTailoring','pilot');
if(dataDir===root || dataDir.startsWith(root+sep))throw new Error('Pilot data must be outside the static application directory');
await mkdir(dataDir,{recursive:true});
const lockPath=resolve(dataDir,'server.lock');
const lockIdentity=`${process.pid}:${randomBytes(16).toString('hex')}`;let lock;
try{lock=openSync(lockPath,'wx');}catch(error){
 if(error.code!=='EEXIST')throw error;
 const recoveryPath=resolve(dataDir,'server-recovery.lock');let recovery;
 try{
  recovery=openSync(recoveryPath,'wx');const old=readFileSync(lockPath,'utf8');const pid=Number(old.split(':')[0]);
  if(!Number.isSafeInteger(pid)||pid<=0)throw Error('Pilot lock cannot be verified. Check for a running pilot before removing server.lock.');
  let alive=true;try{process.kill(pid,0);}catch(e){if(e.code==='ESRCH')alive=false;}
  if(alive)throw Error('Pilot is already running.');
  if(readFileSync(lockPath,'utf8')!==old)throw Error('Pilot lock changed; retry startup.');
  unlinkSync(lockPath);lock=openSync(lockPath,'wx');
 }finally{if(recovery!==undefined){closeSync(recovery);unlinkSync(recoveryPath);}}
}
writeFileSync(lock,lockIdentity);
process.once('exit',()=>{try{closeSync(lock);if(readFileSync(lockPath,'utf8')===lockIdentity)unlinkSync(lockPath);}catch{/* Never remove another instance's lock. */}});
const store=new PilotStore(resolve(dataDir,'pilot.sqlite'));
const backups=new BackupManager(store,resolve(dataDir,'backups'));
try { await backups.daily(); } catch(error) { backups.lastError=error.message; console.error('Daily backup failed:',error.message); }
const token=randomBytes(32).toString('hex');const expectedHost=`127.0.0.1:${port}`;const origin=`http://${expectedHost}`;
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.woff2':'font/woff2','.ttf':'font/ttf','.ico':'image/x-icon'};
function reply(res,status,body){res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'});res.end(JSON.stringify(body));}
function authenticated(value){const a=Buffer.from(value||'');const b=Buffer.from(token);return a.length===b.length&&timingSafeEqual(a,b);}
const server=http.createServer(async(req,res)=>{
 try{
  if(req.headers.host!==expectedHost || (req.headers.origin && req.headers.origin!==origin)){reply(res,403,{error:'Forbidden'});return;}
  const url=new URL(req.url,origin);if(url.pathname.startsWith('/api/')){
   if((req.method!=='GET' && req.headers.origin!==origin)||!authenticated(req.headers['x-pilot-token'])){reply(res,403,{error:'Forbidden'});return;}
   if(url.pathname==='/api/backup/warning'&&req.method==='GET'){reply(res,200,{lastError:backups.lastError});return;}
   if(url.pathname==='/api/backup/status'&&req.method==='GET'){reply(res,200,await backups.status());return;}
   if(url.pathname==='/api/backup/create'&&req.method==='POST'){if(backups.restoring){reply(res,409,{error:'Restore in progress'});return;}reply(res,200,await backups.create());return;}
   if(url.pathname==='/api/backup/inspect'&&req.method==='GET'){const info=backups.inspect(url.searchParams.get('name')||'');reply(res,200,{counts:info.counts,fingerprint:info.fingerprint,revision:store.load().revision});return;}
   if(url.pathname==='/api/backup/export'&&req.method==='GET'){const name=url.searchParams.get('name')||'';backups.inspect(name);const bytes=await readFile(backups.file(name));res.writeHead(200,{'content-type':'application/vnd.sqlite3','content-disposition':`attachment; filename="${name}"`,'cache-control':'no-store','x-content-type-options':'nosniff'});res.end(bytes);return;}
   if(url.pathname==='/api/backup/json'&&req.method==='GET'){const current=store.load();reply(res,200,{format:'smart-tailoring-export',schemaVersion:1,exportedAt:new Date().toISOString(),counts:counts(current.data),data:current.data});return;}
   if(url.pathname==='/api/backup/restore'&&req.method==='POST'){let size=0;const chunks=[];for await(const chunk of req){size+=chunk.length;if(size>4096){reply(res,413,{error:'Request too large'});return;}chunks.push(chunk);}const body=JSON.parse(Buffer.concat(chunks).toString('utf8'));if(typeof body.name!=='string'||!Number.isSafeInteger(body.revision)||typeof body.fingerprint!=='string'){reply(res,400,{error:'Invalid restore request'});return;}reply(res,200,await backups.restore(body.name,body.revision,body.fingerprint));return;}
   if(url.pathname==='/api/data'&&req.method==='GET'){reply(res,200,store.load());return;}
   if(url.pathname==='/api/data'&&req.method==='PUT'){
    if(backups.restoring){reply(res,409,{error:'Restore in progress'});return;}
    if(!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||'')){reply(res,415,{error:'JSON required'});return;}
    let size=0;const chunks=[];for await(const chunk of req){size+=chunk.length;if(size>2*1024*1024){reply(res,413,{error:'Request too large'});return;}chunks.push(chunk);}
    const body=JSON.parse(Buffer.concat(chunks).toString('utf8'));if(!Number.isSafeInteger(body.revision)||body.revision<0){reply(res,400,{error:'Invalid revision'});return;}
    reply(res,200,store.save(body.data,body.revision));return;
   }
   reply(res,404,{error:'Not found'});return;
  }
  if(req.method!=='GET'){reply(res,405,{error:'Method not allowed'});return;}
  const name=url.pathname==='/'?'index.html':decodeURIComponent(url.pathname).replace(/^\/+/, '');const file=resolve(root,name);
  if(!file.startsWith(root+sep)){reply(res,404,{error:'Not found'});return;}
  let contents=await readFile(file);if(name==='index.html'){contents=Buffer.from(contents.toString('utf8').replace('</head>',`<meta name="pilot-token" content="${token}"></head>`));}
  res.writeHead(200,{'content-type':mime[extname(file)]||'application/octet-stream','cache-control':'no-store','x-content-type-options':'nosniff','content-security-policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"});res.end(contents);
 }catch(error){if(error instanceof StaleWriteError){reply(res,409,{error:error.message});return;}if(error instanceof ZodError || error instanceof SyntaxError){reply(res,400,{error:'Invalid data'});return;}if(error.code==='ENOENT'){reply(res,404,{error:'Not found'});return;}console.error('Local server request failed:',error.message);reply(res,500,{error:'Unable to complete request'});}
});
server.listen(port,'127.0.0.1',()=>console.log(`Smart Tailoring pilot: ${origin}`));
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(()=>{store.close();process.exit(0)}));
