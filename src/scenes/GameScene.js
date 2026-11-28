import Phaser from 'phaser';

const PAPER=0xf4f0e7, INK=0x6d6d63, RIM=0xbd7052;

export class GameScene extends Phaser.Scene {
  constructor(){super('GameScene');this.score=0;this.dragging=false;this.trail=[];this.particles=[];this.flying=false;this.scored=false;this.gravity=1050;}
  create(){
    this.g=this.add.graphics();
    this.scoreNode=document.getElementById('score');this.hint=document.getElementById('hint');this.toast=document.getElementById('toast');
    this.layout();this.resetBall();
    this.scale.on('resize',()=>{this.layout();if(!this.flying)this.resetBall();});
    this.input.on('pointerdown',p=>{if(this.flying)return;if(Phaser.Math.Distance.Between(p.x,p.y,this.ball.x,this.ball.y)>this.ball.r*2.25)return;this.dragging=true;this.pointer={x:p.x,y:p.y};this.hint.style.opacity='0';});
    this.input.on('pointermove',p=>{if(this.dragging)this.pointer={x:p.x,y:p.y};});
    this.input.on('pointerup',()=>this.release());this.input.on('pointerupoutside',()=>this.release());
  }
  layout(){this.w=this.scale.width;this.h=this.scale.height;this.hoop={x:this.w/2,y:Math.max(178,this.h*.235),w:Math.min(90,this.w*.24)};this.r=Math.max(19,Math.min(24,this.w*.06));}
  resetBall(){this.ball={x:this.w/2,y:this.h*.79,vx:0,vy:0,r:this.r,rot:0};this.dragging=false;this.flying=false;this.scored=false;this.pointer=null;this.trail=[];this.hint.style.opacity='1';}
  release(){
    if(!this.dragging||!this.pointer||this.flying)return;
    const dx=this.ball.x-this.pointer.x,dy=this.ball.y-this.pointer.y,len=Math.hypot(dx,dy);
    if(len<12){this.dragging=false;this.pointer=null;return;}
    const k=Math.min(len,205)/len;
    this.ball.vx=Phaser.Math.Clamp(dx*5*k,-1120,1120);
    this.ball.vy=Phaser.Math.Clamp(dy*5*k,-1450,1450);
    this.dragging=false;this.flying=true;this.pointer=null;this.trail=[];this.hint.style.opacity='0';
  }
  update(_,ms){const dt=Math.min(ms/1000,1/30);if(this.flying)this.moveBall(dt);this.moveParticles(dt);this.draw();}
  moveBall(dt){
    const b=this.ball,oldY=b.y,h=this.hoop;b.vy+=this.gravity*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.rot+=b.vx*dt*.012;
    this.trail.push({x:b.x,y:b.y});if(this.trail.length>10)this.trail.shift();
    if(b.x<b.r+4){b.x=b.r+4;b.vx=Math.abs(b.vx)*.68;this.burst(b.x,b.y,9);}
    if(b.x>this.w-b.r-4){b.x=this.w-b.r-4;b.vx=-Math.abs(b.vx)*.68;this.burst(b.x,b.y,9);}
    const board={l:h.x-h.w*.78,r:h.x+h.w*.78,t:h.y-94,b:h.y-40};
    if(b.vy<0&&oldY-b.r>=board.b&&b.y-b.r<=board.b&&b.x+b.r>board.l&&b.x-b.r<board.r){
      b.y=board.b+b.r;b.vy=Math.abs(b.vy)*.48;b.vx*=.82;this.burst(b.x,board.b,12);
    }
    const left=h.x-h.w*.52,right=h.x+h.w*.52;
    if(b.vy>0&&b.y+b.r>h.y-3&&b.y-b.r<h.y+10){
      for(const rx of [left,right]){const dx=b.x-rx,dy=b.y-h.y,d=Math.hypot(dx,dy);if(d<b.r+3&&d>0){const nx=dx/d,ny=dy/d,dot=b.vx*nx+b.vy*ny;if(dot<0){b.vx-=1.55*dot*nx;b.vy-=1.55*dot*ny;this.burst(rx,h.y,7);}}}
    }
    if(!this.scored&&oldY<h.y&&b.y>=h.y&&b.vy>0&&b.x>left+b.r*.42&&b.x<right-b.r*.42){
      this.scored=true;this.score++;this.scoreNode.textContent=this.score;this.pop('漂亮');this.burst(b.x,h.y+5,20);
    }
    if(b.y>this.h+b.r*2||(this.scored&&b.y>h.y+110)||(Math.abs(b.vx)+Math.abs(b.vy)<45&&b.y>this.h*.62))this.finish();
  }
  finish(){if(!this.flying)return;this.flying=false;this.time.delayedCall(this.scored?380:560,()=>this.resetBall());}
  pop(t){this.toast.textContent=t;this.toast.classList.add('show');this.time.delayedCall(850,()=>this.toast.classList.remove('show'));}
  burst(x,y,n=14){for(let i=0;i<n;i++)this.particles.push({x,y,vx:Phaser.Math.FloatBetween(-150,150),vy:Phaser.Math.FloatBetween(-190,70),life:.42,size:Phaser.Math.FloatBetween(1.5,3),color:i%2?RIM:0xa8a092});}
  moveParticles(dt){for(const p of this.particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=280*dt;p.life-=dt;}this.particles=this.particles.filter(p=>p.life>0);}
  draw(){
    const g=this.g,h=this.hoop,b=this.ball;g.clear();g.fillStyle(PAPER,1);g.fillRect(0,0,this.w,this.h);
    for(let i=0;i<90;i++){g.fillStyle(0x706653,.035);g.fillRect(i*83.17%this.w,i*137.31%this.h,1,1);}
    g.fillStyle(0xaea28c,.08);g.fillRect(0,this.h*.84,this.w,this.h*.16);
    g.fillStyle(0xffffff,.18);g.fillRect(h.x-h.w*.72,h.y-92,h.w*1.44,53);
    g.lineStyle(1.4,0x69695e,.42);g.strokeRect(h.x-h.w*.72,h.y-92,h.w*1.44,53);
    g.lineStyle(1,0x827d6f,.22);g.strokeRect(h.x-h.w*.28,h.y-76,h.w*.56,30);
    g.lineStyle(2,0x69695e,.22);g.lineBetween(h.x,h.y-53,h.x,h.y-13);
    g.lineStyle(3,RIM,.48);g.beginPath();g.arc(h.x,h.y,h.w*.52,Math.PI,Math.PI*2);g.strokePath();
    g.lineStyle(4,RIM,1);g.beginPath();g.arc(h.x,h.y,h.w*.52,0,Math.PI);g.strokePath();
    for(let i=-2;i<=2;i++){g.lineStyle(1,0x8f816d,.28);g.lineBetween(h.x+i*h.w*.17,h.y+2,h.x+i*h.w*.12,h.y+24);g.lineBetween(h.x+i*h.w*.12,h.y+24,h.x+i*h.w*.07,h.y+34);}
    g.lineStyle(1,0x8f816d,.24);g.lineBetween(h.x-h.w*.32,h.y+34,h.x+h.w*.32,h.y+34);
    for(let i=1;i<this.trail.length;i++){const a=i/this.trail.length;g.lineStyle(1+a*2,0x9d917d,a*.18);g.lineBetween(this.trail[i-1].x,this.trail[i-1].y,this.trail[i].x,this.trail[i].y);}
    if(this.dragging&&this.pointer)this.drawAim();
    g.save();g.translateCanvas(b.x,b.y);g.rotateCanvas(b.rot);
    g.fillStyle(0x4a4030,.12);g.fillEllipse(3,b.r*.92,b.r*1.9,b.r*.46);
    g.fillStyle(0xdf8747,1);g.fillCircle(0,0,b.r);
    g.lineStyle(1.7,0x5d3425,.72);g.beginPath();g.moveTo(-b.r*.95,-b.r*.1);g.lineTo(-b.r*.5,-b.r*.32);g.lineTo(0,0);g.lineTo(b.r*.5,b.r*.32);g.lineTo(b.r*.95,b.r*.1);g.strokePath();
    g.beginPath();g.moveTo(-b.r*.22,-b.r*.98);g.lineTo(-b.r*.35,-b.r*.35);g.lineTo(0,0);g.lineTo(b.r*.35,b.r*.35);g.lineTo(b.r*.22,b.r*.98);g.strokePath();
    g.lineStyle(1,0x80442b,.35);g.strokeCircle(0,0,b.r);g.restore();
    for(const p of this.particles){g.fillStyle(p.color,Math.max(0,p.life/.42));g.fillRect(p.x,p.y,p.size,p.size);}
  }
  drawAim(){
    const g=this.g,dx=this.ball.x-this.pointer.x,dy=this.ball.y-this.pointer.y,len=Math.hypot(dx,dy),k=Math.min(len,205)/Math.max(1,len);
    let x=this.ball.x,y=this.ball.y,vx=dx*5*k,vy=dy*5*k;
    g.lineStyle(1.6,INK,.58);
    for(let i=0;i<22;i++){const nx=x+vx*.045,ny=y+vy*.045+this.gravity*.5*.045*.045;if(i%2===0)g.lineBetween(x,y,nx,ny);x=nx;y=ny;vy+=this.gravity*.045;}
    g.fillStyle(INK,.35);g.fillCircle(this.pointer.x,this.pointer.y,3);
  }
}
