// 하루 한 장을 이미지로 그립니다. 서버로 보내지 않고 이 기기 안에서만 만듭니다.
const EN=['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
const WD='일월화수목금토', SERIF='"Noto Serif KR",serif', SAY='"Pretendard Variable",sans-serif', BIG='Anton,sans-serif';
const C={paper:'#f6f3df',main:'#14603a',line:'#b9cdb9',red:'#b8281c',blue:'#1f3fae'};
// 가로, 세로, 종이 너비(배율 기준), 위아래로 비워 둘 여백
export const SIZES={feed:[1080,1350,430,14],story:[1080,1920,390,72]};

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
// 세 줄에 들어갈 때까지 글자를 줄이고, 줄 길이를 고르게 나눕니다.
function fitText(x,text,max){
  let n=23,lines;
  for(;;n--){x.font=`500 ${n}px ${SERIF}`;lines=wrap(x,text,max);if(lines.length<=3||n<=16)break}
  for(let w=max-6;w>max*.45;w-=6){const l=wrap(x,text,w);if(l.length>lines.length)break;lines=l}
  return {n,lines};
}
export async function makeImage({date,text,lunar,ganji,size='feed'}){
  const [W,H,U,P]=SIZES[size], all=text+'0123456789年月日요오늘의한마디당신의하루를한줄로모읍니다음력윤달'+WD+ganji+lunar;
  // 글꼴이 모두 준비됐을 때만 그립니다. 다른 글꼴이 섞인 이미지가 나가지 않게 합니다.
  const ready=await Promise.race([Promise.all(['400 100px Anton','900 30px "Noto Serif KR"','500 20px "Noto Serif KR"','400 14px "Pretendard Variable"'].map(f=>document.fonts.load(f,f.includes('Anton')?'0123456789':all+EN.join('')))),new Promise((_,no)=>setTimeout(()=>no(new Error('font')),10000))]);
  if(ready.some(a=>!a.length))throw new Error('font');
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;
  const x=cv.getContext('2d'), k=W/U, L=16, R=U-16, B=R-L, end=H/k-P;
  x.scale(k,k);x.textBaseline='alphabetic';
  const rect=(c,a,b,w,h)=>{x.fillStyle=c;x.fillRect(a,b,w,h)};
  const put=(t,a,b,font,color,align='left')=>{x.font=font;x.fillStyle=color;x.textAlign=align;x.fillText(t,a,b)};
  const frame=(a,b,w,h,n)=>{x.strokeStyle=C.main;x.lineWidth=n;x.strokeRect(a+n/2,b+n/2,w-n,h-n)};
  const two=y=>{rect(C.main,L,y,B,1.3);rect(C.main,L,y+2.9,B,1.3)};
  rect(C.paper,0,0,U,H/k);
  const day=date.getDate(), tone=[C.red,C.main,C.main,C.main,C.main,C.main,C.blue][date.getDay()], mid=U/2;
  // 윗줄
  two(P);two(P+42);
  put(`${date.getFullYear()}年`,L,P+31,`900 22px ${SERIF}`,C.main);put(`${date.getMonth()+1}月`,mid,P+33,`900 27px ${SERIF}`,C.main,'center');put(EN[date.getMonth()],R,P+29,`800 15px ${SAY}`,C.main,'right');
  // 아래에서부터: 상호, 한마디, 요일
  const ad=end-64, box=ad-10-118, info=box-9-60, top=P+46;
  // 날짜. 뒤에 내일 숫자가 비칩니다.
  const N=Math.min((info-top)*.98,250), next=new Date(date.getFullYear(),date.getMonth(),day+1).getDate();
  x.font=`400 ${N}px ${BIG}`;const h=x.measureText('0').actualBoundingBoxAscent, base=(top+info+h)/2;
  x.globalAlpha=.055;put(String(next),mid+9,base+7,`400 ${N}px ${BIG}`,C.main,'center');x.globalAlpha=1;
  put(String(day),mid,base,`400 ${N}px ${BIG}`,tone,'center');
  // 요일, 음력, 간지
  frame(L,info,B,60,1.3);frame(L+2.7,info+2.7,B-5.4,54.6,1.3);
  const side=[lunar,ganji].filter(Boolean), one=B/(1.25+side.length);
  put(WD[date.getDay()]+'요일',L+one*1.25/2,info+39,`900 25px ${SERIF}`,tone,'center');
  side.forEach((t,i)=>{const a=L+one*(1.25+i);rect(C.main,a,info+4,1.3,52);t.split('\n').forEach((v,n)=>put(v,a+one/2,info+26+n*19,`700 14px ${SAY}`,C.main,'center'))});
  // 한마디
  frame(L,box,B,118,2);
  const {n,lines}=fitText(x,text,B-32), lh=n*1.5;
  lines.forEach((t,i)=>put(t,mid,box+59-lines.length*lh/2+lh*(i+.5)+n*.35,`500 ${n}px ${SERIF}`,C.main,'center'));
  // 상호
  rect(C.line,L,ad,B,1);rect(C.main,L,ad+13,50,50);put('한',L+25,ad+46.5,`900 24px ${SERIF}`,C.paper,'center');
  put('오늘의 한마디',L+64,ad+34,`900 18px ${SERIF}`,C.main);put('당신의 하루를 한 줄로 모읍니다',L+64,ad+55,`400 14px ${SAY}`,C.main);
  return new Promise((ok,no)=>cv.toBlob(b=>b?ok(b):no(new Error('blob')),'image/png'));
}
