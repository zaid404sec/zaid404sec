import http from 'node:http';

const port=8787;
const mode=String(process.env.PAC_BACKEND_MODE||'offline-demo').trim();
const target=String(process.env.PAC_AGENT_WEBHOOK_URL||'').trim();
const token=String(process.env.PAC_AGENT_WEBHOOK_TOKEN||'').trim();
const maxBytes=64*1024;
const paired=mode==='paired'&&Boolean(target)&&/^[a-f0-9]{64}$/i.test(token);

function send(res,status,body){
  const payload=JSON.stringify(body);
  res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','Content-Length':Buffer.byteLength(payload)});
  res.end(payload);
}

const server=http.createServer(async(req,res)=>{
  if(req.method==='GET'&&req.url==='/healthz'){
    return send(res,200,{
      ok:true,
      service:'running',
      backendMode:mode==='paired'?'paired':'offline-demo',
      paired,
      targetConfigured:Boolean(target),
      automationReady:paired,
      state:paired?'paired-awaiting-heartbeat':mode==='paired'?'pairing-incomplete':'offline-demo'
    });
  }
  if(req.method!=='POST'||req.url!=='/agent-webhook') return send(res,404,{error:'Not found.'});
  if(!paired) return send(res,503,{error:mode==='paired'?'Pairing configuration is incomplete. Re-pair this PC from the authenticated Owner app.':'This PC is in offline-demo mode. No production lead or customer data is connected.'});
  let size=0;
  const chunks=[];
  req.on('data',chunk=>{
    size+=chunk.length;
    if(size>maxBytes){
      if(!res.writableEnded)send(res,413,{error:'Request is too large.'});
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
server.listen(port,'0.0.0.0',()=>process.stdout.write('Prime Auto Care local runner gateway listening on internal port '+port+'\n'));
