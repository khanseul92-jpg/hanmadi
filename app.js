import {get,put,load,shareText} from './phone.js';

try{await load()}catch(e){document.querySelector('#fail').hidden=false;document.querySelectorAll('section').forEach(x=>x.hidden=true);document.querySelector('nav').hidden=true;throw e}

const MAX=50, KEY='haru.records.v1', DRAFT='haru.draft.v1', SORT='haru.sort.v1';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const D='일월화수목금토';
const pad=n=>String(n).padStart(2,'0');
const key=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const day=k=>{const[y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d)};
const tone=d=>['sun','','','','','','sat'][d.getDay()];
const seg=window.Intl&&Intl.Segmenter?new Intl.Segmenter('ko',{granularity:'grapheme'}):null;
const len=s=>seg?[...seg.segment(s)].length:[...s].length;
const clean=s=>s.normalize('NFC').replace(/\s+/g,' ').trim();
// 기록은 { "2026-12-16": "문장" } 형태로 이 기기의 브라우저에만 남습니다.
const read=()=>{try{const o=JSON.parse(get(KEY)||'{}');return o&&typeof o==='object'?o:{}}catch{return {}}};

let finding=false, editing=false, real=read(), demo=null, mode='write', today=key(new Date()), view='today', shown=100, sort=get(SORT)||'cal', month=today.slice(0,7), open=null, pending=null, tt;
const ORDER='haru.order.v1';let order=sort==='cal'?(get(ORDER)==='old'?'old':'new'):sort;
const recs=()=>demo||real;

const BK='haru.backup.v1';
function drawBk(){
  const n=Object.keys(real).length, last=get(BK), m=$('#bk-msg');
  $('#bk-save').disabled=!n;m.className='';
  if(!n){m.textContent='기록은 이 폰에만 있어요. 폰을 바꿨다면 백업해 둔 txt를 불러오세요.';return}
  if(!last){m.className='warn';m.textContent='아직 백업하지 않았어요. txt로 저장해 두면 브라우저를 정리하거나 폰을 바꿔도 되살릴 수 있어요.';return}
  const days=Math.round((day(today)-day(last))/864e5);
  if(days>=30){m.className='warn';m.textContent=`마지막 백업이 ${days}일 전이에요. 새로 저장해 두세요.`;return}
  m.textContent=`마지막 백업 ${last.replace(/-/g,'.')}. 기록은 이 폰에만 있어요.`;
}
const toast=m=>{const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,3500)};
const grow=()=>{const t=$('#txt');t.style.height='auto';t.style.height=t.scrollHeight+'px'};

function count(){
  const n=len(clean($('#txt').value));
  $('#cnt').textContent=n>MAX?`${n-MAX}자만 줄여 주세요 (${n}/${MAX})`:`${n}/${MAX}`;
  $('#cnt').className='cnt'+(n>MAX?' sun':'');
  $('#preview').disabled=!n||n>MAX;
}
// 음력과 간지. 음력을 모르는 브라우저에서는 그 칸만 비워 둡니다.
const EN=['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
const JI=['쥐','소','호랑이','토끼','용','뱀','말','양','원숭이','닭','개','돼지'];
function lunar(d){
  try{
    const f=new Intl.DateTimeFormat('en-u-ca-dangi',{month:'numeric',day:'numeric'});
    if(f.resolvedOptions().calendar!=='dangi')return '';
    const p=Object.fromEntries(f.formatToParts(d).map(x=>[x.type,x.value])), m=parseInt(p.month), n=parseInt(p.day);
    return m&&n?`음력${/bis/i.test(p.month)?' 윤달':''}\n${m}월 ${n}일`:'';
  }catch{return ''}
}
function ganji(d){
  const n=(Math.round(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)+17)%60;
  return `${'甲乙丙丁戊己庚辛壬癸'[n%10]}${'子丑寅卯辰巳午未申酉戌亥'[n%12]}日\n${JI[n%12]}의 날`;
}
function leaf(d){
  $('#yr').textContent=`${d.getFullYear()}年`;$('#mo').textContent=`${d.getMonth()+1}月`;$('#en').textContent=EN[d.getMonth()];
  $('#num').className='num '+tone(d);$('#num').textContent=d.getDate();
  $('#ghost').textContent=new Date(d.getFullYear(),d.getMonth(),d.getDate()+1).getDate();
  $('#wd').className='wd '+tone(d);$('#wd').textContent=D[d.getDay()]+'요일';
  $('#lunar').textContent=lunar(d);$('#ganji').textContent=ganji(d);
}
function drawToday(){
  const d=day(today), done=Object.hasOwn(real,today);
  if(!done)editing=false;
  if(done&&!editing)mode='done';else if(mode==='done')mode='write';
  leaf(d);
  const w=mode==='write';
  $('#txt').hidden=!w;$('#shown').hidden=w;$('#cnt').hidden=mode==='done';
  $('#shown').textContent=mode==='done'?real[today]:clean($('#txt').value);
  $('#b-write').hidden=mode==='done';$('#fix').hidden=mode!=='done';
  $('#quit').hidden=!editing;$('#preview').textContent=editing?'다시 등록하기':'등록하기';$('#v-today .sheet').classList.toggle('dim',editing&&w);
  $('#msg').textContent=mode==='done'?'오늘의 한마디를 남겼어요':'오늘의 한마디';
  if(w){count();grow()}
}
const shift=(m,n)=>key(new Date(+m.slice(0,4),+m.slice(5)-1+n,1)).slice(0,7);
function drawCal(){
  const ks=Object.keys(recs()).sort(), last=today.slice(0,7), first=ks.length&&ks[0].slice(0,7)<last?ks[0].slice(0,7):last;
  if(month<first)month=first;if(month>last)month=last;
  if(!open||!open.startsWith(month)||!Object.hasOwn(recs(),open))open=ks.filter(k=>k.startsWith(month)).pop()||null;
  const [y,m]=month.split('-').map(Number), n=new Date(y,m,0).getDate(), box=$('#days');
  $('#m-name').textContent=`${y}년 ${m}월`;$('#m-prev').disabled=month<=first;$('#m-next').disabled=month>=last;
  box.replaceChildren();
  [...D].forEach((c,i)=>{const b=document.createElement('b');b.textContent=c;b.className=i?i===6?'sat':'':'sun';box.append(b)});
  for(let i=1;i<=n;i++){
    const k=`${month}-${pad(i)}`, has=Object.hasOwn(recs(),k), now=k===today, b=document.createElement('button');
    b.textContent=i;b.dataset.k=k;
    if(i===1)b.style.gridColumnStart=new Date(y,m-1,1).getDay()+1;
    b.className=[has&&'has',now&&'now',k===open&&'sel',k>today&&'later'].filter(Boolean).join(' ');
    b.setAttribute('aria-label',`${m}월 ${i}일${now?', 오늘':''}, ${has?'기록 있음':'기록 없음'}`);
    if(now)b.setAttribute('aria-current','date');
    if(has){b.setAttribute('aria-pressed',k===open);b.onclick=()=>{openDay(k);$(`#days [data-k="${k}"]`)?.focus();$('#leaf').scrollIntoView({block:'nearest',behavior:'smooth'})}}
    else if(now&&!demo)b.onclick=()=>{view='today';draw();scrollTo(0,0)};
    else b.disabled=true;
    box.append(b);
  }
  $('#m-sum').textContent=`이달의 한마디 ${ks.filter(k=>k.startsWith(month)).length}개`;
  fillLeaf();
}
function fillLeaf(){
  $('#leaf').hidden=!open;if(!open)return;
  const ks=Object.keys(recs()).sort(), i=ks.indexOf(open), d=day(open);
  $('#d-say').textContent=recs()[open];$('#leaf').setAttribute('aria-label',`${d.getMonth()+1}월 ${d.getDate()}일의 한마디`);
  $('#d-prev').disabled=i===0;$('#d-next').disabled=i===ks.length-1;
}
function openDay(k){if(!Object.hasOwn(recs(),k))return;open=k;month=k.slice(0,7);drawCal()}
function turn(n){const ks=Object.keys(recs()).sort(),k=ks[ks.indexOf(open)+n];if(k)openDay(k)}
function drawList(){
  drawBk();
  const isCal=sort==='cal';
  $('#s-cal').setAttribute('aria-pressed',isCal);$('#s-all').setAttribute('aria-pressed',!isCal);$('#bar').hidden=isCal;$('#sbar').hidden=isCal||finding;$('#fbar').hidden=isCal||!finding;
  $('#cal').hidden=!isCal||!Object.keys(recs()).length;
  $('#list').hidden=!$('#cal').hidden;$('#leaf').hidden=true;
  if(!$('#cal').hidden)drawCal();
  const all=Object.keys(recs()).sort(), q=isCal?'':clean($('#find').value).toLowerCase();
  if(sort!=='old')all.reverse();
  const hit=all.filter(k=>!q||recs()[k].toLowerCase().includes(q)), box=$('#list');
  $('#s-new').setAttribute('aria-pressed',sort==='new');$('#s-old').setAttribute('aria-pressed',sort==='old');
  $('#tools').hidden=!all.length;$('#more').hidden=isCal||hit.length<=shown;box.replaceChildren();
  if(!hit.length){
    $('#bar').hidden=true;
    const e=document.createElement('div');e.className='empty';
    if(all.length)e.textContent='찾는 말이 들어간 한마디가 없어요.';
    else{e.append('등록한 한마디가 여기에 모여요.',document.createElement('br'));const b=document.createElement('button');b.textContent='예시로 둘러보기';b.onclick=demoOn;e.append(b)}
    box.append(e);return;
  }
  let cur='',ol;
  for(const k of hit.slice(0,shown)){
    const d=day(k),m=k.slice(0,7);
    if(m!==cur){const h=cur?document.createElement('h3'):$('#bar-m');cur=m;h.textContent=`${d.getFullYear()}년 ${d.getMonth()+1}월`;ol=document.createElement('ol');h.id?box.append(ol):box.append(h,ol)}
    const li=document.createElement('li'),t=document.createElement('time'),s=document.createElement('small'),p=document.createElement('p');
    t.dateTime=k;t.className=tone(d);s.textContent=D[d.getDay()];t.append(d.getDate(),s);p.textContent=recs()[k];li.append(t,p);ol.append(li);
  }
}
function draw(){
  document.body.dataset.view=view;
  for(const v of ['today','list'])$('#v-'+v).hidden=v!==view;
  $$('nav button').forEach(b=>b.dataset.v===view?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  $$('[data-demo]').forEach(e=>e.hidden=!demo);
  ({today:drawToday,list:drawList})[view]();
}
function demoOn(){
  const s=['서두르지 않아도 결국 도착한다','거절도 나를 돌보는 일이다','오늘은 커피보다 산책이 나았다','잘하려는 마음을 조금 내려놓자','먼저 연락해 준 친구가 고마웠다','미뤄 둔 일을 끝내니 잠이 온다','완벽한 시작보다 꾸준한 하루','혼자 있는 시간이 필요했던 날','작게 시작해도 시작은 시작이다','비교를 멈추니 숨이 쉬어진다','모르는 건 모른다고 말하기','오래 걸은 만큼 생각이 줄었다'];
  demo={};const n=new Date();
  for(let i=0;i<40;i++)if(i%5!==3)demo[key(new Date(n.getFullYear(),n.getMonth(),n.getDate()-i))]=s[i*7%12];
  shown=100;draw();
}

$('#txt').value=get(DRAFT)||'';
$('#txt').addEventListener('input',()=>{if(!editing)put(DRAFT,$('#txt').value);count();grow()});
$('#txt').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229){e.preventDefault();$('#txt').blur()}});
$('#preview').onclick=()=>{if(!editing){$('#save').onclick();return}mode='check';drawToday();$('#swap-s').textContent=clean($('#txt').value);$('#swap').showModal()};
const stopEdit=()=>{editing=false;$('#txt').value='';for(const p of $$('.pop'))if(p.open)p.close()};
$('#edit').onclick=()=>{
  tick();real=read();if(!Object.hasOwn(real,today)){drawToday();return}
  editing=true;mode='write';put(DRAFT,'');$('#txt').value=real[today];drawToday();$('#txt').focus();
};
$('#quit').onclick=()=>$('#keep').showModal();
$('#keep-no').onclick=()=>{$('#keep').close();$('#txt').focus()};
$('#keep-yes').onclick=()=>{stopEdit();mode='done';drawToday()};
$('#back').onclick=()=>$('#swap').close();
$('#swap').addEventListener('close',()=>{if(mode==='check'){mode='write';drawToday();$('#txt').focus()}});
$('#save').onclick=async()=>{
  const now=key(new Date());
  if(now!==today){const was=editing;tick();if(!was)toast('자정이 지나 날짜가 바뀌었어요. 다시 확인해 주세요.');return}
  real=read();
  if(Object.hasOwn(real,today)&&!editing){drawToday();toast('오늘의 한마디는 이미 등록되어 있어요.');return}
  const t=clean($('#txt').value);if(!t||len(t)>MAX)return;
  const next={...real,[today]:t};
  if(!await put(KEY,JSON.stringify(next))){$('#swap').close();toast('저장하지 못했어요. 폰의 저장 공간을 확인해 주세요.');return}
  real=next;stopEdit();put(DRAFT,'');drawToday();
};
$$('nav button').forEach(b=>b.onclick=()=>{view=b.dataset.v;draw();scrollTo(0,0)});
const endFind=()=>{finding=false;$('#find').value='';shown=100};
const setSort=v=>{sort=v;put(SORT,v);if(v==='cal')endFind();else{order=v;put(ORDER,v)}drawList()};
$('#s-cal').onclick=()=>setSort('cal');$('#s-all').onclick=()=>setSort(order);
$('#f-open').onclick=()=>{finding=true;drawList();$('#find').focus()};
$('#f-no').onclick=()=>{endFind();drawList();$('#f-open').focus()};
$('#find').addEventListener('keydown',e=>{if(e.isComposing||e.keyCode===229)return;if(e.key==='Escape'){e.preventDefault();$('#f-no').click()}if(e.key==='Enter')$('#find').blur()});
$('#m-prev').onclick=()=>{month=shift(month,-1);drawCal()};
$('#m-next').onclick=()=>{month=shift(month,1);drawCal()};
$('#d-prev').onclick=()=>turn(-1);$('#d-next').onclick=()=>turn(1);
$('#leaf').addEventListener('keydown',e=>{if(e.key==='ArrowLeft')turn(-1);if(e.key==='ArrowRight')turn(1)});
$('#s-new').onclick=()=>setSort('new');
$('#s-old').onclick=()=>setSort('old');
$('#find').oninput=()=>{shown=100;drawList()};
$('#more').onclick=()=>{shown+=100;drawList()};
$$('[data-demo-off]').forEach(b=>b.onclick=()=>{demo=null;draw()});
$('#load').onclick=()=>$('#pick').click();
$('#bk-save').onclick=async()=>{
  real=read();const ks=Object.keys(real).sort();if(!ks.length)return;
  const text=`오늘의 한마디 백업\n저장한 날: ${today}\n기록 수: ${ks.length}개\n\n[기록]\n${ks.map(k=>`${k} (${D[day(k).getDay()]}) | ${real[k]}`).join('\n')}\n`;
  try{await shareText(`오늘의한마디_백업_${today}.txt`,'\ufeff'+text)}catch(e){if(!/cancel/i.test(e?.message||''))toast('파일을 내보내지 못했어요.');return}
  await put(BK,today);drawBk();toast('백업 파일을 내보냈어요.');
};
$('#pick').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  let text;try{text=await f.text()}catch{toast('파일을 읽지 못했어요.');return}
  real=read();const add={};let same=0;
  for(const l of text.replace(/^﻿/,'').split(/\r?\n/)){
    const m=l.match(/^\s*(\d{4}-\d{2}-\d{2})\s*(?:\([^)]*\))?\s*\|\s*(.+)$/);if(!m)continue;
    const k=m[1],t=clean(m[2]);
    if(key(day(k))!==k||k>key(new Date())||!t||len(t)>MAX)continue;
    if(Object.hasOwn(real,k))same++;else add[k]=t;
  }
  const n=Object.keys(add).length;
  if(!n){toast(same?'이미 모두 들어 있는 기록이에요.':'불러올 기록을 찾지 못했어요.');return}
  pending=add;$('#askmsg').textContent=`새 기록 ${n}개를 불러올까요? 불러온 뒤에는 지울 수 없어요.${same?` 날짜가 겹치는 ${same}개는 지금 기록을 그대로 둡니다.`:''}`;
  $('#ask').hidden=false;$('#load').hidden=true;
};
const endAsk=()=>{pending=null;$('#ask').hidden=true;$('#load').hidden=false};
$('#no').onclick=endAsk;
$('#yes').onclick=async()=>{
  const next={...pending,...read()},n=Object.keys(pending).length;
  if(!await put(KEY,JSON.stringify(next))){toast('저장하지 못했어요.');return}
  real=next;demo=null;endAsk();draw();toast(`${n}개를 불러왔어요.`);
};
const tick=()=>{const k=key(new Date());if(k!==today){today=k;real=read();if(editing){stopEdit();toast('자정이 지나 어제의 한마디는 더 고칠 수 없어요.')}if(mode==='check')mode='write';draw()}};
setInterval(tick,20000);document.addEventListener('visibilitychange',tick);
addEventListener('resize',()=>{if(view==='today'&&mode==='write')grow()});
document.fonts?.ready.then(()=>{if(view==='today'&&mode==='write')grow()});
draw();
