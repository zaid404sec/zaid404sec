/* Prime Auto Care 2.22.0 - custom procedural pearl-white SUV wash scene.
 * Lazy-loads Three.js only when a canvas enters view. The wash story is scroll-led.
 * Reduced-motion, data-saver and WebGL/CDN failures keep a readable static fallback.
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
        const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js');
        if (!mount.isConnected) return;
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(35, 1, .1, 80);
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
        const mat = (color, roughness = .28, metalness = .35, extra = {}) =>
          new THREE.MeshPhysicalMaterial({ color, roughness, metalness, clearcoat: .72, clearcoatRoughness: .17, ...extra });
        const pearl = mat(0xe9edf1, .19, .54);
        const pearlLow = mat(0xaeb8c4, .24, .62);
        const glass = mat(0x14283a, .12, .48, { side: THREE.DoubleSide, transmission: .04 });
        const black = mat(0x080d13, .44, .24);
        const chrome = mat(0xc8d0d9, .19, .88);
        const tireMat = mat(0x090d13, .62, .08);
        const gold = mat(0xcaa35d, .2, .86);
        const lightMat = new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffd88c, emissiveIntensity: 1.15, roughness: .2 });

        const addBox = (w,h,d,x,y,z,material,parent=car,rx=0,ry=0,rz=0) => {
          const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), material);
          mesh.position.set(x,y,z); mesh.rotation.set(rx,ry,rz); parent.add(mesh); return mesh;
        };
        const addShape = (coords, depth, zCenter, material) => {
          const shape = new THREE.Shape();
          shape.moveTo(coords[0][0], coords[0][1]);
          for (let i=1;i<coords.length;i++) shape.lineTo(coords[i][0], coords[i][1]);
          shape.closePath();
          const geometry = new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSegments:5,steps:1,bevelSize:.055,bevelThickness:.045,curveSegments:12});
          geometry.translate(0,0,zCenter-depth/2);
          const mesh = new THREE.Mesh(geometry,material); car.add(mesh); return mesh;
        };

        // Sculpted SUV side profile and raised cabin.
        const body = new THREE.Shape();
        body.moveTo(-2.15,.35); body.lineTo(-2.15,.86);
        body.quadraticCurveTo(-2.12,1.03,-1.88,1.08);
        body.lineTo(-1.47,1.13); body.lineTo(-1.02,1.56);
        body.quadraticCurveTo(-.88,1.65,-.68,1.65); body.lineTo(.74,1.63);
        body.quadraticCurveTo(.98,1.61,1.14,1.42); body.lineTo(1.48,1.04);
        body.quadraticCurveTo(1.71,.94,2.12,.82); body.lineTo(2.18,.58);
        body.quadraticCurveTo(2.17,.38,1.96,.35); body.lineTo(-2.15,.35); body.closePath();
        const bodyGeo = new THREE.ExtrudeGeometry(body,{depth:1.24,bevelEnabled:true,bevelSegments:7,steps:1,bevelSize:.075,bevelThickness:.065,curveSegments:18});
        bodyGeo.translate(0,0,-.62);
        car.add(new THREE.Mesh(bodyGeo,pearl));

        // Side glass and satin trim, mirrored on both sides.
        const sideWindows = [
          [[-1.35,1.19],[-.94,1.54],[-.13,1.54],[-.13,1.19]],
          [[-.04,1.54],[.69,1.53],[1.02,1.2],[-.04,1.2]]
        ];
        for (const side of [-1,1]) {
          for (const coords of sideWindows) {
            const shape = new THREE.Shape(); shape.moveTo(coords[0][0],coords[0][1]);
            for(let i=1;i<coords.length;i++) shape.lineTo(coords[i][0],coords[i][1]);
            shape.closePath();
            const pane = new THREE.Mesh(new THREE.ShapeGeometry(shape,14),glass);
            pane.position.z=side*.627; car.add(pane);
            const outline = new THREE.LineSegments(new THREE.EdgesGeometry(pane.geometry),new THREE.LineBasicMaterial({color:0xd0d6dc,transparent:true,opacity:.72}));
            outline.position.z=side*.003; car.add(outline);
          }
          addBox(2.8,.035,.027,-.03,.47,side*.655,gold,car,0,0,0);
          addBox(2.7,.025,.018,-.02,.55,side*.658,chrome);
          // Door handles, mirrors and a side step.
          addBox(.18,.035,.035,.03,1.01,side*.656,chrome);
          addBox(.22,.12,.18,.87,1.12,side*.73,pearl,car,0,0,side*.08);
          addBox(1.8,.06,.13,-.02,.28,side*.65,black);
          // Door gaps.
          const seamMat = new THREE.LineBasicMaterial({color:0x64707e,transparent:true,opacity:.48});
          for (const x of [-.46,.56]) {
            const pts=[new THREE.Vector3(x,.58,side*.663),new THREE.Vector3(x,.98,side*.663)];
            car.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),seamMat));
          }
        }

        // Windscreen, rear glass and roof treatment.
        const windshield = new THREE.Mesh(new THREE.PlaneGeometry(.94,.48),glass);
        windshield.position.set(.94,1.36,0); windshield.rotation.z=-.49; windshield.rotation.y=Math.PI/2; car.add(windshield);
        const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(.78,.43),glass);
        rearGlass.position.set(-1.22,1.34,0); rearGlass.rotation.z=.45; rearGlass.rotation.y=Math.PI/2; car.add(rearGlass);
        addBox(1.63,.075,1.03,-.13,1.68,0,pearl);
        for(const z of [-.48,.48]){
          addBox(2.35,.04,.035,-.02,1.72,z,gold);
          addBox(.06,.12,.055,-1.02,1.66,z,chrome);
        }
        addBox(.13,.13,1.12,-1.88,1.04,0,pearlLow);

        // Front fascia, grille, headlights and lower intake.
        addBox(.075,.34,.78,2.145,.67,0,black);
        for(let i=0;i<7;i++) addBox(.018,.025,.69,2.19,.52+i*.045,0,chrome);
        addBox(.08,.12,.58,2.13,.41,0,black);
        for(const z of [-.43,.43]){
          addBox(.07,.12,.26,2.17,.86,z,black);
          addBox(.035,.045,.21,2.21,.88,z,lightMat);
          addBox(.08,.18,.09,2.11,.63,z,pearlLow);
          addBox(.09,.035,.18,2.12,.33,z,gold);
        }
        // Rear lamp strip and visible lower bumpers.
        addBox(.09,.12,.7,-2.14,.77,0,black);
        addBox(.045,.045,.62,-2.2,.82,0,lightMat);
        addBox(.16,.14,1.13,2.04,.34,0,pearlLow);
        addBox(.12,.14,1.08,-2.02,.34,0,pearlLow);
        addBox(.17,.06,.68,2.13,.27,0,black);

        // Wheels, alloy discs, spokes and raised arches.
        for(const x of [-1.38,1.36]) {
          for(const z of [-.64,.64]) {
            const wheel = new THREE.Mesh(new THREE.CylinderGeometry(.365,.365,.2,40),tireMat);
            wheel.rotation.x=Math.PI/2; wheel.position.set(x,.37,z); car.add(wheel);
            const outerZ=z+Math.sign(z)*.108;
            const disc = new THREE.Mesh(new THREE.CylinderGeometry(.265,.265,.024,36),black);
            disc.rotation.x=Math.PI/2; disc.position.set(x,.37,outerZ); car.add(disc);
            const rim = new THREE.Mesh(new THREE.TorusGeometry(.25,.026,10,48),chrome);
            rim.position.set(x,.37,outerZ+Math.sign(z)*.015); car.add(rim);
            const hub = new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,.035,24),gold);
            hub.rotation.x=Math.PI/2; hub.position.set(x,.37,outerZ+Math.sign(z)*.03); car.add(hub);
            for(let spoke=0;spoke<5;spoke++){
              const a=spoke*Math.PI*2/5;
              const bar=addBox(.19,.026,.02,x+Math.cos(a)*.125,.37+Math.sin(a)*.125,outerZ+Math.sign(z)*.022,chrome,car,0,0,a);
            }
            const points=[];
            for(let j=0;j<=24;j++){const a=Math.PI*j/24;points.push(new THREE.Vector3(x+Math.cos(a)*.405,.37+Math.sin(a)*.405,z+Math.sign(z)*.02))}
            const arch=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),32,.035,8,false),pearlLow);car.add(arch);
          }
        }

        // Mud speckles on the lower doors and wheel arches.
        const dirtGroup=new THREE.Group(); car.add(dirtGroup);
        const dirtMat=new THREE.MeshStandardMaterial({color:0x61452c,roughness:.96,transparent:true,opacity:.94,depthWrite:false});
        let seed=731;
        const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
        for(const side of [-1,1]){
          for(let i=0;i<92;i++){
            const x=-1.95+random()*3.65, y=.39+random()*.62, r=.012+random()*.035;
            const spot=new THREE.Mesh(new THREE.SphereGeometry(r,7,6),dirtMat);
            spot.position.set(x,y,side*(.63+random()*.012)); spot.scale.set(1.6,.85,.24); dirtGroup.add(spot);
          }
        }
        // Foam bubbles sit just off both sides of the body and rise over the roof.
        const foamGroup=new THREE.Group(); car.add(foamGroup);
        const foamMat=new THREE.MeshPhysicalMaterial({color:0xf2f7fa,roughness:.12,metalness:.02,transparent:true,opacity:0,depthWrite:false,clearcoat:1});
        for(let i=0;i<74;i++){
          const side=i%2?1:-1, angle=random()*Math.PI*2;
          const x=-1.95+random()*3.85, y=.55+random()*1.2, z=side*(.68+random()*.12);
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
          drop.position.set(-2.15+random()*4.3,.45+random()*1.35,side*(.78+random()*.42));
          drop.userData={base:drop.position.clone(),phase:random()*Math.PI*2,speed:.65+random()*.9};
          waterGroup.add(drop); droplets.push(drop);
        }
        const sprayMat=new THREE.MeshBasicMaterial({color:0x9bdcf4,transparent:true,opacity:0,depthWrite:false});
        const sprays=[];
        for(const side of [-1,1]){
          const points=[];
          for(let i=0;i<18;i++){
            const t=i/17;
            points.push(new THREE.Vector3(-2.05+t*4.1,1.35+Math.sin(t*Math.PI)*.38,side*(1.55-t*.55)));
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
        let pointerX=0,active=!document.hidden;
        mount.addEventListener('pointermove',event=>{
          const rect=mount.getBoundingClientRect();
          pointerX=((event.clientX-rect.left)/Math.max(rect.width,1)-.5)*.24;
        },{passive:true});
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
          car.rotation.y=.22+pointerX*.6+Math.sin(time*.25)*.018;
          car.position.y=Math.sin(time*.8)*.018;
          camera.position.x=5.15+Math.sin(time*.16)*.14;
          camera.position.y=2.85+Math.sin(time*.22)*.045;
          camera.lookAt(0,.86,0);
          renderer.render(scene,camera);
        };
        draw();
        mount.classList.add('pac-3d-ready');
        mount.dataset.pacProgress='scroll';
        window.addEventListener('resize',resize,{passive:true});
        mount.addEventListener('pac:dispose',()=>{
          cancelAnimationFrame(frame);sizeObserver.disconnect();renderer.dispose();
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
