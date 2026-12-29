// 하루 한 장을 이미지로 그립니다. 서버로 보내지 않고 이 기기 안에서만 만듭니다.
const EN=['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
const WD='일월화수목금토', SERIF='"Noto Serif KR","AppleMyungjo",serif', SAY='"Pretendard Variable",Pretendard,"Apple SD Gothic Neo",sans-serif', BIG='Anton,Impact,sans-serif';
const C={wall:'#b7cdb6',dot:'#a5bfa5',paper:'#f3f1e6',under:'#dcdac9',under2:'#c3c6b2',main:'#14603a',tin:'#0f4a2c',tin1:'#2f7a52',tin2:'#093220',ink:'#111',red:'#b8281c',blue:'#1f3fae'};
const TORN1='M0 0H350V19l-9 4-13-5-17 6-20-4-11 4-24-6-19 3-15-4-22 7-18-5-26 3-13-6-21 5-17-3-25 6-14-6-23 4-16-5-19 6z', TORN2='M0 0H350V11l-14 5-22-5-16 4-28-5-20 6-25-5-19 3-30-4-17 6-24-5-21 3-26-5-18 6-23-5-27 4z';
export const SIZES={feed:[1080,1350,196],story:[1080,1920,264]};

function wrap(x,text,max){
  const out=[];let line='';
  for(const w of text.split(' ')){
    const t=line?line+' '+w:w;
    if(x.measureText(t).width<=max){line=t;continue}
    if(line)out.push(line);line='';
    for(const c of w){if(line&&x.measureText(line+c).width>max){out.push(line);line=c}else line+=c}
  }
  if(line)out.push(line);return out;
}
// 두 줄에 들어갈 때까지 글자를 줄이고, 줄 길이를 고르게 나눕니다.
function fitText(x,text,max){
  let n=24,lines;
  for(;;n--){x.font=`300 ${n}px ${SAY}`;lines=wrap(x,text,max);if(lines.length<=2||n<=16)break}
  for(let w=max-6;w>max*.45;w-=6){const l=wrap(x,text,w);if(l.length>lines.length)break;lines=l}
  return {n,lines};
}
export async function makeImage({date,text,lunar,ganji,size='feed'}){
  const [W,H,N]=SIZES[size], all=text+'0123456789年月日요오늘의한마디음력윤달'+WD+ganji+lunar;
  await Promise.race([Promise.all([`400 100px Anton`,`900 30px "Noto Serif KR"`,`600 14px "Noto Serif KR"`,`300 20px "Pretendard Variable"`,`700 13px "Pretendard Variable"`].map(f=>document.fonts.load(f,all+EN.join('')).catch(()=>{}))),new Promise(r=>setTimeout(r,6000))]);
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;
  const x=cv.getContext('2d'), SW=350, top=72, body=350+N*1.02, tall=top+body, k=Math.min(W/(SW+44),(size==='story'?H-400:H)/(tall+(size==='story'?0:44)));
  const rect=(c,a,b,w,h)=>{x.fillStyle=c;x.fillRect(a,b,w,h)};
  const put=(t,a,b,font,color,align='left')=>{x.font=font;x.fillStyle=color;x.textAlign=align;x.fillText(t,a,b)};
  // 벽
  rect(C.wall,0,0,W,H);x.strokeStyle=C.dot;x.lineWidth=1.5*k;x.beginPath();
  for(let a=(W/2)%(26*k)-26*k;a<W+26*k;a+=26*k)for(let b=13*k;b<H+13*k;b+=26*k){x.moveTo(a,b-6*k);x.lineTo(a,b+6*k);x.moveTo(a-6*k,b);x.lineTo(a+6*k,b)}
  x.stroke();
  x.translate((W-SW*k)/2,(H-tall*k)/2);x.scale(k,k);x.textBaseline='alphabetic';
  // 줄과 못
  x.strokeStyle='#6b7566';x.lineWidth=2.5;x.beginPath();x.moveTo(SW/2-79,36);x.lineTo(SW/2,7);x.lineTo(SW/2+79,36);x.stroke();
  for(const [a,b,r,c] of [[0,8,7,'#4d5148'],[-2,6,2.5,'#c3c7ba']]){x.fillStyle=c;x.beginPath();x.arc(SW/2+a,b,r,0,7);x.fill()}
  // 종이
  rect(C.under2,7,top+9,SW,body);rect(C.under,3,top+4,SW,body);rect(C.paper,0,top,SW,body);
  const day=date.getDate(), tone=[C.red,C.main,C.main,C.main,C.main,C.main,C.blue][date.getDay()];
  x.save();x.translate(0,top-1);x.fillStyle=C.under;x.fill(new Path2D(TORN1));x.fillStyle='#ebe9dc';x.fill(new Path2D(TORN2));x.restore();
  // 윗단
  rect(C.tin,-8,34,SW+16,38);rect(C.tin1,-8,34,SW+16,5);rect(C.tin2,-8,67,SW+16,5);
  for(const a of [92,SW-138]){rect('#59605a',a,55,46,2);rect('#c4c9bd',a,50,46,5)}
  let y=top+56;
  put(`${date.getFullYear()}年`,20,y,`900 18px ${SERIF}`,C.main);put(`${date.getMonth()+1}月`,SW/2,y+3,`900 32px ${SERIF}`,C.main,'center');put(EN[date.getMonth()],SW-20,y-1,`700 13px ${SAY}`,C.main,'right');
  rect(C.main,20,top+70,SW-40,3);
  // 날짜. 뒤에 내일 숫자가 비칩니다.
  const next=new Date(date.getFullYear(),date.getMonth(),day+1).getDate(), m=(x.font=`400 ${N}px ${BIG}`,x.measureText('0')), h=m.actualBoundingBoxAscent, base=top+73+(N*1.02+h)/2;
  x.globalAlpha=.05;put(String(next),SW/2+7,base+6,`400 ${N}px ${BIG}`,C.main,'center');x.globalAlpha=1;
  put(String(day),SW/2,base,`400 ${N}px ${BIG}`,tone,'center');
  y=top+73+N*1.02;rect(C.main,20,y,SW-40,1.5);rect(C.main,20,y+57,SW-40,1.5);
  const f14=`600 14px ${SERIF}`;
  lunar.split('\n').forEach((t,i)=>put(t,20,y+25+i*20,f14,C.main));ganji.split('\n').forEach((t,i)=>put(t,SW-20,y+25+i*20,f14,C.main,'right'));
  put(WD[date.getDay()]+'요일',SW/2,y+38,`900 26px ${SERIF}`,tone,'center');
  // 한마디
  const area=y+58.5, foot=top+body-58, {n,lines}=fitText(x,text,SW-24), lh=n*1.55;
  lines.forEach((t,i)=>put(t,SW/2,(area+foot)/2-lines.length*lh/2+lh*(i+.5)+n*.35,`300 ${n}px ${SAY}`,C.ink,'center'));
  // 상호 자리
  rect(C.main,0,foot,SW,58);put('오늘의 한마디',SW/2,foot+37,`900 21px ${SERIF}`,C.paper,'center');
  return new Promise((ok,no)=>cv.toBlob(b=>b?ok(b):no(new Error('blob')),'image/png'));
}
