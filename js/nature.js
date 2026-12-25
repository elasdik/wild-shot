// Seeded branch and leaf atlases. Crossed cards keep distant canopies inexpensive.
function crown(pine,fall,index){
 let m=paint(c=>{
 let palette=pine?['#172f25','#234638','#365437','#597047']:fall?['#863213','#bb5017','#db7b1c','#ffb52c']:['#102e17','#284920','#3b622a','#728e37']
 function line(x,y,u,v,w,col){
 c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
 }
 function tuft(x,y,s){
 for(let i=0;i<42;i++){
 let a=rnd()*6.28,r=rnd()*s,b=sin(a)*r
 c.fillStyle=palette[clamp(Math.floor(1.35+index*.37-b/s*1.46+rnd()*1.67-1),0,3)]
 c.beginPath();c.ellipse(x+cos(a)*r,y+b*.74,2+rnd()*4,1.2+rnd()*2,a,0,7);c.fill()
 }}
 if(pine){
 line(256,22,256,511,6,'#422f20')
 for(let i=0;i<210;i++){
 let y=19+rnd()*411,s=(rnd()>.5?1:-1),w=(.23+rnd()*.77)*(y*.47+3),end=y+w*.17
 line(256,y,256+w*s,end,1+w*.014,'#392d1c')
 for(let j=0;j<21;j++){
 let a=j/21,x=256+s*w*a,h=(1-a*.6)*min(30,y*.17)*(rnd()+.4)
 line(x,y+(end-y)*a,x+s*h,y+(end-y)*a+h*.6,2,palette[1])
 tuft(x+s*h,y+(end-y)*a+h*.6,h*.65)
 }
 }
 }else{
 function branch(x,y,a,r,n){
 let u=x+cos(a)*r,v=y+sin(a)*r
 line(x,y,u,v,n*1.7,'#503b29')
 if(n<=2)tuft(u,v,19+n*7)
 if(n>0)for(let j=-1;j<=1;j++)branch(u,v,a+j*.73+(rnd()-.5)*.66,r*.68,n-1)
 }
 for(let j=0;j<8;j++)branch(256,268,j*.785,78,4)
 }
 })
 m.transparent=false;m.alphaTest=.39;m.side=T.DoubleSide;m.roughness=1
 return m
}
function shade(p,x,y,z,r){
 let m=materials.shadow??=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:paint(c=>{
 let g=c.createRadialGradient(256,256,0,256,256,256);g.addColorStop(0,'#1a1006aa');g.addColorStop(1,'#140e0600');c.fillStyle=g;c.fillRect(0,0,512,512)
 }).map})
 let s=mesh(p,geos.card??=new T.PlaneGeometry(),m,x,y,z,r,r*.7,1);s.rotation.x=-pi/2;s.castShadow=false
}
let dust
function weather(p,l){
 dust=null
 if(l===0||l===2)return
 let geo=new T.BufferGeometry(),a=[]
 for(let i=0;i<(l===1?2700:650);i++)a.push((rnd()-.5)*49,rnd()*13,-rnd()*41)
 geo.setAttribute('position',new T.Float32BufferAttribute(a,3))
 dust=add(p,new T.Points(geo,new T.PointsMaterial({size:l===1?.024:.018,color:l===1?0xffffff:0xffdf8f,opacity:.63,transparent:true,depthWrite:false})))
 if(l>=3){
 let shafts=new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,map:paint(c=>{
 let g=c.createLinearGradient(0,0,512,0);g.addColorStop(0,'#fffacc00');g.addColorStop(.45,'#fffacc15');g.addColorStop(1,'#fffacc00');c.fillStyle=g;c.fillRect(0,0,512,512)
 }).map})
 for(let i=0;i<18;i++){let s=mesh(p,geos.card,shafts,rnd()*42-21,9,-6-rnd()*24,1+rnd()*4,22,1);s.rotation.z=-.49;s.castShadow=false}
 }
}
function drift(dt){
 if(!dust)return
 let a=dust.geometry.attributes.position
 for(let i=0;i<a.count;i++){
 let x=a.getX(i)+dt*wind*.67,y=a.getY(i)-dt*(G.loc===1?1:.2)
 a.setXY(i,x>24?-24:x< -24?24:x,y<0?13:y)
 }
 a.needsUpdate=true
}
