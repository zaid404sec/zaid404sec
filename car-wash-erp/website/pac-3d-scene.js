/* Prime Auto Care - interactive real-geometry SUV wash scene.
 * Loads a pinned CC0 GLB only when a scene enters view; wash effects remain scroll-led.
 * Reduced-motion, data-saver and WebGL/CDN/model failures keep a readable fallback.
 */
const PAC_SCENE_SELECTOR = '#pac-site-3d,#pac-booking-3d,#pac-transformation-3d';
const stages = Array.from(document.querySelectorAll(PAC_SCENE_SELECTOR));
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const smooth = (a, b, v) => { const t = clamp((v-a)/(b-a), 0, 1); return t*t*(3-2*t); };

if (stages.length) {
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
  const saveData = navigator.connection?.saveData === true;
  const webgl = (() => {
    try {
      const canvas = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')));
    } catch { return false; }
  })();

  if (reduced || saveData || !webgl) {
    stages.forEach(stage => stage.classList.add('pac-3d-fallback'));
  } else {
    const mountScene = async mount => {
      if (mount.dataset.pacReady === '1') return;
      mount.dataset.pacReady = '1';
      try {
        const THREE_VERSION = '0.186.1';
        const THREE = await import(`https://cdn.jsdelivr.net/npm/three@${THREE_VERSION}/build/three.module.js`);
        const [{ GLTFLoader }, { KTX2Loader }, { MeshoptDecoder }] = await Promise.all([
          import(`https://cdn.jsdelivr.net/npm/three@${THREE_VERSION}/examples/jsm/loaders/GLTFLoader.js`),
          import(`https://cdn.jsdelivr.net/npm/three@${THREE_VERSION}/examples/jsm/loaders/KTX2Loader.js`),
          import(`https://cdn.jsdelivr.net/npm/three@${THREE_VERSION}/examples/jsm/libs/meshopt_decoder.module.js`)
        ]);
        if (!mount.isConnected) return;
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(33, 1, .1, 80);
        camera.position.set(5.15, 2.85, 6.2);
        camera.lookAt(0, .86, 0);

        const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.12;
        renderer.shadowMap.enabled = false;
        mount.appendChild(renderer.domElement);

        scene.add(new THREE.HemisphereLight(0xe8f1ff, 0x17202a, 2.0));
        const key = new THREE.DirectionalLight(0xfff1d5, 3.5); key.position.set(3.5, 6, 4); scene.add(key);
        const rim = new THREE.PointLight(0xd7ad63, 27, 14); rim.position.set(-3.7, 2.5, -2.5); scene.add(rim);
        const fill = new THREE.PointLight(0x8db5d6, 8, 10); fill.position.set(2.3, 2.2, 4.5); scene.add(fill);
        const frontGlow = new THREE.PointLight(0xf5e4bd, 5, 6); frontGlow.position.set(4, 1.1, 0); scene.add(frontGlow);

        const car = new THREE.Group(); scene.add(car);
        const ktx2Loader = new KTX2Loader()
          .setTranscoderPath(`https://cdn.jsdelivr.net/npm/three@${THREE_VERSION}/examples/jsm/libs/basis/`)
          .detectSupport(renderer);
        const gltfLoader = new GLTFLoader().setKTX2Loader(ktx2Loader).setMeshoptDecoder(MeshoptDecoder);
        // Generic mid-size SUV, CC0 1.0, pinned immutable asset (not a manufacturer-branded scan).
        const gltf = await gltfLoader.loadAsync('https://tevy.dev/models/suv/v1/lod0.glb');
        const vehicleModel = gltf.scene;
        const vehicleBounds = new THREE.Box3().setFromObject(vehicleModel);
        const vehicleCenter = vehicleBounds.getCenter(new THREE.Vector3());
        vehicleModel.position.x -= vehicleCenter.x;
        vehicleModel.position.z -= vehicleCenter.z;
        vehicleModel.position.y -= vehicleBounds.min.y;
        vehicleModel.traverse(object => {
          if (!object.isMesh) return;
          object.castShadow = true;
          object.receiveShadow = true;
          const hadMaterialArray = Array.isArray(object.material);
          const materials = hadMaterialArray ? object.material : [object.material];
          const recolored = materials.map(original => {
            const material = original.clone();
            if (/paint|body|exterior/i.test(`${material.name || ''} ${object.name || ''}`)) {
              material.color?.set('#e9edf2');
              if ('metalness' in material) material.metalness = .58;
              if ('roughness' in material) material.roughness = .2;
              if ('clearcoat' in material) material.clearcoat = 1;
              if ('clearcoatRoughness' in material) material.clearcoatRoughness = .12;
            }
            return material;
          });
          object.material = hadMaterialArray ? recolored : recolored[0];
        });
        car.add(vehicleModel);
        const wheelNodes = ['wheel_FL','wheel_FR','wheel_RL','wheel_RR']
          .map(name => vehicleModel.getObjectByName(name)).filter(Boolean);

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
        ground.rotation.x=-Math.PI/2; ground.position.y=-.005; scene.add(ground);

        const resize = () => {
          const w=Math.max(1,mount.clientWidth),h=Math.max(1,mount.clientHeight);
          camera.aspect=w/h; camera.updateProjectionMatrix(); renderer.setSize(w,h,false);
        };
        const sizeObserver = new ResizeObserver(resize); sizeObserver.observe(mount); resize();
        let active=!document.hidden,dragging=false,lastPointerX=0,userRotation=.22;
        mount.style.touchAction='pan-y';
        mount.style.cursor='grab';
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
          frame=requestAnimationFrame(draw);
          if(!active||!mount.isConnected)return;
          const time=clock.getElapsedTime(),p=readProgress();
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
          renderer.render(scene,camera);
        };
        draw();
        mount.classList.add('pac-3d-ready');
        mount.dataset.pacProgress='scroll';
        mount.dataset.pacModel='tevy-suv-v1';
        mount.setAttribute('aria-label','Interactive 3D SUV. Drag left or right to rotate the vehicle. Scroll the transformation section to view the wash stages.');
        window.addEventListener('resize',resize,{passive:true});
        mount.addEventListener('pac:dispose',()=>{
          cancelAnimationFrame(frame);sizeObserver.disconnect();renderer.dispose();ktx2Loader.dispose();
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
