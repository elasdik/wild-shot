const timber=mat(0xd6b697,0,.84,12),iron=mat(0x434849,.36),orange=0xff5416
function height(x,z){
 let d=-z,l=G.loc,h=sin(x*.42+z*.17)*cos(z*.34)*.33+sin(x*.12+z*.15)*1.15
 if(l===1)return d<3? .07*sin(x+z):max(-62,-(d-3)*3.2)+h*.85+clamp((d-9)/50,0,1)*(sin(x*.019+z*.015)*8+min(180,max(0,abs(x)-d*.32)*.6)*(1+.29*cos(z*.075)+.11*sin(x*.12+z*.14))+max(0,d-1530)*.57)
 if(!l)return max(0,min(5,(abs(x)-13-d*.085)*.72))+max(0,7-abs(d-344)*.7)
 if(l===2)return (h*.3+sin(x*.065+z*.09)*2+sin(x*.15-z*.074)*.6)*min(1,Math.hypot(x,z)/32)
 return h*.43-(l===3?max(0,1.3-abs(x+4+sin(z*.34)*1.3)*.54):0)
}
function terrain(p){
 let l=G.loc,size=[750,4000,590,210,210][l],n=l===1?320:240,g=new T.PlaneGeometry(size,size,n,n).rotateX(-pi/2),a=g.attributes.position,uv=g.attributes.uv
 for(let i=0;i<a.count;i++){
 let f=t=>size*.5*Math.sign(t)*abs(t)**(l===1?2.5:1.6),x=f(a.getX(i)*2/size),z=f(a.getZ(i)*2/size)
 a.setXYZ(i,x,height(x,z),z);uv.setXY(i,x/6,z/6)
 }
 g.computeVertexNormals()
 let m=mat(0xffffff,0,.93,l+5).clone()
 m.onBeforeCompile=s=>{
 s.uniforms.rock={value:map(10)}
 s.fragmentShader='uniform sampler2D rock;\n'+s.fragmentShader.replace('#include <map_fragment>',`
 vec2 u=vMapUv;
 vec4 tex=mix(texture2D(map,u),texture2D(map,u*.29+sin(u*.53)*.12),.39);
 float slope=1.-abs(inverseTransformDirection(normalize(vNormal),viewMatrix).y);
 diffuseColor*=mix(tex,texture2D(rock,u*.54),smoothstep(.09,.36,slope));`)
 }
 mesh(p,g,m,0,0,0).castShadow=false
 if(l===1||l===2){
 for(let j=0;j<3;j++){
 let R=(l===1?1880:410)*(1+j*.72),geo=new T.PlaneGeometry(1,1,1050,80),pos=geo.attributes.position,colors=[]
 for(let i=0;i<pos.count;i++){
 let t=pos.getX(i)*pi*2,b=pos.getY(i)+.5,u=t+b*.05+.014*sin(t*31+b*5)+.005*cos(t*109-b*8)
 let y=.17+.112*sin(u*8+j)+.06*cos(u*19-j)+.03*sin(u*39)+.017*sin(u*89+j)
 if(l===2)y=clamp(y*3-.5,0,.28)*.45
 else y=.064+abs(.168*sin(u*7+j)+.05*cos(u*18)+.034*sin(u*37)+.013*cos(u*89)+.007*sin(u*245))
 let r=R*(.73+.25*b+.026*sin(t*51)+.014*cos(t*107)+rnd()*.018)
 pos.setXYZ(i,r*sin(t),R*(b*(y*(l===1?.92:.69)+.18)-.18+j*.038*b+rnd()*.012),-r*cos(t))
 geo.attributes.uv.setXY(i,t*78,b*11)
 let c=new T.Color(l===1?(b>.53+rnd()*.21+.13*sin(u*92)?0xffffff:0x667689):l===2?(sin(b*75)>.4?0xd49066:0xb95c32):0x405444)
 colors.push(c.r,c.g,c.b)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals()
 mesh(p,geo,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,map:map(l===1?6:10)}),0,0,0).castShadow=false
 }}
}
function foliage(p){
 let l=G.loc,rock=mat(l===2?0xdc9363:0xb3aca0,0,.9,10),bark=mat(0xaa9278,0,.95,11),ico=geos.rock??=new T.DodecahedronGeometry(1,0)
 for(let i=0;i<360;i++){
 let x=(rnd()-.5)*110,z=5-rnd()*90,r=rnd()**3*1.45+.045
 if(abs(x)<(l?3-z*.23:13-z*.09))r*=.08
 mesh(p,ico,rock,x,height(x,z),z,r,r*.8,r*1.2).rotation.set(rnd(),rnd(),rnd())
 }
 if(l===1)return
 let jungle=l===3,fall=l===4,card=geos.card??=new T.PlaneGeometry()
 let crowns=[0,1,2].map(i=>materials['leaves'+l+i]??=crown(!l,fall,i))
 for(let i=0;i<(l===2?80:290);i++){
 let z=8-rnd()*(l?95:380),x=(rnd()-.5)*(l?145:190)
 if(abs(x)<(!l?14-z*.09:l===2?6-z*.18:3.2-min(0,z)*.32)&&z>-(l>=3?44:390))continue
 let y=height(x,z),h=5+rnd()*14
 if(l===2){
 h*=.22;tube(p,0x536737,x,y+h/2,z,.16,h)
 for(let s of [-1,1]){let a=y+h*(.28+rnd()*.4);tube(p,0x536737,x+s*.22,a,z,.11,.54,'x');tube(p,0x536737,x+s*.49,a+.34,z,.12,.83)}
 continue}
 if(!l){
 for(let j=0;j<3;j++)mesh(p,card,crowns[i%3],x,y+h*.47,z,h*.63,h,1).rotation.y=j*1.047+rnd()*.26
 continue}
 tube(p,bark,x,y+h*.45,z,h*.035,h*.94,'y',.38,9)
 for(let j=0;j<6;j++){
 let a=j*2.4,b=h*(.49+j*.071),r=h*(.15+rnd()*.1),u=x+cos(a)*r,v=z+sin(a)*r
 if(!l){tube(p,[0x233f30,0x385442,0x344b2b][j%3],x,y+b,z,h*(.21-j*.021),h*.46,'y',.01,9);continue}
 rod(p,bark,[x,y+b*.78,z],[u,y+b,v],h*.012,.23,6)
 for(let k=0;k<2;k++)mesh(p,card,crowns[i%3],u,y+b,v,r*3.55,r*2.88,1).rotation.y=k*1.57+j*.57
 if(jungle&&i%2)rod(p,0x394b22,[u,y+b,v],[u+.4,y+.35,v+.3],.035)
 }}
 let verts=[],colors=[]
 for(let i=0;i<(quality?13000:5000);i++){
 let z=4-rnd()*52,x=(rnd()-.5)*64,y=height(x,z)
 if(abs(x)<2&&z>-3||!l&&abs(x)<12&&rnd()<.86)continue
 let r=(.13+rnd()**3*(jungle?1.16:fall?.44:.26))*(abs(x)<3-z*.25?.27:1)
 let c=new T.Color((l===2||fall?[0x996529,0xc58739,0xe2bd64]:[0x64832a,0x40631e,0x9cac45,0x284924])[Math.floor(rnd()*(l===2||fall?3:4))])
 for(let j=0;j<5;j++){
 let a=rnd()*6.28,dx=cos(a)*r,dz=sin(a)*r,w=jungle?.088:.027,b=r*(.4+rnd())
 verts.push(x,y,z,x+dx*.4-dz*w,y+b*.77,z+dz*.4+dx*w,x+dx,y+b,z+dz,x,y,z,x+dx,y+b,z+dz,x+dx*.4+dz*w,y+b*.75,z+dz*.4-dx*w)
 for(let f of [.24,.83,1.3,.24,1.3,.66])colors.push(c.r*f,c.g*f,c.b*f)
 }}
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 let leaf=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 leaf.onBeforeCompile=s=>{s.uniforms.clock=clock;s.vertexShader='uniform float clock;\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position; transformed.x+=.065*color.g*sin(clock*2.+position.z*1.7+position.x);')}
 mesh(p,geo,leaf,0,0,0).castShadow=false
 if(jungle)box(p,mat(0x679fa0,.18,.22,6),-4,-.45,-25,4,.04,65)
}
const clock={value:0}
function camp(p){
 let l=G.loc
 if(!l||l===4){
 for(let i=-8;i<=8;i++)box(p,timber,i*.36,l?2:-.04,0,.355,.08,4)
 for(let s of [-1,1]){
 box(p,timber,s*1.97,l?2.34:1.6,-1.52,.16,l?.76:3.2,.16)
 if(!l){
 box(p,iron,s*1.96,1.24,.35,.085,2.5,3.8)
 box(p,timber,s*1.96,1.34,-1.64,.22,2.68,.12)
 for(let j=0;j<4;j++)box(p,mat(0x807b54),s*(1.22+j%2*.32),1.04+Math.floor(j/2)*.17,-1.43,.45,.21,.39,.08)
 }}
 let y=l?2.79:.9;box(p,timber,0,y,-1.55,4,.13,.63)
 if(!l){
 for(let s of [-1,1]){
 for(let j=0;j<21;j++){
 let d=6+j*3,x=s*(8+d*.088),h=1.05+.1*sin(j*2)
 box(p,timber,x,h*.5,-d,.18,h,.17)
 for(let b of [.39,.83])box(p,timber,x,b,-d,.09,.137,3.18).rotation.y=-s*.088
 box(p,orange,x,h-.14,-d,.19,.066,.18)
 }
 for(let j=0;j<4;j++){
 let d=18+j*24,x=s*(7.45+.089*d)
 tube(p,silver,x,1.7,-d,.041,3.4)
 for(let a=0;a<5;a++)tube(p,a%2?0xfff5d8:orange,x+.12+a*.221,3.21-a*.025,-d,.22-a*.025,.23,'x',.9).rotation.z-=.11
 }
 }
 box(p,iron,0,3.24,0,15,.16,6);for(let i=-2;i<=2;i++)box(p,timber,0,3.07,i*1.3,14,.21,.12)
 for(let d of [10,25,50,100,200,320]){
 let x=-6-d*.037;box(p,timber,x,.8,-d,.11,1.6,.1)
 let m=paint(c=>{c.fillStyle='#182831';c.fillRect(0,0,512,512);c.fillStyle='white';c.font='bold 195px Arial';c.textAlign='center';c.fillText(d,256,300);c.font='64px Arial';c.fillText('METERS',256,408)})
 box(p,m,x,1.6,-d,1.25,1,.07)
 }}}
 if(l===1){
 for(let s of [-1,1]){
 tube(p,timber,s*3,1.8,-2.95,.05,3.8)
 oval(p,0xff7614,s*5,-.03,-2.9,1.85,1.45,1.96)
 for(let i=0;i<3;i++){let x=s*(1.54+i*.26);tube(p,i===1?orange:iron,x,.5,-2,.117,1);tube(p,iron,x,1.06,-2,.048,.15)
 oval(p,i===1?orange:iron,x,.978,-2,.116,.081,.116)
 for(let h of [.14,.62,.81])tube(p,h===.62?0xf7f1c9:steel,x,h,-2,.119,h===.62?.15:.043)
 tube(p,brass,x,1.1,-2,.023,.18,'x');tube(p,0xc5351b,x,1.14,-2,.071,.016)}
 }
 rod(p,iron,[-3,3.65,-2.95],[3,3.65,-2.95],.012)
 for(let i=0;i<18;i++)box(p,[0x194cb7,0xffffed,0xd3341d,0x148747,0xfdb524][i%5],-2.85+i*.335,3.46,-2.95,.31,.39,.01).rotation.x=rnd()
 }}
function loadWorld(l){
 if(world&&l!==G.loc){maps[G.loc]?.dispose();delete maps[G.loc]}
 if(world)world.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.isDirectionalLight)o.shadow.dispose();if(o.geometry&&!Object.values(geos).includes(o.geometry))o.geometry.dispose();if(o.material&&!Object.values(materials).includes(o.material)){if(o.material.map?.isCanvasTexture)o.material.map.dispose();o.material.dispose()}})
 G.loc=l;seed=82;G.targets=[];wind=[.5,6,-3,1,-1.7][l]
 world=new T.Scene();world.background=map(l);world.backgroundRotation.y=[.5,1,2,1,2][l]
 world.fog=new T.FogExp2([0xa4b9bb,0xb1cbeb,0xe4bb91,0x9cb99e,0xe7b679][l],[.0024, .00043,.0023,.026,.022][l])
 let sun=add(world,new T.DirectionalLight(l===4?0xffbb74:0xffedd6,l===3?2.1:2.55),-24,32,-16)
 world.add(new T.HemisphereLight(l===4?0xffeed5:0xf2f7ff,0xb49b82,1.67))
 sun.castShadow=true;sun.shadow.mapSize.setScalar(quality>1?2048:1024)
 Object.assign(sun.shadow.camera,{left:-22,right:22,top:22,bottom:-22,near:1,far:100});sun.shadow.normalBias=.035
 let p=group(world);terrain(p);foliage(p);camp(p);batch(p);populate(l);weather(world,l)
}
