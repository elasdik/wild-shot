const steel=mat(0x444b52,.66,.33),black=mat(0x202326,.32,.47),silver=mat(0xadb4b8,.7,.3),rubber=mat(0x222321,.06,.86),tan=mat(0xa68456,.27,.49),walnut=mat(0xb27246,.05,.45,12),brass=mat(0xddab54,.71,.31),glove=mat(0x54543c,.02,.96)
overlay.add(new T.HemisphereLight(0xe7f5ff,0xd7b18a,2.04))
add(overlay,new T.DirectionalLight(0xfff4d9,3.2),-3,5,-3)
add(overlay,new T.DirectionalLight(0xc9e6ff,1.6),3,1,2)
let rig,flash,action,string,arrow,mag
function knurl(p,z,y,r,n){
 for(let i=0;i<n;i++){
 let a=i*pi*2/n
 box(p,black,r*cos(a),y+r*sin(a),z,.002,.004,.025,.0006).rotation.z=a
 }
}
function hand(p,x,y,z,left){
 let g=group(p,x,y,z),s=left?-1:1
 rod(g,glove,[0,0,0],[s*.16,-.205,.32],.049,1.55,18)
 for(let i=0;i<4;i++)rod(g,rubber,[s*.025-i*.004,-.034+i*.006,.05-i*.008],[s*.034-i*.004,-.045+i*.006,.069-i*.008],.055,1,18)
 oval(g,rubber,s*.019,0,0,.052,.062,.067)
 oval(g,glove,s*.028,-.012,.036,.05,.057,.052)
 for(let j=0;j<4;j++)oval(g,black,s*.056,.012-j*.016,.04,.017,.011,.024)
 box(g,rubber,s*.061,-.054,.086,.084,.028,.048,.007).rotation.z=.51
 for(let j=0;j<4;j++){
 let f=oval(g,glove,-s*.012,(left?.015:-.035)+j*(left?0:.02),left?-.042+.026*j:-.036,.044,.016,.015)
 if(left){f.rotation.x=1.54;f.rotation.z=.3}
 }
 oval(g,glove,s*.039,.034,.006,.019,.024,.059).rotation.x=.28
}
function buildGun(id,preview=false){
 let p=new T.Group(),pistol=id>=1&&id<=5,bow=id===11||id===12,cross=id===10,
 c=[black,steel,black,silver,tan,silver,walnut,0x586148,black,walnut,black,tan,walnut,0x636b45][id],
 len=[.72,.234,.189,.32,.284,.3,.88,1.04,.94,.84,.7,.5,.5,.93][id]
 action=group(p);mag=group(p);string=arrow=null
 function rail(y,z,n){for(let i=0;i<n;i++)box(p,steel,0,y,z-.014*i,.034,.009,.009,.001)}
 function scope(y,z,r){
 tube(p,black,0,y,z,r*.74,.28,'z')
 for(let s of [-1,1]){
 tube(p,steel,0,y,z+s*.115,r,.081,'z')
 for(let i=0;i<9;i++)tube(p,i%2?steel:black,0,y,z+s*(.13+i*.0032),r*1.065,.002,'z')
 box(p,black,0,y*.64,z+s*.056,.045,y,.023,.005)
 }
 knurl(p,z+.137,y,r*1.06,44)
 for(let i=0;i<24;i++){
 let a=i*pi/12
 box(p,i%3?steel:silver,.018*cos(a),y+r+.011,z+.018*sin(a),.002,.011,.002)
 }
 tube(p,mat(0x164759,.38,.12),0,y,z+.156,r*.86,.002,'z')
 tube(p,steel,0,y+r,z,.018,.039)
 tube(p,black,.038,y,z,.021,.04,'x')
 }
 if(bow||cross){
 let limbs=group(p,0,0,cross?-.55:0)
 if(cross){limbs.rotation.z=pi/2;box(p,c,0,-.032,-.23,.068,.07,.72,.013);rail(.012,-.05,14);scope(.069,-.132,.036)}
 else{box(p,rubber,0,0,0,.044,.23,.046,.018);rod(p,steel,[0,-.09,0],[0,-.13,-.28],.013);tube(p,rubber,0,-.13,-.26,.023,.107,'z')}
 let h=cross?.39:id===11?.62:.86
 for(let s of [-1,1]){
 let a=[0,0,0]
 for(let j=1;j<=12;j++){
 let u=j/12,b=[0,h*s*u,id===12?.15*u*u-.11*sin(pi*u):.19*u**4]
 rod(limbs,c,a,b,.026-u*.014,1,9)
 if(id===11&&j<6)rod(limbs,steel,[0,a[1],a[2]-.048],[0,b[1],b[2]],.007)
 a=b
 }
 if(id!==12){tube(limbs,black,...a,.063,.029,'x');tube(limbs,tan,...a,.044,.033,'x');tube(limbs,steel,...a,.013,.048,'x')}
 }
 string=group(limbs);string.userData.h=h
 for(let s of [-1,1])tube(string,0xe4cc88,0,0,0,.002,1)
 arrow=group(p,0,cross?.017:.074,0);tube(arrow,steel,0,0,-.12,.006,.93,'z')
 if(bow){
 for(let s of [-1,1]){
 rod(p,black,[0,s*.095,0],[0,s*.26,id===11?0:-.046],.016)
 for(let j=0;j<7;j++)tube(p,id===11?black:walnut,0,s*(.111+j*.009),id===11?0:-.033,.026,.004)
 }
 if(id===11){
 rod(p,steel,[0,.13,0],[.081,.13,-.02],.008)
 mesh(p,geos.pin??=new T.TorusGeometry(.036,.005,8,32),black,.08,.13,-.02)
 for(let j=0;j<3;j++)box(p,j===1?orange:brass,.069,.119+j*.011,-.02,.041,.002,.002)
 }
 }
 tube(arrow,silver,0,0,-.62,.017,.079,'z',.01).rotation.x=-pi/2
 for(let s of [-1,1])box(arrow,orange,s*.009,0,.28,.014,.005,.098)
 if(!preview)hand(p,0,-.044,cross?-.38:0,true)
 }else if(id===13){
 tube(p,c,0,0,-.16,.1,1.54,'z')
 for(let z of [-.91,-.85,-.62,-.32,-.09,.14,.38])tube(p,black,0,0,z,.108,.035,'z')
 for(let j=0;j<18;j++)tube(p,rubber,0,0,-.01+j*.013,.112,.009,'z')
 for(let z of [-.77,-.54,-.27])tube(p,0xe0b552,0,0,z,.101,.022,'z')
 box(p,steel,-.104,.085,-.43,.064,.134,.026);scope(.149,-.36,.04)
 if(!preview)hand(p,0,-.133,-.4,true)
 }else{
 let frame=group(p)
 box(frame,id===3||id===1?walnut:rubber,0,-.093,.004,.048,.151,.08,.012).rotation.x=.23
 box(frame,black,0,-.083,-.061,.022,.011,.097,.004);box(frame,black,0,-.055,-.106,.022,.06,.009)
 box(frame,silver,0,-.057,-.061,.01,.038,.008).rotation.x=.27
 if(pistol){
 let w=id===4?.066:.049,h=id===5?.035:id===4?.067:.052
 box(p,id===2?tan:steel,0,-.026,-.064,w,.044,.201,.009)
 if(id===3){
 oval(p,silver,0,.03,.023,.011,.029,.012).rotation.x=.6
 for(let j=0;j<3;j++)box(p,black,0,.049+j*.003,.037,.019,.001,.009)
 tube(action,steel,0,.006,-.075,.046,.078,'z')
 for(let i=0;i<6;i++)tube(action,silver,.031*cos(i*pi/3),.006+.031*sin(i*pi/3),-.08,.012,.067,'z')
 box(p,c,0,.041,-.065,.047,.017,.149,.004)
 }else{
 box(action,c,0,.013,-len*.5+.027,w,h,len-.009,.007)
 box(action,black,0,.012,.027,w*.82,h*.76,.004,.002)
 for(let j=0;j<5;j++)box(action,steel,0,j*.004+.002,.03,.025,.0015,.003)
 tube(action,silver,0,.014,.032,.004,.003,'z')
 for(let i=0;i<10;i++)box(action,id===4?steel:black,0,.011,-.004*i,w+.001,h*.69,.002)
 box(action,steel,.006,.013+h/2,-.083,.03,.002,.047,.001)
 for(let s of [-1,1])box(action,black,s*.017,.024+h/2,.009,.014,.022,.016,.002)
 }
 tube(p,id===5?silver:steel,0,.011,-len*.64,.018,len*.77,'z')
 box(p,black,0,h/2+.023,-len+.062,.009,.02,.02)
 box(p,orange,0,h/2+.027,-len+.073,.005,.009,.002)
 for(let s of [-1,1])oval(p,0xfcffe1,s*.017,h/2+.026,.018,.003,.003,.002)
 }else{
 box(p,c,0,-.012,-.132,.078,.1,.337,.016)
 box(p,c,0,-.034,.149,.063,.102,.28,.021)
 tube(p,steel,0,.006,-len*.62,.022,len*.8,'z')
 tube(p,steel,0,.01,-.126,.042,.298,'z')
 tube(action,silver,.036,.011,-.12,.011,.137,'z')
 rod(action,steel,[.03,.01,-.056],[.088,-.022,-.038],.009)
 oval(action,black,.088,-.022,-.038,.016,.017,.016)
 box(id===8?action:p,id===8||id===9?walnut:c,0,-.015,-.414,.066,.075,.31,.016)
 if(id===0||id===7){
 box(mag,black,0,-.124,-.173,.057,.197,.109,.008).rotation.x=.17
 for(let j=0;j<11;j++)box(p,steel,0,.007,-.308-j*.023,.068,.029,.012,.004)
 tube(p,black,0,.006,-len,.034,.099,'z')
 for(let i=0;i<4;i++)box(p,steel,0,.006,-len+.033-i*.02,.069,.021,.011)
 }
 if(id===8||id===9)tube(p,steel,0,-.04,-.5,.021,.64,'z')
 if(id===9)oval(action,steel,0,-.11,.021,.012,.015,.099)
 rail(.053,.012,id===0?35:17)
 if(id===6||id===7)scope(.113,-.087,id===7?.049:.039)
 else{
 for(let s of [-1,1]){
 tube(p,silver,s*.022,.066,-.035,.003,.006,'z')
 tube(p,black,s*.035,.059,-.072,.009,.013,'x')
 for(let j=0;j<13;j++)box(p,black,s*.037,-.007,-.285-j*.019,.009,.061,.008,.002)
 }
 box(p,black,0,.069,-.062,.063,.017,.05,.004)
 for(let s of [-1,1])box(p,black,s*.027,.092,-.062,.009,.046,.032,.003)
 box(p,steel,0,.115,-.062,.061,.01,.032,.004)
 if(id===0){
 tube(p,steel,0,.041,-.02,.013,.085,'x')
 for(let j=0;j<5;j++)box(p,steel,0,.116,-.074+j*.006,.05,.004,.002)
 }
 box(p,black,0,.055,-.52,.014,.059,.014);box(p,orange,0,.086,-.52,.007,.026,.007)
 }
 if(!preview)hand(p,0,-.065,-.384,true)
 }
 for(let i=0;i<2;i++)tube(p,silver,.027,-.085+i*.046,-.008,.005,.015,'x')
 if(!preview)hand(p,.012,-.09,.012,false)
 }
 if(!preview){
 flash=add(p,new T.PointLight(0xffae43,0,2),0,0,-len-.08)
 mesh(flash,geos.flash??=new T.OctahedronGeometry(),materials.flash??=new T.MeshBasicMaterial({color:0xffde83}),0,0,-.09,.065,.065,.22)
 flash.visible=false
 }
 return p
}
function equip(id){
 if(rig)overlay.remove(rig)
 G.weapon=id;rig=buildGun(id);overlay.add(rig);G.ammo=guns[id][1];G.bang=-1;G.reload=G.kick=G.draw=0;G.aim=false;G.zoom=1;G.trigger=false
}
function pose(){
 let i=G.weapon,b=i===11||i===12,p=i>0&&i<6,a=G.aim?1:0,k=G.kick,r=sin(pi*G.reload/guns[i][7]),x=b?-.18:i===13?.21:p?.127:.166
 rig.position.set(x*min(1,view.aspect*1.55)*(a?(b?.39:0):1),-(a?(p?.068:.099):b?.129:p?.126:i===13?.264:.192)-r*.23+.003*sin(time*2),-(b?.56:p?.429:i===13?.47:.33)+k*.046)
 rig.rotation.set((a?0:b?.05:.127)+k*.126+r*.35,(a?0:x*.61),r*.63+(b?-.12:0))
 action.position.z=k*.06+r*.04+(i===8||i===6||i===7?.095*sin(pi*clamp((time-(G.bang||0))/.55,0,1)):0);mag.position.y=-r*.21
 if(string){
 let h=string.userData.h,z=b?.27+G.draw*.24:.49
 string.children.forEach((o,j)=>{o.position.set(0,(j?1:-1)*h/2,(z+.19)/2);o.rotation.x=(j?-1:1)*Math.atan2(z-.19,h);o.scale.y=Math.hypot(h,z-.19)})
 arrow.position.z=z-.34;arrow.visible=!!G.ammo
 }
 flash.visible=G.bang>time&&i<10;flash.intensity=1.5
}
