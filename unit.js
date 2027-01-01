// The model is built in units of one indoor unit's height.
function createUnit(canvas,onLoad) {
  const T = window.THREE;
  const renderer = new T.WebGLRenderer({canvas, alpha:true, antialias:true});
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(35, 1, .05, 60);
  const sweep = {value:0};
  const warmth = {value:0};
  const glint = {value:0};
  const lampLight = {value:1};
  const reflection = {value:0};
  const environment = new T.TextureLoader().load(roomMapURL,()=>{
    reflection.value = 1;
    lastFrame = null;
    onLoad?.();
  });
  const shift = {value:new T.Vector2()};

  // Brushed panels share a moving studio reflection and the two light sources in the room.
  function metal(brightness, gloss = 1, housing = false) {
    return new T.ShaderMaterial({
      defines: housing ? {HOUSING:1} : {},
      alphaToCoverage:housing,
      uniforms:{sweep, warmth, glint, lampLight, reflection, shift, environment:{value:environment}, brightness:{value:brightness}, gloss:{value:gloss}},
      vertexShader:`
        varying vec3 N, P;
        void main() {
          N = normalize(mat3(modelMatrix) * normal);
          P = (modelMatrix * vec4(position, 1.)).xyz;
          gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.);
        }`,
      fragmentShader:`
        uniform float brightness, gloss, sweep, warmth, reflection, glint, lampLight;
        uniform sampler2D environment;
        uniform vec2 shift;
        varying vec3 N, P;
        float grain(vec2 p) {
          vec3 a = fract(p.xyx * vec3(.1031,.1030,.0973));
          a += dot(a, a.yzx+33.33);
          return fract((a.x+a.y)*a.z);
        }
        float softbox(float d, float width) {return exp(-d*d/(width*width));}
        void main() {
          vec3 n = normalize(N), v = normalize(cameraPosition - P);
          float coverage = 1.;
          #ifdef HOUSING
            vec2 q = abs(P.xy-vec2(0.,-.323))-vec2(1.51,.054);
            float vent = length(max(q,0.))+min(max(q.x,q.y),0.)-.032;
            float aa = max(.0001,.7*fwidth(vent));
            if(P.z>.16) coverage = smoothstep(-aa,aa,vent);
            if(coverage<=0.) discard;
          #endif
          vec3 r = reflect(-v,n);
          float fresnel = pow(max(0.,1.-dot(n,v)),3.);
          float stripe = P.x + .68*P.y - sweep;
          float key = softbox(stripe, .82);
          float glow = softbox(stripe, .34);
          float up = max(0.,n.y);
          float face = max(0.,n.z);
          float left = max(0.,-n.x);
          float value = .09 + .09*up + .03*left + .05*P.y;
          value += face*(.21+.31*P.y+.31*key+.09*glow);
          value += left*(.19*(.54-P.z)+.12*P.y);
          float edge = softbox(r.y-.58,.135) * (.17+.44*key)
                     + softbox(r.x+.85,.085)*(.3+.29*P.y)
                     + softbox(r.y+.71,.075)*.17;
          float brushed = grain(floor(vec2(P.x*13., P.y*1500.)))-.5;
          float fine = grain(gl_FragCoord.xy)-.5;
          vec3 color = vec3(.9,.966,1.04) * (value*brightness + (edge + .33*fresnel)*gloss);
          color += vec3(.08,.13,.18)*softbox(n.y-.56,.24)*face;
          color += vec3(.075,.14,.22)*left*up;
          #ifdef HOUSING
            // A satin reflection of the room, distorted by the panel curvature.
            vec2 uv = vec2(.5,.525) + P.xy*vec2(.246,.46)
                    + (r.xy-vec2(.44,.11))*vec2(.25,.24) - shift;
            vec3 light = texture2D(environment,uv,1.05).rgb;
            float envelope = smoothstep(.78,.995,face) * reflection;
            float pane = softbox(uv.x-.12,.13);
            float lamp = softbox(length((uv-vec2(.895,.667))*vec2(1.77,1.)),.15);
            color += envelope * ((light-vec3(.17,.15,.14))*.165
                  + vec3(-.01,.022,.055)*pane + vec3(.064,.025,.003)*lamp);
            if(glint>0. && glint<1.){
              float streak = P.x + .48*P.y - mix(-2.35,2.35,glint);
              color += vec3(.86,.945,1.)*face*4.*glint*(1.-glint)
                     * (.205*softbox(streak,.29)+.095*softbox(streak,.65));
            }
          #endif
          vec3 room = vec3(.32,.325,.33) + vec3(.14,.21,.31)*max(0.,.4-P.x*.36)
                    + vec3(.44,.24,.095)*max(0.,P.x*.47+.05)*lampLight;
          color = mix(color, room*brightness*(.35+.56*face+.28*P.y) + .2*edge*gloss, warmth);
          #ifdef HOUSING
            if(P.z>.16) color += .31*softbox(vent,.004)*step(-.323,P.y);
          #endif
          vec3 highlight = max(color-.68,vec3(0.));
          color = min(color,vec3(.68)) + .32*(1.-exp(-highlight*3.125));
          color += (fine*.025+brushed*.023)*min(1.,brightness);
          gl_FragColor = vec4(color,coverage);
        }`
    });
  }

  // Soft radii are sampled more densely around the edges. The front bows outward.
  function panel(size, center, radius, material, bow = 0) {
    const half = new T.Vector3(...size).multiplyScalar(.5);
    const inner = half.clone().addScalar(-radius);
    const segments = bow ? [16,20,12] : [6,8,6];
    const geometry = new T.BoxGeometry(...size,...segments);
    const {position,normal} = geometry.attributes;
    const point = new T.Vector3(), core = new T.Vector3();
    const lower = inner.clone().negate(), direction = new T.Vector3();
    for (let i=0;i<position.count;i++) {
      point.fromBufferAttribute(position,i);
      for (const axis of ['x','y','z']) {
        const u = point[axis]/half[axis];
        const edge = Math.max(0,(Math.abs(u)-.5)*2);
        point[axis] = Math.sign(u)*(Math.min(1,Math.abs(u)*2)*inner[axis]+edge*radius);
      }
      core.copy(point).clamp(lower,inner);
      direction.copy(point).sub(core).normalize();
      point.copy(core).addScaledVector(direction,radius);
      const slope = 2*point.y*bow;
      position.setXYZ(i,point.x,point.y,point.z-bow*point.y*point.y);
      normal.setXYZ(i,direction.x,direction.y+slope*direction.z,direction.z);
    }
    const mesh = new T.Mesh(geometry,material);
    mesh.position.set(...center);
    scene.add(mesh);
    return mesh;
  }

  const dark = metal(.28,.18);
  const black = new T.MeshBasicMaterial({color:0x050609});
  panel([3.34,1,.74],[0,0,0],.109,metal(1.08,1,true),.19);
  panel([3.225,.25,.1],[0,-.324,.177],.028,black);
  const finGeometry = new T.BoxGeometry(.008,.177,.081);
  const fins = new T.InstancedMesh(finGeometry,metal(.42,.28),49);
  for (let i=0;i<fins.count;i++) {
    const matrix = new T.Matrix4().makeRotationY(-.31);
    matrix.setPosition((i-24)*.063,-.323,.261);
    fins.setMatrixAt(i,matrix);
  }
  scene.add(fins);
  for (let i=0;i<2;i++) {
    panel([3.085,.008,.031],[0,-.275-i*.041,.3],.003,dark);
  }
  // Lower hinge follows the curved front. The panel folds out as one rigid piece.
  const vane = panel([3.059,.155,.016],[0,-.401,.337],.007,metal(1.03,.75));
  vane.geometry.translate(0,.0775,0);
  const display = document.createElement('canvas');
  display.width = 512;
  display.height = 256;
  const ctx = display.getContext('2d');
  ctx.shadowColor = '#bcddff';
  ctx.shadowBlur = 9;
  ctx.fillStyle = '#f2faff';
  ctx.font = '600 148px Helvetica, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('22°',256,181);
  const texture = new T.CanvasTexture(display);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = Math.min(4,renderer.capabilities.getMaxAnisotropy());
  const digits = new T.Mesh(new T.PlaneGeometry(.43,.215),
    new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false}));
  digits.position.set(.99,.056,.371);
  digits.rotation.x = .02;
  scene.add(digits);

  const rig = ParallaxStudio.camera([
    {p:0, position:[-2.62,-.71,5.35],roll:7.5},
    {p:.36,position:[-1.74,-.72,5.45],roll:3},
    {p:.69,position:[-.54,-.45,6.25],roll:.6},
    {p:1,position:[0,-.42,11.6]}
  ]);
  const origin = new T.Vector3();
  const vertical = new T.Vector3(0,1,0);
  let lastFrame;
  return function draw({w,h,t,cx,cy,span,room,light=1,x=0,y=0,drift=0,open=1,led=1,glint:shine=0,lamp=1}) {
    const key = [w,h,t,cx,cy,span,room,light,x,y,drift,open,led,shine,lamp,devicePixelRatio].join('/');
    if (key === lastFrame) return;
    lastFrame = key;
    const portrait = w/h <= .93;
    // Keep the buffer stable as the model moves and cap its cost on Retina and 4K screens.
    const height = Math.ceil(h*(portrait ? .68 : .82));
    const top = Math.round(cy*h-height/2);
    const ratio = Math.min(devicePixelRatio,1.5,Math.sqrt(1550000/(w*height)),2100/Math.max(w,height));
    const widthPx = Math.round(w*ratio), heightPx = Math.round(height*ratio);
    if (canvas.width !== widthPx || canvas.height !== heightPx) {
      renderer.setSize(widthPx,heightPx,false);
    }
    canvas.style.height=height+'px';
    canvas.style.transform='translateY('+top+'px)';
    const pose = rig.at(t);
    pose.applyTo(camera,w,height);
    camera.position.applyAxisAngle(vertical,x*.047);
    camera.position.y -= y*.155;
    camera.lookAt(origin.set(...pose.target));
    if (portrait) camera.rotateZ(-.095*(1-t)**3);
    const distance = camera.position.distanceTo(origin);
    camera.fov = 2*Math.atan(height*3.34/(2*distance*span))*180/Math.PI;
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[8] = 1-2*cx;
    camera.projectionMatrix.elements[9] = 2*(cy*h-top)/height-1;
    sweep.value = -2.55+1.74*light+2.4*t + x*.74 - y*.16 + drift*.29;
    shift.value.set(x*.043+drift*.014,-y*.047);
    warmth.value = room;
    glint.value = shine;
    lampLight.value = lamp;
    // Recess the hinge as it opens to keep the edge inside the end cap.
    vane.position.z = .337 - .092*open;
    vane.rotation.x = .124 + 1.30*open;
    const digitScale = (portrait?1.33:1.03)*(1-.09*room);
    digits.scale.setScalar(digitScale);
    digits.material.opacity = led;
    digits.visible = led>0;
    renderer.render(scene,camera);
  };
}
