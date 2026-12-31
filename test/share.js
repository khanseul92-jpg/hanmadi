// 하루 한 장을 이미지로 그립니다. 서버로 보내지 않고 이 기기 안에서만 만듭니다.
const EN=['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
const WD='일월화수목금토', SAY='-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif', SERIF=SAY, BIG=SAY;
const C={paper:'#f6f3df',main:'#14603a',line:'#b9cdb9',cell:'#c0d0b7',red:'#b8281c',blue:'#1f3fae'};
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
  let n=22,lines;
  for(;;n--){x.font=`500 ${n}px ${SAY}`;lines=wrap(x,text,max);if(lines.length<=3||n<=16)break}
  for(let w=max-6;w>max*.45;w-=6){const l=wrap(x,text,w);if(l.length>lines.length)break;lines=l}
  return {n,lines};
}
export async function makeImage({date,text,lunar,ganji,size='feed'}){
  const [W,H,U,P]=SIZES[size];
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
  put(`${date.getFullYear()}年`,L,P+31,`800 22px ${SERIF}`,C.main);put(`${date.getMonth()+1}月`,mid,P+33,`800 27px ${SERIF}`,C.main,'center');put(EN[date.getMonth()],R,P+29,`800 15px ${SAY}`,C.main,'right');
  // 아래에서부터: 상호, 한마디, 요일. 원고지 한 칸 c, 한 줄 p
  const c=(B-4)/15, p=c+(size==='feed'?5:8), gap=p-c-2, ad=end-62, box=ad-9-(5*p+gap+4), info=box-9-(2*c+4), top=P+46;
  // 날짜. 뒤에 내일 숫자가 비칩니다.
  const N=Math.min((info-top)*1.12,250), next=new Date(date.getFullYear(),date.getMonth(),day+1).getDate();
  x.font=`900 ${N}px ${BIG}`;const h=x.measureText('0').actualBoundingBoxAscent, base=(top+info+h)/2;
  x.globalAlpha=.055;put(String(next),mid+9,base+7,`900 ${N}px ${BIG}`,C.main,'center');x.globalAlpha=1;
  put(String(day),mid,base,`900 ${N}px ${BIG}`,tone,'center');
  // 요일, 음력, 간지: 한 칸에 한 글자
  const X=L+2, Y=info+2, mm=lunar.match(/(\d+)월 (\d+)일/), [gz,an]=ganji.split('\n');
  frame(L,info,B,2*c+4,2);
  [...WD[date.getDay()]+'요일'].forEach((v,i)=>{if(i)rect(C.main,X+i*2*c,Y,1,2*c);put(v,X+(i*2+1)*c,Y+c+c*.4,`800 ${c*1.12}px ${SAY}`,tone,'center')});
  rect(C.main,X+6*c-.7,Y,1.5,2*c);rect(C.main,X+6*c,Y+c-.5,9*c,1);
  [mm?[...(lunar.includes('윤달')?'윤달':'음력'),'',mm[1],'월','',mm[2],'일']:[],[...gz,'',...an.replace(' ','')]].forEach((a,y)=>{for(let i=0;i<9;i++){if(i)rect(C.main,X+(6+i)*c-.5,Y+y*c,1,c);if(a[i])put(a[i],X+(6.5+i)*c,Y+y*c+c*.72,`600 ${c*.59}px ${SAY}`,C.main,'center')}});
  // 한마디: 원고지를 연하게 깔고 가운데 13칸 × 3줄을 비웁니다
  for(let y=0;y<5;y++){const q=box+2+gap+y*p;rect(C.cell,L,q,B,1);rect(C.cell,L,q+c+1,B,1);for(let i=1;i<15;i++)rect(C.cell,X+i*c-.5,q,1,c+2)}
  frame(L,box,B,5*p+gap+4,2);
  const py=box+2+gap/2+p, pw=13*c;
  rect(C.cell,X+c-.5,py,pw+1,3*p);rect(C.paper,X+c+.5,py+1,pw-1,3*p-2);
  const {n,lines}=fitText(x,text,pw-14), lh=Math.min(p-1,n*1.5);
  lines.forEach((v,i)=>put(v,mid,py+1.5*p+(i+.5-lines.length/2)*lh+n*.35,`500 ${n}px ${SAY}`,C.main,'center'));
  // 상호
  frame(L,ad,B,62,1.5);rect(C.main,L+9,ad+9,44,44);put('한',L+31,ad+38.5,`800 21px ${SERIF}`,C.paper,'center');
  put('오늘의 한마디',L+67,ad+28,`800 18px ${SERIF}`,C.main);put('당신의 하루를 한 줄로 모읍니다',L+67,ad+48,`400 14px ${SAY}`,C.main);
  return new Promise((ok,no)=>cv.toBlob(b=>b?ok(b):no(new Error('blob')),'image/png'));
}
