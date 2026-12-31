// 기록 저장과 내보내기. 기록은 이 기기의 브라우저에만 남습니다.
export async function load(){
  localStorage.setItem('harutest.test','1');
  const raw=localStorage.getItem('harutest.records.v1');
  if(raw)try{JSON.parse(raw)}catch{localStorage.setItem('harutest.records.broken',raw)}
  if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
}
export const get=k=>localStorage.getItem(k);
export async function put(k,v){
  try{localStorage.setItem(k,v)}catch{return false}
  if(k==='harutest.records.v1')navigator.storage?.persist?.().catch(()=>{});
  return true;
}
export async function shareText(name,text){
  const file=new File([text],name,{type:'text/plain'});
  // 폰에서는 공유 창을 열고, 컴퓨터에서는 바로 내려받습니다.
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[file]})){
    try{await navigator.share({files:[file]})}catch(e){throw new Error(e.name==='AbortError'?'cancel':e.message)}
    return;
  }
  const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),9000);
}
