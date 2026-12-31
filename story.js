const storyRoot = document.querySelector('[data-ps]');
const room = document.querySelector('.room');
const studio = document.querySelector('.studio');
const shadow = document.querySelector('.shadow');
const header = document.querySelector('header');
const controls = document.querySelector('.controls');
const title = document.querySelector('.intro-text');
const fallback = document.querySelector('.fallback');
const climate = document.querySelector('.climate');
const pickerPanel = climate.querySelector('.remote');
const staticRoom = document.querySelector('.static-room');
const intro = document.querySelector('#intro');
const unitToggle = document.querySelector('.switch-unit');
const canvas = document.querySelector('#unit');
const fixedPose = new URLSearchParams(location.search).has('ps-test');
let drawUnit, closedFallback;
function useStillUnit(){
  drawUnit = null;
  canvas.hidden = true;
  fallback.hidden = false;
  closedFallback = fallback.cloneNode(false);
  closedFallback.src = 'assets/unit-closed.webp';
  fallback.before(closedFallback);
}
try {
  drawUnit = createUnit(canvas,()=>paintModel());
  canvas.addEventListener('webglcontextlost',()=>{
    useStillUnit();
    paintModel();
  },{once:true});
} catch {
  useStillUnit();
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
let x=0, y=0, drift=0, touch=null, animation=0, lastTime=0;
const coarsePointer = matchMedia('(pointer:coarse)');

function paintModel() {
  if(!model) return;
  const {w,h,t,span,cx,cy}=model;
  const amount=frame.still ? 0 : 1-between(t,0,.38);
  const aimX=x*amount, aimY=y*amount;
  const open=between(travel,.15,1), led=between(travel,0,.38);
  title.style.transform='translate('+(-aimX*w*.009)+'px,'+(-aimY*h*.006)+'px)';
  studio.style.setProperty('--studio-x',aimX*15+'%');
  studio.style.setProperty('--studio-y',aimY*10+'%');
  if(drawUnit) {
    drawUnit({...model,x:aimX,y:aimY,drift:drift*amount,open,led});
  } else {
    for(const image of [fallback,closedFallback]){
      image.style.width = span+'px';
      image.style.left = cx*100+'%';
      image.style.top = cy*100+'%';
      image.style.filter = model.glint ? 'brightness('+(1+.18*Math.sin(Math.PI*model.glint))+')' : '';
    }
    fallback.style.opacity=open;
    closedFallback.style.opacity=1-open;
  }
}
function wakeUnit(){
  if(!animation && !document.hidden && !fixedPose && !frame.still && model.t<.38){
    animation=requestAnimationFrame(updateUnit);
  }
}
function updateUnit(now){
  animation=0;
  if(document.hidden || frame.still || model.t>=.38) return;
  const dt=Math.min(60,now-lastTime || 16);
  const aimX=touch ? touch.x : frame.x;
  const aimY=touch ? touch.y : frame.y;
  const moving=Math.abs(aimX-x)+Math.abs(aimY-y)>.001;
  const idle=!moving && travel===Number(powered) && entrance===1;
  const autoLight=coarsePointer.matches || frame.w/frame.h<=.93;
  if(idle && (!autoLight || !powered || !drawUnit || model.t>0)) return;
  if(idle && now-lastTime<40) {
    wakeUnit();
    return;
  }
  lastTime=now;
  const follow=1-Math.exp(-dt/112);
  x=moving?mix(x,aimX,follow):aimX;
  y=moving?mix(y,aimY,follow):aimY;
  const goal=Number(powered);
  const elapsed=Math.max(0,now-powerStart);
  travel=mix(startTravel,goal,Math.min(1,elapsed/(powered?1060:715)));
  drift=autoLight?Math.sin((now-appearanceStart)*.00048)*travel:0;
  if(entrance<1){
    entrance=1-(1-Math.max(0,Math.min(1,(now-appearanceStart)/1650)))**3;
    renderScene(frame);
  } else paintModel();
  if(moving || travel!==goal || (autoLight && drawUnit && powered && model.t===0)) wakeUnit();
}
function setPower(on){
  if(on===powered) return;
  powered=on;
  unitToggle.setAttribute('aria-pressed',String(on));
  powerStart=performance.now();
  startTravel=travel;
  if(fixedPose || frame.still || model.t>=.38){
    travel=Number(on);
    paintModel();
  } else wakeUnit();
}

let dragged=false;
function moveTouch(event) {
  if(event.pointerId!==touch?.id) return;
  touch.x=Math.max(-1,Math.min(1,(event.clientX/frame.w-.5)*2.3));
  touch.y=Math.max(-1,Math.min(1,(event.clientY/frame.h-.38)*4));
  if(Math.hypot(event.clientX-touch.startX,event.clientY-touch.startY)>9) dragged=true;
  wakeUnit();
}
unitToggle.addEventListener('pointerdown',event=>{
  dragged=false;
  if(event.pointerType==='mouse' || !event.isPrimary) return;
  touch={id:event.pointerId,startX:event.clientX,startY:event.clientY};
  moveTouch(event);
});
unitToggle.addEventListener('pointermove',moveTouch);
for(const type of ['pointercancel','pointerup']){
  unitToggle.addEventListener(type,event=>{
    if(touch?.id!==event.pointerId) return;
    if(type==='pointercancel') dragged=true;
    touch=null;
    wakeUnit();
  });
}
unitToggle.addEventListener('click',event=>{
  if(!dragged || event.detail===0) setPower(!powered);
});
climate.addEventListener('change',()=>setPower(true));
document.addEventListener('visibilitychange',()=>{ if(!document.hidden) wakeUnit(); });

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
  pickerPanel.style.filter=title.style.scale=title.style.filter='';
  renderScene(frame);
}

function renderScene(data) {
  frame = data;
  const {w,h,still,phase} = data;
  // Use the actual scroll position for every cue so the shot can be interrupted.
  const directed = selection && !still;
  const t = still ? 0 : Math.min(1,phase/(directed ? .74 : .82));
  const glint = directed && phase<.21 ? between(Math.sqrt(phase),.035,.458) : 0;
  const lamp = directed ? between(phase,.71,.936) : 1;
  if(still || t>=.38){
    x=y=drift=0;
    entrance=1;
    startTravel=travel=Number(powered);
  }
  const roomHost = still ? staticRoom : intro;
  if (climate.parentElement !== roomHost) roomHost.append(climate);
  const amountShown = still ? 1 : directed ? 1-between(Math.sqrt(1-phase),0,.3) : between(phase,.72,.91);
  if(directed){
    room.style.setProperty('--unlit',1-lamp);
    pickerPanel.style.filter = amountShown>0 && amountShown<1 ? 'blur('+((1-amountShown)*5)+'px)' : '';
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
  room.style.width = roomWidth+'px';
  room.style.height = roomHeight+'px';
  room.style.left = (w-roomWidth)*centerX+'px';
  room.style.top = (h-roomHeight)*centerY+'px';
  room.style.transformOrigin = centerX*100+'% '+centerY*100+'%';
  room.style.transform = 'scale('+scale+')';
  room.style.opacity = roomFade;
  studio.style.opacity = 1-roomFade;

  const glide = between(t,0,.6);
  const light = still ? 1 : Math.max(entrance,between(t,0,.22));
  const opening = portrait ? Math.min(w*.9,h*.65) : Math.min(w*.605,h*1.04);
  const mid = portrait ? .8*w : Math.min(w*.54,h*.9);
  const span = mix(mix(opening,mid,glide),installedWidth,reveal)
    * (1+(portrait ? .028 : .26)*(1-light));
  const cx = mix(mix(.535,.5,glide),centerX,reveal);
  const cy = mix(mix(portrait ? .38 : .525,.49,glide),centerY,reveal);
  shadow.style.width = span*.98+'px';
  shadow.style.left = cx*100+'%';
  shadow.style.top = cy*100+'%';
  shadow.style.opacity = between(t,.58,.96);
  model={w,h,t,cx,cy,span,light,room:roomFade,glint,lamp};
  unitToggle.inert = t>.12;
  unitToggle.style.left = (cx-.025)*100+'%';
  unitToggle.style.top = cy*100+'%';
  unitToggle.style.width = span*.975+'px';
  paintModel();
  wakeUnit();
  const depart = directed ? between(phase,.003,.18) : between(t,0,.239);
  show(title,1-depart);
  title.style.translate = '0 '+((directed ? -8 : -24)*depart)+'px';
  if(directed){
    title.style.scale=1-.18*depart;
    title.style.filter=depart>0 && depart<1 ? 'blur('+(depart*4)+'px)' : '';
  }
  show(header,1-between(t,.09,.33));
  show(controls,1-between(t,.03,.23));
}
const appearanceStart = performance.now();
powerStart=appearanceStart+390;
const story = ParallaxStudio.mount(storyRoot,{lag:42,render:renderScene});
