/* Prime Auto Care - interactive procedural SUV wash scene.
 * Vehicle geometry is built locally with Three.js; no external model download is required.
 * Reduced-motion renders a static 3D vehicle; wash effects remain scroll-led.
 */
const PAC_SCENE_SELECTOR = '#pac-site-3d,#pac-booking-3d,#pac-transformation-3d';
const stages = Array.from(document.querySelectorAll(PAC_SCENE_SELECTOR));
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const smooth = (a, b, v) => { const t = clamp((v-a)/(b-a), 0, 1); return t*t*(3-2*t); };

if (stages.length) {
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
  const webgl = (() => {
    try {
      const canvas = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')));
    } catch { return false; }
  })();

  if (!webgl) {
    stages.forEach(stage => stage.classList.add('pac-3d-fallback'));
  } else {
    const mountScene = async mount => {
      if (mount.dataset.pacReady === '1') return;
      mount.dataset.pacReady = '1';
      try {
        const THREE_VERSION = '0.186.1';
        const THREE = await import(`https://cdn.jsdelivr.net/npm/three@${THREE_VERSION}/build/three.module.js`);
        const [{ Reflector }, { EffectComposer }, { RenderPass }, { ShaderPass }] = await Promise.all([
          import(`https://cdn.jsdelivr.net/npm/three@${THREE_VERSION}/examples/jsm/objects/Reflector.js`),
          import(`https://cdn.jsdelivr.net/npm/three@${THREE_VERSION}/examples/jsm/postprocessing/EffectComposer.js`),
          import(`https://cdn.jsdelivr.net/npm/three@${THREE_VERSION}/examples/jsm/postprocessing/RenderPass.js`),
          import(`https://cdn.jsdelivr.net/npm/three@${THREE_VERSION}/examples/jsm/postprocessing/ShaderPass.js`)
        ]);
        if (!mount.isConnected) return;
        const scene = new THREE.Scene();
        scene.fog = new THREE.FogExp2(0x182431, .018);
        const camera = new THREE.PerspectiveCamera(33, 1, .1, 80);
        camera.position.set(5.15, 2.85, 6.2);
        camera.lookAt(0, .86, 0);

        const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.08;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        mount.appendChild(renderer.domElement);

        // Procedural high-dynamic-range studio environment: soft ceiling panels,
        // warm side cards and a cooler horizon. PMREM converts the equirectangular
        // HDR texture into the PBR reflection/lighting environment without an
        // external image dependency. WebGL1 uses a branded LDR environment fallback.
        let hdriTarget = null;
        try {
          const width = 512, height = 256;
          const makeHdri = () => {
            const pixels = new Float32Array(width * height * 4);
            for (let y=0; y<height; y++) for (let x=0; x<width; x++) {
              const u=x/width, v=y/height;
              const horizon=Math.exp(-Math.pow((v-.49)*3.4,2));
              const ceiling=Math.exp(-Math.pow((v-.18)*5.2,2));
              const floor=Math.exp(-Math.pow((v-.88)*4.2,2));
              const panel=(cx,cy,sx,sy,power)=>power*Math.exp(-Math.pow((u-cx)/sx,4)-Math.pow((v-cy)/sy,4));
              const radiance=.16+.42*horizon+.22*ceiling+.09*floor+
                panel(.23,.23,.075,.15,4.8)+panel(.77,.23,.075,.15,4.2)+panel(.5,.12,.11,.055,2.4);
              const warm=panel(.11,.5,.045,.2,1.15)+panel(.89,.5,.045,.2,.9);
              const i=(y*width+x)*4;
              pixels[i]=radiance*1.02+warm*.16;
              pixels[i+1]=radiance*.98+warm*.105;
              pixels[i+2]=radiance*.94-warm*.055;
              pixels[i+3]=1;
            }
            const texture=new THREE.DataTexture(pixels,width,height,THREE.RGBAFormat,THREE.FloatType);
            texture.mapping=THREE.EquirectangularReflectionMapping;
            texture.colorSpace=THREE.LinearSRGBColorSpace;
            texture.needsUpdate=true;
            return texture;
          };
          const hdriTexture = renderer.capabilities.isWebGL2 ? makeHdri() : (() => {
            const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
            const ctx=canvas.getContext('2d');const gradient=ctx.createLinearGradient(0,0,0,256);
            gradient.addColorStop(0,'#b8c5d1');gradient.addColorStop(.48,'#6c7d8d');gradient.addColorStop(1,'#141b24');
            ctx.fillStyle=gradient;ctx.fillRect(0,0,512,256);ctx.fillStyle='rgba(255,242,214,.9)';
            ctx.fillRect(82,35,50,74);ctx.fillRect(378,35,50,74);
            const texture=new THREE.CanvasTexture(canvas);texture.mapping=THREE.EquirectangularReflectionMapping;return texture;
          })();
          const pmrem=new THREE.PMREMGenerator(renderer);
          pmrem.compileEquirectangularShader();
          hdriTarget=pmrem.fromEquirectangular(hdriTexture);
          scene.environment=hdriTarget.texture;
          scene.environmentIntensity=.58;
          hdriTexture.dispose();pmrem.dispose();
        } catch (environmentError) {
          console.info('Procedural HDRI unavailable; ambient studio lighting remains active.',environmentError?.message||environmentError);
        }

        scene.add(new THREE.HemisphereLight(0xe8f1ff, 0x17202a, 1.25));
        const key = new THREE.DirectionalLight(0xfff1d5, 3.1); key.position.set(3.5, 6, 4);
        key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.near=.5;key.shadow.camera.far=22;
        key.shadow.camera.left=-7;key.shadow.camera.right=7;key.shadow.camera.top=7;key.shadow.camera.bottom=-7;
        key.shadow.bias=-.00008;key.shadow.normalBias=.025;key.shadow.radius=5;scene.add(key);
        const rim = new THREE.PointLight(0xd7ad63, 27, 14); rim.position.set(-3.7, 2.5, -2.5); scene.add(rim);
        const fill = new THREE.PointLight(0x8db5d6, 8, 10); fill.position.set(2.3, 2.2, 4.5); scene.add(fill);
        const frontGlow = new THREE.PointLight(0xf5e4bd, 5, 6); frontGlow.position.set(4, 1.1, 0); scene.add(frontGlow);

        const car = new THREE.Group(); scene.add(car);
        // Bundled procedural SUV geometry: no remote GLB dependency, so the real 3D car
        // renders reliably on mobile, desktop, and inside the Android WebView.
        const paint = new THREE.MeshPhysicalMaterial({color:0xe9edf2,metalness:.52,roughness:.22,clearcoat:1,clearcoatRoughness:.12});
        const darkPaint = new THREE.MeshStandardMaterial({color:0x18212b,metalness:.62,roughness:.28});
        const glass = new THREE.MeshPhysicalMaterial({color:0x172b3b,metalness:.32,roughness:.12,transparent:true,opacity:.94,clearcoat:1});
        const rubber = new THREE.MeshStandardMaterial({color:0x101216,roughness:.92});
        const alloy = new THREE.MeshStandardMaterial({color:0xb7c0c9,metalness:.86,roughness:.22});
        const lamp = new THREE.MeshStandardMaterial({color:0xffedc4,emissive:0xffd98a,emissiveIntensity:1.2});
        const tailLamp = new THREE.MeshStandardMaterial({color:0xc62f24,emissive:0x8c120b,emissiveIntensity:.65});
        const addPart=(geometry,material,x,y,z,rx=0,ry=0,rz=0)=>{
          const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.rotation.set(rx,ry,rz);
          mesh.castShadow=true;mesh.receiveShadow=true;car.add(mesh);return mesh;
        };
        // Main body, bonnet, rear quarter, passenger cabin and roof.
        addPart(new THREE.BoxGeometry(2.12,.58,4.35),paint,0,.72,0);
        addPart(new THREE.BoxGeometry(2.04,.28,1.28),paint,0,.99,1.43);
        addPart(new THREE.BoxGeometry(2.04,.30,.92),paint,0,.98,-1.63);
        addPart(new THREE.BoxGeometry(1.78,.66,2.18),paint,0,1.27,-.22);
        addPart(new THREE.BoxGeometry(1.82,.16,1.94),darkPaint,0,1.68,-.24);
        // Deep tinted side glazing and front/rear windscreens.
        for(const side of [-1,1]){
          addPart(new THREE.BoxGeometry(.025,.37,1.62),glass,side*.905,1.34,-.22);
          addPart(new THREE.BoxGeometry(.12,.12,.25),darkPaint,side*1.08,1.18,.82);
          addPart(new THREE.BoxGeometry(.08,.10,.28),paint,side*1.12,1.19,.82);
          addPart(new THREE.BoxGeometry(.035,.10,3.35),darkPaint,side*1.075,.66,0);
        }
        addPart(new THREE.BoxGeometry(1.66,.38,.035),glass,0,1.34,.91,-.16);
        addPart(new THREE.BoxGeometry(1.62,.34,.035),glass,0,1.34,-1.34,.16);
        // Four detailed wheels with machined alloy hubs.
        for(const x of [-1.055,1.055]) for(const z of [-1.43,1.43]){
          addPart(new THREE.CylinderGeometry(.43,.43,.24,36),rubber,x,.43,z,0,0,Math.PI/2);
          addPart(new THREE.CylinderGeometry(.255,.255,.255,32),alloy,x,.43,z,0,0,Math.PI/2);
          addPart(new THREE.CylinderGeometry(.105,.105,.27,24),darkPaint,x,.43,z,0,0,Math.PI/2);
          for(let spoke=0;spoke<5;spoke++){
            const angle=spoke*Math.PI*2/5;
            addPart(new THREE.BoxGeometry(.045,.19,.035),alloy,x,.43+Math.cos(angle)*.14,z+Math.sin(angle)*.14,angle,0,0);
          }
        }
        // Front grille, bumper, headlights, rear lamps and side mirrors.
        addPart(new THREE.BoxGeometry(1.12,.22,.055),darkPaint,0,.67,2.205);
        addPart(new THREE.BoxGeometry(.62,.075,.06),alloy,0,.69,2.24);
        for(const x of [-.72,.72]){
          addPart(new THREE.BoxGeometry(.34,.16,.075),lamp,x,.88,2.20);
          addPart(new THREE.BoxGeometry(.28,.13,.075),tailLamp,x,.88,-2.20);
          addPart(new THREE.BoxGeometry(.22,.13,.28),darkPaint,x*1.28,1.28,.62);
        }
        addPart(new THREE.BoxGeometry(1.92,.12,.18),darkPaint,0,.43,2.16);
        addPart(new THREE.BoxGeometry(1.92,.12,.18),darkPaint,0,.43,-2.16);
        // Mud speckles on the lower doors and wheel arches.
        const dirtGroup=new THREE.Group(); car.add(dirtGroup);
        const dirtMat=new THREE.MeshStandardMaterial({color:0x61452c,roughness:.96,transparent:true,opacity:.94,depthWrite:false});
        let seed=731;
        const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
        for(const side of [-1,1]){
          for(let i=0;i<92;i++){
            const z=-2.18+random()*4.36, y=.32+random()*.62, r=.012+random()*.035;
            const spot=new THREE.Mesh(new THREE.SphereGeometry(r,7,6),dirtMat);
            spot.position.set(side*(1.05+random()*.018),y,z); spot.scale.set(.24,.85,1.6); dirtGroup.add(spot);
          }
        }
        // Foam bubbles sit just off both sides of the body and rise over the roof.
        const foamGroup=new THREE.Group(); car.add(foamGroup);
        const foamMat=new THREE.MeshPhysicalMaterial({color:0xf2f7fa,roughness:.12,metalness:.02,transparent:true,opacity:0,depthWrite:false,clearcoat:1});
        for(let i=0;i<74;i++){
          const side=i%2?1:-1, angle=random()*Math.PI*2;
          const x=side*(1.08+random()*.14), y=.55+random()*1.2, z=-2.25+random()*4.5;
          const radius=.035+random()*.085;
          const bubble=new THREE.Mesh(new THREE.SphereGeometry(radius,10,8),foamMat);
          bubble.position.set(x,y,z); bubble.userData.baseY=y; bubble.userData.phase=random()*Math.PI*2;
          foamGroup.add(bubble);
        }

        // Rinse stage: lightweight animated water droplets and twin spray ribbons.
        // These are procedural meshes (no stock image/video), tied to the scroll timeline.
        const waterGroup=new THREE.Group(); scene.add(waterGroup);
        const waterMat=new THREE.MeshPhysicalMaterial({color:0x8fd7f4,roughness:.08,metalness:.08,
          transparent:true,opacity:0,depthWrite:false,clearcoat:1,clearcoatRoughness:.04});
        const droplets=[];
        for(let i=0;i<54;i++){
          const side=i%2?1:-1;
          const drop=new THREE.Mesh(new THREE.SphereGeometry(.018+random()*.022,8,6),waterMat);
          drop.position.set(side*(1.15+random()*.42),.45+random()*1.35,-2.25+random()*4.5);
          drop.userData={base:drop.position.clone(),phase:random()*Math.PI*2,speed:.65+random()*.9};
          waterGroup.add(drop); droplets.push(drop);
        }
        const sprayMat=new THREE.MeshBasicMaterial({color:0x9bdcf4,transparent:true,opacity:0,depthWrite:false});
        const sprays=[];
        for(const side of [-1,1]){
          const points=[];
          for(let i=0;i<18;i++){
            const t=i/17;
            points.push(new THREE.Vector3(side*(1.55-t*.55),1.35+Math.sin(t*Math.PI)*.38,-2.15+t*4.3));
          }
          const curve=new THREE.CatmullRomCurve3(points);
          const spray=new THREE.Mesh(new THREE.TubeGeometry(curve,42,.012,5,false),sprayMat);
          waterGroup.add(spray); sprays.push(spray);
        }
        // A moving warm reflection gives the final polished paint a cinematic reveal.
        const polishSweep=new THREE.PointLight(0xf5d99e,0,8);
        polishSweep.position.set(-3.4,2.6,2.4); scene.add(polishSweep);

        const platform = new THREE.Mesh(new THREE.CircleGeometry(3.55,80),new THREE.MeshBasicMaterial({color:0xc49b57,transparent:true,opacity:.07,side:THREE.DoubleSide}));
        platform.rotation.x=-Math.PI/2; platform.position.y=.025; scene.add(platform);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(2.88,.014,8,120),new THREE.MeshBasicMaterial({color:0xd8b66e,transparent:true,opacity:.58}));
        ring.rotation.x=-Math.PI/2; ring.position.y=.035; scene.add(ring);
        const ground = new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:0x0c1119,roughness:.82,metalness:.16}));
        ground.rotation.x=-Math.PI/2; ground.position.y=-.025;ground.receiveShadow=true;scene.add(ground);

        // Real planar reflection beneath the car, downsampled on phones.
        const mobileScene=window.matchMedia?.('(max-width: 620px)').matches===true;
        const mirrorResolution=mobileScene?256:512;
        const reflector=new Reflector(new THREE.PlaneGeometry(12,12),{
          clipBias:.002,textureWidth:mirrorResolution,textureHeight:mirrorResolution,color:0x858c95
        });
        reflector.rotation.x=-Math.PI/2;reflector.position.y=-.012;reflector.renderOrder=1;scene.add(reflector);

        // Screen-space ray marching through a bounded mist volume gives the
        // scene subtle atmospheric scatter without a full-resolution volume pass.
        const fogUniforms={uTime:{value:0},uDensity:{value:.16},uFogColor:{value:new THREE.Color(0x71879a)}};
        const fogVolume=new THREE.Mesh(new THREE.BoxGeometry(12,5.1,12),new THREE.ShaderMaterial({
          uniforms:fogUniforms,transparent:true,depthWrite:false,depthTest:false,side:THREE.BackSide,
          vertexShader:`varying vec3 vFogWorld;void main(){vec4 world=modelMatrix*vec4(position,1.0);vFogWorld=world.xyz;gl_Position=projectionMatrix*viewMatrix*world;}`,
          fragmentShader:`varying vec3 vFogWorld;uniform float uTime;uniform float uDensity;uniform vec3 uFogColor;
            void main(){vec3 ray=vFogWorld-cameraPosition;float rayLength=length(ray);vec3 direction=ray/max(rayLength,0.0001);float optical=0.0;
              for(int i=0;i<20;i++){float t=(float(i)+0.5)/20.0;vec3 p=cameraPosition+direction*rayLength*t;
                float low=smoothstep(-0.15,0.8,p.y);float high=1.0-smoothstep(2.7,5.1,p.y);
                float softNoise=0.82+0.18*sin(p.x*1.7+p.z*1.3+uTime*0.12);
                optical+=low*high*softNoise;}
              float opacity=1.0-exp(-uDensity*rayLength*optical/20.0);gl_FragColor=vec4(uFogColor,clamp(opacity*0.62,0.0,0.105));}`
        }));
        fogVolume.position.set(0,2.55,0);fogVolume.renderOrder=10;scene.add(fogVolume);

        // Restrained cinematic colour grade applied after scene/reflection rendering.
        const composer=new EffectComposer(renderer);
        composer.addPass(new RenderPass(scene,camera));
        const gradePass=new ShaderPass({
          uniforms:{tDiffuse:{value:null},uContrast:{value:1.045},uSaturation:{value:1.075},uWarmth:{value:.012}},
          vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
          fragmentShader:`uniform sampler2D tDiffuse;uniform float uContrast;uniform float uSaturation;uniform float uWarmth;varying vec2 vUv;
            void main(){vec4 base=texture2D(tDiffuse,vUv);vec3 colour=(base.rgb-0.5)*uContrast+0.5;
              float luminance=dot(colour,vec3(0.2126,0.7152,0.0722));colour=mix(vec3(luminance),colour,uSaturation);
              colour.r+=uWarmth;colour.g+=uWarmth*0.25;colour.b-=uWarmth*0.45;
              float vignette=1.0-smoothstep(0.25,0.86,length(vUv-vec2(0.5)));
              colour*=mix(0.87,1.0,vignette);gl_FragColor=vec4(clamp(colour,0.0,1.0),base.a);}`
        });
        composer.addPass(gradePass);

        const resize = () => {
          const w=Math.max(1,mount.clientWidth),h=Math.max(1,mount.clientHeight);
          camera.aspect=w/h; camera.updateProjectionMatrix(); renderer.setSize(w,h,false);composer.setSize(w,h);
        };
        const sizeObserver = new ResizeObserver(resize); sizeObserver.observe(mount); resize();
        let active=!document.hidden,dragging=false,lastPointerX=0,userRotation=.22;
        mount.style.touchAction='pan-y';
        if(reduced){mount.style.cursor='default';mount.style.pointerEvents='none';}
        mount.style.cursor=reduced?'default':'grab';
        mount.addEventListener('pointerdown',event=>{
          dragging=true;lastPointerX=event.clientX;mount.style.cursor='grabbing';
          try{mount.setPointerCapture(event.pointerId)}catch{}
        });
        mount.addEventListener('pointermove',event=>{
          if(!dragging)return;
          const delta=event.clientX-lastPointerX;lastPointerX=event.clientX;
          userRotation+=delta*.009;
        },{passive:true});
        const stopDrag=event=>{dragging=false;mount.style.cursor='grab';try{if(event?.pointerId!==undefined&&mount.hasPointerCapture(event.pointerId))mount.releasePointerCapture(event.pointerId)}catch{}};
        const rotateKeyboard=event=>{if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();userRotation += event.key === 'ArrowLeft' ? 0.12 : -0.12;}};
        mount.addEventListener('keydown',rotateKeyboard);
        mount.addEventListener('pointerup',stopDrag);
        mount.addEventListener('pointercancel',stopDrag);
        mount.addEventListener('lostpointercapture',stopDrag);
        const visibility=()=>{active=!document.hidden;};
        document.addEventListener('visibilitychange',visibility);

        const transformation = mount.id==='pac-transformation-3d' ? mount.closest('#experience') : null;
        const readProgress=()=>{
          if(!transformation) return 1; // Hero and booking views start with the clean finish.
          const top=transformation.getBoundingClientRect().top+window.scrollY;
          const travel=Math.max(1,transformation.offsetHeight-window.innerHeight);
          return clamp((window.scrollY-top)/travel,0,1);
        };
        const clock=new THREE.Clock();
        let frame=0;
        const draw=()=>{
          if(!reduced) frame=requestAnimationFrame(draw);
          if(!active||!mount.isConnected)return;
          const time=clock.getElapsedTime(),p=readProgress();
          fogUniforms.uTime.value=time;
          const dirtAlpha=1-smooth(.05,.72,p);
          const foamAlpha=smooth(.12,.42,p)*(1-smooth(.58,.94,p));
          const rinseAlpha=smooth(.43,.59,p)*(1-smooth(.73,.88,p));
          const polishAlpha=smooth(.78,.97,p);
          dirtMat.opacity=dirtAlpha*.94;
          foamMat.opacity=foamAlpha*.86;
          waterMat.opacity=rinseAlpha*.82;
          sprayMat.opacity=rinseAlpha*.5;
          polishSweep.intensity=polishAlpha*18;
          polishSweep.position.x=-3.4+polishAlpha*6.8+Math.sin(time*.42)*.22;
          dirtGroup.visible=dirtAlpha>.015;
          foamGroup.visible=foamAlpha>.015;
          waterGroup.visible=rinseAlpha>.015;
          foamGroup.children.forEach(bubble=>{bubble.position.y=bubble.userData.baseY+Math.sin(time*1.25+bubble.userData.phase)*.035});
          droplets.forEach(drop=>{
            const b=drop.userData.base;
            const phase=time*drop.userData.speed+drop.userData.phase;
            drop.position.set(b.x+Math.sin(phase)*.11,b.y+Math.sin(phase*1.4)*.17,b.z);
          });
          car.rotation.y=userRotation+Math.sin(time*.25)*.018;
          car.position.y=Math.sin(time*.8)*.018;
          camera.position.x=5.15+Math.sin(time*.16)*.14;
          camera.position.y=2.85+Math.sin(time*.22)*.045;
          camera.lookAt(0,.82,0);
          composer.render();
        };
        draw();
        mount.classList.add('pac-3d-ready');
        mount.dataset.pacProgress='scroll';
        mount.dataset.pacModel='procedural-suv-v1';
        mount.setAttribute('aria-label','Interactive 3D SUV. Drag left or right to rotate the vehicle. Scroll the transformation section to view the wash stages.');
        window.addEventListener('resize',resize,{passive:true});
        mount.addEventListener('pac:dispose',()=>{
          cancelAnimationFrame(frame);sizeObserver.disconnect();composer.dispose();
          reflector.getRenderTarget()?.dispose?.();hdriTarget?.dispose?.();renderer.dispose();
          mount.removeEventListener('keydown',rotateKeyboard);
          scene.traverse(obj=>{obj.geometry?.dispose?.();if(Array.isArray(obj.material))obj.material.forEach(m=>m.dispose?.());else obj.material?.dispose?.()});
          document.removeEventListener('visibilitychange',visibility);
          window.removeEventListener('resize',resize);
        },{once:true});
      } catch(error) {
        mount.classList.add('pac-3d-fallback');
        console.info('Prime Auto Care 3D scene unavailable; the branded fallback remains active.',error?.message||error);
      }
    };
    const observer=new IntersectionObserver(entries=>{
      entries.forEach(entry=>{
        if(entry.isIntersecting){observer.unobserve(entry.target);void mountScene(entry.target);}
      });
    },{rootMargin:'180px'});
    stages.forEach(stage=>observer.observe(stage));
  }
}
