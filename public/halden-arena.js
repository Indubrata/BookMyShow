// All dimensions are in metres. The court establishes the scale of the bowl.
const T=THREE, canvas=document.querySelector('canvas');
const renderer=new T.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
const scene=new T.Scene(), camera=new T.PerspectiveCamera(60,1,.08,300);
scene.background=new T.Color(0x0c101b);
renderer.toneMapping=T.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.13;
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate=false;
scene.fog=new T.FogExp2(0x727986,.0042);
scene.add(new T.HemisphereLight(0xe6eefc,0x76685c,.85));
const key=new T.DirectionalLight(0xffe5d4,1.85);key.position.set(-16,33,14);scene.add(key);
key.castShadow=true;
key.shadow.mapSize.set(2048,2048);
Object.assign(key.shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:1,far:80});key.shadow.camera.updateProjectionMatrix();
key.shadow.normalBias=.012;key.shadow.bias=-.00025;scene.add(key.target);
const fill=new T.DirectionalLight(0xc8ddff,.85);fill.position.set(20,18,-24);scene.add(fill);
// The banks above the court graze the chair backs from the opposite side.
const rimLight=new T.DirectionalLight(0xf5f1ff,.66);rimLight.position.set(5,10,20);scene.add(rimLight);
// Ceiling panels and lamp banks reflected by lacquer, moulded plastic and steel.
const lightMap=document.createElement('canvas');lightMap.width=1024;lightMap.height=512;
const lg=lightMap.getContext('2d'),sky=lg.createLinearGradient(0,0,0,512);
for(const [at,color] of [[0,'#a7afbc'],[.34,'#6b7180'],[.49,'#252e43'],[.58,'#213651'],[1,'#5a5049']])sky.addColorStop(at,color);
lg.fillStyle=sky;lg.fillRect(0,0,1024,512);
for(let i=0;i<36;i++){lg.fillStyle='#fff9ec';lg.fillRect(i*29,88+20*Math.cos(i*.55),19,9);lg.fillRect(i*29,159,12,5)}
const env=new T.CanvasTexture(lightMap);env.mapping=T.EquirectangularReflectionMapping;env.colorSpace=T.SRGBColorSpace;
const pmrem=new T.PMREMGenerator(renderer);scene.environment=pmrem.fromEquirectangular(env).texture;pmrem.dispose();env.dispose();
const box=new T.BoxGeometry(), dummy=new T.Object3D(), batches=new Map();
let overhead=false;
function part(x,y,z,w,h,d,color,angle=0,tilt=0){
 const id=color+'-'+overhead;
 if(!batches.has(id))batches.set(id,{color,overhead,items:[]});
 dummy.position.set(x,y,z);dummy.rotation.set(tilt,angle,0,'YXZ');dummy.scale.set(w,h,d);dummy.updateMatrix();
 batches.get(id).items.push(dummy.matrix.clone());
}
function label(text,w,h,x,y,z,angle,bg='#101a30',fg='#ffffff'){
 const c=document.createElement('canvas');c.width=1024;c.height=Math.max(80,Math.round(1024*h/w));const g=c.getContext('2d');
 g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';
 const lines=text.split('\n');g.font='bold '+Math.min(c.height/(lines.length+1),1024/Math.max(...lines.map(s=>s.length)) *1.55)+'px Arial';
 lines.forEach((s,i)=>g.fillText(s,512,c.height*(.5+(i-(lines.length-1)/2)*.21)));
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));m.position.set(x,y,z);m.rotation.y=angle;scene.add(m);return m;
}
// Straight sidelines and curved corners are sampled at uniform arc length.
function perimeter(r){return 4*(10+3)+2*Math.PI*r}
function point(r,s){
 const segments=[[20,0],[Math.PI*r/2,1],[6,0],[Math.PI*r/2,1],[20,0],[Math.PI*r/2,1],[6,0],[Math.PI*r/2,1]];
 let x=-10,z=-3-r,a=0;
 for(const [length,curve] of segments){const n=Math.min(length,s);
 if(curve){x+=r*(Math.sin(a+n/r)-Math.sin(a));z+=r*(Math.cos(a)-Math.cos(a+n/r));a+=n/r}
 else{x+=n*Math.cos(a);z+=n*Math.sin(a)}
 if(s<=length)break;s-=length}
 return {x,z,a:-a};
}
const blue=['#104d9c','#124fa0','#1153a4','#104e9e'];
const terraces=new Map();
// The lower sideline entrance cuts through the seating bank at the end of the row.
function inEntrance(x,z){return x>8.1&&x<10.6&&z>12.6&&z<17.7}

function ring(r,y,h,d,color){
 // Weld the tread and riser around the bend to avoid overlapping concrete slabs.
 const positions=terraces.get(color)||[];terraces.set(color,positions);
 const count=240,len=perimeter(r);
 function section(i){const p=point(r,len*i/count),dx=Math.sin(p.a)*d/2,dz=Math.cos(p.a)*d/2;
 return [[p.x+dx,y-h/2,p.z+dz],[p.x+dx,y+h/2,p.z+dz],[p.x-dx,y+h/2,p.z-dz],[p.x-dx,y-h/2,p.z-dz]]}
 let a=section(0);
 for(let i=1;i<=count;i++){const b=section(i);
 if(color==='#a99f95'&&inEntrance((a[1][0]+b[1][0])/2,(a[1][2]+b[1][2])/2)){a=b;continue}
 for(let j=0;j<4;j++){const k=(j+1)%4;positions.push(...a[j],...b[j],...a[k],...a[k],...b[j],...b[k])}
 a=b}
}
const chairs=[];
function row(r,y,suite=false){
 const depth=suite?1.5:.85;
 ring(r,y-.25,.5,depth,'#a99f95');
 const length=perimeter(r),count=Math.floor(length/(suite?.84:.59));
 for(let i=0;i<count;i++){
 const f=(i+.5)/count;if((f*24)%1<.115)continue;
 const p=point(r,f*length);if(inEntrance(p.x,p.z))continue;
 chairs.push({...p,y,suite,folded:!suite&&i%7!==0,color:suite?'#ac5940':blue[(i+Math.floor(r*7))%4]});
 }
}
// Rounded shells have a crowned top, a dished face and a rolled perimeter.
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
for(let i=0;i<19;i++)row(8.6+i*.85,.45+i*.44);
ring(25.2,9.05,.75,1.5,'#222734');row(26,9.5,true);row(27.45,9.96,true);
ring(28.2,11.2,2.9,.35,'#733724');
for(let i=0;i<28;i++){const p=point(27.45,perimeter(27.45)*i/28);part(p.x,11,p.z,.16,3.2,1.6,'#d29473',p.a)}
ring(27,12.65,.7,2.9,'#35313b');
for(let i=0;i<17;i++)row(27.7+i*.85,13+i*.51);
for(const [r,y] of [[24.5,9.12],[25.7,12.65],[41.9,22]])for(let i=0;i<24;i++){
 const p=point(r,perimeter(r)*(i+.5)/24);label(i%2?'HALDEN RAVENS':r>40?'UPPER LEVEL':r<25?'LOWER BOWL':'PREMIER SUITES',5,.48,p.x+.48*Math.sin(p.a),y,p.z+.48*Math.cos(p.a),p.a)}
part(0,-.23,0,98,.36,82,'#262831');
const c=document.createElement('canvas');c.width=2048;c.height=1090;const g=c.getContext('2d');g.scale(c.width/28.65,c.height/15.24);
let seed=303;function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
for(let j=0;j<90;j++)for(let x=-random()*2;x<29;){const w=1+random()*1.8;g.fillStyle='hsl(29,56%,'+(64+random()*10)+'%)';g.fillRect(x,j*.17,w,.172);x+=w}
for(let i=0;i<38000;i++){const x=random()*28.65,y=random()*15.24;
 g.fillStyle=i%3?'rgba(98,58,29,.065)':'rgba(255,246,215,.13)';g.fillRect(x,y,.04+random()*.63,.006+random()*.008)}
g.lineWidth=.052;g.strokeStyle='#fff5e8';g.strokeRect(.1,.1,28.45,15.04);
function arc(x,z,r,a,b){g.beginPath();g.arc(x,z,r,a,b);g.stroke()}
for(const side of [0,1]){g.save();if(side){g.translate(28.65,0);g.scale(-1,1)}g.fillStyle='#384555';g.fillRect(.1,5.18,5.78,4.88);g.strokeRect(.1,5.18,5.78,4.88);arc(5.88,7.62,1.8,0,Math.PI*2);arc(1.58,7.62,6.75,-Math.PI/2,Math.PI/2);for(const z of [.87,14.37])g.fillRect(.1,z,1.5,.05);g.restore()}
g.fillStyle='#fff5e8';g.fillRect(14.3,.1,.05,15);g.beginPath();g.arc(14.325,7.62,1.82,0,2*Math.PI);g.fillStyle='#354556';g.fill();g.stroke();g.fillStyle='white';g.textAlign='center';g.font='bold .62px Arial';g.fillText('RAVENS',14.325,7.85);
const tex=new T.CanvasTexture(c);tex.anisotropy=renderer.capabilities.getMaxAnisotropy();tex.colorSpace=T.SRGBColorSpace;const floor=new T.Mesh(new T.PlaneGeometry(28.65,15.24),new T.MeshStandardMaterial({map:tex,roughness:.27,envMapIntensity:.76}));floor.rotation.x=-Math.PI/2;scene.add(floor);
for(const s of [-1,1]){
 part(s*15.8,.95,0,.62,1.9,.86,'#222e3c');part(s*14.75,2.46,0,2.3,.17,.22,'#536071',0,-.05);
 const glass=new T.Mesh(new T.BoxGeometry(.045,1.09,1.82),new T.MeshPhysicalMaterial({color:'#b4d7d9',transparent:true,opacity:.24,roughness:.12,depthWrite:false}));
 glass.position.set(s*13.1,3.52,0);scene.add(glass);
 for(const z of [-.91,.91])part(s*13.1,3.52,z,.065,1.12,.035,'#aeb7b7');
 for(const y of [2.975,4.065])part(s*13.1,y,0,.065,.04,1.84,'#aeb7b7');
 for(const z of [-.29,.29])part(s*13.067,3.25,z,.012,.44,.028,'#fdfaf0');
 for(const y of [3.035,3.475])part(s*13.067,y,0,.012,.028,.60,'#fdfaf0');
 part(s*13.03,3.05,0,.22,.065,.13,'#d66025');
 const hoop=new T.Mesh(new T.TorusGeometry(.225,.025,8,36),new T.MeshStandardMaterial({color:'#dc582a'}));hoop.position.set(s*12.75,3.05,0);hoop.rotation.x=Math.PI/2;scene.add(hoop);
 const net=[];
 for(let n=0;n<12;n++)for(const dir of [-1,1])for(let k=0;k<4;k++){
 for(const h of [k,k+1]){const a=(n+dir*h*.48)*Math.PI/6,r=.222-h*.021;net.push(s*12.75+r*Math.cos(a),3.04-h*.095,r*Math.sin(a))}
 }
 const cords=new T.BufferGeometry();cords.setAttribute('position',new T.Float32BufferAttribute(net,3));scene.add(new T.LineSegments(cords,new T.LineBasicMaterial({color:'#ede8db'})));
}
// Courtside fascia wraps the end lines beneath the basket supports.
for(const side of [-1,1])for(let i=-2;i<=2;i++){
 const x=side*17.4,z=i*3.56;
 part(x,.44,z,.36,.94,3.55,'#19191e');
 label(i%2?'COURTSIDE':'HALDEN RAVENS',3.45,.55,x-side*.19,.52,z,-side*Math.PI/2,'#18191e','#f6f3eb');
}
// Sideline floor seats and illuminated courtside fascia.
for(const side of [-1,1]){
 for(let row=0;row<2;row++)for(let i=-19;i<=19;i++){
 if(Math.abs(i)%10===0)continue;
 chairs.push({x:i*.59,y:.02,z:side*(9.45+row*.73),a:side===1?Math.PI:0,suite:false,color:'#192333'});
 }
 for(let i=-2;i<=2;i++){
 part(i*4,.34,side*10.94,3.96,.68,.22,'#1b1d24');
 label(i%2?'HALDEN RAVENS':'COURTSIDE',3.91,.45,i*4,.4,side*10.819,side===1?Math.PI:0,'#151821','#f3ede1');
 }
}
// Portal fascia, return walls and entrance guardrail.
part(9.35,2.94,15.25,2.5,.58,5.0,'#49434a');
part(8.10,2.83,13.96,.18,.60,6.82,'#766965');
part(8.12,2.48,13.96,.20,.10,6.82,'#302d30');
part(9.35,2.58,15.25,2.48,.14,4.98,'#252329');
part(9.35,1.42,17.64,2.50,2.36,.12,'#29272b');
part(10.54,1.42,15.24,.13,2.4,4.9,'#39363b');
part(9.35,.46,15.24,2.50,.18,4.9,'#5f5857');
const ceiling=[];overhead=true;
part(0,14,0,8,4.7,6,'#171b23');
for(const s of [-1,1]){
 ceiling.push(label('HALDEN RAVENS\nVS ATLAS\nTONIGHT 7:30 PM',7.9,4,s*.001,14,s*3.012,s===1?0:Math.PI));
 ceiling.push(label('HALDEN RAVENS\nVS ATLAS',5.9,4,s*4.012,14,0,s*Math.PI/2));
 part(s*2,20,0,.07,8,.07,'#394450');
}
ring(42.45,23.95,4.4,.35,'#3f4858');
part(0,26.5,0,106,.28,94,'#c2c5cb');
for(let x=-46;x<=46;x+=6){for(const y of [23.6,25.4])part(x,y,0,.13,.14,88,'#495361');
 for(let z=-42;z<43;z+=2)part(x,24.5,z,.09,2.65,.09,'#58616c',0,Math.round(z/2)%2?.84:-.84)}
for(let z=-36;z<=36;z+=12){part(0,23.5,z,100,.19,.20,'#454b55');for(let x=-44;x<=44;x+=4)part(x,23.35,z,.8,.1,.3,'#ffffee')}
const lamps=[];
for(let z=-36;z<=36;z+=12)for(let x=-44;x<=44;x+=4)lamps.push(x,23.19,z);
const lampTexture=document.createElement('canvas');lampTexture.width=lampTexture.height=64;
const glow=lampTexture.getContext('2d'),gradient=glow.createRadialGradient(32,32,0,32,32,32);
for(const [f,c] of [[0,'#fff'],[.12,'#fffff8'],[.24,'rgba(254,246,224,.58)'],[.58,'rgba(229,236,255,.1)'],[1,'rgba(229,236,255,0)']])gradient.addColorStop(f,c);
glow.fillStyle=gradient;glow.fillRect(0,0,64,64);
const points=new T.BufferGeometry();points.setAttribute('position',new T.Float32BufferAttribute(lamps,3));
const lenses=new T.Points(points,new T.PointsMaterial({size:1.55,map:new T.CanvasTexture(lampTexture),transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));scene.add(lenses);ceiling.push(lenses);
const railMaterial=new T.MeshStandardMaterial({color:0xb7b3b1,metalness:.82,roughness:.24});
const railGeometry=new T.CylinderGeometry(.022,.022,1,12);
const railTransforms=[];
function rail(x1,y1,z1,x2,y2,z2){
 const start=new T.Vector3(x1,y1,z1),end=new T.Vector3(x2,y2,z2),direction=end.clone().sub(start);
 const rotation=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),direction.clone().normalize());
 railTransforms.push(new T.Matrix4().compose(start.lerp(end,.5),rotation,new T.Vector3(1,direction.length(),1)));
}
rail(8.09,.96,11.88,8.09,4.18,18.15);
for(let i=0;i<5;i++){const z=12.8+i;const y=.96+(z-11.88)*.514;rail(8.09,y-.76,z,8.09,y,z)}
// Aisle rails follow the pitch of the concrete steps.
for(const [r,h,rows,rise] of [[8.6,.45,19,.44],[27.7,13,17,.51]]){
 for(let aisle=0;aisle<24;aisle++)for(let i=1;i<rows-3;i+=5){
 const f=(aisle+.055)/24;
 const a=point(r+i*.85,perimeter(r+i*.85)*f),b=point(r+(i+3)*.85,perimeter(r+(i+3)*.85)*f);
 overhead=false;
 const bottom=h+i*rise;
 for(const [p,base] of [[a,bottom],[b,bottom+3*rise]])part(p.x,base+.42,p.z,.048,.84,.048,'#777e84');
 rail(a.x,bottom+.85,a.z,b.x,bottom+.85+3*rise,b.z);
 }}
const rails=new T.InstancedMesh(railGeometry,railMaterial,railTransforms.length);
railTransforms.forEach((m,i)=>rails.setMatrixAt(i,m));scene.add(rails);
for(const [color,positions] of terraces){
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.computeVertexNormals();
 const mat=new T.MeshStandardMaterial({color,roughness:.93,side:T.DoubleSide});
 if(color==='#a99f95'){
 const grain=document.createElement('canvas');grain.width=grain.height=128;const ctx=grain.getContext('2d');
 for(let n=0;n<16384;n++){const k=205+Math.floor(random()*49);ctx.fillStyle='rgb('+[k,k,k].join(',')+')';ctx.fillRect(n%128,n>>7,1,1)}
 const grainMap=new T.CanvasTexture(grain);grainMap.wrapS=grainMap.wrapT=T.RepeatWrapping;
 const uv=[];for(let n=0;n<positions.length;n+=3)uv.push(positions[n]*.72+positions[n+1]*.21,positions[n+2]*.72+positions[n+1]*.41);
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));mat.map=grainMap;mat.bumpMap=grainMap;mat.bumpScale=.0012;
 }
 const structure=new T.Mesh(geo,mat);structure.receiveShadow=true;scene.add(structure);
}
for(const b of batches.values()){const m=new T.InstancedMesh(box,new T.MeshStandardMaterial({color:b.color,roughness:.70,emissive:b.color==='#ffffee'?0xfff1da:0,emissiveIntensity:3}),b.items.length);b.items.forEach((a,i)=>m.setMatrixAt(i,a));scene.add(m);if(b.overhead)ceiling.push(m)}
const views={'Seat view':[-3.28,3.05,13.78],'Overview':[48,65,60],'Suite':[3,11,-29.5],'Courtside':[9,1.55,9.1],'Upper bowl':[-18,19,35]};
// Share moulds between chairs. Resolve the smaller fittings only near the spectator.
const seatGroups=[];
const painted=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.40,envMapIntensity:.9});
const hardware=new T.MeshStandardMaterial({color:0x30323a,metalness:.26,roughness:.5});
const bolt=new T.MeshStandardMaterial({color:0x888b91,metalness:.85,roughness:.33});
const pivot=new T.CylinderGeometry(1,1,1,10);pivot.rotateZ(Math.PI/2);
const armOutline=new T.Shape();
armOutline.absellipse(0,0,.50,.5,0,Math.PI*2,false,0);
const pad=new T.ExtrudeGeometry(armOutline,{depth:.65,bevelEnabled:true,bevelSize:.12,bevelThickness:.14,bevelSegments:3,curveSegments:12});
pad.rotateX(-Math.PI/2);
function seatPart(geom,material,layout,near=false,tint=false){
 const mesh=new T.InstancedMesh(geom,material,chairs.length);scene.add(mesh);mesh.frustumCulled=false;mesh.castShadow=near==='close'&&!material.transparent;mesh.receiveShadow=!material.transparent;
 seatGroups.push({mesh,layout,near,tint});
}
function shellParts(detail){
 for(const pan of [false,true])seatPart(cushion(detail,pan),painted,c=>pan?
 [0,c.folded?.51:.43,c.folded?-.06:.008,c.suite?.66:.485,.46,c.suite?.16:.105,c.folded?-2.88:-Math.PI/2]:
 [0,.72,-.208,c.suite?.67:.488,c.suite?.61:.545,c.suite?.13:.078,-.13],detail?'close':'far',true);
}
shellParts(false);shellParts(true);
// A second skin forms the dark rear case and the fine rim around the upholstered insert.
const shellCase=new T.MeshStandardMaterial({color:0x152c49,roughness:.48,vertexColors:true});
seatPart(cushion(true,false),shellCase,c=>[0,.718,-.244,c.suite?.684:.503,c.suite?.625:.56,.057,-.13],'close');
const grazing=new T.SpotLight(0xffedda,1450,82,.56,.85,2);
grazing.position.set(15,22,7);grazing.target.position.set(27,4,-5);
scene.add(grazing,grazing.target);

// Cast side standards, with a raked front edge and a broad anchored foot.
const profile=new T.Shape();
profile.moveTo(-.15,0);profile.lineTo(.13,0);profile.quadraticCurveTo(.15,.01,.14,.04);
profile.lineTo(.067,.37);profile.quadraticCurveTo(.13,.45,.126,.56);
profile.quadraticCurveTo(.12,.62,.04,.62);profile.lineTo(-.12,.60);profile.closePath();
const standard=new T.ExtrudeGeometry(profile,{depth:.038,bevelEnabled:true,bevelSize:.008,bevelThickness:.008,bevelSegments:2,curveSegments:6});
standard.rotateY(-Math.PI/2);
seatPart(standard,hardware,c=>[c.suite?.36:.27,.015,-.01,1,1,1,0]);

seatPart(box,hardware,c=>[0,.049,-.055,.34,.05,.23,0],'close');
for(const side of [-1,1]){
 seatPart(box,hardware,c=>[side*(c.suite?.35:.254),.40,-.095,.035,.42,.086,-.12],'close');
 seatPart(pad,hardware,c=>[side*(c.suite?.35:.254),.625,-.02,.08,.056,.35,0]);
 seatPart(pivot,bolt,c=>[side*(c.suite?.37:.267),.415,-.12,.024,.038,.038,0],'close');
}
const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=64;
const sc=shadowCanvas.getContext('2d'),sg=sc.createRadialGradient(32,32,1,32,32,32);sg.addColorStop(0,'rgba(19,15,17,.58)');sg.addColorStop(.48,'rgba(24,21,23,.35)');sg.addColorStop(1,'rgba(24,21,23,0)');sc.fillStyle=sg;sc.fillRect(0,0,64,64);
seatPart(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}),c=>[0,.004,-.03,.74,.74,1,-Math.PI/2],'close');
function placeSeats(eye){
 key.target.position.copy(eye);key.position.copy(eye).add(new T.Vector3(-10,24,-13));renderer.shadowMap.needsUpdate=true;
 for(const {mesh,layout,near,tint} of seatGroups){let index=0;
 for(const c of chairs){const close=Math.hypot(eye.x-c.x,eye.z-c.z,eye.y-c.y)<10;
 if((near==='close'&&!close)||(near==='far'&&close))continue;
 const [x,y,z,w,h,d,tilt]=layout(c),sn=Math.sin(c.a),cs=Math.cos(c.a);
 dummy.position.set(c.x+x*cs+z*sn,c.y+y,c.z-x*sn+z*cs);dummy.rotation.set(tilt,c.a,0,'YXZ');dummy.scale.set(w,h,d);dummy.updateMatrix();
 mesh.setMatrixAt(index,dummy.matrix);if(tint)mesh.setColorAt(index,new T.Color(c.color));index++}
 mesh.count=index;mesh.computeBoundingSphere();mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
 }}
let active,yaw,pitch,distance,origin;
function select(name){active=name;origin=new T.Vector3(...views[name]);const aim=new T.Vector3(0,name==='Suite'?8:2,0);
 if(name==='Seat view'){camera.fov=54;aim.set(origin.x+8,origin.y-1.58,origin.z-.15)}placeSeats(origin);
 const v=name==='Overview'?origin.clone().sub(aim):aim.sub(origin);distance=v.length();yaw=Math.atan2(v.x,v.z);pitch=Math.asin(v.y/distance);
 ceiling.forEach(m=>m.visible=name!=='Overview');document.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.textContent===name));draw()}
function draw(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
 const v=new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
 if(active==='Overview'){camera.position.copy(v.multiplyScalar(distance).add(new T.Vector3(0,2,0)));camera.lookAt(0,2,0)}
 else{camera.position.copy(origin);camera.lookAt(origin.clone().add(v))}renderer.render(scene,camera)}
for(const name of Object.keys(views)){const b=document.createElement('button');b.textContent=name;b.onclick=()=>{camera.fov=60;select(name)};document.querySelector('nav').append(b)}
canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId);
canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){yaw-=e.movementX*.005;pitch=Math.max(active==='Overview'?.05:-1.45,Math.min(1.52,pitch+e.movementY*.005));draw()}};
canvas.onwheel=e=>{e.preventDefault();if(active==='Overview')distance=Math.max(35,Math.min(150,distance+e.deltaY*.05));else camera.fov=Math.min(90,Math.max(30,camera.fov+e.deltaY*.03));draw()};
window.addEventListener('resize',draw);select('Seat view');
