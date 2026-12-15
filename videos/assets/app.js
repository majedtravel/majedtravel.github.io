document.addEventListener('click',function(e){
  var lb=document.getElementById('lb');
  var b=e.target.closest('[data-lb]');
  if(b){var im=lb.querySelector('img');im.src=b.getAttribute('data-lb');
    var s=b.querySelector('img');im.alt=s?s.alt:'';lb.classList.add('on');
    document.body.style.overflow='hidden';return;}
  if(lb&&lb.classList.contains('on')&&(e.target===lb||e.target.tagName==='BUTTON'||e.target.tagName==='IMG')){
    lb.classList.remove('on');document.body.style.overflow='';}
});
