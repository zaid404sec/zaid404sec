/* Prime Auto Care custom real-time 3D hero scene.
 * Three.js loads only when a stage is visible and the device supports WebGL.
 * Photo/gradient branding remains the fallback for reduced-motion, data-saver,
 * unavailable WebGL, or a CDN/network failure.
 */
const stages=Array.from(document.querySelectorAll('#pac-site-3d,#pac-booking-3d'));
if(stages.length){
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const saveData=navigator.connection?.saveData===true;
  const webgl=(()=>{
    try{const c=document.createElement('canvas');return !!(window.WebGLRenderingContext&&(c.getContext('webgl2')||c.getContext('webgl')))}catch{return false}
  })();
  if(!reduced&&!saveData&&webgl){
    const mountScene=async mount=>{
      if(mount.dataset.pacReady==='1')return;
      mount.dataset.pacReady='1';
      try{
        const THREE=await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js');
        if(!mount.isConnected)return;
        const scene=new THREE.Scene();
        const camera=new THREE.PerspectiveCamera(34,1,.1,80);
        camera.position.set(4.3,2.35,5.5);camera.lookAt(0,.82,0);
        const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
        renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
        renderer.outputColorSpace=THREE.SRGBColorSpace;
        renderer.toneMapping=THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure=1.15;
        renderer.shadowMap.enabled=false;
        mount.appendChild(renderer.domElement);
        scene.add(new THREE.HemisphereLight(0xffe8c3,0x1b2430,2.15));
        const key=new THREE.DirectionalLight(0xffedcb,3.2);key.position.set(3,6,4);scene.add(key);
        const rim=new THREE.PointLight(0xd6a64e,24,12);rim.position.set(-3,2.4,-2);scene.add(rim);
        const fill=new THREE.PointLight(0xc8d8ee,7,9);fill.position.set(2,1.5,3.5);scene.add(fill);
        const car=new THREE.Group();scene.add(car);
        const shape=new THREE.Shape();
        shape.moveTo(-2.02,.34);shape.lineTo(-1.82,.34);shape.quadraticCurveTo(-1.6,.88,-1.05,.94);
        shape.lineTo(-.55,1.34);shape.quadraticCurveTo(-.38,1.46,-.1,1.46);shape.lineTo(.66,1.42);
        shape.quadraticCurveTo(1.02,1.39,1.24,1.12);shape.lineTo(1.52,.84);shape.quadraticCurveTo(1.83,.76,2.02,.58);
        shape.lineTo(2.04,.34);shape.lineTo(-2.02,.34);shape.closePath();
        const paint=new THREE.MeshStandardMaterial({color:0xc69b4d,metalness:.86,roughness:.24});
        const bodyGeo=new THREE.ExtrudeGeometry(shape,{depth:.94,bevelEnabled:true,bevelSegments:5,steps:1,bevelSize:.055,bevelThickness:.065,curveSegments:14});
        bodyGeo.translate(0,0,-.47);car.add(new THREE.Mesh(bodyGeo,paint));
        const glassShape=new THREE.Shape();
        glassShape.moveTo(-.83,.98);glassShape.lineTo(-.44,1.32);glassShape.quadraticCurveTo(-.31,1.38,-.1,1.38);
        glassShape.lineTo(.56,1.35);glassShape.quadraticCurveTo(.82,1.32,1.02,1.08);glassShape.lineTo(-.83,.98);glassShape.closePath();
        const glassGeo=new THREE.ShapeGeometry(glassShape,16);
        const glassMat=new THREE.MeshPhysicalMaterial({color:0x223747,metalness:.45,roughness:.16,clearcoat:1,side:THREE.DoubleSide});
        for(const z of [-.476,.476]){
          const pane=new THREE.Mesh(glassGeo,glassMat);pane.position.z=z;car.add(pane);
          const trim=new THREE.LineSegments(new THREE.EdgesGeometry(glassGeo),new THREE.LineBasicMaterial({color:0xe6c27f,transparent:true,opacity:.7}));
          trim.position.z=z+(z>0?.004:-.004);car.add(trim);
        }
        const tyre=new THREE.MeshStandardMaterial({color:0x0b1118,metalness:.45,roughness:.54});
        const rimMat=new THREE.MeshStandardMaterial({color:0xc9a15b,metalness:.9,roughness:.22});
        for(const x of [-1.22,1.25])for(const z of [-.52,.52]){
          const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.31,.31,.17,36),tyre);
          wheel.rotation.x=Math.PI/2;wheel.position.set(x,.33,z);car.add(wheel);
          const rimWheel=new THREE.Mesh(new THREE.TorusGeometry(.205,.027,10,36),rimMat);
          rimWheel.position.set(x,.33,z+(z>0?.091:-.091));car.add(rimWheel);
          const hub=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,.19,20),rimMat);
          hub.rotation.x=Math.PI/2;hub.position.set(x,.33,z);car.add(hub);
        }
        const accent=new THREE.MeshStandardMaterial({color:0xf2d99f,emissive:0x60401b,emissiveIntensity:.3,metalness:.6,roughness:.22});
        for(const z of [-.49,.49]){
          const sill=new THREE.Mesh(new THREE.BoxGeometry(2.9,.035,.025),accent);
          sill.position.set(-.02,.48,z);car.add(sill);
        }
        const floor=new THREE.Mesh(new THREE.CircleGeometry(3.25,72),new THREE.MeshBasicMaterial({color:0xc59b50,transparent:true,opacity:.08,side:THREE.DoubleSide}));
        floor.rotation.x=-Math.PI/2;floor.position.y=.02;scene.add(floor);
        const ring=new THREE.Mesh(new THREE.TorusGeometry(2.65,.014,8,96),new THREE.MeshBasicMaterial({color:0xd7b36f,transparent:true,opacity:.62}));
        ring.rotation.x=-Math.PI/2;ring.position.y=.04;scene.add(ring);
        const resize=()=>{const w=Math.max(1,mount.clientWidth),h=Math.max(1,mount.clientHeight);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false)};
        const sizeObserver=new ResizeObserver(resize);sizeObserver.observe(mount);resize();
        let active=!document.hidden,pointerX=0;
        mount.addEventListener('pointermove',event=>{const rect=mount.getBoundingClientRect();pointerX=((event.clientX-rect.left)/Math.max(rect.width,1)-.5)*.3},{passive:true});
        document.addEventListener('visibilitychange',()=>{active=!document.hidden});
        const clock=new THREE.Clock();
        const draw=()=>{requestAnimationFrame(draw);if(!active||!mount.isConnected)return;const t=clock.getElapsedTime();car.rotation.y+=(pointerX-car.rotation.y+Math.sin(t*.3)*.04)*.018;car.position.y=Math.sin(t*.8)*.035;renderer.render(scene,camera)};
        draw();mount.classList.add('pac-3d-ready');
      }catch(error){mount.classList.add('pac-3d-fallback');console.info('Prime Auto Care 3D scene unavailable; branded fallback retained.',error?.message||error)}
    };
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){observer.unobserve(entry.target);void mountScene(entry.target)}}),{rootMargin:'180px'});
    stages.forEach(stage=>observer.observe(stage));
  }else stages.forEach(stage=>stage.classList.add('pac-3d-fallback'));
}
