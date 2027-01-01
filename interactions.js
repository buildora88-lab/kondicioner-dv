// Keep the native values as the single source for the form and the room.
(() => {
  const list = document.createElement('div');
  list.id='choices';
  list.className='choices';
  list.setAttribute('role','listbox');
  list.setAttribute('aria-label','Варианты');
  list.tabIndex=-1;
  const fields = [];
  let current;
  let highlighted;
  function close(restore=false) {
    if (!current) return;
    const {button} = current;
    current = null;
    button.setAttribute('aria-expanded','false');
    button.removeAttribute('aria-controls');
    list.remove();
    if (restore) button.focus({preventScroll:true});
  }
  function point(index) {
    const options = list.children;
    highlighted = (index+options.length)%options.length;
    for (let i=0;i<options.length;i++) options[i].classList.toggle('highlight',i===highlighted);
    const active = options[highlighted];
    list.setAttribute('aria-activedescendant',active.id);
    if (active.offsetTop<list.scrollTop) list.scrollTop=active.offsetTop;
    else if(active.offsetTop+active.offsetHeight>list.scrollTop+list.clientHeight)
      list.scrollTop=active.offsetTop+active.offsetHeight-list.clientHeight;
  }
  function choose(index) {
    const {select}=current;
    select.value=list.children[index].dataset.value;
    close(true);
    select.dispatchEvent(new Event('change',{bubbles:true}));
  }
  function open(field) {
    if (field===current) return close(true);
    close();
    current=field;
    const {select,button,wrap,label}=field;
    list.setAttribute('aria-label',label);
    list.replaceChildren();
    let start=0;
    for (const option of select.options) {
      if (option.disabled) continue;
      const row=document.createElement('div');
      const index=list.children.length;
      row.id='choice-'+index;
      row.setAttribute('role','option');
      row.setAttribute('aria-selected',String(option.selected));
      row.textContent=option.text;
      row.dataset.value=option.value;
      if (option.selected) start=index;
      row.onclick=()=>choose(index);
      row.onpointermove=event=>{
        if (event.pointerType==='mouse' && highlighted!==index) point(index);
      };
      list.append(row);
    }
    button.setAttribute('aria-expanded','true');
    button.setAttribute('aria-controls',list.id);
    wrap.append(list);
    const box=button.getBoundingClientRect();
    const below=innerHeight-box.bottom-16;
    const above=box.top-16;
    const flip=below<Math.min(list.children.length*46+16,370) && above>below;
    list.classList.toggle('up',flip);
    list.style.maxHeight=Math.min(410, Math.max(116,flip?above:below))+'px';
    list.style.left=Math.min(0,innerWidth-box.left-list.offsetWidth-12)+'px';
    list.focus({preventScroll:true});
    point(start);
    if(!reduceMotion.matches) list.animate([
      {opacity:0,transform:'translateY('+(flip?8:-8)+'px) scale(.965)'},
      {opacity:1,transform:'none'}
    ],{duration:215,easing:'cubic-bezier(.2,.75,.25,1)'});
  }
  list.onkeydown=event=>{
    const last=list.children.length-1;
    switch(event.key) {
      case 'ArrowUp':point(highlighted-1);break;
      case 'ArrowDown':point(highlighted+1);break;
      case 'Home':point(0);break;
      case 'End':point(last);break;
      case 'Enter':case ' ':choose(highlighted);break;
      case 'Escape':close(true);break;
      case 'Tab':close(true);return;
      default:{
        if(event.key.length!==1) return;
        const index=Array.from(list.children).findIndex(el=>el.textContent.toLowerCase().startsWith(event.key.toLowerCase()));
        if (index!==-1) point(index);
      }
    }
    event.preventDefault();
  };
  for(const select of document.querySelectorAll('.filters select,#sort')){
    const parent=select.parentElement;
    const label=parent.firstChild.textContent.trim();
    const wrap=document.createElement('div');
    wrap.className='picker';
    const button=document.createElement('button');
    button.type='button';
    button.className='pick';
    button.setAttribute('aria-haspopup','listbox');
    button.setAttribute('aria-expanded','false');
    const caption=document.createElement('span');
    caption.textContent=label;
    const value=document.createElement('b');
    const dot=document.createElement('i');
    dot.setAttribute('aria-hidden','true');
    button.append(caption,value,dot);
    parent.replaceWith(wrap);
    select.hidden=true;
    wrap.append(select,button);
    const field={button,select,label,wrap,value};
    fields.push(field);
    button.onclick=()=>open(field);
    button.onkeydown=event=>{
      if(['ArrowDown','ArrowUp'].includes(event.key)){
        event.preventDefault();
        open(field);
      }
    };
  }
  function sync() {
    for (const {select,button,value} of fields){
      value.textContent=select.selectedOptions[0]?.text || 'Выберите';
      button.classList.toggle('chosen',select.selectedIndex>0);
    }
  }
  sync();
  filters.addEventListener('resultschange',()=>{
    sync();
    if(reduceMotion.matches) return;
    for (const [i,item] of Array.from(products.children).entries()) {
      item.querySelector('.showcase').animate([
        {transform:'translateY(8px) scale(.97)',opacity:.35},
        {transform:'none',opacity:1}
      ],{duration:310,delay:(i%3)*38,fill:'backwards',easing:'cubic-bezier(.22,.8,.28,1)'});
    }
  });
  document.addEventListener('pointerdown',event=>{
    if(current && !current.wrap.contains(event.target)) close();
  });
  document.addEventListener('focusin',event=>{
    if(current && !current.wrap.contains(event.target)) close();
  });
  window.addEventListener('resize',()=>close());
})();

// Motion between anchors is interruptible by the user's own scrolling.
(() => {
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('nav');
  function setMenu(open) {
    if(nav.classList.contains('expanded')===open) return;
    toggle.setAttribute('aria-expanded',String(open));
    nav.classList.toggle('expanded',open);
    toggle.textContent=open?'Закрыть':'Меню';
  }
  toggle.onclick=()=>setMenu(!nav.classList.contains('expanded'));
  document.addEventListener('pointerdown',event=>{
    if(!header.contains(event.target)) setMenu(false);
  });
  document.addEventListener('focusin',event=>{
    if(!header.contains(event.target)) setMenu(false);
  });
  let flight;
  function stop(){
    cancelAnimationFrame(flight);
    flight=0;
    finishSelection();
  }
  reduceMotion.addEventListener('change',stop);
  for(const type of ['wheel','touchstart','pointerdown','popstate']){
    window.addEventListener(type,stop,{passive:true});
  }
  document.addEventListener('keydown',event=>{
    if (event.key==='Escape' && nav.classList.contains('expanded')) {
      setMenu(false);
      toggle.focus();
    }
    if (['Tab','ArrowDown','ArrowUp','PageDown','PageUp','Home','End','Escape',' '].includes(event.key)) stop();
  });
  document.addEventListener('click',event=>{
    const link=event.target.closest('a[href^="#"]');
    if(!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const dest=document.getElementById(link.hash.slice(1));
    if (!dest) return;
    event.preventDefault();
    stop();
    setMenu(false);
    const from=scrollY;
    const top=dest.getBoundingClientRect().top;
    const panel=dest.id==='selection' && story.still ? climate.querySelector('.remote').getBoundingClientRect() : null;
    const mobileFlight=panel && nativeStory && getComputedStyle(storyRoot).getPropertyValue('--camera-run');
    // Measure the destination without the panel's scroll-linked translation.
    const shift=mobileFlight ? climate.getBoundingClientRect().top-top : 0;
    const offset=panel ? Math.min(panel.top-shift-12,Math.max(top,panel.bottom-shift-innerHeight+12)) : top;
    const end=Math.min(document.documentElement.scrollHeight-innerHeight, from+offset);
    const distance=end-from;
    const toPicker=dest.id==='selection' && (!story.still || mobileFlight) && !reduceMotion.matches && distance>0;
    function arrive() {
      if (location.hash!==link.hash) history.pushState(null,'',link.hash);
      let focusTarget=dest;
      if(dest===document.body) focusTarget=document.querySelector('.brand');
      if(dest.id==='selection') focusTarget=climate.querySelector('.remote');
      focusTarget.focus({preventScroll:true});
    }
    if(!toPicker){
      window.scrollTo({top:end,behavior:reduceMotion.matches?'instant':'smooth'});
      arrive();
      return;
    }
    const duration=mobileFlight ? Math.max(520,2100*Math.min(1,distance/(1.8*innerHeight))) : beginSelection();
    const start=performance.now();

    function animate(now){
      const progress=Math.min(1,Math.max(0,(now-start)/duration));
      // Let the button respond before the camera starts moving.
      const fraction=between(progress,.10,1);
      window.scrollTo({top:mix(from,end,fraction),behavior:'instant'});
      if(progress<1) flight=requestAnimationFrame(animate);
      else {
        flight=0;
        finishSelection();
        arrive();
      }
    }
    animate(start);
  });
})();

// Only visible controls participate. The closest control attracts within 34px.
(() => {
  const fine=matchMedia('(any-hover:hover) and (any-pointer:fine)');
  if (!fine.matches) return;
  const selector='nav a,.menu-toggle,.call,.button,.action,.outline,.copy,.service-controls button,.pick,.clear,.all,.specs-toggle,fieldset label,#lightbox div button,.close';
  const visible=new Set();
  const observe=new IntersectionObserver(entries=>{
    for(const entry of entries) {
      if(entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    }
  });
  function register(root) {for(const el of root.querySelectorAll(selector)) observe.observe(el)}
  register(document);
  new MutationObserver(changes=>{
    for(const change of changes) {
      for(const node of change.removedNodes) {
        for(const el of node.querySelectorAll('button')){
          observe.unobserve(el);
          visible.delete(el);
        }
      }
      for(const node of change.addedNodes) register(node);
    }
  }).observe(products,{childList:true});
  let magnet,task,x,y;
  function reset(){
    if(magnet) {
      magnet.classList.remove('near');
      magnet.style.removeProperty('--dx');
      magnet.style.removeProperty('--dy');
      magnet=null;
    }
  }
  function update(){
    task=0;
    let best=null,dist=34,dx=0,dy=0;
    const modal=document.querySelector('dialog[open]');
    for(const el of visible) {
      if(el.closest('[inert]') || (modal && !modal.contains(el))) continue;
      const rect=el.getBoundingClientRect();
      if (!rect.width || !rect.height) continue;
      const distance=Math.hypot(Math.max(rect.left-x,0,x-rect.right),Math.max(rect.top-y,0,y-rect.bottom));
      if(distance<dist){
        best=el;
        dist=distance;
        dx=x-rect.left-rect.width/2;
        dy=y-rect.top-rect.height/2;
      }
    }
    if(best!==magnet) reset();
    if(!best) return;
    magnet=best;
    const ratio=(1-dist/34)/Math.max(1,Math.hypot(dx,dy)/50);
    best.style.setProperty('--dx',(dx*ratio*.13).toFixed(1)+'px');
    best.style.setProperty('--dy',(dy*ratio*.10).toFixed(1)+'px');
    best.classList.add('near');
  }
  document.addEventListener('pointermove',event=>{
    if(!fine.matches || reduceMotion.matches || event.pointerType!=='mouse' || event.buttons || event.target.closest('.choices')) return reset();
    x=event.clientX;y=event.clientY;
    if (!task) task=requestAnimationFrame(update);
  },{passive:true});
  function stop(){
    cancelAnimationFrame(task);
    task=0;
    reset();
  }
  for(const event of ['scroll','blur','pointercancel']) window.addEventListener(event,stop,{passive:true});
  document.documentElement.addEventListener('pointerleave',stop);
})();
