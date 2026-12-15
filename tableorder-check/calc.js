(function(root){
function amount(v){return /^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(String(v??'').trim())&&Number.isSafeInteger(Number(String(v).replaceAll(',','')))?Number(String(v).replaceAll(',','')):null}
function calculate(d){
 const quote=amount(d.quote),paid=amount(d.paid), warnings=[], refunds=[];
 let extras=0, breakdown=0, baseKnown=true;
 if(d.bundled==='yes'){baseKnown=false;warnings.push('일체형: 업체 제시액만 표시하며, 기기·서비스 금액이나 최종 납부액을 추정하지 않습니다.')}
 if(quote===null)warnings.push('업체가 말한 총액을 확인하세요.');
 for(const [label,raw,key] of [['서비스 위약금',d.penalty,'penaltyMode'],['기기 잔금',d.device,'deviceMode']]){
  const a=amount(raw),mode=d[key];
  if(a===null){if(raw||mode==='separate'){baseKnown=false;warnings.push(label+' 금액을 확인하세요.')}continue}
  if(mode==='included')breakdown+=a;
  else if(mode==='separate')extras+=a;
  else if(a){baseKnown=false;warnings.push(label+'이 업체 총액에 포함됐는지 확인하세요.')}
 }
 for(const r of d.rows||[]){
  if(!(r.label||r.value||r.count))continue;
  const a=amount(r.value), n=r.unit==='each'?amount(r.count):1, label=r.label||'추가 항목';
  if(a===null||n===null||n===0||!Number.isSafeInteger(a*n)){baseKnown=false;warnings.push(label+'의 금액과 수량을 확인하세요.');continue}
  const v=a*n;
  if(r.type==='refund'){
   refunds.push({label,value:v,status:r.status});
   if(r.status==='credit'&&d.basis==='gross')extras-=v;
   else if(r.status==='credit'&&d.basis!=='net'){baseKnown=false;warnings.push(label+'이 총액에 이미 차감됐는지 확인하세요.')}
   else if(r.status==='unknown'){baseKnown=false;warnings.push(label+'이 이번 청구에서 차감되는지, 별도 반환이라면 언제 어떻게 돌려받는지 확인하세요.');}
  }else if(r.status==='separate')extras+=v;
  else if(r.status==='included')breakdown+=v;
  else {baseKnown=false;warnings.push(label+'이 총액에 포함됐는지 확인하세요.')}
 }
 if(quote!==null&&breakdown>quote&&d.basis!=='net'){baseKnown=false;warnings.push('포함으로 표시한 항목의 합이 업체 총액보다 큽니다. 중복이나 차감 여부를 확인하세요.')}
 if(quote!==null&&baseKnown&&(!Number.isSafeInteger(quote+extras)||quote+extras<0)){baseKnown=false;warnings.push('계산 결과가 유효하지 않습니다. 청구액과 차감액을 확인하세요.')}
 return {paid,quote,due:quote!==null&&baseKnown?quote+extras:null,refunds,warnings};
}
if(typeof module==='object')module.exports={calculate};else root.calculate=calculate;
})(globalThis)
