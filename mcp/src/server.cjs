// SPDX-License-Identifier: AGPL-3.0-or-later
'use strict';
const http=require('node:http');
const {StdioServerTransport}=require('@modelcontextprotocol/sdk/server/stdio.js');
const {StreamableHTTPServerTransport}=require('@modelcontextprotocol/sdk/server/streamableHttp.js');
const {makeServer}=require('./tools.cjs');

function publicHost(origin){
 if(!origin)return null;
 const u=new URL(origin);
 if(u.protocol!=='https:'||u.origin!==origin||u.username||u.password||u.hostname.includes('*'))
  throw Error('Use an exact HTTPS origin without a trailing slash for GUIDA_PUBLIC_ORIGIN.');
 return u.host;
}
function createHTTP({origin=''}={}){
 const trusted=publicHost(origin);
 // An aggregate ceiling works behind a proxy without storing IPs or trusting X-Forwarded-For.
 const capacity=120; let credit=capacity,stamp=Date.now();
 const server=http.createServer({maxHeaderSize:16384},async (req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  const stop=(status,msg)=>{res.writeHead(status,{'Content-Type':'text/plain; charset=utf-8'});res.end(msg+'\n')};
  const host=String(req.headers.host||'').toLowerCase();
  const local=/^(?:localhost|127\.0\.0\.1|\[::1\])(?::[0-9]{1,5})?$/.test(host);
  if(!local&&host!==trusted)return stop(403,'Host denied');
  const from=req.headers.origin;
  const now=Date.now();
  credit=Math.min(capacity,credit+Math.max(0,now-stamp)*capacity/60000);stamp=now;
  if(credit<1){res.setHeader('Retry-After','1');return stop(429,'Try again later')}
  credit--;
  if(from!==undefined&&!(trusted&&from===origin)&&!(local&&from==='http://'+host))return stop(403,'Origin denied');
  const route=req.url?.split('?')[0];
  if(route==='/health'&&req.method==='GET')return stop(200,'Guida MCP 1.1.0');
  if(route!=='/mcp')return stop(404,'Use /mcp');
  if(req.method!=='POST'){
   res.setHeader('Allow','POST');
   return stop(405,'Use Streamable HTTP POST');
  }
  if(!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||''))return stop(415,'Expected application/json');
  if(req.headers['content-encoding']&&req.headers['content-encoding']!=='identity')return stop(415,'Unsupported encoding');
  if(Number(req.headers['content-length'])>65536)return stop(413,'Request too large');
  let body;
  try{
   const chunks=[];let n=0;
   for await (const chunk of req){
    n+=chunk.length;
    if(n>65536)return stop(413,'Request too large');
    chunks.push(chunk)
   }
   body=JSON.parse(Buffer.concat(chunks).toString('utf8'));
   if(!body||typeof body!=='object'||Array.isArray(body))return stop(400,'Use a single JSON-RPC message');
  }catch{return stop(400,'Invalid JSON')}
  // No session table. The user supplies the paper or previous attempts when needed.
  const instance=makeServer();
  const transport=new StreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true});
  res.once('close',()=>instance.close().catch(()=>{}));
  try{
   await instance.connect(transport);
   await transport.handleRequest(req,res,body);
  }catch{
   if(!res.headersSent)stop(500,'MCP request failed');else res.end();
  }
 });
 server.requestTimeout=15000;
 server.headersTimeout=10000;
 return server
}
async function main(args){
 if(args.length>1||args.length&&!['--http','--stdio'].includes(args[0]))throw Error('Use --stdio or --http');
 if(args[0]!=='--http')return makeServer().connect(new StdioServerTransport());
 const port=Number(process.env.PORT||8787),host=process.env.GUIDA_BIND||'127.0.0.1',origin=process.env.GUIDA_PUBLIC_ORIGIN||'';
 if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid PORT');
 if(host!=='127.0.0.1'&&!(host==='0.0.0.0'&&origin))throw Error('Use 127.0.0.1 or set GUIDA_PUBLIC_ORIGIN for explicit container mode 0.0.0.0');
 const server=createHTTP({origin});
 server.listen(port,host,()=>console.error('Guida MCP · listening on '+host+':'+port+'/mcp'));
 for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>server.close());
}
if(require.main===module)main(process.argv.slice(2)).catch(err=>{console.error(err.message);process.exitCode=1});
module.exports={createHTTP};
