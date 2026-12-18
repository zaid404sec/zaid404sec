/* Prime Auto Care GLB showroom: Three.js + GLTFLoader + OrbitControls.
   Pointer/touch orbit and pinch/wheel zoom use the real camera and loaded mesh.
*/
(() => {
'use strict';
const THREE_VERSION='0.186.1';
const MODEL_URL='https://tevy.dev/models/suv/v1/lod0.glb';
const MODEL_LICENSE='CC0 1.0';
const POSTER='../prime-auto-care-car-photo.jpg';
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile=matchMedia('(max-width: 760px)').matches;
const mounts=[...document.querySelectorAll('#pac-site-3d,#pac-booking-3d,#pac-transformation-3d')];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
if(!mounts.length)return;
const css='.pac-3d-stage{position:relative;isolation:isolate;min-height:330px;overflow:hidden;touch-action:pan-y;outline:none}.pac-3d-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block;z-index:1}.pac-3d-loader{position:absolute;inset:0;z-index:4;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:12px;color:#f6f1e7;background:radial-gradient(ellipse at 50% 60%,#d4b16a22,transparent 65%);font:800 10px Inter,system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase}.pac-3d-loader[hidden]{display:none}.pac-3d-spinner{width:30px;height:30px;border:2px solid #d4b16a33;border-top-color:#efd49a;border-radius:50%;animation:pac-spin .8s linear infinite}.pac-3d-progress{width:160px;height:3px;background:#ffffff25;border-radius:9px;overflow:hidden}.pac-3d-progress i{display:block;height:100%;width:0;background:linear-gradient(90deg,#ad8346,#f0d7a0);transition:width .2s}.pac-3d-controls{position:absolute;z-index:5;left:50%;bottom:12px;transform:translateX(-50%);width:max-content;max-width:calc(100% - 16px);display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:5px;padding:7px;border:1px solid #d6b36b55;border-radius:15px;background:#080c11d9;box-shadow:0 12px 32px #0007;backdrop-filter:blur(18px)}.pac-3d-controls button{min-height:34px;min-width:34px;padding:0 9px;border:1px solid #ffffff22;border-radius:9px;background:#ffffff0b;color:#f6f1e7;font:800 9px Inter,system-ui,sans-serif;letter-spacing:.06em;cursor:pointer}.pac-3d-controls button[aria-pressed=true],.pac-3d-controls button:hover{background:#d8b775;color:#17120a;border-color:#efd49a}.pac-3d-controls .pac-colour{width:25px;min-width:25px;height:25px;min-height:25px;padding:0;border-radius:50%;border:2px solid #ffffff88}.pac-3d-controls .pac-colour[aria-pressed=true]{outline:2px solid #efd49a;outline-offset:2px}.pac-3d-angle{position:absolute;z-index:3;top:14px;left:15px;padding:7px 10px;border:1px solid #d6b36b55;border-radius:999px;background:#080c11b8;color:#efd49a;font:800 9px Inter,system-ui,sans-serif;letter-spacing:.15em}.pac-3d-fallback{background-image:linear-gradient(90deg,#090d12a8,#090d1205),url('+POSTER+');background-size:cover;background-position:center}.pac-3d-error{position:absolute;z-index:4;left:12px;right:12px;bottom:62px;padding:9px 12px;background:#0a0e14e8;border:1px solid #d6b36b55;border-radius:10px;color:#f3e8d1;font:600 11px/1.5 Inter,system-ui,sans-serif}@keyframes pac-spin{to{transform:rotate(360deg)}}@media(max-width:760px){.pac-3d-stage{min-height:270px}.pac-3d-controls{bottom:6px;gap:4px;padding:5px}.pac-3d-controls button{min-height:31px;padding:0 7px;font-size:8px}.pac-3d-angle{top:8px;left:8px}}@media(prefers-reduced-motion:reduce){.pac-3d-spinner{animation:none}}';
if(!document.querySelector('[data-pac-3d-css]')){const s=document.createElement('style');s.dataset.pac3dCss='1';s.textContent=css;document.head.appendChild(s)}
function shell(mount){
mount.classList.add('pac-3d-stage');
const angle=document.createElement('div');angle.className='pac-3d-angle';angle.textContent='REAL-TIME 360° SHOWROOM';mount.appendChild(angle);
const loader=document.createElement('div');loader.className='pac-3d-loader';loader.innerHTML='<span class="pac-3d-spinner"></span><span data-label>Loading 3D vehicle</span><span class="pac-3d-progress"><i data-progress></i></span>';mount.appendChild(loader);
const controls=document.createElement('div');controls.className='pac-3d-controls';controls.setAttribute('role','group');controls.setAttribute('aria-label','3D vehicle camera controls');
controls.innerHTML='<button data-view="front" type="button">FRONT</button><button data-view="side" type="button">SIDE</button><button data-view="rear" type="button">REAR</button><button data-view="top" type="button">TOP</button><button data-zoom="out" type="button" aria-label="Zoom out">−</button><button data-zoom="in" type="button" aria-label="Zoom in">+</button><button data-reset type="button">RESET</button><button data-fullscreen type="button" aria-label="Toggle fullscreen">⛶</button><span data-colours hidden></span>';
mount.appendChild(controls);return {angle,loader,controls};
}
async function mountViewer(mount){
if(mount.dataset.pacReady)return;mount.dataset.pacReady='loading';const ui=shell(mount);
const say=(message,pct)=>{ui.loader.querySelector('[data-label]').textContent=message;if(pct!==undefined)ui.loader.querySelector('[data-progress]').style.width=clamp(pct,0,100)+'%'};
let renderer,controls,observer,resizeObserver,raf=0,disposed=false,visible=true;
try{
say('Preparing premium showroom',5);
const THREE=await import('https://cdn.jsdelivr.net/npm/three@'+THREE_VERSION+'/build/three.module.js');
const modules=await Promise.all([
import('https://cdn.jsdelivr.net/npm/three@'+THREE_VERSION+'/examples/jsm/loaders/GLTFLoader.js'),
import('https://cdn.jsdelivr.net/npm/three@'+THREE_VERSION+'/examples/jsm/controls/OrbitControls.js'),
import('https://cdn.jsdelivr.net/npm/three@'+THREE_VERSION+'/examples/jsm/environments/RoomEnvironment.js')
]);
const GLTFLoader=modules[0].GLTFLoader,OrbitControls=modules[1].OrbitControls,RoomEnvironment=modules[2].RoomEnvironment;
renderer=new THREE.WebGLRenderer({alpha:true,antialias:!mobile,powerPreference:'low-power'});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,mobile?1.2:1.65));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.13;renderer.shadowMap.enabled=!mobile;
renderer.domElement.setAttribute('aria-label','Real 3D vehicle. Drag to orbit, pinch or scroll to zoom, and choose a camera angle.');renderer.domElement.setAttribute('role','img');renderer.domElement.tabIndex=0;renderer.domElement.style.touchAction='none';mount.insertBefore(renderer.domElement,ui.loader);
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(34,1,.1,80),target=new THREE.Vector3(0,.8,0);camera.position.set(4.8,2.6,6.3);camera.lookAt(target);
scene.add(new THREE.HemisphereLight(0xf2f5ff,0x191d24,1.9));
const key=new THREE.DirectionalLight(0xffedc8,3.1);key.position.set(4,7,4);key.castShadow=!mobile;scene.add(key);
const rim=new THREE.DirectionalLight(0xd2a55d,2.4);rim.position.set(-5,3,-4);scene.add(rim);
const fill=new THREE.PointLight(0x9cbad9,13,18);fill.position.set(-3,2,5);scene.add(fill);
const pmrem=new THREE.PMREMGenerator(renderer);const env=pmrem.fromScene(new RoomEnvironment(),.04);scene.environment=env.texture;
const ground=new THREE.Mesh(new THREE.PlaneGeometry(100,100),new THREE.MeshStandardMaterial({color:0x0d1219,metalness:.38,roughness:.3}));ground.rotation.x=-Math.PI/2;ground.position.y=-.03;ground.receiveShadow=true;scene.add(ground);
const platform=new THREE.Mesh(new THREE.CylinderGeometry(3,3,.06,96),new THREE.MeshPhysicalMaterial({color:0x252a30,metalness:.72,roughness:.22,clearcoat:1}));platform.position.y=.015;platform.receiveShadow=true;scene.add(platform);
const ring=new THREE.Mesh(new THREE.TorusGeometry(2.82,.013,8,120),new THREE.MeshBasicMaterial({color:0xc8a15f}));ring.rotation.x=Math.PI/2;ring.position.y=.052;scene.add(ring);
say('Loading GLB model',14);
const loader=new GLTFLoader();
const gltf=await new Promise((resolve,reject)=>loader.load(MODEL_URL,resolve,event=>say('Downloading vehicle model',event.lengthComputable?14+event.loaded/event.total*80:25),reject));
if(disposed||!mount.isConnected)return;
const model=gltf.scene,bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3()),centre=bounds.getCenter(new THREE.Vector3()),scale=4.25/(Math.max(size.x,size.y,size.z)||1);
model.scale.setScalar(scale);model.position.set(-centre.x*scale,-bounds.min.y*scale+.08,-centre.z*scale);
const paint=[];
model.traverse(o=>{if(!o.isMesh)return;o.castShadow=true;o.receiveShadow=true;const materials=Array.isArray(o.material)?o.material:[o.material];const next=materials.map(m=>{const copy=m.clone();copy.envMapIntensity=.95;if(copy.color&&/(body|paint|exterior|coachwork|shell)/i.test((m.name||'')+' '+(o.name||''))){copy.color.set('#6d2730');if('metalness'in copy)copy.metalness=.55;if('roughness'in copy)copy.roughness=.22;if('clearcoat'in copy)copy.clearcoat=1;paint.push(copy)}return copy});o.material=Array.isArray(o.material)?next:next[0]});
scene.add(model);
if(paint.length){const panel=ui.controls.querySelector('[data-colours]');panel.hidden=false;panel.innerHTML='<span style="display:inline-flex;gap:5px;vertical-align:middle;margin:0 3px">'+['#6d2730','#15191f','#a9b5c2','#e7e2d6'].map((c,i)=>'<button class="pac-colour" type="button" data-colour="'+c+'" aria-label="Vehicle colour" aria-pressed="'+(i===0)+'" style="background:'+c+'"></button>').join('')+'</span>';panel.querySelectorAll('[data-colour]').forEach(b=>b.addEventListener('click',()=>{paint.forEach(m=>m.color.set(b.dataset.colour));panel.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))}))}
const sphere=new THREE.Sphere();new THREE.Box3().setFromObject(model).getBoundingSphere(sphere);const radius=Math.max(2.5,sphere.radius*1.35);
controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,Math.max(.6,sphere.center.y),0);controls.enableDamping=true;controls.dampingFactor=.065;controls.enablePan=false;controls.enableZoom=true;controls.minDistance=radius*1.2;controls.maxDistance=radius*3.5;controls.minPolarAngle=.06;controls.maxPolarAngle=Math.PI*.49;controls.autoRotate=!reduced;controls.autoRotateSpeed=.26;controls.update();
const views={front:new THREE.Vector3(0,radius*.33,radius*1.75),side:new THREE.Vector3(radius*1.75,radius*.28,0),rear:new THREE.Vector3(0,radius*.33,-radius*1.75),top:new THREE.Vector3(0,radius*2.0,.01),showcase:new THREE.Vector3(radius*.82,radius*.5,radius*1.45)};
function cameraView(name){const offset=views[name]||views.showcase,end=offset.clone().add(controls.target),start=camera.position.clone(),startTarget=controls.target.clone(),started=performance.now(),duration=reduced?0:460;controls.autoRotate=false;const step=()=>{const t=duration?clamp((performance.now()-started)/duration,0,1):1,e=1-Math.pow(1-t,3);camera.position.copy(start).lerp(end,e);controls.target.copy(startTarget).lerp(new THREE.Vector3(0,Math.max(.6,sphere.center.y),0),e);controls.update();if(t<1)requestAnimationFrame(step)};step();ui.angle.textContent=name.toUpperCase()+' VIEW · 360°';ui.controls.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===name)))}
ui.controls.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>cameraView(b.dataset.view)));
ui.controls.querySelector('[data-zoom="in"]').addEventListener('click',()=>{camera.position.sub(controls.target).multiplyScalar(.82).add(controls.target);controls.update()});
ui.controls.querySelector('[data-zoom="out"]').addEventListener('click',()=>{camera.position.sub(controls.target).multiplyScalar(1.2).add(controls.target);controls.update()});
ui.controls.querySelector('[data-reset]').addEventListener('click',()=>{controls.reset();cameraView('showcase')});
ui.controls.querySelector('[data-fullscreen]').addEventListener('click',async()=>{try{if(!document.fullscreenElement)await mount.requestFullscreen();else await document.exitFullscreen()}catch{ui.angle.textContent='FULLSCREEN UNAVAILABLE · 360°'}});
resizeObserver=new ResizeObserver(()=>{const w=Math.max(1,mount.clientWidth),h=Math.max(1,mount.clientHeight);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false)});resizeObserver.observe(mount);
observer=new IntersectionObserver(entries=>{visible=!!entries[0].isIntersecting},{threshold:.05});observer.observe(mount);
function draw(){if(disposed)return;raf=requestAnimationFrame(draw);if(!visible||document.hidden)return;controls.update();renderer.render(scene,camera)}
draw();ui.loader.hidden=true;mount.dataset.pacReady='ready';mount.dataset.pacModel='tevy-suv-v1';mount.dataset.pacModelFormat='glb';mount.dataset.pacRenderer='three-r186';mount.dataset.pacModelLicense=MODEL_LICENSE;mount.setAttribute('aria-label','Interactive real-time GLB car showroom with 360 degree orbit, zoom, front, side, rear and top views.');cameraView('showcase');
const cleanup=()=>{disposed=true;cancelAnimationFrame(raf);resizeObserver&&resizeObserver.disconnect();observer&&observer.disconnect();controls&&controls.dispose();scene.traverse(o=>{o.geometry&&o.geometry.dispose();if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose())});env.dispose();pmrem.dispose();renderer.dispose()};
window.addEventListener('pagehide',cleanup,{once:true});
}catch(error){console.error('PAC GLB showroom:',error);mount.dataset.pacReady='fallback';mount.classList.add('pac-3d-fallback');ui.loader.hidden=true;const note=document.createElement('div');note.className='pac-3d-error';note.textContent='The 3D model could not load on this connection or browser. The Prime Auto Care showroom image and booking links remain available.';mount.appendChild(note)}
}
const io=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){io.unobserve(e.target);void mountViewer(e.target)}}),{rootMargin:'180px'});
mounts.forEach(m=>{m.dataset.pacReady='';io.observe(m)});
})();