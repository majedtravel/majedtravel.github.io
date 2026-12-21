document.addEventListener('click',function(e){
  var lb=document.getElementById('lb');
  var b=e.target.closest('[data-lb]');
  if(b){var im=lb.querySelector('img');im.src=b.getAttribute('data-lb');
    var s=b.querySelector('img');im.alt=s?s.alt:'';lb.classList.add('on');
    document.body.style.overflow='hidden';return;}
  if(lb&&lb.classList.contains('on')&&(e.target===lb||e.target.tagName==='BUTTON'||e.target.tagName==='IMG')){
    lb.classList.remove('on');document.body.style.overflow='';}
});

/* share button — adds itself to every page's top bar */
(function(){
  var LBL='مشاركة';
  function toast(msg){
    var t=document.getElementById('shtoast');
    if(!t){t=document.createElement('div');t.id='shtoast';t.className='shtoast';document.body.appendChild(t);}
    t.textContent=msg;t.classList.add('on');
    clearTimeout(t._h);t._h=setTimeout(function(){t.classList.remove('on');},2200);
  }
  function legacyCopy(url,done){
    var i=document.createElement('textarea');i.value=url;i.setAttribute('readonly','');
    i.style.cssText='position:fixed;top:-1000px;opacity:0';document.body.appendChild(i);i.select();
    try{document.execCommand('copy');}catch(e){}
    document.body.removeChild(i);done();
  }
  function copy(url){
    var done=function(){toast('تم نسخ الرابط ✓');};
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(url).then(done,function(){legacyCopy(url,done);});}
    else legacyCopy(url,done);
  }
  function share(){
    var url=location.href.split('#')[0];
    var title=(document.title||'').replace(/\s*\|\s*Majed Travel\s*$/,'').trim()||document.title;
    var data={title:title,text:title+' — Majed Travel',url:url};
    if(navigator.share){
      navigator.share(data).catch(function(e){ if(e&&e.name==='AbortError')return; copy(url); });
    } else copy(url);
  }
  function add(){
    var bar=document.querySelector('.topbar');
    if(!bar||bar.querySelector('.shb'))return;
    var b=document.createElement('button');
    b.type='button';b.className='shb';b.setAttribute('aria-label','مشاركة الصفحة');
    b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg><span>'+LBL+'</span>';
    b.addEventListener('click',share);
    bar.appendChild(b);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',add);else add();
})();
