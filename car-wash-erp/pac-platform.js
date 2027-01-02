/* Runtime presentation helper only. Existing #nav buttons remain the source of truth. */
(() => {
 'use strict';
 const root=document.documentElement;
 const isElectron=/Electron\//i.test(navigator.userAgent||'');
 const isCapacitor=Boolean(window.Capacitor?.isNativePlatform?.());
 root.dataset.pacPlatform=isElectron?'windows':(isCapacitor?'android':'web');
 const buildMobileDock=()=>{
  if(!isCapacitor||window.matchMedia('(min-width: 761px)').matches)return;
  if(document.getElementById('pac-mobile-dock'))return;
  const originalNav=document.getElementById('nav');if(!originalNav)return;
  const dock=document.createElement('nav');dock.id='pac-mobile-dock';dock.className='pac-mobile-dock';dock.setAttribute('aria-label','Quick navigation');
  const entries=[['dashboard','⌂','Home'],['invoices','▤','Bills'],['billing','+','Quick Add'],['bookings','◷','Bookings']];
  for(const [page,icon,label] of entries){
   const b=document.createElement('button');b.type='button';b.dataset.pacPage=page;b.setAttribute('aria-label',label);b.title=label;
   b.innerHTML='<span aria-hidden="true">'+icon+'</span><small>'+label+'</small>';dock.appendChild(b);
  }
  const more=document.createElement('button');more.type='button';more.dataset.pacMore='true';more.setAttribute('aria-label','More navigation');more.title='More';
  more.innerHTML='<span aria-hidden="true">•••</span><small>More</small>';dock.appendChild(more);document.body.appendChild(dock);
  dock.addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b)return;
   if(b.dataset.pacPage){
    if(typeof window.PACSetPage==='function')window.PACSetPage(b.dataset.pacPage);
    else originalNav.querySelector('button[data-page="'+b.dataset.pacPage+'"]')?.click();
   }
   else if(b.dataset.pacMore==='true')document.getElementById('hamb')?.click();
  });
  const visible=el=>Boolean(el&&!el.hidden&&el.style.display!=='none');
  const sync=()=>{
   const renderedPage=document.getElementById('app')?.dataset.page;
   const active=renderedPage||originalNav.querySelector('button.active[data-page]')?.dataset.page||'dashboard';
   dock.querySelectorAll('button[data-pac-page]').forEach(b=>{
    const source=originalNav.querySelector('button[data-page="'+b.dataset.pacPage+'"]');
    b.hidden=!visible(source);b.classList.toggle('active',b.dataset.pacPage===active);
    if(b.dataset.pacPage===active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
   });
  };
  new MutationObserver(sync).observe(originalNav,{subtree:true,attributes:true,attributeFilter:['class','style','hidden']});sync();
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',buildMobileDock,{once:true});else buildMobileDock();
})();