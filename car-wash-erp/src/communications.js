const COMMUNICATION_REQUEST_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function createCommunicationRequestId() {
  const cryptoApi = globalThis.crypto || window.crypto || null;
  if (typeof cryptoApi?.randomUUID === 'function') return cryptoApi.randomUUID();
  const bytes = new Uint8Array(16);
  if (typeof cryptoApi?.getRandomValues === 'function') cryptoApi.getRandomValues(bytes);
  else for (let i=0;i<bytes.length;i++) bytes[i]=Math.floor(Math.random()*256);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map(value=>value.toString(16).padStart(2,'0')).join('');
  return hex.slice(0,8)+'-'+hex.slice(8,12)+'-'+hex.slice(12,16)+'-'+hex.slice(16,20)+'-'+hex.slice(20);
}
function bytesToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const step = 0x8000;
  for (let i=0;i<bytes.length;i+=step) binary += String.fromCharCode(...bytes.subarray(i,i+step));
  return btoa(binary);
}
async function api(action,body={}) {
  const context = await window.WashDeskCloud?.getApiContext?.();
  if (!context?.url || !context?.anonKey || !context?.accessToken) {
    throw new Error('Connect this device to the shared Prime Auto Care cloud before using automatic messaging.');
  }
  const response = await fetch(`${context.url}/functions/v1/communication-api`,{
    method:'POST',
    headers:{
      'Content-Type':'application/json',
      apikey:context.anonKey,
      Authorization:`Bearer ${context.accessToken}`
    },
    body:JSON.stringify({action,...body})
  });
  const data = await response.json().catch(()=>({}));
  if (!response.ok) {
    const error = new Error(data.error || `Communications service returned HTTP ${response.status}.`);
    error.details = data.missing || null;
    error.status = response.status;
    throw error;
  }
  return data;
}
async function ensureCloudIsCurrent(database) {
  if (database && window.WashDeskCloud?.syncNow) await window.WashDeskCloud.syncNow(database);
}
async function attachmentToBase64(file) {
  if (!file) return null;
  if (!['image/jpeg','image/png','image/webp'].includes(file.type)) throw new Error('Choose a JPG, PNG or WEBP campaign image.');
  if (file.size > 10*1024*1024) throw new Error('Campaign image must be 10 MB or smaller.');
  return { name:file.name || 'Prime-Auto-Care-Offer',mime:file.type,base64:bytesToBase64(await file.arrayBuffer()) };
}
async function invoiceToBase64(blob) {
  if (!(blob instanceof Blob) || blob.type !== 'application/pdf') throw new Error('The invoice PDF could not be prepared.');
  if (blob.size > 9*1024*1024) throw new Error('Invoice PDF is larger than the 9 MB automation limit. Use manual PDF sharing instead.');
  return { filename:'Prime-Auto-Care-Invoice.pdf',mime:'application/pdf',base64:bytesToBase64(await blob.arrayBuffer()) };
}
window.PrimeAutoCareMessaging = {
  async status() { return api('status'); },
  async saveConfig(config) { return api('save-config',{config}); },
  async campaign({channel,customerIds,message,attachment,scheduledAt,database}) {
    await ensureCloudIsCurrent(database);
    const media = await attachmentToBase64(attachment);
    return api('campaign',{
      channel,
      customer_ids:customerIds,
      message,
      attachment:media,
      scheduled_at:scheduledAt || null
    });
  },
  async attendance({events,database}) {
    if (!Array.isArray(events) || !events.length) return { ok:true, queued:0, duplicate:0, skipped:0 };
    await ensureCloudIsCurrent(database);
    return api('staff-attendance',{events:events.slice(0,80)});
  },
  async staffMessage({staffIds,channel,message,requestId,database}) {
    const selected=[...new Set((Array.isArray(staffIds)?staffIds:[]).map(id=>String(id||'').trim()).filter(Boolean))];
    if(!selected.length)throw new Error('Select at least one staff member.');
    if(selected.length>30)throw new Error('Select no more than 30 staff members per message.');
    const text=String(message||'').trim();
    if(!text||text.length>900)throw new Error('Enter a staff message of 1–900 characters.');
    if(!['whatsapp','sms','voice'].includes(channel))throw new Error('Choose WhatsApp, SMS or voice.');
    if(channel==='voice'&&text.length>55)throw new Error('Keep voice message text to 55 characters or fewer.');
    await ensureCloudIsCurrent(database);
    const id=String(requestId||createCommunicationRequestId());
    if(!COMMUNICATION_REQUEST_UUID.test(id))throw new Error('A valid message request ID is required for duplicate protection.');
    return api('staff-message',{staff_ids:selected,channel,message:text,request_id:id});
  },
  async sendInvoice({invoice,customer,pdfBlob,database,paidAmount,balanceDue}) {
    await ensureCloudIsCurrent(database);
    const pdf=await invoiceToBase64(pdfBlob);
    return api('invoice',{
      invoice:{
        id:invoice.id,
        customerId:invoice.customerId,
        number:invoice.number,
        date:invoice.date,
        total:String(invoice.grandTotal),
        paid:String(paidAmount ?? ''),
        balance:String(balanceDue ?? ''),
        vehicle:String(invoice.vehicleNumber||'')
      },
      customer:{id:customer?.id,name:customer?.name,phone:customer?.phone},
      pdf
    });
  },
  async jobs() { return api('jobs'); }
};
