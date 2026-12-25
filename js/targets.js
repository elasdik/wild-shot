function animal(t,boar){
 let p=t.root,c=boar?0x49382c:0xa06439,light=boar?0x664e3d:0xecd2a7,dark=0x281d16
 let body=oval(p,c,0,.93,0,.81,.35,.27)
 body.userData.zone='Body'
 oval(p,light,0,.718,0,.61,.14,.233)
 oval(p,c,-.49,.91,0,.32,.39,.29)
 oval(p,c,.47,.96,0,.34,.38,.29)
 oval(p,light,-.81,1,0,.09,.19,.087).rotation.z=-.51
 t.legs=[]
 for(let x of [-.49,.48])for(let z of [-.15,.15]){
 let leg=group(p,x,.94,z);t.legs.push(leg)
 let k=x<0?-.12:.035
 rod(leg,c,[0,0,0],[k,-.49,0],x<0?.162:.117,.44)
 oval(leg,c,k,-.47,0,.072,.092,.064)
 oval(leg,dark,.01,-.827,0,.05,.039,.051)
 rod(leg,c,[k,-.47,0],[0,-.86,0],.065,.59)
 oval(leg,dark,.018,-.88,0,.083,.067,.05)
 }
 let neck=t.neck=group(p,.52,1,0),h=boar?.14:.62
 rod(neck,c,[0,-.06,0],[.32,h,0],.268,.51)
 rod(neck,light,[.15,-.1,0],[.39,h-.04,0],.135,.64)
 let head=group(neck,.37,h,0)
 oval(head,c,0,0,0,.209,.171,.144)
 oval(head,light,.188,-.117,0,.149,.066,.091)
 if(boar){
 for(let j=0;j<24;j++)rod(p,dark,[-.58+j*.047,1.18,0],[-.68+j*.047,1.31+sin(j*.13)*.058,0],.04,.05)
 }
 rod(head,c,[.05,0,0],[.334,-.106,0],.139,.6)
 oval(head,dark,.33,-.092,0,.058,.062,.079)
 for(let s of [-1,1]){
 oval(head,light,.08,.044,s*.118,.063,.048,.018)
 oval(head,dark,.079,.039,s*.126,.035,.032,.023)
 oval(head,0xffffff,.09,.047,s*.146,.008,.008,.006)
 let ear=oval(head,c,-.133,.176,s*.15,.06,.148,.059)
 ear.rotation.z=.55;ear.rotation.x=s*.49
 let inset=oval(head,light,-.104,.19,s*.178,.037,.102,.039)
 inset.rotation.copy(ear.rotation)
 if(boar)rod(head,0xecd8b9,[.25,-.113,s*.085],[.31,-.052,s*.114],.021,.09)
 if(!boar&&t.x<=0){
 let a=[-.05,.12,s*.06]
 for(let i=0;i<4;i++){
 let b=[-.08-i*.085,.27+i*.105,s*(.11+i*.058)]
 rod(head,0xc19e72,a,b,.031-i*.005,.76)
 rod(head,0xddc099,b,[b[0]+.108,b[1]+.19,b[2]],.023,.12);a=b
 }}
 }
 head.traverse(o=>o.userData.zone='Head')
 if(boar)p.scale.set(.9,.79,1.12)
}
function target(type,x,d,r=.48){
 let y=height(x,-d),p=group(world,x,y,-d),a=['Deer','Boar'].includes(type)
 let t={type,x,d,root:p,r,animal:a,center:V(0,a?1:1.46,0),phase:rnd()*6}
 G.targets.push(t)
 if(a){animal(t,type==='Boar');shade(p,0,.035,0,2.1)}
 else if(type==='Paper'){
 for(let s of [-1,1])box(p,timber,s*.41,.8,0,.065,1.66,.075)
 let paper=paint(c=>{
 c.fillStyle='#fff7de';c.fillRect(0,0,512,512)
 for(let i=10;i>0;i--){c.beginPath();c.arc(256,256,i*21,0,7);c.fillStyle=i<4?'#e43b17':i<8?'#171d21':'#faf4dd';c.fill();c.strokeStyle=i<8?'white':'#212124';c.stroke()}
 })
 box(p,paper,0,1.46,.05,1.05,1.05,.028)
 }else if(type==='Barrel'){
 tube(p,0xad2914,0,.56,0,.39,1.14);for(let h of [.06,.32,.81,1.1])tube(p,iron,0,h,0,.408,.056)
 tube(p,0xffbd31,0,.57,0,.395,.23);t.center.y=.6
 }else if(type==='Truck'){
 box(p,0x8b573b,0,.85,0,4.4,.68,1.92,.1);box(p,iron,.6,1.5,0,1.68,.85,1.75,.1)
 box(p,0x924425,.6,1.95,0,1.83,.1,1.93)
 for(let s of [-1,1]){
 box(p,0x9a4d27,s*2.19,.93,0,.07,.32,1.94)
 box(p,0xe7d696,s*2.24,.95,.66,.09,.21,.34)
 box(p,0x803d24,-1.22,1.31,s*.9,1.93,.35,.11)
 box(p,0x934121,.68,1.51,s*.893,.095,.78,.047)
 box(p,iron,.47,1.15,s*.97,.24,.06,.045)
 tube(p,0x232220,s*1.38,.5,0,.49,2.13,'z');tube(p,iron,s*1.38,.5,0,.24,2.16,'z')
 tube(p,silver,s*1.38,.5,0,.114,2.19,'z')
 for(let j=0;j<14;j++){let a=j*pi/7;box(p,black,s*1.38+.48*cos(a),.5+.48*sin(a),.91,.077,.13,.32).rotation.z=a}}
 }else if(type==='Bottle'){
 box(p,timber,0,.9,0,.12,1.8,.14);box(p,timber,0,1.16,.11,.58,.07,.45)
 tube(p,0x1e5836,0,1.37,.2,.102,.36);tube(p,0x357247,0,1.6,.2,.044,.16)
 }else{
 let h=max(1.45,r*2.6);t.center.y=h
 if(type==='Clay')t.center.y=0
 else{
 for(let s of [-1,1])box(p,iron,s*r*1.3,(h+r*1.32)/2,0,.08*r+.04,h+r*1.32,.1)
 box(p,orange,0,h+r*1.32,0,r*2.8,r*.12,.14)
 for(let s of [-1,1])box(p,iron,s*r*.56,h+r,0,r*.045,r*.65,.07)
 }
 let plate=t.plate=group(p,0,t.center.y,.09)
 tube(plate,orange,0,0,0,r,.08,'z',1,36)
 tube(plate,0xfff4cf,0,0,.05+r*.002,r*.78,.012,'z',1,36)
 tube(plate,orange,0,0,.07+r*.004,r*.28,.012,'z')
 }
 return t
}
function populate(l){
 if(!l){
 target('Paper',-2.4,10);target('Steel',0,16,.63);target('Paper',3,12)
 target('Falling',-3,25);target('Moving',4,30);target('Clay',1,21)
 for(let d of [50,100,200,320])target('Steel',d*(d===100?.24:d===200?-.23:d===320?.17:-.31),d,d*.011)
 }else if(l===1){
 for(let [x,d] of [[0,300],[-76,460],[110,600],[-220,930],[260,1200],[-126,1500]])target('Steel',x,d,d*.012)
 }else if(l===2){
 target('Barrel',0,13);target('Truck',-10,32);target('Steel',5,24);target('Deer',8,18);target('Barrel',-6,17)
 for(let i=0;i<4;i++)target('Bottle',1.5+i*.67,10)
 }else{
 for(let [x,d] of [[0,9],[-6,14],[4,12],[1.8,21],[-3,24],[9,26],[-11,28]])target(l===3&&x>1?'Boar':'Deer',x,d)
 }
}
function point(t){return t.root.position.clone().add(t.center)}
function animateTargets(dt){
 for(let t of G.targets){
 let p=t.root,a=time+t.phase
 if(t.dead){
 let age=time-t.dead
 if(t.animal){t.neck.rotation.z=-.74;p.rotation.x=min(1,age*2)*1.5;p.position.y=height(p.position.x,-t.d)+min(.29,age)}
 else if(t.type==='Falling')t.plate.rotation.x=-min(1.57,age*5)
 else p.visible=false
 if(age>(t.animal?8:4)){t.dead=0;p.visible=true;p.rotation.set(0,0,0);p.position.set(t.x,height(t.x,-t.d),-t.d);if(t.plate)t.plate.rotation.x=0}
 continue}
 if(t.animal){
 let alert=time<t.alert,run=alert&&time>t.alert-3.6,walk=sin(a*.77)>.65
 if(run||walk&&!alert)p.position.x+=dt*(run?3.7:.32)*(t.direction||(t.x>0?-1:1))
 if(abs(p.position.x-t.x)>12)t.direction=Math.sign(t.x-p.position.x)
 p.rotation.y=(t.direction||(t.x>0?-1:1))<0?pi:0;p.position.y=height(p.position.x,-t.d)
 t.neck.rotation.z=alert?.16:walk?-.25:-.86+.94*sin(a*1.23)
 t.legs.forEach((leg,i)=>leg.rotation.z=sin(time*(run?13:5)+[0,pi,pi,0][i])*(run?.64:walk?.28:0))
 }else if(t.type==='Moving')p.position.x=t.x+sin(a)*3
 else if(t.type==='Clay'){p.position.x=sin(a*.87)*7;p.position.y=4+3*cos(a*1.74);p.rotation.x=sin(a)*.6}
 if(t.swing)t.plate.rotation.x=sin((time-t.swing)*12)*Math.exp(-(time-t.swing)*2)*.95
 }}
