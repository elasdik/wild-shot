let ac,noise,master,ambient
function unlock(){
 if(ac){ac.resume();return}
 ac=new AudioContext();master=ac.createGain();master.connect(ac.destination)
 noise=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate)
 let data=noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 ambient=ac.createBiquadFilter();let src=ac.createBufferSource();src.buffer=noise;src.loop=true;src.connect(ambient);ambient.connect(master);src.start();volume()
}
function volume(){if(ac){master.gain.value=opt.volume/130;ambient.frequency.value=[94,240,120,165,80][G.loc]}}
function sound(freq,duration,gain,delay=0,tone=false,end=freq*.31){
 if(!ac)return
 let t=ac.currentTime+delay,s=tone?ac.createOscillator():ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain()
 if(!tone)s.buffer=noise
 let a=tone?s.frequency:f.frequency
 a.setValueAtTime(freq,t);a.exponentialRampToValueAtTime(end,t+duration)
 f.frequency.value=tone?7900:freq
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(gain,t+.003);g.gain.exponentialRampToValueAtTime(.0001,t+duration)
 s.connect(f);f.connect(g);g.connect(master);s.start(t);s.stop(t+duration)
}
let nextBird=0
function ambience(){
 if(time<nextBird||G.loc===1)return
 nextBird=time+2+rnd()*5
 let f=G.loc===2?1480:2360+rnd()*1300
 for(let j=0;j<3;j++)sound(f,.19,.048,j*.167,true,f*(j===2?.72:1.21))
 if(G.loc>=3&&rnd()>.56)sound(192,.97,.057,.3,true,83)
}
function report(i){
 if(i>=10&&i<=12){sound(245,.35,.38,0,true,114);sound(4800,.22,.33);return}
 let k=guns[i][4]
 sound(8400,.12+k*.14,1.4);sound(155/k,.42,.85,0,true,36);sound(730,.68,1.5)
 for(let j=1;j<=3;j++)sound(1740,1,.48/j,[.071,.25,.14,.057,.09][G.loc]*j)
 sound(4999,.11,.4,.09)
}
