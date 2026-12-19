'use strict';
const names=['키오스크','테이블오더','POS','카드단말기','인터넷','CCTV','정수기','배달앱'];
const statuses={unknown:'미확인',transfer:'승계',cancel:'해지',new:'신규',na:'해당 없음'};
const party={unset:'미정',seller:'양도인',buyer:'양수인',split:'분담'};
const prompts={unknown:'승계·해지·신규 중 어떤 처리가 가능한지, 조건과 비용을 알려주세요.',transfer:'승계 동의 여부, 명의변경 예정·완료일, 기존 미납·잔여 할부를 알려주세요.',cancel:'해지 효력일, 위약금·철거비·반납 조건과 납부기한을 알려주세요.',new:'설치비·개통일과 기존 계약의 종료 여부를 알려주세요.'};
const details={unknown:'확인할 상대·남은 질문',transfer:'승계 승인 여부·명의변경 예정/완료일·미납/잔여 할부',cancel:'해지 효력일·위약금·철거/반납 조건',new:'설치비·개통일·기존 계약 종료 여부'};
const blank=(name)=>({name,status:'unknown',used:false,vendor:'',note:'',fee:'',amount:'',group:'',billed:'unset',payer:'unset',split:'',documented:false,agreed:false,due:''});
const won=(s)=>/^[0-9]{1,12}$/.test(String(s??'').trim())?Number(s):null;
function summarize(rows){
 const groups=new Map(),issues=[]; let billed=0,seller=0,buyer=0,known=0,allocated=0,waiting=0,firmRows=0;
 for(const r of rows.filter(r=>r.used&&r.status!=='na')){const key=r.group.trim().toLowerCase()||Symbol();if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r);}
 for(const [id,items] of groups){
  const name=items.map(x=>x.name).join('·'), vals=[...new Set(items.map(r=>won(r.amount)).filter(x=>x!==null))], rep=items.find(r=>won(r.amount)!==null&&r.documented);
  const billedNames=[...new Set(items.map(r=>r.billed).filter(p=>p!=='unset'))], pairs=[...new Set(items.filter(r=>r.agreed&&r.payer!=='unset').map(r=>r.payer+':'+(r.payer==='split'?String(won(r.split)):'')))];
  if(vals.length!==1||!rep||billedNames.length>1){waiting++;issues.push(name+' · '+(vals.length>1||billedNames.length>1?'묶음 청구의 금액 또는 청구 대상이 서로 다릅니다.':'업체 서면 또는 청구 금액 확인 대기'));continue;}
  const val=vals[0]; billed+=val;known++;
  if(val===0){allocated++;firmRows+=items.length;continue;}
  if(pairs.length!==1||billedNames.length!==1){waiting++;issues.push(name+' · '+(pairs.length>1?'부담 합의가 서로 다릅니다.':'업체 청구 대상 또는 부담 합의 확인 대기'));continue;}
  const [p,s]=pairs[0].split(':');
  if(p==='split'&&(s==='null'||won(s)===null||won(s)>val)){waiting++;issues.push(name+' · 분담액 확인 대기');continue;}
  const a=p==='seller'?val:p==='split'?won(s):0;seller+=a;buyer+=val-a;allocated++;firmRows+=items.length;
 }
 return {billed,seller,buyer,known,allocated,waiting,firmRows,issues,active:rows.filter(r=>r.used&&r.status!=='na').length};
}
function change(r,k,value){
 const old=r[k];r[k]=value;
 if(k==='status'&&value==='na'){Object.assign(r,blank(r.name),{status:'na'});return;}
 if(k!=='used')r.used=true;
 if(k==='payer'&&value!=='split')r.split='';
 if(old!==value&&['status','amount','fee','billed','group','vendor'].includes(k))r.documented=false;
 if(old!==value&&['status','amount','fee','payer','split','group','vendor'].includes(k))r.agreed=false;
}
if(typeof module!=='undefined')module.exports={blank,won,summarize,change};
if(typeof document!=='undefined'){
 const items=names.map(blank);
 const $=(id)=>document.getElementById(id), amount=(n)=>n.toLocaleString('ko-KR')+'원';
 const options=(map,hasAll=false)=>Object.entries(map).filter(([k])=>hasAll||k!=='split').map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('');
 const textField=(key,label,extra='')=>'<label>'+label+'<input data-key="'+key+'" '+extra+'></label>';
 const check=(key,label)=>'<label class="tick"><input type="checkbox" data-key="'+key+'">'+label+'</label>';
 const form=(r,i)=>'<details data-row="'+i+'"><summary><strong>'+r.name+'</strong><span class="badge">미확인 · 미선택</span></summary><div class="form"><div class="grid"><label>처리 방식<select data-key="status">'+options(statuses,true)+'</select></label>'+check('used','확인 목록에 포함')+'</div><div class="body"><p class="help guidance">'+details.unknown+'</p><div class="grid">'+textField('vendor','업체명 (선택)','maxlength="50"')+textField('note','확인할 내용 (선택)','maxlength="160"')+textField('fee','비용 항목 (선택)','maxlength="60"')+textField('amount','청구 금액 (원)','inputmode="numeric" maxlength="12" pattern="[0-9]*"')+textField('group','묶음 청구 표시 (선택)','maxlength="30" aria-describedby="group-help-'+i+'"')+textField('due','처리기한 (선택)','type="date"')+'<label>업체가 청구할 대상<select data-key="billed">'+options(party)+'</select></label><label>당사자 간 부담자<select data-key="payer">'+options(party,true)+'</select></label><div class="split" hidden>'+textField('split','양도인 분담액 (원)','inputmode="numeric" maxlength="12" pattern="[0-9]*"')+'</div></div><p class="help" id="group-help-'+i+'">같은 청구서가 여러 장비에 걸치면 각 장비에 같은 표시를 적고, 묶음 총액은 한 번만 넣어도 됩니다.</p>'+check('documented','업체 서면으로 청구액 확인')+check('agreed','당사자 간 부담에 서면 합의')+'</div></div></details>';
 $('devices').innerHTML=items.map(form).join('');
 const root=$('devices');let lastMode=null;
 function sync(d,r){
  d.querySelector('.badge').textContent=r.status==='na'?'해당 없음':statuses[r.status]+(r.used?' · 선택':' · 미선택');
  d.querySelector('.body').hidden=r.status==='na';d.querySelector('[data-key=used]').disabled=r.status==='na';
  d.querySelector('.split').hidden=r.payer!=='split';
  d.querySelector('.guidance').textContent=details[r.status]??'';
  for(const t of d.querySelectorAll('[data-key]')){const k=t.dataset.key;if(t.type==='checkbox')t.checked=r[k];else if(t!==document.activeElement||r.status==='na')t.value=r[k];}
 }
 function draw(){
  const s=summarize(items);
  const stat=(cls,label,value,sub)=>{const n=document.createElement('div'),b=document.createElement('strong');n.className='stat '+cls;n.append(label);b.textContent=value;n.append(b);if(sub){const p=document.createElement('span');p.className='stat-sub';p.textContent=sub;n.append(p);}return n;};
  const billedLabel=document.createElement('span');billedLabel.className='stat-label';billedLabel.textContent='업체가 청구할 금액';
  const shareLabel=document.createElement('span');shareLabel.className='stat-label';shareLabel.append('두 사람이 나눠 낼 금액 ');const tag=document.createElement('span');tag.className='stat-tag';tag.textContent='당사자 부담';shareLabel.append(tag);
  $('totals').replaceChildren(
   stat('stat-main',billedLabel,s.known?amount(s.billed):'미확인',s.known?'업체 서면으로 확인된 청구액':'업체 서면 확인 대기'),
   stat('stat-main',shareLabel,s.allocated?amount(s.seller+s.buyer):'미확인',s.allocated?'양도인 '+amount(s.seller)+' · 양수인 '+amount(s.buyer):'부담 합의 확인 대기'),
   stat('stat-meta','비용 확인 대기',s.waiting+'건')
  );
  $('issues').replaceChildren(...(s.active?s.issues:['선택한 항목이 없습니다. 업체나 양도인에게 물을 장비를 골라주세요.']).map(x=>{const li=document.createElement('li');li.textContent=x;return li;}));
  $('reconcile').hidden=s.active<2;
  if(s.active<2){$('example-content').hidden=true;$('example-toggle').setAttribute('aria-expanded','false');$('example-toggle').textContent='잔금 대조표 예시 보기';}
  if(lastMode) output(lastMode);
 }
 root.addEventListener('input',(ev)=>{
  const t=ev.target,k=t.dataset?.key,d=t.closest('[data-row]');if(!k||!d)return;
  const r=items[+d.dataset.row];change(r,k,t.type==='checkbox'?t.checked:t.value);
  sync(d,r);draw();
 });
 function output(mode){
  lastMode=mode;$('output').hidden=false;$('feedback').textContent='';
  const selected=items.filter(r=>r.used&&r.status!=='na');
  const lines=selected.map(r=>'• '+r.name+(r.vendor?' ('+r.vendor+')':'')+': '+prompts[r.status]+(r.note?' 확인할 내용: '+r.note:''));
  const ask=['매장 양도양수 전에 아래 계약의 업체 서면 확인을 부탁드립니다.',...lines,'실제 청구 대상·금액·처리기한과 양도인/양수인 간 부담은 별도로 확인하겠습니다.'];
  const draftCost=(r)=>{
   if(r.group.trim())return '묶음 청구 [청구서 단위 확인 후 작성]';
   const row=summarize([r]), n=won(r.amount);
   if(!row.allocated)return '부담자·금액 [증빙·합의 확인 후 작성]';
   if(n===0)return '업체 서면 확인 청구액 '+amount(0);
   return '업체 청구 '+party[r.billed]+' '+amount(n)+' · 당사자 합의 양도인 '+amount(row.seller)+' / 양수인 '+amount(row.buyer);
  };
  const draft=['[권리금 계약 협의용 · 서면 확인과 합의 후 기재]',...selected.map(r=>'• '+r.name+': 처리 방식 '+(r.status==='unknown'?'[확인 대기]':statuses[r.status]+'(검토 중)')+' / 비용 항목 '+(r.fee||'[확인 대기]')+' / '+draftCost(r)+' / 처리기한 '+(r.due||'[확인 대기]')),'업체 서면 확인 전인 항목은 잔금 전에 다시 확인하고 처리 방법을 별도 서면 합의합니다. 이 초안은 업체 승인이나 법률 검토를 대신하지 않습니다.'];
  $('output-title').textContent=mode==='ask'?'양도인·업체 문의 문구':'권리금 특약 협의 초안';
  $('message').value=selected.length?(mode==='ask'?ask:draft).join('\n'):'먼저 확인할 장비를 하나 이상 선택해 주세요.';
  $('copy').disabled=!selected.length;
 }
 $('example-toggle').addEventListener('click',()=>{
  const section=$('example-content'),button=$('example-toggle');
  section.hidden=!section.hidden;
  button.setAttribute('aria-expanded',String(!section.hidden));
  button.textContent=section.hidden?'잔금 대조표 예시 보기':'잔금 대조표 예시 닫기';
 });
 $('ask').addEventListener('click',()=>output('ask'));
 $('draft').addEventListener('click',()=>output('draft'));
 $('copy').addEventListener('click',async()=>{
  const m=$('message');
  try{await navigator.clipboard.writeText(m.value);$('feedback').textContent='복사했습니다.';}catch{m.focus();m.select();let ok=false;try{ok=document.execCommand('copy');}catch{}$('feedback').textContent=ok?'복사했습니다.':'문구를 선택했습니다. 휴대폰의 복사 메뉴를 이용하세요.';}
 });
 draw();
}
