const $=id=>document.getElementById(id), form=$('form'), rows=$('rows');
const won=n=>n===null?'미확인':n.toLocaleString('ko-KR')+'원';
function render(){
 $('copied').textContent='';
 const data=Object.fromEntries(new FormData(form));data.rows=[...rows.children].map(row=>Object.fromEntries([...row.querySelectorAll('[data-key]')].map(field=>[field.dataset.key,field.value])));
 $('question').value='해지 기준일과 업체 제시액에 포함된 항목, 별도로 청구할 금액·청구처·납부일을 서면으로 알려주세요. '+(data.bundled==='yes'?'일체형이라면 기기와 서비스의 금액을 나눌 수 없는지, 기기 잔금이 따로 청구되는지만 확인 부탁드립니다. ':'서비스 위약금, 기기 잔금, 철거·회수비, 부가세가 각각 포함되는지 알려주세요. ')+'대당 금액은 수량과 합계도 알려주시고, 반환금은 같은 청구서에서 차감되는지 별도 반환인지와 예정일을 알려주세요.';
 const result=calculate(data), totals=$('totals');totals.replaceChildren();
 for(const [label,value] of [['이미 낸 돈',result.paid],['업체 안내 총액',result.quote],['앞으로 낼 돈 (입력 기준)',result.due]]){
  const box=document.createElement('div'),strong=document.createElement('strong');box.textContent=label;strong.textContent=won(value);box.append(strong);totals.append(box);
 }
 function list(id,items){const el=$(id);el.replaceChildren(...items.map(s=>{const li=document.createElement('li');li.textContent=s;return li}))}
 list('refunds',result.refunds.map(r=>r.label+' '+won(r.value)+' · '+({later:'별도 환급 (납부액과 따로 표시)',credit:'같은 청구서 차감',unknown:'지급 방식 미확인'}[r.status]||'지급 방식 미확인')));
 list('warnings',result.warnings.length?result.warnings:['입력 내용에서 계산을 막는 항목은 없습니다. 기재되지 않은 비용은 업체에 확인하세요.']);
}
function addRow(data={}){
 const row=document.createElement('div');row.className='row';
 row.innerHTML='<label>항목 이름<input data-key="label" maxlength="45" placeholder="예: 철거비"></label><label>종류<select data-key="type"><option value="charge">추가 비용</option><option value="refund">환급</option></select></label><label>금액<input data-key="value" inputmode="numeric"></label><label>단위<select data-key="unit"><option value="total">전체</option><option value="each">대당</option></select></label><label>대수<input data-key="count" inputmode="numeric"></label><label>처리 상태<select data-key="status"></select></label><button type="button">항목 삭제</button>';
 const field=k=>row.querySelector('[data-key="'+k+'"]');
 function modes(reset){const s=field('status'), previous=reset?'unknown':s.value;const options=field('type').value==='refund'?{unknown:'미확인',later:'별도 입금',credit:'같은 청구서에서 차감'}:{unknown:'미확인',included:'업체 총액에 포함',separate:'별도 청구'};s.replaceChildren(...Object.entries(options).map(([v,t])=>new Option(t,v)));s.value=Object.hasOwn(options,previous)?previous:'unknown'}
 for(const [key,val] of Object.entries(data))if(key!=='status')field(key).value=val;
 modes();if(data.status)field('status').value=data.status;
 field('type').addEventListener('change',()=>modes(true));
 field('unit').addEventListener('change',()=>{field('count').disabled=field('unit').value!=='each';if(field('count').disabled)field('count').value=''});
 field('count').disabled=field('unit').value!=='each';
 row.querySelector('button').onclick=()=>{row.remove();render()};rows.append(row);
}
const examples=[
 {quote:'780000',rows:[{label:'별도 환급',type:'refund',value:'200000',status:'later'}]},
 {quote:'288000',penalty:'120000',penaltyMode:'included',device:'168000',deviceMode:'included',rows:[{label:'별도 환급',type:'refund',value:'300000',status:'later'}]},
 {quote:'350000',rows:[{label:'기기 회수비',value:'30000',unit:'each',status:'separate'}]}
];
form.addEventListener('input',render);form.addEventListener('change',render);form.addEventListener('submit',e=>e.preventDefault());
function fill(d={}){form.reset();rows.replaceChildren();for(const [k,v] of Object.entries(d))if(k!=='rows')form.elements.namedItem(k).value=v;(d.rows||[{}]).forEach(addRow);render()}
$('add').onclick=()=>{addRow();rows.lastElementChild.querySelector('input').focus()};
$('reset').onclick=()=>fill();for(const button of document.querySelectorAll('[data-example]'))button.onclick=()=>fill(examples[Number(button.dataset.example)]);
$('copy').onclick=async()=>{const s=$('copied');try{await navigator.clipboard.writeText($('question').value);s.dataset.state='ok';s.textContent='복사했어요. 붙여넣을 곳에 그대로 붙여 주세요.'}catch{$('question').focus();$('question').select();$('question').setSelectionRange(0,$('question').value.length);s.dataset.state='fail';s.textContent='자동 복사가 안 됐어요. 선택된 문구를 길게 눌러 직접 복사해 주세요.'}};
fill();
