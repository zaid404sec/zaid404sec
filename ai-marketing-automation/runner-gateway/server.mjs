import http from 'node:http';

const port=8787;
const target=process.env.PAC_AGENT_WEBHOOK_URL||'';
const token=process.env.PAC_AGENT_WEBHOOK_TOKEN||'';
const maxBytes=64*1024;

function send(res,status,body){
  const payload=JSON.stringify(body);
  res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','Content-Length':Buffer.byteLength(payload)});
  res.end(payload);
}

const server=http.createServer(async(req,res)=>{
  if(req.method==='GET'&&req.url==='/healthz'){
    return send(res,200,{ok:true,paired:Boolean(token),targetConfigured:Boolean(target)});
  }
  if(req.method!=='POST'||req.url!=='/agent-webhook') return send(res,404,{error:'Not found.'});
  if(!target||!token) return send(res,503,{error:'Local PC pairing is not configured. Pair this PC from the Prime Auto Care Owner app.'});
  let size=0;
  const chunks=[];
  req.on('data',chunk=>{
    size+=chunk.length;
    if(size>maxBytes){
      send(res,413,{error:'Request is too large.'});
      req.destroy();
      return;
    }
    chunks.push(chunk);
  });
  req.on('end',async()=>{
    if(res.writableEnded) return;
    try{
      const response=await fetch(target,{
        method:'POST',
        redirect:'error',
        headers:{'Content-Type':'application/json','x-pac-agent-token':token},
        body:Buffer.concat(chunks),
        signal:AbortSignal.timeout(30000)
      });
      const text=await response.text();
      res.writeHead(response.status,{'Content-Type':response.headers.get('content-type')||'application/json','Cache-Control':'no-store'});
      res.end(text);
    }catch(error){
      send(res,502,{error:'The secure Prime Auto Care backend could not be reached.'});
    }
  });
});
server.listen(port,'0.0.0.0',()=>process.stdout.write('Prime Auto Care local runner gateway listening on internal port '+port+'\\n'));
