const f=document.querySelector('#f'),q=document.querySelector('#questions'),result=document.querySelector('#result');
const endQuestion='서비스가 실제로 끝나는 날짜(해지 효력일)와 마지막 자동이체 예정일을 각각 알려주시고, 마지막에 빠져나갈 금액이 어느 기간의 이용료와 어떤 항목에 대한 것인지 서면으로 확인해 주세요.';
const money=n=>new Intl.NumberFormat('ko-KR').format(n)+'원';
function review(x){
 const n=k=>/^\d+$/.test(x[k]??'')&&Number.isSafeInteger(Number(x[k]))?Number(x[k]):null;
 const held=n('held'),total=n('total'),install=n('install'),quote=n('quote');
 const eligible=x.type==='dispatch'&&x.verified&&x.clause?.trim()&&held!==null&&total>0&&held<=total&&install!==null;
 const ref=eligible?(held<180?install:Math.round(install*(total-held)/total)):null;
 const questions=[endQuestion,'제 계약에 적용되는 약관의 버전과 조항, 해지 청구 항목별 금액 및 산식을 서면으로 보내 주세요.'];
 if(x.type!=='dispatch')questions.push('계약이 관제·출동 포함인지, CCTV 단독인지와 장비 소유·반납 조건을 알려 주세요.');
 if(x.basis!=='known')questions.push('각 금액의 부가세 포함 여부와 할인 전·후 중 어느 금액을 기준으로 계산했는지 알려 주세요.');
 questions.push('설치비를 실제로 면제했는지, 면제액·계약일수·보유일수와 환수 산식을 확인해 주세요.');
 const status=x.type==='cctv'?'CCTV 단독: 계산하지 않음':x.type==='dispatch'?'관제·출동 포함: 설치비 환수 조항만 조건부 확인':'계약 종류 미확인: 계산 보류';
 return {ref,questions:questions.join('\n\n'),text:[status,'업체 견적: '+(quote===null?'미입력':money(quote))+(x.items?.trim()?' ('+x.items.trim()+')':''),ref===null?'설치비 참고액: 보류':'설치비 항목만 조건부 참고: '+money(ref)+' (업체 총액과 직접 비교 불가)',x.basis!=='known'?'부가세·할인 미확인: 이용료 및 합계 검토 보류':'이용료·위약금 및 합계: 항목별 근거 확인 필요'].join('\n')};
}
function render(){const r=review(Object.fromEntries(new FormData(f)));q.value=r.questions;result.textContent=r.text;}
f.addEventListener('input',render);
f.addEventListener('submit',e=>e.preventDefault());
document.querySelector('#copy').onclick=async()=>{const s=document.querySelector('#copyStatus');try{await navigator.clipboard.writeText(q.value);s.textContent='질문을 복사했어요.'}catch{q.focus();q.select();s.textContent='선택된 문구를 복사해 주세요.'}};
for(const b of document.querySelectorAll('[data-example]')) b.onclick=()=>{for(const [k,v] of Object.entries({type:'dispatch',clause:'가상 예시 조항',held:b.dataset.example,total:'360',install:'360000'})) f.elements[k].value=v;f.elements.verified.checked=true;render();result.scrollIntoView({block:'nearest'});};
render();
