const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
let W,H,dpr=1;
function resize(){dpr=Math.min(devicePixelRatio||1,1.5);W=innerWidth;H=innerHeight;canvas.width=W*dpr;canvas.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)}addEventListener('resize',resize);resize();
const FOV=70*Math.PI/180,NEAR=.1,ROT={x:0,y:0};
const world=new Map(),size=36;
const types=[null,{n:'Grass',c:'#62a74a',top:'#88b84d',s:'#8b633d'},{n:'Dirt',c:'#805736',top:'#805736'},{n:'Stone',c:'#85888a',top:'#85888a'},{n:'Wood',c:'#9a6840',top:'#bd9255'},{n:'Leaves',c:'#3e7d35',top:'#55a044'},{n:'Sand',c:'#d4c17a',top:'#d4c17a'}];
function key(x,y,z){return x+','+y+','+z}function get(x,y,z){return world.get(key(x,y,z))||0}
function add(x,y,z,t){world.set(key(x,y,z),t)}
function hash(x,z){let n=(x*374761393+z*668265263)^((x-z)*1274126177);n=(n^(n>>13))*127412617;n=n^(n>>16);return (n>>>0)/4294967296}
for(let x=-size;x<=size;x++)for(let z=-size;z<=size;z++){let h=1+Math.floor(2.2*Math.sin(x*.19)+1.5*Math.cos(z*.17)+hash(x,z)*2);for(let y=-2;y<=h;y++)add(x,y,z,y===h?1:y>-2?2:3)}
// trees
for(let i=-28;i<29;i+=7)for(let j=-28;j<29;j+=9)if(hash(i,j)>.48){let h=get(i,0,j);if(h){let base=0;for(let y=0;y<20;y++)if(get(i,y,j))base=y;for(let y=base+1;y<=base+5;y++)add(i,y,j,4);for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)for(let dy=3;dy<=6;dy++)if(Math.abs(dx)+Math.abs(dz)+Math.abs(dy-5)<6&&!get(i+dx,base+dy,j+dz))add(i+dx,base+dy,j+dz,5)}}
// player
const player={x:0,y:6,z:8,vy:0,ground:false};let yaw=Math.PI, pitch=-.12;
const inventory=[1,2,3,4,5,6],selected=0;
const hotbar=document.getElementById('hotbar');inventory.forEach((t,i)=>{let s=document.createElement('slot');s.innerHTML=`<div class="cube" style="background:${types[t].c}"></div><span>${i+1}</span>`;hotbar.appendChild(s)});function sels(){[...hotbar.children].forEach((e,i)=>e.classList.toggle('selected',i===selected))}sels();
function onMouse(e){if(document.pointerLockElement===canvas){yaw-=e.movementX*.0022;pitch-=e.movementY*.0022;pitch=Math.max(-1.45,Math.min(1.45,pitch))}}
document.addEventListener('mousemove',onMouse);canvas.addEventListener('click',()=>{if(!document.pointerLockElement)canvas.requestPointerLock()});
const keys={};addEventListener('keydown',e=>{keys[e.code]=true;if(/^Digit[1-6]$/.test(e.code)){selected=+e.code.slice(5)-1; sels()}});addEventListener('keyup',e=>keys[e.code]=false);addEventListener('keydown',e=>{if(e.code==='Escape')setPause(true)});
let paused=false;
const pause=document.getElementById('pause');
function setPause(v){paused=v;pause.classList.toggle('hidden',!v);if(v&&document.pointerLockElement)document.exitPointerLock()}
document.getElementById('resume').onclick=()=>{pause.classList.add('hidden');paused=false;canvas.requestPointerLock()};
pause.classList.remove('hidden');
function collides(x,y,z){for(let dx=-.28;dx<=.28;dx+=.56)for(let dz=-.28;dz<=.28;dz+=.56)for(let dy=0;dy<1.8;dy+=.9)if(get(Math.floor(x+dx),Math.floor(y+dy),Math.floor(z+dz)))return true;return false}
let last=performance.now();function update(dt){if(paused)return;let a=0,b=0;if(keys.KeyW)a=1;if(keys.KeyS)a=-1;if(keys.KeyA)b=-1;if(keys.KeyD)b=1;let speed=(keys.ShiftLeft?7.2:5.1)*dt,sy=Math.sin(yaw),cy=Math.cos(yaw);let dx=(b*cy+a*sy)*speed,dz=(a*cy-b*sy)*speed;if(!collides(player.x+dx,player.y,player.z))player.x+=dx;if(!collides(player.x,player.y,player.z+dz))player.z+=dz;if(keys.Space&&player.ground){player.vy=7.2;player.ground=false}player.vy-=18*dt;let ny=player.y+player.vy*dt;if(!collides(player.x,ny,player.z)){player.y=ny;player.ground=false}else{if(player.vy<0)player.ground=true;player.vy=0}if(player.y<-12)Object.assign(player,{x:0,y:7,z:8,vy:0});document.getElementById('position').textContent=`XYZ  ${player.x.toFixed(1)} / ${player.y.toFixed(1)} / ${player.z.toFixed(1)}`}
// camera and software 3D
const blocks=[];function project(v){let x=v[0]-player.x,y=v[1]-player.y,z=v[2]-player.z;let cy=Math.cos(yaw),sy=Math.sin(yaw);let rx=cy*x-sy*z,rz=sy*x+cy*z;let cp=Math.cos(pitch),sp=Math.sin(pitch);let ry=cp*y-sp*rz,rz2=sp*y+cp*rz;if(rz2<=.05)return null;let f=(H*.75)/Math.tan(FOV/2),sx=W/2+(rx/rz2)*f,sy2=H/2-(ry/rz2)*f;return [sx,sy2,rz2]}
const faces=[{n:[0,0,-1],v:[[0,0,0],[1,0,0],[1,1,0],[0,1,0]]},{n:[0,0,1],v:[[1,0,1],[0,0,1],[0,1,1],[1,1,1]]},{n:[-1,0,0],v:[[0,0,1],[0,0,0],[0,1,0],[0,1,1]]},{n:[1,0,0],v:[[1,0,0],[1,0,1],[1,1,1],[1,1,0]]},{n:[0,-1,0],v:[[0,0,1],[1,0,1],[1,0,0],[0,0,0]]},{n:[0,1,0],v:[[0,1,0],[1,1,0],[1,1,1],[0,1,1]]}];
function faceVisible(n,x,y,z){return get(x+n[0],y+n[1],z+n[2])===0}
function draw(){ctx.clearRect(0,0,W,H);let horizon=H*.47-pitch*H*.45;let sky=ctx.createLinearGradient(0,0,0,horizon+H*.3);sky.addColorStop(0,'#69b5ed');sky.addColorStop(.75,'#add8f0');sky.addColorStop(1,'#dce9ef');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);ctx.fillStyle='rgba(255,255,255,.85);'
// clouds
ctx.fillStyle='rgba(255,255,255,.75)';for(let i=-3;i<8;i++){let cx=((i*130-(performance.now()/40)%1040)+1040)%1040-130,cy=H*.13+((i*37)%90);ctx.fillRect(cx,cy,92,12);ctx.fillRect(cx+18,cy-8,48,10)}
blocks.length=0;for(let [k,t] of world){let p=k.split(',').map(Number),x=p[0],y=p[1],z=p[2];let dx=x-player.x,dz=z-player.z;if(dx*dx+dz*dz>450)continue;for(let fi=0;fi<faces.length;fi++){let f=faces[fi];if(!faceVisible(f.n,x,y,z))continue;let pts=f.v.map(v=>project([v[0]+x,v[1]+y,v[2]+z])).filter(Boolean);if(pts.length<3)continue;let avg=pts.reduce((a,v)=>a+v[2],0)/pts.length;blocks.push({pts,avg,t,fi})}}
blocks.sort((a,b)=>b.avg-a.avg);for(let b of blocks){let base=types[b.t].c;if(b.fi===5)base=types[b.t].top||base;let shade=[.78,.9,.68,.96,.55,1][b.fi];ctx.fillStyle=shadeHex(base,shade);ctx.beginPath();ctx.moveTo(b.pts[0][0],b.pts[0][1]);for(let i=1;i<b.pts.length;i++)ctx.lineTo(b.pts[i][0],b.pts[i][1]);ctx.closePath();ctx.fill();ctx.strokeStyle='rgba(20,30,20,.12)';ctx.lineWidth=1;ctx.stroke()}drawSelection();requestAnimationFrame(loop)}
function shadeHex(hex,m){let n=parseInt(hex.slice(1),16),r=n>>16,g=n>>8&255,b=n&255;return `rgb(${r*m|0},${g*m|0},${b*m|0})`}
function ray(){let ox=player.x,oy=player.y+1.0,oz=player.z,dx=-Math.sin(yaw)*Math.cos(pitch),dy=Math.sin(pitch),dz=-Math.cos(yaw)*Math.cos(pitch);let best=null,bestD=7;for(let d=.1;d<7;d+=.07){let x=Math.floor(ox+dx*d),y=Math.floor(oy+dy*d),z=Math.floor(oz+dz*d),t=get(x,y,z);if(t&&d<bestD){best={x,y,z,t,px:ox+dx*d,py:oy+dy*d,pz:oz+dz*d};break}}return best}
function drawSelection(){let r=ray();if(!r)return;let pts=[];for(let f of faces){let ps=f.v.map(v=>project([v[0]+r.x,v[1]+r.y,v[2]+r.z])).filter(Boolean);if(ps.length===4){ctx.beginPath();ctx.moveTo(ps[0][0],ps[0][1]);for(let i=1;i<4;i++)ctx.lineTo(ps[i][0],ps[i][1]);ctx.closePath();ctx.strokeStyle='rgba(255,255,255,.9)';ctx.lineWidth=2;ctx.stroke()}}}
let mineStart=0,mineBlock=null;canvas.addEventListener('mousedown',e=>{if(paused)return;if(e.button===0){let r=ray();if(r){mineStart=performance.now();mineBlock=r}}else if(e.button===2){let r=ray();if(r){let dx=Math.floor(r.px)-r.x,dy=Math.floor(r.py)-r.y,dz=Math.floor(r.pz)-r.z;let bx=r.x-dx,by=r.y-dy,bz=r.z-dz;if(Math.abs(r.px-r.x-.5)>Math.abs(r.py-r.y-.5)&&Math.abs(r.px-r.x-.5)>Math.abs(r.pz-r.z-.5))bx=r.x+(r.px<r.x+.5?-1:1);else if(Math.abs(r.py-r.y-.5)>Math.abs(r.pz-r.z-.5))by=r.y+(r.py<r.y+.5?-1:1);else bz=r.z+(r.pz<r.z+.5?-1:1);if(!collides(bx+.5,by,bz+.5)&&Math.abs(bx)<size&&Math.abs(bz)<size)add(bx,by,bz,inventory[selected])}}});addEventListener('contextmenu',e=>e.preventEventDefault());
addEventListener('mouseup',()=>{mineStart=0;mineBlock=null;document.getElementById('break').classList.remove('show')});
function loop(now){update(Math.min((now-last)/1000,.05));last=now;if(mineBlock){let r=mineBlock,n=now-mineStart;if(n>550){world.delete(key(r.x,r.y,r.z));mineStart=now}else{let bar=document.getElementById('break');bar.classList.add('show');document.getElementById('breakfill').style.width=(n/550*100)+'%'}}draw()}
loop(performance.now());
