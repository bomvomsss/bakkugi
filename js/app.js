"use strict";
{
const ed=document.getElementById('ed'), rulesEl=document.getElementById('rules');
const optCase=document.getElementById('optCase'), optWord=document.getElementById('optWord');
const undoBtn=document.getElementById('undo'), sumEl=document.getElementById('sum'), statEl=document.getElementById('stat');
const KEY='fmt-replace-v1';
let rules=[{f:'고객',r:'회원'},{f:'',r:''}], history=[];
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&Array.isArray(s.rules)&&s.rules.length){rules=s.rules;optCase.checked=!!s.c;optWord.checked=!!s.w}}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({rules,c:optCase.checked,w:optWord.checked}))}catch(e){}};

const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reEsc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const BLK=/^(P|DIV|LI|H[1-6]|TD|TH|BLOCKQUOTE|PRE|DT|DD|CAPTION)$/;
function blockOf(n){let p=n.parentNode;while(p&&p!==ed&&!BLK.test(p.nodeName))p=p.parentNode;return p}
// 같은 문단(블록) 안의 텍스트 노드끼리 묶기: 굵게/색 등으로 쪼개진 단어도 찾을 수 있게
function groups(){
  const out=[],w=document.createTreeWalker(ed,NodeFilter.SHOW_TEXT);let cur=null,blk=null,n;
  while(n=w.nextNode()){const b=blockOf(n);if(!cur||b!==blk){cur=[];out.push(cur);blk=b}cur.push(n)}
  return out;
}
function makeRe(f){
  if(!f)return null;let src=reEsc(f);
  if(optWord.checked)src='(?<![\\p{L}\\p{N}_])'+src+'(?![\\p{L}\\p{N}_])';
  return new RegExp(src,'gu'+(optCase.checked?'':'i'));
}
function matches(g,re){
  const starts=[];let t='';for(const n of g){starts.push(t.length);t+=n.data}
  const ms=[];re.lastIndex=0;let m;
  while(m=re.exec(t)){if(!m[0].length){re.lastIndex++;continue}ms.push([m.index,m.index+m[0].length])}
  return {starts,ms};
}
const at=(g,starts,pos,end)=>{for(let i=g.length-1;i>=0;i--){if(end?starts[i]<pos:starts[i]<=pos)return i}return 0};

function highlight(){
  const ranges=[];let total=0;
  rules.forEach((r,i)=>{
    const re=makeRe(r.f);let c=0;
    if(re)for(const g of groups()){const {starts,ms}=matches(g,re);c+=ms.length;
      for(const [s,e] of ms){const a=at(g,starts,s),b=at(g,starts,e,true),rg=document.createRange();
        rg.setStart(g[a],s-starts[a]);rg.setEnd(g[b],e-starts[b]);ranges.push(rg)}}
    r.n=c;total+=c;
    const el=rulesEl.querySelector(`[data-i="${i}"] .n`);
    if(el)el.innerHTML=r.f?(c?`<b>${c}</b>곳 찾음`:'찾은 곳 없음'):'찾을 단어를 입력하세요';
    const b=rulesEl.querySelector(`[data-i="${i}"] .one`);if(b)b.disabled=!c;
  });
  if(window.CSS&&CSS.highlights){CSS.highlights.set('hit',new Highlight(...ranges))}
  sumEl.textContent=total?`모두 ${total}곳이 바뀝니다.`:'';
  document.getElementById('all').disabled=!total;
  const txt=ed.innerText.replace(/\s+/g,'');statEl.textContent=txt.length?`글자 수 ${txt.length.toLocaleString()} (공백 제외)`:'';
}
function replaceRule(r){
  const re=makeRe(r.f);if(!re)return 0;let count=0;
  for(const g of groups()){
    const {starts,ms}=matches(g,re);count+=ms.length;
    for(let k=ms.length-1;k>=0;k--){
      const [s,e]=ms[k],a=at(g,starts,s),b=at(g,starts,e,true);
      for(let i=b;i>=a;i--){
        const n=g[i],ns=starts[i],ne=ns+n.data.length,from=Math.max(s,ns)-ns,to=Math.min(e,ne)-ns;
        n.data=n.data.slice(0,from)+(i===a?r.r:'')+n.data.slice(to); // 첫 노드의 서식을 그대로 물려받음
      }
    }
  }
  return count;
}
function snapshot(){history.push(ed.innerHTML);if(history.length>50)history.shift();undoBtn.disabled=false}
function run(list){
  snapshot();let c=0;for(const r of list)c+=replaceRule(r);
  if(!c){history.pop();undoBtn.disabled=!history.length}
  highlight();toast(c?`${c}곳을 바꿨습니다.`:'바꿀 곳이 없습니다.');
}

function renderRules(){
  rulesEl.innerHTML=rules.map((r,i)=>`<div class="rule" data-i="${i}">
    <input type="text" class="f" placeholder="찾을 단어" aria-label="찾을 단어 ${i+1}" value="${esc(r.f)}">
    <span class="arr" aria-hidden="true">→</span>
    <input type="text" class="r" placeholder="바꿀 단어" aria-label="바꿀 단어 ${i+1}" value="${esc(r.r)}">
    <button class="x" title="규칙 삭제" aria-label="규칙 ${i+1} 삭제">×</button>
    <div class="meta"><span class="n"></span><button class="sm one">이것만 바꾸기</button></div>
  </div>`).join('');
  highlight();
}
rulesEl.addEventListener('input',e=>{
  const row=e.target.closest('.rule');if(!row)return;const r=rules[+row.dataset.i];
  if(e.target.classList.contains('f'))r.f=e.target.value;else r.r=e.target.value;save();highlight();
});
rulesEl.addEventListener('click',e=>{
  const row=e.target.closest('.rule');if(!row)return;const i=+row.dataset.i;
  if(e.target.classList.contains('x')){rules.splice(i,1);if(!rules.length)rules.push({f:'',r:''});save();renderRules()}
  else if(e.target.classList.contains('one'))run([rules[i]]);
});
rulesEl.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('input')){e.preventDefault();run(rules)}});
document.getElementById('add').onclick=()=>{rules.push({f:'',r:''});save();renderRules();rulesEl.lastElementChild.querySelector('.f').focus()};
document.getElementById('all').onclick=()=>run(rules);
[optCase,optWord].forEach(o=>o.onchange=()=>{save();highlight()});
undoBtn.onclick=()=>{if(!history.length)return;ed.innerHTML=history.pop();undoBtn.disabled=!history.length;highlight();toast('되돌렸습니다.')};
document.getElementById('clear').onclick=()=>{if(ed.innerHTML.trim())snapshot();ed.innerHTML='';hideSample();highlight();ed.focus()};
const hideSample=()=>{const s=document.getElementById('sampleNote');if(s)s.remove()};
let t;ed.addEventListener('input',()=>{clearTimeout(t);t=setTimeout(highlight,150)});
ed.addEventListener('paste',()=>{snapshot();hideSample();setTimeout(highlight,0)});

document.getElementById('copy').onclick=async()=>{
  if(!ed.innerText.trim()){toast('복사할 내용이 없습니다.');return}
  const html='<meta charset="utf-8">'+ed.innerHTML,text=ed.innerText;
  try{
    await navigator.clipboard.write([new ClipboardItem({'text/html':new Blob([html],{type:'text/html'}),'text/plain':new Blob([text],{type:'text/plain'})})]);
    toast('서식을 유지한 채 복사했습니다. 원하는 곳에 붙여넣으세요.');
  }catch(err){
    // 대체 방법: 편집 영역 전체를 선택해 복사
    const sel=getSelection(),rg=document.createRange();rg.selectNodeContents(ed);sel.removeAllRanges();sel.addRange(rg);
    let ok=false;try{ok=document.execCommand('copy')}catch(e){}
    if(ok){sel.removeAllRanges();toast('서식을 유지한 채 복사했습니다.')}
    else toast('자동 복사가 막혔습니다. 전체 선택된 상태이니 Ctrl+C(⌘C)를 누르세요.');
  }
};
function toast(m){const el=document.getElementById('toast');el.textContent=m;el.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove('on'),2600)}
renderRules();
}
