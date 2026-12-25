// Icon Studio: keep a live, non-obstructive preview available while editing on phones.
(() => {
  const canvas=document.getElementById('is-canvas'), panel=document.querySelector('.icon-properties');
  if(!canvas||!panel)return;
  const dock=document.createElement('aside');dock.className='icon-live-dock';dock.hidden=true;dock.setAttribute('aria-label','Live icon preview');
  const img=document.createElement('canvas');img.width=img.height=160;img.setAttribute('aria-label','Live icon preview');
  const close=document.createElement('button');close.type='button';close.textContent='×';close.setAttribute('aria-label','Close icon preview');dock.append(img,close);document.body.append(dock);
  let dismissed=false,frame=0;
  function refresh(){if(dock.hidden)return;cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{const c=img.getContext('2d');c.clearRect(0,0,160,160);c.drawImage(canvas,0,0,160,160);});}
  panel.addEventListener('focusin',e=>{if(matchMedia('(max-width:760px)').matches&&e.target.matches('input,select,textarea,button')){if(!dismissed)dock.hidden=false;refresh();}});
  panel.addEventListener('focusout',e=>{if(!panel.contains(e.relatedTarget)&&!dock.contains(e.relatedTarget)){dock.hidden=true;dismissed=false;}});
  panel.addEventListener('input',refresh);panel.addEventListener('change',refresh);panel.addEventListener('click',refresh);
  close.addEventListener('click',()=>{dock.hidden=true;dismissed=true;});
  new MutationObserver(()=>{if(document.body.dataset.workspace!=='icons'){dock.hidden=true;dismissed=false;}}).observe(document.body,{attributes:true,attributeFilter:['data-workspace']});
})();
