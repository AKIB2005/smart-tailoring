import { test, expect } from 'vitest';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import http from 'node:http';
import { dataSchema } from './validation.mjs';

test('local API enforces token, host, origin, size and request validation', async()=>{
 const dir=mkdtempSync(join(tmpdir(),'tailor-http-')); const port=39000+Math.floor(Math.random()*20000); const host=`127.0.0.1:${port}`;
 const staticDir=join(dir,'static');mkdirSync(staticDir);writeFileSync(join(staticDir,'index.html'),'<html><head></head><body></body></html>');
 const child=spawn(process.execPath,['server/server.mjs'],{env:{...process.env,LOCALAPPDATA:dir,SMART_TAILOR_PORT:String(port),SMART_TAILOR_STATIC_DIR:staticDir},stdio:['ignore','pipe','pipe']});
 const call=(path,method='GET',headers={},body='')=>new Promise((resolve,reject)=>{const req=http.request({host:'127.0.0.1',port,path,method,headers:{host,...headers}},res=>{let text='';res.on('data',c=>text+=c);res.on('end',()=>resolve({status:res.statusCode,text}));});req.on('error',reject);req.end(body);});
 try{
  await new Promise((resolve,reject)=>{child.stdout.on('data',resolve);child.on('exit',code=>reject(Error(`server exited ${code}`)));child.on('error',reject)});
  const duplicate=spawn(process.execPath,['server/server.mjs'],{env:{...process.env,LOCALAPPDATA:dir,SMART_TAILOR_PORT:String(port+1),SMART_TAILOR_STATIC_DIR:staticDir},stdio:'ignore'});
  expect(await new Promise(resolve=>duplicate.on('exit',resolve))).not.toBe(0);
  const html=await call('/');expect(html.status).toBe(200);const token=/name="pilot-token" content="([a-f0-9]+)"/.exec(html.text)?.[1];expect(token).toBeTruthy();
  expect((await call('/api/data')).status).toBe(403);
  expect((await call('/api/backup/status')).status).toBe(403);
  expect((await call('/api/backup/restore','POST',{origin:`http://${host}`},'{}')).status).toBe(403);
  expect((await call('/api/data','GET',{host:'attacker.test','x-pilot-token':token})).status).toBe(403);
  expect((await call('/api/data','GET',{origin:'http://attacker.test','x-pilot-token':token})).status).toBe(403);
  expect((await call('/api/data','GET',{'x-pilot-token':token})).status).toBe(200);
  const exported=JSON.parse((await call('/api/backup/json','GET',{'x-pilot-token':token})).text);expect(exported.format).toBe('smart-tailoring-export');expect(exported.schemaVersion).toBe(1);expect(exported.counts.customers).toBe(exported.data.customers.length);expect(dataSchema.parse(exported.data)).toEqual(exported.data);
  const headers={origin:`http://${host}`,'x-pilot-token':token,'content-type':'application/json'};
  expect((await call('/api/data','PUT',headers,'{}')).status).toBe(400);
  expect((await call('/api/data','PUT',headers,' '.repeat(2*1024*1024+1))).status).toBe(413);
 }finally{child.kill();await new Promise(resolve=>child.once('exit',resolve));rmSync(dir,{recursive:true,force:true});}
},15000);
