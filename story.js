const storyRoot = document.querySelector('[data-ps]');
const room = document.querySelector('.room');
const studio = document.querySelector('.studio');
const shadow = document.querySelector('.shadow');
const header = document.querySelector('header');
const controls = document.querySelector('.controls');
const title = document.querySelector('.intro-text');
const preview = document.querySelector('.unit-preview');
const selectionMarker = document.querySelector('#selection');
const nativeStory = matchMedia('(pointer:coarse), (hover:none)').matches;
const climate = document.querySelector('.climate');
const staticRoom = document.querySelector('.static-room');
const intro = document.querySelector('#intro');
const unitToggle = document.querySelector('.switch-unit');
const canvas = document.querySelector('#unit');
const fixedPose = new URLSearchParams(location.search).has('ps-test');
let drawUnit, openPreview, closedPreview;
const installedUnit = staticRoom.querySelector('.installed-unit');
function showInstalledUnit() {
  if (!installedUnit.hasAttribute('src')) installedUnit.src='assets/unit.webp';
}
function mountNativeStory() {
  storyRoot.classList.add('native-story');
  preview.append(document.querySelector('#native-unit').content.cloneNode(true));
  staticRoom.prepend(room);
  staticRoom.append(climate);
  selectionMarker.removeAttribute('id');
  staticRoom.id='selection';
  climate.inert=false;
  showInstalledUnit();
  return {still:true};
}

function makeDesktopPreview() {
  openPreview = new Image();
  openPreview.alt = '';
  openPreview.decoding = 'async';
  openPreview.src = 'assets/unit.webp';
  preview.append(openPreview);
}

function loadScript(src) {
  return new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src=src;
    script.onload=resolve;
    script.onerror=reject;
    document.head.append(script);
  });
}

function observeDesktopModel() {
  let visible=false, requested=false;
  async function prepare() {
    if (!visible || frame.still || requested) return;
    requested=true;
    try {
      await Promise.all([
        loadScript('assets/kdv-three.min.js'),
        loadScript('assets/camera.js'),
        loadScript('assets/room-map.js'),
        loadScript('unit.js')
      ]);
      drawUnit=createUnit(canvas,paintModel);
      canvas.addEventListener('webglcontextlost',()=>{
        drawUnit=null;
        canvas.hidden=true;
        preview.hidden=false;
        paintModel();
      },{once:true});
      paintModel();
    } catch {
      drawUnit=null;
      canvas.hidden=true;
      preview.hidden=false;
      paintModel();
    }
  }
  const observer=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if(visible) prepare();
  },{rootMargin:'120px'});
  observer.observe(intro);
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',prepare);
}

function between(x,start,end) {
  const u = Math.min(1,Math.max(0,(x-start)/(end-start)));
  return u*u*(3-2*u);
}
function show(element,opacity) {
  element.style.opacity = opacity;
  const hidden = opacity < .06;
  if (element.inert !== hidden) element.inert = hidden;
}
const mix = (a,b,t) => a+(b-a)*t;
let frame, model;
let entrance = fixedPose?1:0;
let powered = true;
let travel = entrance;
let powerStart;
let startTravel = travel;
let x=0, y=0, targetX=0, targetY=0, animation=0, lastTime=0;

function paintModel() {
  if(!model) return;
  const {w,h,t,span,cx,cy}=model;
  const amount=frame.still ? 0 : 1-between(t,0,.38);
  const aimX=x*amount, aimY=y*amount;
  const open=between(travel,.15,1), led=between(travel,0,.38);
  title.style.transform='translate('+(-aimX*w*.009)+'px,'+(-aimY*h*.006)+'px)';
  studio.style.setProperty('--studio-x',aimX*15+'%');
  studio.style.setProperty('--studio-y',aimY*10+'%');
  if (drawUnit && !frame.still) {
    drawUnit({...model,x:aimX,y:aimY,open,led});
    canvas.hidden=false;
    preview.hidden=true;
    return;
  }

  canvas.hidden=true;
  preview.hidden=false;
  preview.style.transform='translate('+cx*w+'px,'+cy*h+'px) translate(-50%,-50%) scale('+span/model.previewWidth+')';
  if (!powered && !closedPreview) {
    closedPreview=new Image();
    closedPreview.alt='';
    closedPreview.decoding='async';
    closedPreview.src='assets/unit-closed.webp';
    closedPreview.onload=paintModel;
    preview.prepend(closedPreview);
  }
  openPreview.style.opacity=closedPreview?.complete && closedPreview.naturalWidth ? open : 1;
}
function wakeUnit(){
  if(!animation && !document.hidden && !fixedPose && !frame.still && model.t===0){
    animation=requestAnimationFrame(updateUnit);
  }
}
function updateUnit(now){
  animation=0;
  if(document.hidden || frame.still || model.t!==0) return;
  const dt=Math.min(60,now-lastTime || 16);
  const moving=Math.abs(targetX-x)+Math.abs(targetY-y)>.001;
  const goal=Number(powered);
  if(!moving && travel===goal && entrance===1) return;
  lastTime=now;
  const follow=1-Math.exp(-dt/112);
  x=moving?mix(x,targetX,follow):targetX;
  y=moving?mix(y,targetY,follow):targetY;
  const elapsed=Math.max(0,now-powerStart);
  travel=mix(startTravel,goal,Math.min(1,elapsed/(powered?1060:715)));
  if(entrance<1){
    entrance=1-(1-Math.max(0,Math.min(1,(now-appearanceStart)/1650)))**3;
    renderScene(frame);
  } else paintModel();
  if(moving || travel!==goal || entrance<1) wakeUnit();
}
function setPower(on){
  if(on===powered) return;
  powered=on;
  unitToggle.setAttribute('aria-pressed',String(on));
  if(nativeStory) {
    preview.classList.toggle('off',!on);
    return;
  }
  powerStart=performance.now();
  startTravel=travel;
  if(fixedPose || frame.still || model.t!==0){
    travel=Number(on);
    paintModel();
  } else wakeUnit();
}

unitToggle.addEventListener('click',()=>setPower(!powered));
climate.addEventListener('change',()=>setPower(true));

function followDesktopPointer() {
  if (!matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  intro.addEventListener('pointermove',event=>{
    if(event.pointerType!=='mouse' || frame.still || model.t!==0) return;
    targetX=Math.max(-1,Math.min(1,event.clientX/frame.w*2-1));
    targetY=Math.max(-1,Math.min(1,event.clientY/frame.h*2-1));
    wakeUnit();
  },{passive:true});
  intro.addEventListener('pointerleave',()=>{
    targetX=targetY=0;
    wakeUnit();
  });
  document.addEventListener('visibilitychange',()=>{ if(!document.hidden) wakeUnit(); });
}

let selection = null;
function beginSelection(){
  const duration = frame.w<=700 || frame.w/frame.h<=.93 ? 1600 : 2300;
  const button = controls.querySelector('.button');
  intro.classList.add('selecting');
  selection = {
    press: button.animate([{scale:1},{scale:.945,offset:.34},{scale:1}],
      {duration:duration*.135,easing:'ease-out'}),
    spin: button.querySelector('.fan').animate([{rotate:'0deg'},{rotate:'720deg'}],
      {duration:duration*.255,easing:'cubic-bezier(.38,0,.52,1)'})
  };
  return duration;
}
function finishSelection(){
  if(!selection) return;
  selection.press.cancel();
  selection.spin.cancel();
  selection=null;
  intro.classList.remove('selecting');
  room.style.removeProperty('--unlit');
  title.style.scale='';
  renderScene(frame);
}

function renderScene(data) {
  const previous = frame;
  frame = data;
  const {w,h,still,phase} = data;
  // Use the actual scroll position for every cue so the shot can be interrupted.
  const directed = selection && !still;
  const t = still ? 0 : Math.min(1,phase/(directed ? .74 : .82));
  const glint = directed && phase<.21 ? between(Math.sqrt(phase),.035,.458) : 0;
  const lamp = directed ? between(phase,.71,.936) : 1;
  if(still || t>0){
    x=y=targetX=targetY=0;
    entrance=1;
    startTravel=travel=Number(powered);
  }
  const roomHost = still ? staticRoom : intro;
  if (climate.parentElement !== roomHost) {
    roomHost.append(climate);
    if (still) showInstalledUnit();
  }
  if (!previous || previous.still!==still) {
    (still ? selectionMarker : staticRoom).removeAttribute('id');
    (still ? staticRoom : selectionMarker).id='selection';
  }
  const amountShown = still ? 1 : directed ? 1-between(Math.sqrt(1-phase),0,.3) : between(phase,.72,.91);
  if(directed){
    room.style.setProperty('--unlit',1-lamp);
  }
  show(climate,amountShown);
  climate.style.setProperty('--rise',(1-amountShown)*24+'px');
  const roomFade = between(t,.41,.92);
  const reveal = between(t,.36,1);
  const portrait = w/h <= .93;
  const aspect = portrait ? 941/1672 : 1672/941;
  const roomWidth = Math.max(w,h*aspect);
  const roomHeight = roomWidth/aspect;
  const centerX = .55;
  const centerY = portrait ? .263 : .28;
  const installedWidth = roomWidth*(portrait ? .415 : .237);
  const ventY = h*centerY+installedWidth*.118;
  climate.style.setProperty('--air-y',still ? (portrait?'29%':'33%') : ventY+'px');
  const scale = 1+(portrait ? .75 : 1.6)*(1-reveal);
  const opening = portrait ? Math.min(w*.9,h*.65) : Math.min(w*.605,h*1.04);
  if (!previous || previous.w!==w || previous.h!==h) {
    room.style.width = roomWidth+'px';
    room.style.height = roomHeight+'px';
    room.style.left = (w-roomWidth)*centerX+'px';
    room.style.top = (h-roomHeight)*centerY+'px';
    room.style.transformOrigin = centerX*100+'% '+centerY*100+'%';
    preview.style.width = opening+'px';
    shadow.style.width = opening*.98+'px';
    unitToggle.style.width = opening*.975+'px';
  }
  room.style.transform = 'scale('+scale+')';
  room.style.opacity = roomFade;
  studio.style.opacity = 1-roomFade;

  const glide = between(t,0,.6);
  const light = still ? 1 : Math.max(entrance,between(t,0,.22));
  const mid = portrait ? .8*w : Math.min(w*.54,h*.9);
  const span = mix(mix(opening,mid,glide),installedWidth,reveal)
    * (1+(portrait ? .028 : .26)*(1-light));
  const cx = mix(mix(.535,.5,glide),centerX,reveal);
  const cy = mix(mix(portrait ? .38 : .525,.49,glide),centerY,reveal);
  shadow.style.transform = 'translate('+cx*w+'px,'+cy*h+'px) translate(-50%,-50%) scale('+span/opening+')';
  shadow.style.opacity = between(t,.58,.96);
  model={w,h,t,cx,cy,span,light,room:roomFade,glint,lamp,previewWidth:opening};
  unitToggle.inert = t>.12;
  unitToggle.style.transform = 'translate('+((cx-.025)*w)+'px,'+cy*h+'px) translate(-50%,-50%) rotate('+ (portrait ? -10 : -6)+'deg) scale('+span/opening+')';
  paintModel();
  wakeUnit();
  const depart = directed ? between(phase,.003,.18) : between(t,0,.239);
  show(title,1-depart);
  title.style.translate = '0 '+((directed ? -8 : -24)*depart)+'px';
  if(directed){
    title.style.scale=1-.18*depart;
  }
  show(header,1-between(t,.09,.33));
  show(controls,1-between(t,.03,.23));
}
const appearanceStart = performance.now();
powerStart=appearanceStart+390;
let story;
if (nativeStory) {
  story=mountNativeStory();
} else {
  makeDesktopPreview();
  story=ParallaxStudio.mount(storyRoot,{lag:20,pointer:false,render:renderScene});
  followDesktopPointer();
  observeDesktopModel();
}
const roomVisibility=new IntersectionObserver(([entry])=>{
  climate.classList.toggle('in-view',entry.isIntersecting);
});
roomVisibility.observe(climate);
