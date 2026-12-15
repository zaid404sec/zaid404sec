(() => {
  'use strict';
  const canvas = document.getElementById('pac-car-scene');
  if (!canvas) return;
  const gl = canvas.getContext('webgl', {alpha:true, antialias:true, depth:true, powerPreference:'low-power'});
  if (!gl) { canvas.hidden=true; return; }

  const vertexSource = [
    'attribute vec3 aPosition; attribute vec3 aNormal; attribute vec3 aColor;',
    'uniform mat4 uMvp; uniform mat4 uModel; varying vec3 vColor; varying float vShade;',
    'void main(){',
    'vec3 normal=normalize(mat3(uModel)*aNormal);',
    'vec3 lightDirection=normalize(vec3(-0.38,0.84,0.62));',
    'float diffuse=max(dot(normal,lightDirection),0.0);',
    'float rim=pow(1.0-abs(normal.z),2.0)*0.16;',
    'vColor=aColor; vShade=0.34+diffuse*0.72+rim;',
    'gl_Position=uMvp*vec4(aPosition,1.0);',
    '}'
  ].join('\n');
  const fragmentSource = [
    'precision mediump float; varying vec3 vColor; varying float vShade;',
    'void main(){ gl_FragColor=vec4(vColor*vShade,1.0); }'
  ].join('\n');

  function compile(type, source) {
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) {
      const message=gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(message||'3D shader compilation failed');
    }
    return shader;
  }

  let program;
  try {
    program=gl.createProgram();
    gl.attachShader(program,compile(gl.VERTEX_SHADER,vertexSource));
    gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragmentSource));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program)||'3D shader linking failed');
  } catch (error) {
    console.warn('Prime Auto Care 3D scene unavailable; using photo fallback.',error);
    canvas.hidden=true;
    return;
  }

  const positions=[],normals=[],colors=[];
  const gold=[0.78,0.58,0.27],graphite=[0.075,0.085,0.095],body=[0.14,0.16,0.18];
  const glass=[0.035,0.10,0.14],rubber=[0.025,0.03,0.035],light=[0.88,0.78,0.56];

  function pushTriangle(a,b,c,normal,color) {
    for (const point of [a,b,c]) {
      positions.push(point[0],point[1],point[2]);
      normals.push(normal[0],normal[1],normal[2]);
      colors.push(color[0],color[1],color[2]);
    }
  }
  function addQuad(a,b,c,d,color,fixedNormal) {
    const ab=[b[0]-a[0],b[1]-a[1],b[2]-a[2]], ac=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    let normal=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]];
    const length=Math.hypot(...normal)||1;
    normal=fixedNormal||normal.map(value=>value/length);
    pushTriangle(a,b,c,normal,color); pushTriangle(a,c,d,normal,color);
  }
  function addBox(cx,cy,cz,sx,sy,sz,color) {
    const x0=cx-sx/2,x1=cx+sx/2,y0=cy-sy/2,y1=cy+sy/2,z0=cz-sz/2,z1=cz+sz/2;
    addQuad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],color,[0,0,1]);
    addQuad([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],color,[0,0,-1]);
    addQuad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],color,[1,0,0]);
    addQuad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],color,[-1,0,0]);
    addQuad([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],color,[0,1,0]);
    addQuad([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],color,[0,-1,0]);
  }
  function addCylinderZ(cx,cy,cz,radius,depth,color,segments=20) {
    const z0=cz-depth/2,z1=cz+depth/2;
    for(let i=0;i<segments;i++){
      const a0=i/segments*Math.PI*2,a1=(i+1)/segments*Math.PI*2;
      const p0=[cx+Math.cos(a0)*radius,cy+Math.sin(a0)*radius,z0];
      const p1=[cx+Math.cos(a1)*radius,cy+Math.sin(a1)*radius,z0];
      const p2=[cx+Math.cos(a1)*radius,cy+Math.sin(a1)*radius,z1];
      const p3=[cx+Math.cos(a0)*radius,cy+Math.sin(a0)*radius,z1];
      const n0=[Math.cos((a0+a1)/2),Math.sin((a0+a1)/2),0];
      pushTriangle(p0,p1,p2,n0,color); pushTriangle(p0,p2,p3,n0,color);
      pushTriangle([cx,cy,z0],p1,p0,[0,0,-1],color);
      pushTriangle([cx,cy,z1],p3,p2,[0,0,1],color);
    }
  }
  function addWheel(cx,cy,cz,side) {
    const faceZ=cz+side*0.096;
    addCylinderZ(cx,cy,cz,0.38,0.22,rubber,24);
    addCylinderZ(cx,cy,faceZ,0.265,0.018,gold,24);
    addCylinderZ(cx,cy,faceZ+side*0.012,0.19,0.022,graphite,20);
    addCylinderZ(cx,cy,faceZ+side*0.026,0.075,0.02,gold,16);
  }

  // Purpose-built generic automobile mesh: graphite body, dark glass and metallic-gold trim.
  addBox(0,0.56,0,4.1,0.72,1.82,body);
  addBox(1.15,0.78,0,1.35,0.25,1.86,graphite);
  addBox(-1.35,0.75,0,1.02,0.23,1.84,graphite);
  addBox(-0.05,1.09,0,2.25,0.78,1.42,graphite);
  addBox(-0.02,1.16,0,1.88,0.44,1.46,glass);
  addBox(0.02,1.52,0,1.95,0.055,1.40,gold);
  addBox(0,0.19,0,2.6,0.08,1.58,graphite);
  addBox(0,0.30,0.93,2.35,0.055,0.035,gold);
  addBox(0,0.30,-0.93,2.35,0.055,0.035,gold);
  addBox(2.08,0.50,0,0.08,0.27,0.80,graphite);
  addBox(2.11,0.72,0.55,0.045,0.12,0.32,light);
  addBox(2.11,0.72,-0.55,0.045,0.12,0.32,light);
  addBox(-2.08,0.70,0.55,0.045,0.10,0.30,gold);
  addBox(-2.08,0.70,-0.55,0.045,0.10,0.30,gold);
  addWheel(1.30,0.39,0.94,1); addWheel(1.30,0.39,-0.94,-1);
  addWheel(-1.32,0.39,0.94,1); addWheel(-1.32,0.39,-0.94,-1);
  addBox(0,0.035,0,4.7,0.07,2.35,[0.11,0.12,0.13]);
  addBox(0,0.08,1.12,3.6,0.035,0.035,gold);
  addBox(0,0.08,-1.12,3.6,0.035,0.035,gold);

  const vertexCount=positions.length/3;
  for(const [name,values,size] of [['aPosition',positions,3],['aNormal',normals,3],['aColor',colors,3]]){
    const location=gl.getAttribLocation(program,name),buffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(values),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location,size,gl.FLOAT,false,0,0);
  }

  function multiply(a,b){
    const out=new Float32Array(16);
    for(let column=0;column<4;column++)for(let row=0;row<4;row++){
      out[column*4+row]=a[row]*b[column*4]+a[4+row]*b[column*4+1]+a[8+row]*b[column*4+2]+a[12+row]*b[column*4+3];
    }
    return out;
  }
  function perspective(fov,aspect,near,far){
    const f=1/Math.tan(fov/2),nf=1/(near-far);
    return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*nf,-1,0,0,(2*far*near)*nf,0]);
  }
  function lookAt(eye,target,up){
    let z=[eye[0]-target[0],eye[1]-target[1],eye[2]-target[2]];
    let length=Math.hypot(...z)||1; z=z.map(v=>v/length);
    let x=[up[1]*z[2]-up[2]*z[1],up[2]*z[0]-up[0]*z[2],up[0]*z[1]-up[1]*z[0]];
    length=Math.hypot(...x)||1; x=x.map(v=>v/length);
    const y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]];
    return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,
      -(x[0]*eye[0]+x[1]*eye[1]+x[2]*eye[2]),-(y[0]*eye[0]+y[1]*eye[1]+y[2]*eye[2]),-(z[0]*eye[0]+z[1]*eye[1]+z[2]*eye[2]),1]);
  }
  function rotateY(angle){
    const c=Math.cos(angle),s=Math.sin(angle);
    return new Float32Array([c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1]);
  }

  gl.useProgram(program);
  const mvpLocation=gl.getUniformLocation(program,'uMvp'),modelLocation=gl.getUniformLocation(program,'uModel');
  const reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches===true;
  const stage=canvas.closest('.hero-3d-stage');
  let active=true,frame=0,pointerRotation=0,lastTime=0,rotation=0;

  function resize(){
    const rect=canvas.getBoundingClientRect(); if(!rect.width||!rect.height)return;
    const dpr=Math.min(window.devicePixelRatio||1,1.45);
    const width=Math.max(1,Math.round(rect.width*dpr)),height=Math.max(1,Math.round(rect.height*dpr));
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;gl.viewport(0,0,width,height);}
  }
  function draw(time){
    resize(); const width=canvas.width||1,height=canvas.height||1;
    const elapsed=Math.min(40,Math.max(0,time-lastTime));lastTime=time;
    if(!reducedMotion)rotation+=elapsed*0.00012;
    const model=rotateY(-0.42+pointerRotation+rotation);
    const view=lookAt([5.7,3.3,6.8],[0,0.72,0],[0,1,0]);
    const projection=perspective(Math.PI/4,width/height,0.1,100);
    const mvp=multiply(projection,multiply(view,model));
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);
    gl.uniformMatrix4fv(modelLocation,false,model);gl.uniformMatrix4fv(mvpLocation,false,mvp);
    gl.drawArrays(gl.TRIANGLES,0,vertexCount);
    if(active&&!reducedMotion)frame=window.requestAnimationFrame(draw);
  }

  if(stage){
    stage.addEventListener('pointermove',event=>{
      if(reducedMotion)return;const rect=stage.getBoundingClientRect();
      pointerRotation=((event.clientX-rect.left)/Math.max(1,rect.width)-0.5)*0.22;
    },{passive:true});
    stage.addEventListener('pointerleave',()=>{pointerRotation=0},{passive:true});
  }
  if('IntersectionObserver' in window&&stage){
    const observer=new IntersectionObserver(entries=>{
      active=entries.some(entry=>entry.isIntersecting);
      if(active){if(!reducedMotion&&!frame)frame=window.requestAnimationFrame(draw);else draw(performance.now());}
      else if(frame){window.cancelAnimationFrame(frame);frame=0;}
    },{threshold:0.05});
    observer.observe(stage);
  }else draw(performance.now());
  window.addEventListener('resize',resize,{passive:true});
  if(reducedMotion)draw(performance.now());
})();
