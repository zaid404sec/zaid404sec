(function attachPrimeAutoCareAdditionalWork(root){
  'use strict';
  const roundMoney=value=>Math.round((Number(value)+Number.EPSILON)*100)/100;
  function createLine(input={}){
    const description=String(input.description||'').trim().replace(/\s+/g,' ');
    const approvalNote=String(input.approvalNote||'').trim().replace(/\s+/g,' ');
    const amount=Number(input.amount);
    const requestedRate=Number(input.gstRate??0);
    const registered=input.registered===true;
    if(description.length<3||description.length>120)throw new Error('Enter an Additional Work description between 3 and 120 characters.');
    if(!Number.isFinite(amount)||amount<=0)throw new Error('Enter an Additional Work charge greater than ₹0.');
    if(approvalNote.length<3||approvalNote.length>200)throw new Error('Record the customer approval or work note (3–200 characters).');
    if(!Number.isFinite(requestedRate)||requestedRate<0||requestedRate>100)throw new Error('Enter a GST rate between 0% and 100%.');
    const rate=roundMoney(amount),taxRate=registered?roundMoney(requestedRate):0;
    return {kind:'additional-work',additionalWork:true,refId:null,name:'Additional Work: '+description,additionalWorkDescription:description,approvalNote,qty:1,rate,discount:0,taxRate,sac:'',unit:'work',consumption:[],amount:rate};
  }
  function isWashEligible(lines,washNames){
    const billable=(Array.isArray(lines)?lines:[]).filter(line=>line?.kind!=='additional-work');
    return billable.length>0&&billable.every(line=>line?.kind==='service'&&washNames?.has(String(line?.name||'').trim().toLowerCase()));
  }
  const api=Object.freeze({createLine,isWashEligible,roundMoney});
  root.PrimeAutoCareAdditionalWork=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
