// The seat map and first-person camera share these venue coordinates.
function venueModel(canvas,kind,venue,onPick,onHover=()=>{},onSweep=()=>{}) {
 const T=window.THREE, sport=['Football','Cricket'].includes(kind);
 let renderer,accelerated=true;
 try{renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false})}catch{accelerated=false;renderer=softwareVenueRenderer(canvas,T)}
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));
 const scene=new T.Scene(), camera=new T.PerspectiveCamera(48,1,.1,500);
 scene.background=new T.Color(0x101b20);
 scene.fog=new T.FogExp2(0x101b20,.005);
 scene.add(new T.HemisphereLight(0xfff4d6,0x577c85,2.5));
 const light=new T.DirectionalLight(0xffedc7,3);light.position.set(-18,45,20);scene.add(light);
 const exterior=new T.Group();scene.add(exterior);
 const mat=color=>new T.MeshStandardMaterial({color,roughness:.75});
 const concrete=mat(0x39464b),turf=mat(0x367447),line=mat(0xf1f0d7), metal=mat(0x647781);
 function mesh(geo,material,x,y,z){const m=new T.Mesh(geo,material);m.position.set(x,y,z);scene.add(m);return m}
 function box(x,y,z,w,h,d,m){return mesh(new T.BoxGeometry(w,h,d),m,x,y,z)}
 function ellipse(x,y,z,rx,rz,m){const o=mesh(new T.CylinderGeometry(1,1,.15,96),m,x,y,z);o.scale.set(rx,1,rz);return o}
 function outline(rx,rz,y,color){const points=Array.from({length:129},(_,i)=>new T.Vector3(rx*Math.cos(i*Math.PI/64),y,rz*Math.sin(i*Math.PI/64)));scene.add(new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color})))}
 function terrace(rx,rz,h,width=2.12){const shape=new T.Shape();shape.absellipse(0,0,rx,rz,0,Math.PI*2,false,0);const hole=new T.Path();hole.absellipse(0,0,rx-width,rz-width,0,Math.PI*2,true,0);shape.holes.push(hole);const m=mesh(new T.ExtrudeGeometry(shape,{depth:.75,bevelEnabled:false,curveSegments:72}),concrete,0,h,0);m.rotation.x=-Math.PI/2}
 function texture(width,height,draw){
  const surface=document.createElement('canvas');surface.width=width;surface.height=height;
  draw(surface.getContext('2d'));const map=new T.CanvasTexture(surface);map.colorSpace=T.SRGBColorSpace;return map
 }
 if(sport&&accelerated){
  scene.fog=new T.FogExp2(0x99b5c5,.0028);
  const sky=texture(16,512,ctx=>{const gradient=ctx.createLinearGradient(0,0,0,512);
   [[0,'#447eb1'],[.4,'#81b0cd'],[.54,'#bfd3db'],[.65,'#384654'],[1,'#18252c']].forEach(([at,c])=>gradient.addColorStop(at,c));
   ctx.fillStyle=gradient;ctx.fillRect(0,0,16,512)});
  sky.mapping=T.EquirectangularReflectionMapping;scene.background=sky;
  turf.map=texture(512,512,ctx=>{
   for(let i=0;i<16;i++){ctx.fillStyle=i%2?'#aace89':'#8fb273';ctx.fillRect(i*32,0,32,512)}
   for(let i=0;i<48000;i++){ctx.fillStyle=i%2?'#e1edb22a':'#243f1926';ctx.fillRect(Math.random()*512,Math.random()*512,1,3)}
  });
  turf.color.setHex(0x638948);
  concrete.map=texture(128,128,ctx=>{ctx.fillStyle='#b5b8be';ctx.fillRect(0,0,128,128);
   for(let i=0;i<5000;i++){ctx.fillStyle=i%2?'#ffffff24':'#19181c30';ctx.fillRect(Math.random()*128,Math.random()*128,1,1)}});
  concrete.map.wrapS=concrete.map.wrapT=T.RepeatWrapping;concrete.map.repeat.set(.5,.5)
 }
 if(sport){
 ellipse(0,-.22,0,27,21,turf);
 if(kind==='Cricket'){outline(24,18,.02,0xe9efda);box(0,.01,0,2.5,.08,13,mat(0xbba875));for(const z of [-5.5,5.5]){box(0,.09,z,3,.05,.12,line);for(const x of [-.23,0,.23])box(x,.5,z,x===0?.09:.08,1,.09,line)}}
 else{const fieldStart=scene.children.length;box(0,0,0,37,.1,22,turf);for(const x of [-18,0,18])box(x,.1,0,.12,.05,21,line);for(const z of [-10.5,10.5])box(0,.1,z,36,.05,.12,line);outline(3.1,3.1,.12,0xffffff);for(const x of [-18,18]){box(x,1.3,0,.12,.12,4.5,line);for(const z of [-2.2,2.2])box(x,.65,z,.12,1.3,.12,line)}const pitch=new T.Group();pitch.add(...scene.children.slice(fieldStart));pitch.scale.set(1,1,1.5);scene.add(pitch)}
 // Figures on the playing surface provide a distance cue from each row.
 const athletes=kind==='Cricket'?[]:[[-14,0],[-8,5],[-6,-5],[-2,3],[2,-6],[7,4],[11,-2],[15,1]];
 const kit=[mat(0x86bce2),mat(0xf7cd64)],skin=mat(0xaf8464);
 const trousers=mat(0x273e65);
 athletes.forEach(([x,z],i)=>{
  const shirt=kit[i%2];mesh(new T.CylinderGeometry(.13,.10,.32,8),shirt,x,.65,z);
  mesh(new T.SphereGeometry(.094,8,6),skin,x,.91,z);
  for(const side of [-1,1]){
   const leg=mesh(new T.CylinderGeometry(.059,.046,.44,6),trousers,x+side*.068,.28,z);leg.rotation.z=side*.09;
   const arm=mesh(new T.CylinderGeometry(.046,.036,.29,6),skin,x+side*.145,.62,z);arm.rotation.z=side*.16;
   box(x+side*.08,.052,z+.03,.1,.09,.18,line)
  }
 });

 for(let r=0;r<6;r++)terrace(29.25+r*2.12,23.25+r*2.12,r*.85);
 // Segmented roof, ribbon boards and radial supports frame the field from seat level.
 for(let r=0;r<5;r++)terrace(46.25+r*2.12,40.25+r*2.12,9.1+r*.85);
 const roof=mat(0x4e626b),fascia=mat(0x273944),ribbon=mat(0x748a66);
 for(let i=0;i<64;i++){
  const a=i*Math.PI/32, x=Math.sin(a), z=Math.cos(a);
  const angle=Math.atan2(34*x,41*z);
  const canopy=box(54*x,17.8,48*z,5.4,.18,1.1,roof);canopy.rotation.y=angle;
  const board=box(40*x,5.45,34*z,4,.95,.28,i%8<2?ribbon:fascia);board.rotation.y=angle;
  if(i%4===0){
   if(i%16!==0)box(55*x,13,49*z,.3,11,.27,metal);
   const beam=box(53*x,16.5,47*z,.16,.17,4.9,metal);beam.rotation.order='YXZ';beam.rotation.y=a;beam.rotation.x=-.48;if(i%16===0)beam.visible=false
  }
  const outer=box(56*x,8.8,50*z,5.8,17.9,.36,fascia);outer.rotation.y=angle
 }
 // Open steel roof bays and ochre facade piers around the waterfront bowl.
 const steel=mat(0xc7c5ae),ochre=mat(0xbca66e);
 function strut(start,end,radius,material){
  const delta=end.clone().sub(start),mid=start.clone().lerp(end,.5);
  const bar=mesh(new T.CylinderGeometry(radius,radius,delta.length(),5),material,mid.x,mid.y,mid.z);
  bar.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize())
 }
 for(let i=0;i<64;i++){
  const point=(n,h,extra)=>new T.Vector3((56+extra)*Math.sin(n*Math.PI/32),h,(50+extra)*Math.cos(n*Math.PI/32));
  strut(point(i,18,0),point(i+1,19,-1),.11,steel);strut(point(i,19,-1),point(i+1,19,-1),.12,steel);
  strut(point(i,18,-3),point(i,19,-1),.1,steel);
  const jamb=point(i,14.6,-.5);box(jamb.x,14.6,jamb.z,.14,4.8,.2,steel).rotation.y=i*Math.PI/32;
  const rail=point(i+.5,13.5,-.8);box(rail.x,13.5,rail.z,5.4,.06,.1,steel).rotation.y=(i+.5)*Math.PI/32;
  const pier=point(i,8.7,.5);const col=box(pier.x,pier.y,pier.z,.65,17.5,1,ochre);col.rotation.y=i*Math.PI/32;
  for(const h of [3,7,11]){const band=point(i+.5,h,.55);box(band.x,h,band.z,5.5,.65,.22,ochre).rotation.y=(i+.5)*Math.PI/32}
 }
 const boardCanvas=document.createElement('canvas');boardCanvas.width=1024;boardCanvas.height=256;
 const bc=boardCanvas.getContext('2d');bc.fillStyle='#12271e';bc.fillRect(0,0,1024,256);bc.textAlign='center';bc.fillStyle='#d0fb58';bc.font='bold 72px Arial';bc.fillText(venue.toUpperCase(),512,120,950);bc.fillStyle='#e4f0e6';bc.font='32px monospace';bc.fillText(kind.toUpperCase()+'   /   MATCH DAY',512,192);
 const signMaterial=new T.MeshBasicMaterial({map:new T.CanvasTexture(boardCanvas),side:T.DoubleSide});
 terrace(56,50,12.5);
 const letters=texture(2048,144,ctx=>{ctx.clearRect(0,0,2048,144);ctx.font='600 90px Arial';ctx.textAlign='center';ctx.shadowColor='#121e25';ctx.shadowOffsetY=4;ctx.shadowBlur=4;ctx.fillStyle='#f0efe3';ctx.fillText(venue.toUpperCase().split('').join(' '),1024,110,1900)});
 const lettering=new T.MeshStandardMaterial({map:letters,transparent:true,roughness:.42});
 for(let i=0;i<4;i++){
  const a=i*Math.PI/2-.168,wallSign=mesh(new T.PlaneGeometry(2.8,.26),lettering,55.25*Math.sin(a),14.85,49.25*Math.cos(a));wallSign.rotation.y=a+Math.PI
 }
 // Six existing upper-row seats in each wing sit inside a glazed hospitality suite.
 for(let wing=0;wing<4;wing++){
  const a=Math.PI+wing*Math.PI/2,room=new T.Group();room.rotation.y=a;
  room.position.set(41.5*Math.sin(a),5.95,35.5*Math.cos(a));scene.add(room);
  const halfWidth=5.5;
  function fitting(x,y,z,w,h,d,material){const item=new T.Mesh(new T.BoxGeometry(w,h,d),material);item.position.set(x,y,z);room.add(item)}
  const wood=mat(0x825338),ivory=mat(0xd4c7ae),glass=new T.MeshStandardMaterial({color:0xb6d9db,transparent:true,opacity:.24,depthWrite:false});
  fitting(0,-2.95,.65,2*halfWidth,5.8,3.7,concrete);fitting(0,-.055,.65,2*halfWidth,.16,3.7,wood);fitting(0,3.05,.65,2*halfWidth,.2,3.7,wood);
  fitting(0,1.5,2.4,2*halfWidth,3,.12,wood);fitting(0,1.5,-1.16,2*halfWidth,3,.05,glass);
  for(const side of [-1,1]){fitting(side*halfWidth,1.5,.65,.1,3,3.7,glass);fitting(side*halfWidth,1.5,-1.16,.1,3,.1,metal)}
  for(const x of [-2.75,0,2.75])fitting(x,1.5,-1.18,.055,3,.075,metal);
  fitting(0,2.3,2.18,2.4,.52,.34,ivory);for(let j=0;j<3;j++)fitting(0,2.18+j*.065,1.99,1.95,.025,.02,metal);
  fitting(0,2.91,.65,2*halfWidth-.6,.05,.12,new T.MeshBasicMaterial({color:0xffdcaa}));
  fitting(0,.85,1.85,2*halfWidth-.6,.12,.56,wood)
 }
 if(accelerated){
  const startExterior=scene.children.length;
  const sea=mesh(new T.PlaneGeometry(1800,1800),mat(0x306d82),0,-.76,0);sea.rotation.x=-Math.PI/2;
  for(let i=0;i<65;i++){const z=-275+i*5,x=-240+Math.cos(i*.052)*32;const height=4+15*Math.sin(i*31)**2;box(x,height*.5-.6,z,3+i%3,height,4,mat(i%2?0x9dabb3:0xc2bdb1))}
  const aerial=new T.TextureLoader().load('/images/mumbai-aerial.jpg',map=>{
   // Raise vegetation where green canopy is visible in the aerial survey.
   const raster=document.createElement('canvas');raster.width=raster.height=256;
   const ctx=raster.getContext('2d');ctx.drawImage(map.image,0,0,256,256);
   const pixels=ctx.getImageData(0,0,256,256).data,trees=[];
   for(let y=1;y<255;y+=2)for(let x=1;x<255;x+=2){
    const worldX=(x/256-.5)*610+5,worldZ=(y/256-.5)*610+23;
    const n=(y*256+x)*4,[red,green,blue]=pixels.subarray(n,n+3);
    if((worldX/64)**2+(worldZ/57)**2<1||worldX< -115||green<red*1.12||green<blue*1.22||green>120)continue;
    if(worldZ< -52&&worldZ> -120&&worldX> -20&&worldX<33)continue;
    trees.push([worldX,worldZ,green])
   }
   const foliage=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),mat(0xffffff),trees.length),treePose=new T.Object3D();
   trees.forEach(([x,z,g],i)=>{const h=1.1+(i%9)*.13;treePose.position.set(x,h*.65,z);treePose.scale.set(h,h*1.28,h*.9);treePose.rotation.y=i;treePose.updateMatrix();foliage.setMatrixAt(i,treePose.matrix);foliage.setColorAt(i,new T.Color().setHSL(.26,.24,.13+g/1100))});exterior.add(foliage);dirty=true
  });aerial.colorSpace=T.SRGBColorSpace;aerial.anisotropy=renderer.capabilities.getMaxAnisotropy();
  const ground=mesh(new T.PlaneGeometry(610,610),new T.MeshBasicMaterial({map:aerial,color:0xebf3f5}),5,-.65,23);ground.rotation.x=-Math.PI/2;exterior.add(...scene.children.slice(startExterior))
 }
 if(accelerated){
  const facadeMap=texture(128,128,ctx=>{ctx.fillStyle='#d3c2a4';ctx.fillRect(0,0,128,128);for(let y=0;y<4;y++)for(let x=0;x<5;x++){ctx.fillStyle=(x+y)%3?'#637a80':'#8b9190';ctx.fillRect(x*26+3,y*32+5,18,16);ctx.fillStyle='#ede0c4';ctx.fillRect(x*26,y*32+23,25,3)}});
  const facade=new T.MeshStandardMaterial({map:facadeMap}),roofMat=mat(0xbcb5a2);
  fetch('/images/mumbai-roofs.json').then(response=>response.json()).then(roofs=>{
   const roofImage=new T.TextureLoader().load('/images/mumbai-aerial.jpg',()=>{dirty=true});roofImage.colorSpace=T.SRGBColorSpace;
   const top=new T.MeshBasicMaterial({map:roofImage});
   const parapet=mat(0xbeb7a8),equipment=mat(0x90999c);
   for(const [x,z,w,d,rotation] of roofs){
    const height=Math.max(2,Math.min(13,.65*Math.sqrt(w*d)));
    const block=box(x,height/2-.56,z,w,height,d,facade);block.rotation.y=rotation;exterior.add(block);
    const parapets=new T.Group();parapets.position.set(x,height-.55,z);parapets.rotation.y=rotation;exterior.add(parapets);
    for(const side of [-1,1]){
     parapets.add(box(0,.16,side*d/2,w,.32,.13,parapet));
     parapets.add(box(side*w/2,.16,0,.13,.32,d,parapet))
    }
    parapets.add(box(w*.23,.42,d*.12,Math.min(2,w*.25),.84,Math.min(2,d*.25),equipment));
    const geometry=new T.PlaneGeometry(w,d);geometry.rotateX(-Math.PI/2);geometry.rotateY(rotation);geometry.translate(x,height-.55,z);
    const uv=geometry.attributes.uv,points=geometry.attributes.position;
    for(let i=0;i<uv.count;i++)uv.setXY(i,.5+(points.getX(i)-5)/610,.5-(points.getZ(i)-23)/610);
    exterior.add(mesh(geometry,top,0,0,0))
   }
   dirty=true
  }).catch(()=>{ /* The aerial ground remains visible while offline. */ })

 }
 ellipse(0,-.4,0,58,52,mat(0x97989a));outline(53,46,-.30,0xe7ddc5);
 for(const sign of [-1,1]){const scoreboard=mesh(new T.PlaneGeometry(10,2.5),new T.MeshBasicMaterial({map:new T.CanvasTexture(boardCanvas),side:T.DoubleSide}),sign*32,16,sign*31);scoreboard.lookAt(0,13,0)}
 for(let i=0;i<4;i++){const a=(i+.5)*Math.PI/2,x=61*Math.sin(a),z=55*Math.cos(a);mesh(new T.CylinderGeometry(.18,.48,35,12),metal,x,17,z);const lamp=box(x,34.5,z,5.4,1.8,.4,metal);lamp.rotation.y=a;
 if(accelerated){const bulbs=texture(128,40,ctx=>{ctx.fillStyle='#34404d';ctx.fillRect(0,0,128,40);for(let j=0;j<16;j++){ctx.fillStyle='#fff3ce';ctx.beginPath();ctx.arc(8+j%8*16,10+Math.floor(j/8)*20,6,0,Math.PI*2);ctx.fill()}});const face=mesh(new T.PlaneGeometry(5.4,1.8),new T.MeshBasicMaterial({map:bulbs,side:T.DoubleSide}),x-.24*Math.sin(a),34.5,z-.24*Math.cos(a));face.rotation.y=a+Math.PI}}
 }else{
 const wall=mat(0x30343b),trim=mat(0x977855);
 for(const side of [-1,1]){
  for(let i=0;i<10;i++){const z=-13+i*5;box(side*13,4+i*.2,z,.4,8+i*.4,4.85,wall);box(side*12.75,3+i*.25,z,.16,.12,4.6,trim)}
 }
 box(0,7,38,26,14,.45,wall);box(0,14.1,10.5,26,.45,56,wall);
 for(const x of [-12.95,12.95])box(x,9,10.5,.4,10,56,wall);
 for(let z=-14;z<37;z+=6){box(0,13.75,z,23,.18,.24,trim);for(const x of [-9,9])box(x,13.55,z,1.5,.08,.3,line)}
 box(0,5,-16.6,32,11,.5,wall);
 box(0,-.5,9,36,1,55,concrete);box(0,.8,-13,28,1.6,7,mat(0x937154));
 box(0,5.7,-16,27,9,.4,mat(kind==='Cinema'?0xdde5da:0x792d37));
 if(kind==='Auditorium'){for(let i=0;i<6;i++)box(i*4-10,10,-12,.9,.4,.8,line)}
 }
 if(sport){
  const liner=mesh(new T.CylinderGeometry(1,1,19,128,1,true),new T.MeshStandardMaterial({color:0x3b484d,side:T.BackSide}),0,8.8,0);liner.scale.set(56.4,1,50.4)
 }
 const seatList=[], ids=new Map(), targets=[];
 const palette=sport?[0x347a9b,0x4b8ca4,0x478099,0x5396af]:[0x93444d,0x884047,0x974c52,0x983b45];
function cushion(detail,pan){
 const pos=[],idx=[],shade=[],steps=detail?48:12;
 const layers=detail?[[.006,-.68],[.80,-.67],[.98,-.45],[1,0],[.98,.31],[.90,.50],[.65,.44],[.32,.27],[.006,.22]]:[[.01,-.5],[.96,-.42],[1,.05],[.88,.49],[.01,.24]];
 for(const [scale,depth] of layers)for(let k=0;k<steps;k++){
 const a=2*Math.PI*k/steps,u=Math.sign(Math.cos(a))*Math.pow(Math.abs(Math.cos(a)),.49)*scale,v=Math.sign(Math.sin(a))*Math.pow(Math.abs(Math.sin(a)),.49)*scale;
 pos.push(u*.5*(pan?1:.93+.07*v),v*.5,depth+(pan?.28:.92)*u*u+(pan?.08:-.20)*v);
 const value=.90+.09*v+(depth<0?-.1:0);shade.push(value,value,value);
 }
 for(let j=1;j<layers.length;j++)for(let i=0;i<steps;i++){const a=(j-1)*steps+i,b=(j-1)*steps+(i+1)%steps;
 idx.push(a,b,a+steps,b,b+steps,a+steps)}
 const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));geom.setAttribute('color',new T.Float32BufferAttribute(shade,3));geom.setIndex(idx);geom.computeVertexNormals();return geom;
}
 const rows=sport?11:6,cols=sport?30:10,pose=new T.Object3D();
 const pads=[],parts=[],count=4*rows*cols;
 // The reference models each cushion as a dished, rounded surface wrapped around a shell.
 function chairPart(geometry,material,xyz,scale,tilt=0,tinted=false){
  if(!accelerated)return;
  const instances=new T.InstancedMesh(geometry,material,count);
  const local=new T.Object3D();local.position.set(...xyz);local.scale.set(...scale);
  local.rotation.x=tilt;local.updateMatrix();scene.add(instances);
  parts.push({instances,local:local.matrix});if(tinted)pads.push(instances)
 }
 const upholstery=new T.MeshStandardMaterial({vertexColors:true,roughness:sport?.43:.85,side:T.DoubleSide});
 const seatFrame=mat(0x233043),pad=cushion(false,true),back=cushion(false,false),solid=new T.BoxGeometry();
 back.rotateY(Math.PI);
 chairPart(pad,upholstery,[0,.45,0],[1,.93,.16],-Math.PI/2,true);
 chairPart(back,upholstery,[0,.94,.4],[1.02,.94,.135],.12,true);
 chairPart(back,seatFrame,[0,.93,.48],[1.04,.97,.09],.12);
 chairPart(solid,seatFrame,[0,.19,.12],[.17,.38,.24]);
 chairPart(solid,metal,[0,.045,.10],[.56,.08,.43]);
 for(const side of [-1,1]){
  chairPart(solid,seatFrame,[side*.54,.49,.14],[.045,.45,.085]);
  chairPart(pad,seatFrame,[side*.54,.72,.04],[.14,.56,.08],-Math.PI/2)
 }
 const proxy=new T.BoxGeometry(1.04,.94,.98);
 for(let s=0;s<4;s++)for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
  // Keep the original central ten seats at their existing coordinates.
  const number=sport?(c<10?11+c:c<20?c-9:c+1):c+1;
  const id=(s+1)+'-'+String.fromCharCode(65+r)+number;
  const angle=Math.PI+s*Math.PI/2+(c-14.5)*.048,upper=r>=6;
  const vip=sport&&r===10&&number>=3&&number<=8;
  const offset=upper?(r-6)*2.12:r*2.12;
  const x=vip?41.5*Math.sin(Math.PI+s*Math.PI/2)+(number-5.5)*1.5*Math.cos(Math.PI+s*Math.PI/2):sport?Math.sin(angle)*((upper?45:28)+offset):(c-4.5)*1.8;
  const z=vip?35.5*Math.cos(Math.PI+s*Math.PI/2)-(number-5.5)*1.5*Math.sin(Math.PI+s*Math.PI/2):sport?Math.cos(angle)*((upper?39:22)+offset):-6+s*11+r*1.55;
  const y=vip?5.95:sport?(upper?9.88+(r-6)*.85:r*.85+.8):(s*6+r)*.35;
  if(!sport&&c===0)box(0,y-.25,z,20,.5,1.58,concrete);
  pose.position.set(x,y,z);pose.rotation.y=sport?Math.atan2(x,z):0;pose.updateMatrix();
  const index=seatList.length,material=mat(palette[s]);
  for(const part of parts)part.instances.setMatrixAt(index,new T.Matrix4().multiplyMatrices(pose.matrix,part.local));
  const target=new T.Mesh(proxy,material);target.position.set(x,y+.77,z);target.rotation.y=pose.rotation.y;target.updateMatrixWorld();
  if(!accelerated)scene.add(target);
  target.userData.id=id;targets.push(target);
  const seat={id,s,x,y,z,material,index};ids.set(id,seat);seatList.push(seat)
 }
 // Keep the rendered bowl, camera destinations and seat picking in the same oval.
 const lengthScale=kind==='Football'?1.5:1;
 if(kind==='Football'){
  const stadium=new T.Group();stadium.scale.x=lengthScale;exterior.scale.x=lengthScale;
  stadium.add(...scene.children.filter(item=>item!==exterior&&!item.isLight));scene.add(stadium);
  if(accelerated){for(const target of targets){target.matrixWorld.premultiply(new T.Matrix4().makeScale(lengthScale,1,1))}}
 }
 let selectedIds=new Set();
 function tint(seat){
  const color=hovered===seat.id?0xbaff4d:unavailable.has(seat.id)?0x404649:selectedIds.has(seat.id)?0xcafa4c:palette[seat.s];
  seat.material.color.setHex(color);for(const part of pads){part.setColorAt(seat.index,seat.material.color);part.instanceColor.needsUpdate=true}
 }
 let hovered=null,unavailable=new Set(),flight=null;
 let sweep=null;
 let occupiedSeat=null;
 let viewing='overview',drag=null,ignoreClick=false;
 let dest=new T.Vector3(),look=new T.Vector3(),focus=new T.Vector3(),frame=0,initialized=false;
 function view(mode,section,id){hover(null);viewing=mode;
 if(occupiedSeat&&(occupiedSeat!==id||mode!=='seat')){
  const prior=ids.get(occupiedSeat);pose.position.set(prior.x,prior.y,prior.z);pose.rotation.y=sport?Math.atan2(prior.x,prior.z):0;pose.updateMatrix();
  for(const part of parts){part.instances.setMatrixAt(prior.index,new T.Matrix4().multiplyMatrices(pose.matrix,part.local));part.instances.instanceMatrix.needsUpdate=true}
  targets[prior.index].visible=true
 }
 occupiedSeat=mode==='seat'?id:null;
 if(occupiedSeat){const index=ids.get(id).index;for(const part of parts){part.instances.setMatrixAt(index,new T.Matrix4().makeScale(0,0,0));part.instances.instanceMatrix.needsUpdate=true}targets[index].visible=false}
 const seat=ids.get(id);const nextFov=mode==='suite'?75:mode==='seat'?65:!sport&&(mode==='section'||mode==='overview')?70:48;
 if(mode==='seat'&&seat){dest.set(seat.x,seat.y+1.55,seat.z+.04);look.set(0,sport?.4:4,sport?0:-16)}
 else if(mode==='suite'&&sport){
  const a=Math.PI+(section-1)*Math.PI/2,center=new T.Vector3(41.5*Math.sin(a),5.95,35.5*Math.cos(a));
  const side=section%2?5.5:4.7;
  dest.set(side,2.15,1.85).applyAxisAngle(new T.Vector3(0,1,0),a).add(center);
  look.set(-2.3,.9,-.6).applyAxisAngle(new T.Vector3(0,1,0),a).add(center)
 }
 else if(mode==='section'){const mid=seatList.find(v=>v.id===section+'-D5');if(sport){look.set(mid.x*1.12,5,mid.z*1.12);const direction=new T.Vector3(-mid.x,13,-mid.z).normalize();dest.copy(look).addScaledVector(direction,Math.max(30,68/camera.aspect))}else{dest.set(10.6,Math.min(12.2,mid.y+6.4),Math.min(36.4,mid.z+8));look.set(-1,mid.y+.65,mid.z-1)}}
 else if(!sport){dest.set(10.6,12.5,36.9);look.set(-2,4,10)}
 else{if(kind==='Football'){dest.set(30,112,141);look.set(0,3,0)}else{dest.set(108,75,57);look.set(-6,3,0)}dest.sub(look).multiplyScalar(Math.max(1,1.35/camera.aspect)).add(look)}
 dest.x*=lengthScale;look.x*=lengthScale;
 if(!initialized){camera.position.copy(dest);focus.copy(look);initialized=true}
 const start=camera.position.clone(),end=dest.clone(),middle=start.clone().lerp(end,.5);
 middle.y=sport?middle.y+Math.min(18,start.distanceTo(end)*.22):Math.min(12.7,middle.y+1);
 flight={start,end,middle,focus:focus.clone(),fromFov:camera.fov,nextFov,time:performance.now(),duration:Math.min(1900,650+start.distanceTo(end)*14)}

 }
 const labels=(sport?['North','East','South','West']:['Front','Centre','Rear','Balcony']).map((name,i)=>{
  const middle=ids.get((i+1)+'-C5'),button=document.createElement('button');
  button.textContent=name+(kind==='Football'&&i===1?' · Away':kind==='Football'&&i===3?' · Home':'')+' ↗';button.className='map-label';button.onclick=()=>onPick(middle.id,true);canvas.parentElement.append(button);
  return {button,position:new T.Vector3(middle.x*lengthScale,middle.y+1,middle.z)}
 });
 const wicket=kind==='Cricket'?document.createElement('span'):null;
 if(wicket){wicket.className='wicket-marker';wicket.textContent='Batting end';canvas.parentElement.append(wicket)}
 const ray=new T.Raycaster();function hitSeat(e){const rect=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2),camera);return ray.intersectObjects(targets,false).find(hit=>hit.object.userData.id!==occupiedSeat)?.object.userData.id}
 function hover(id){
  id=unavailable.has(id)?null:id;if(id===hovered)return;
  const previous=hovered;
  hovered=id;if(previous)tint(ids.get(previous));if(id)tint(ids.get(id));
  canvas.style.cursor=id?'pointer':viewing==='seat'?'grab':'default';onHover(id);dirty=true
 }
 function pick(e){if(ignoreClick)return;const id=hitSeat(e);if(id&&!unavailable.has(id))onPick(id)}
 canvas.addEventListener('pointerleave',()=>hover(null));
 canvas.addEventListener('pointerdown',e=>{ignoreClick=false;
  const hallOverview=!sport&&(viewing==='overview'||(viewing==='section'&&!e.shiftKey));
  if(e.button!==0)return;
  const id=hitSeat(e);if(!hallOverview&&id&&(!e.shiftKey||(!sport&&viewing==='section'))){sweep={x:e.clientX,y:e.clientY,start:id};canvas.setPointerCapture(e.pointerId);return}if(!hallOverview&&viewing!=='seat')return;drag={x:e.clientX,y:e.clientY,direction:look.clone().sub(dest)};canvas.setPointerCapture(e.pointerId)});
 canvas.addEventListener('pointermove',e=>{
  if(sweep){const dx=e.clientX-sweep.x,dy=e.clientY-sweep.y,steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/8));if(!ignoreClick&&Math.hypot(dx,dy)<5)return;ignoreClick=true;const hits=new Set(sweep.start&&!unavailable.has(sweep.start)?[sweep.start]:[]);
   for(let n=1;n<=steps;n++){const id=hitSeat({clientX:sweep.x+dx*n/steps,clientY:sweep.y+dy*n/steps});if(id&&!unavailable.has(id))hits.add(id)}
   sweep={x:e.clientX,y:e.clientY};for(const id of hits)onSweep(id);return}
  if(!drag){hover(hitSeat(e)||null);return}const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(Math.abs(dx)+Math.abs(dy)<4)return;ignoreClick=true;
  const orbit=new T.Spherical().setFromVector3(drag.direction);orbit.theta-=dx*.005;orbit.phi=Math.max(.28,Math.min(Math.PI-.28,orbit.phi-dy*.005));look.copy(dest).add(new T.Vector3().setFromSpherical(orbit))
 });
 canvas.addEventListener('pointerup',()=>{drag=null;sweep=null});canvas.addEventListener('pointercancel',()=>{drag=null;sweep=null});
 canvas.addEventListener('click',pick);
 function resize(){const r=canvas.getBoundingClientRect();renderer.setSize(r.width,r.height,false);camera.aspect=r.width/Math.max(1,r.height);camera.updateProjectionMatrix()}
 const observer=new ResizeObserver(()=>{resize();dirty=true});observer.observe(canvas);resize();view('overview',1);
 let dirty=true;
 function animate(){frame=requestAnimationFrame(animate);if(flight){
 const t=matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.min(1,(performance.now()-flight.time)/flight.duration);
 const u=t*t*(3-2*t);camera.position.copy(flight.start).multiplyScalar((1-u)**2).addScaledVector(flight.middle,2*u*(1-u)).addScaledVector(flight.end,u*u);
 focus.lerpVectors(flight.focus,look,u);camera.fov=flight.fromFov+(flight.nextFov-flight.fromFov)*u;camera.updateProjectionMatrix();if(t===1)flight=null
 }else if(!dirty&&focus.distanceToSquared(look)<.000001)return;else focus.copy(look);
 dirty=false;camera.lookAt(focus);renderer.render(scene,camera);
 if(wicket){const tip=new T.Vector3(0,1.08,5.5).project(camera);wicket.hidden=tip.z< -1||tip.z>1||Math.abs(tip.x)>1||Math.abs(tip.y)>1;wicket.style.left=(tip.x+1)*50+'%';wicket.style.top=(1-tip.y)*50+'%'}
 for(const {button,position} of labels){button.hidden=viewing!=='overview';if(!button.hidden){const p=position.clone().project(camera);button.hidden=p.z< -1||p.z>1||Math.abs(p.y)>1||Math.abs(p.x)>1;button.style.left=(p.x+1)*50+'%';button.style.top=(1-p.y)*50+'%'}}
 }animate();
 return {view,hover,paint(selected,taken){unavailable=new Set(taken);dirty=true;selectedIds=selected;seatList.forEach(tint)},destroy(){cancelAnimationFrame(frame);observer.disconnect();canvas.removeEventListener('click',pick);scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});renderer.dispose();renderer.forceContextLoss()}}
}

// Canvas projection for browsers with hardware acceleration disabled.
function softwareVenueRenderer(canvas,T){
 const ctx=canvas.getContext('2d');let faces=null;
 function collect(scene){
  const polygons=[];scene.updateMatrixWorld(true);
  scene.traverse(object=>{
   if(!object.isMesh&&!object.isLine)return;
   const geo=object.geometry,pos=geo.attributes.position,idx=geo.index;
   const verts=Array.from({length:pos.count},(_,n)=>new T.Vector3().fromBufferAttribute(pos,n).applyMatrix4(object.matrixWorld));
   const count=idx?idx.count:verts.length,step=object.isLine?1:3;
   for(let n=0;n<count-(object.isLine?1:2);n+=step){
    const points=Array.from({length:object.isLine?2:3},(_,i)=>verts[idx?idx.getX(n+i):n+i]);
    const normal=object.isLine?null:new T.Vector3().subVectors(points[1],points[0]).cross(new T.Vector3().subVectors(points[2],points[0])).normalize();
    polygons.push({points,normal,material:object.material})
   }
  });return polygons
 }
 return {setPixelRatio(){},setSize(w,h){canvas.width=w;canvas.height=h},dispose(){},forceContextLoss(){},render(scene,camera){
  faces??=collect(scene);camera.updateMatrixWorld();const transform=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),visible=[];
  for(const face of faces){
   if(face.normal&&face.normal.dot(new T.Vector3().subVectors(camera.position,face.points[0]))<=0)continue;
   const p=face.points.map(v=>v.clone().applyMatrix4(transform));if(p.some(v=>v.z>=1||v.z< -1))continue;
   visible.push({face,p,depth:p.reduce((s,v)=>s+v.z,0)/p.length})
  }
  ctx.fillStyle='#101b20';ctx.fillRect(0,0,canvas.width,canvas.height);
  visible.sort((a,b)=>b.depth-a.depth);for(const {face,p} of visible){
   const color=face.material.color.clone();if(face.material.emissive)color.add(face.material.emissive);if(face.normal)color.multiplyScalar(.68+.32*Math.max(0,face.normal.y));
   ctx.strokeStyle=ctx.fillStyle='#'+color.getHexString();ctx.beginPath();
   p.forEach((v,i)=>ctx[i?'lineTo':'moveTo']((v.x+1)*canvas.width/2,(1-v.y)*canvas.height/2));
   if(face.normal){ctx.closePath();ctx.fill()}ctx.stroke()
  }
 }}
}
