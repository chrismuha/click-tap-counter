import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
const require=createRequire(import.meta.url);
const exec=promisify(execFile);
test('patched Axios fetch cleanup ignores inherited unsubscribe and preserves local readiness checks', async () => {
 const axiosPath=require.resolve('axios'); const waitPath=require.resolve('wait-on');
 const script=`
 const http=require('node:http');const assert=require('node:assert/strict');
 const axios=require(${JSON.stringify(axiosPath)});const waitOn=require(${JSON.stringify(waitPath)});
 const server=http.createServer((_req,res)=>{res.end('ready')});
 server.listen(0,'127.0.0.1',async()=>{
  try {
   const url='http://127.0.0.1:'+server.address().port;
   Object.defineProperty(Object.prototype,'unsubscribe',{value:{},writable:true,configurable:true});
   const response=await axios.get(url,{adapter:'fetch',signal:new AbortController().signal,proxy:false});
   assert.equal(response.data,'ready');await new Promise(setImmediate);
   delete Object.prototype.unsubscribe;
   await waitOn({resources:[url.replace('http:','http-get:')],timeout:3000,proxy:false});
  } catch(error) {console.error(error);process.exitCode=1;}
  finally {delete Object.prototype.unsubscribe;server.close();}
 });`;
 const result=await exec(process.execPath,['-e',script],{timeout:10000});assert.equal(result.stderr,'');
});
