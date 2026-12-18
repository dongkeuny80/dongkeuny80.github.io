'use strict';
const form = document.querySelector('#calc');
const field = (key) => form.elements.namedItem(key);
const currency = new Intl.NumberFormat('ko-KR');
const inputNames = ['settled', 'cost', 'fees', 'discount'];
const confirmRow = document.querySelector('#nonpositive');
const exampleNote = document.querySelector('#example-note');
const refs = document.querySelector('#references');
const refNote = document.querySelector('#reference-note');
const out = document.querySelector('#result');
const scope = '임대료 같은 고정비는 포함하지 않았어요.';
const examples = {
  profit: {settled:'17,000', cost:'9,000', fees:'2,500', discount:'1,000'},
  loss: {settled:'9,000', cost:'10,000', fees:'2,000', discount:'1,500'}
};
function parse(raw, signed = false) {
  const s = raw.trim();
  if (!s) return {kind:'blank'};
  const pattern = signed ? /^-?(?:\d+|\d{1,3}(?:,\d{3})+)$/ : /^(?:\d+|\d{1,3}(?:,\d{3})+)$/;
  if(!pattern.test(s)) return {kind:'bad'};
  const value = Number(s.replaceAll(',', ''));
  return Number.isSafeInteger(value) && Math.abs(value) <= 999999999999 ? {kind:'valid',value} : {kind:'bad'};
}
function setResult(state,headline,note=scope) {
  out.dataset.state = state;
  document.querySelector('#headline').textContent = headline;
  document.querySelector('#result-note').textContent = note;
}
function render() {
  const data = Object.fromEntries(inputNames.map(k => [k, parse(field(k).value, k === 'settled')]));
  for(const k of inputNames) field(k).setAttribute('aria-invalid', String(data[k].kind==='bad'));
  refNote.textContent = ['fees','discount'].some(k => data[k].kind==='bad') ? '참고 금액은 원 단위 숫자로 적어 주세요. 이 칸은 계산에는 쓰이지 않아요.' : '';
  const {settled,cost} = data;
  const basis = field('basis').value;
  const needs = basis === 'single' && settled.kind === 'valid' && settled.value <= 0;
  confirmRow.hidden = !needs;
  if (basis === 'other') return setResult('hold','합산 입금액이나 입금예정액은 계산할 수 없어요.','배달앱에서 한 주문의 최종 정산액을 확인해 주세요.');
  if (settled.kind === 'bad' || cost.kind === 'bad') return setResult('error','금액을 원 단위 숫자로 다시 입력해 주세요.','예: 17,000 또는 17000. 숫자 사이 공백이나 글자는 빼 주세요.');
  if (basis !== 'single' || settled.kind === 'blank') return setResult('initial','한 주문의 최종 정산액을 선택하고 입력해 주세요.');
  if (needs && !field('confirmed').checked) return setResult('hold','0원 또는 음수 정산액을 다시 확인해 주세요.','한 주문의 최종 확정 금액이 맞으면 확인을 체크하세요.');
  if (cost.kind === 'blank') return setResult('hold','원가 미입력','식재료·포장비를 입력하면 계산할 수 있어요. 모르면 비워두세요.');
  const n = settled.value - cost.value;
  return n < 0 ? setResult('loss', '이 주문은 ' + currency.format(-n) + '원 부족해요.') :
    setResult(n === 0 ? 'zero' : 'profit', '이 주문에서 남은 금액은 ' + currency.format(n) + '원이에요.');
}
form.addEventListener('input', e => {
  if (['settled','basis'].includes(e.target.name)) field('confirmed').checked = false;
  if (e.target.name !== 'confirmed') exampleNote.hidden = true;
  render();
});
form.addEventListener('submit', e => {e.preventDefault(); render();});
form.addEventListener('reset', () => setTimeout(() => {exampleNote.hidden=true; refs.open=false; render();},0));
for (const b of form.querySelectorAll('[data-example]')) b.addEventListener('click', () => {
  for (const [k,v] of Object.entries(examples[b.dataset.example])) field(k).value = v;
  field('basis').value = 'single';
  field('confirmed').checked = false;
  exampleNote.hidden = false;
  render();
});
render();
