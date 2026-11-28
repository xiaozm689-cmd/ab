import Phaser from 'phaser';

const PAPER=0xf4f0e7, INK=0x6d6d63, RIM=0xbd7052;
const clamp=Phaser.Math.Clamp;

export class GameScene extends Phaser.Scene {
  constructor(){
    super('GameScene');
    this.score=0; this.dragging=false; this.trail=[]; this.particles=[];
    this.flying=false; this.scored=false; this.gravity=980;
    this.maxPull=205; this.launchGain=6.15;
  }

  create(){
    this.g=this.add.graphics();
    this.scoreNode=document.getElementById('score');
    this.hint=document.getElementById('hint');
    this.toast=document.getElementById('toast');
    this.layout(); this.resetBall();
    this.scale.on('resize',()=>{this.layout(); if(!this.flying)this.resetBall();});
    this.input.on('pointerdown',p=>{
      if(this.flying || Phaser.Math.Distance.Between(p.x,p.y,this.ball.x,this.ball.y)>this.ball.r*2.4)return;
      this.dragging=true; this.pointer={x:p.x,y:p.y}; this.hint.style.opacity='0';
    });
    this.input.on('pointermove',p=>{if(this.dragging)this.pointer={x:p.x,y:p.y};});
    this.input.on('pointerup',()=>this.release());
    this.input.on('pointerupoutside',()=>this.release());
  }

  layout(){
    this.w=this.scale.width; this.h=this.scale.height;
    this.hoop={x:this.w/2,y:Math.max(178,this.h*.235),w:Math.min(90,this.w*.24)};
    this.r=clamp(this.w*.06,19,24);
  }

  resetBall(){
    this.ball={x:this.w/2,y:this.h*.79,vx:0,vy:0,r:this.r,rot:0};
    this.dragging=false; this.flying=false; this.scored=false;
    this.pointer=null; this.trail=[]; this.hint.style.opacity='1';
  }

  getPull(){
    if(!this.pointer)return {dx:0,dy:0,len:0,power:0};
    const dx=this.ball.x-this.pointer.x,dy=this.ball.y-this.pointer.y;
    const len=Math.hypot(dx,dy);
    return {dx,dy,len,power:Math.min(len,this.maxPull)};
  }

  release(){
    if(!this.dragging || !this.pointer || this.flying)return;
    const p=this.getPull();
    if(p.len<10){this.dragging=false;this.pointer=null;return;}
    const strength=p.power/this.maxPull;
    // Gentle ramp-up at low pull, predictable power near full pull.
    const response=.22+.78*Math.pow(strength,.88);
    const speed=this.maxPull*this.launchGain*response;
    this.ball.vx=p.dx/Math.max(p.len,1)*speed;
    this.ball.vy=p.dy/Math.max(p.len,1)*speed;
    this.dragging=false; this.flying=true; this.pointer=null;
    this.trail=[]; this.hint.style.opacity='0';
  }

  update(_,ms){
    // Fixed small substeps keep collisions stable across different phone frame rates.
    let remaining=Math.min(ms/1000,.05);
    while(remaining>0){
      const dt=Math.min(remaining,1/120);
      if(this.flying)this.moveBall(dt);
      this.moveParticles(dt);
      remaining-=dt;
    }
    this.draw();
  }

  moveBall(dt){
    const b=this.ball,h=this.hoop,oldX=b.x,oldY=b.y;
    b.vy+=this.gravity*dt;
    b.x+=b.vx*dt; b.y+=b.vy*dt;
    b.rot+=b.vx*dt*.009;

    this.trail.push({x:b.x,y:b.y});
    if(this.trail.length>9)this.trail.shift();

    // Side walls have a soft, energy-losing rebound.
    if(b.x<b.r+3){b.x=b.r+3;b.vx=Math.abs(b.vx)*.72;this.impact(b.x,b.y,7);}
    else if(b.x>this.w-b.r-3){b.x=this.w-b.r-3;b.vx=-Math.abs(b.vx)*.72;this.impact(b.x,b.y,7);}

    // Backboard: collide with its lower edge when the ball is travelling upward.
    const board={l:h.x-h.w*.72,r:h.x+h.w*.72,y:h.y-40};
    if(b.vy<0 && oldY-b.r>=board.y && b.y-b.r<=board.y && b.x+b.r>board.l && b.x-b.r<board.r){
      b.y=board.y+b.r; b.vy=Math.abs(b.vy)*.72; b.vx*=.92;
      this.impact(clamp(b.x,board.l,board.r),board.y,11);
    }

    // Rim contact points with a small amount of bounce and damping.
    const left=h.x-h.w*.52,right=h.x+h.w*.52;
    for(const rx of [left,right]){
      const dx=b.x-rx,dy=b.y-h.y,dist=Math.hypot(dx,dy);
      if(dist<b.r+3 && dist>0){
        const nx=dx/dist,ny=dy/dist,dot=b.vx*nx+b.vy*ny;
        if(dot<0){
          b.x=rx+nx*(b.r+3);b.y=h.y+ny*(b.r+3);
          b.vx-=1.62*dot*nx;b.vy-=1.62*dot*ny;
          b.vx*=.97;b.vy*=.97;this.impact(rx,h.y,8);
        }
      }
    }

    // Score only when the centre passes down through the open cylinder.
    if(!this.scored && oldY<h.y && b.y>=h.y && b.vy>0 &&
      b.x>left+b.r*.52 && b.x<right-b.r*.52){
      this.scored=true;this.score++;
      this.scoreNode.textContent=String(this.score);
      this.pop('漂亮');this.impact(b.x,h.y+5,18);
    }

    if(b.y>this.h+b.r*2 || (this.scored&&b.y>h.y+105) ||
      (Math.abs(b.vx)+Math.abs(b.vy)<38&&b.y>this.h*.6))this.finish();
  }

  finish(){
    if(!this.flying)return;
    this.flying=false;
    this.time.delayedCall(this.scored?420:520,()=>this.resetBall());
  }

  pop(message){
    this.toast.textContent=message;this.toast.classList.add('show');
    this.time.delayedCall(780,()=>this.toast.classList.remove('show'));
  }

  impact(x,y,count=10){
    for(let i=0;i<count;i++){
      const angle=Phaser.Math.FloatBetween(-Math.PI,Math.PI);
      const speed=Phaser.Math.FloatBetween(35,125);
      this.particles.push({
        x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed-22,
        life:Phaser.Math.FloatBetween(.2,.36),size:Phaser.Math.FloatBetween(1.2,2.5),
        color:i%3===0?RIM:0x9d978a
      });
    }
  }

  moveParticles(dt){
    for(const p of this.particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.pow(.12,dt);p.vy+=180*dt;p.life-=dt;}
    this.particles=this.particles.filter(p=>p.life>0);
  }

  draw(){
    const g=this.g,h=this.hoop,b=this.ball;
    g.clear();g.fillStyle(PAPER,1);g.fillRect(0,0,this.w,this.h);
    for(let i=0;i<72;i++){g.fillStyle(0x706653,.026);g.fillRect(i*83.17%this.w,i*137.31%this.h,1,1);}
    g.fillStyle(0xaea28c,.07);g.fillRect(0,this.h*.84,this.w,this.h*.16);

    // Backboard and hoop remain stationary.
    g.fillStyle(0xffffff,.16);g.fillRect(h.x-h.w*.72,h.y-92,h.w*1.44,53);
    g.lineStyle(1.3,0x69695e,.4);g.strokeRect(h.x-h.w*.72,h.y-92,h.w*1.44,53);
    g.lineStyle(1,0x827d6f,.2);g.strokeRect(h.x-h.w*.28,h.y-76,h.w*.56,30);
    g.lineStyle(2,0x69695e,.2);g.lineBetween(h.x,h.y-53,h.x,h.y-13);
    g.lineStyle(3,RIM,.45);g.beginPath();g.arc(h.x,h.y,h.w*.52,Math.PI,Math.PI*2);g.strokePath();
    g.lineStyle(4,RIM,1);g.beginPath();g.arc(h.x,h.y,h.w*.52,0,Math.PI);g.strokePath();
    for(let i=-2;i<=2;i++){
      g.lineStyle(1,0x8f816d,.25);
      g.lineBetween(h.x+i*h.w*.17,h.y+2,h.x+i*h.w*.12,h.y+24);
      g.lineBetween(h.x+i*h.w*.12,h.y+24,h.x+i*h.w*.07,h.y+34);
    }
    g.lineStyle(1,0x8f816d,.22);g.lineBetween(h.x-h.w*.32,h.y+34,h.x+h.w*.32,h.y+34);

    for(let i=1;i<this.trail.length;i++){
      const a=i/this.trail.length;
      g.lineStyle(1+a*1.6,0x9d917d,a*.15);
      g.lineBetween(this.trail[i-1].x,this.trail[i-1].y,this.trail[i].x,this.trail[i].y);
    }

    if(this.dragging&&this.pointer)this.drawAim();
    g.save();g.translateCanvas(b.x,b.y);g.rotateCanvas(b.rot);
    g.fillStyle(0x4a4030,.11);g.fillEllipse(3,b.r*.92,b.r*1.85,b.r*.4);
    g.fillStyle(0xdf8747,1);g.fillCircle(0,0,b.r);
    g.lineStyle(1.6,0x5d3425,.7);
    g.beginPath();g.moveTo(-b.r*.95,-b.r*.1);g.lineTo(-b.r*.5,-b.r*.32);g.lineTo(0,0);g.lineTo(b.r*.5,b.r*.32);g.lineTo(b.r*.95,b.r*.1);g.strokePath();
    g.beginPath();g.moveTo(-b.r*.22,-b.r*.98);g.lineTo(-b.r*.35,-b.r*.35);g.lineTo(0,0);g.lineTo(b.r*.35,b.r*.35);g.lineTo(b.r*.22,b.r*.98);g.strokePath();
    g.lineStyle(1,0x80442b,.32);g.strokeCircle(0,0,b.r);g.restore();

    for(const p of this.particles){g.fillStyle(p.color,clamp(p.life/.36,0,1)*.7);g.fillRect(p.x,p.y,p.size,p.size);}
  }

  drawAim(){
    const g=this.g,p=this.getPull();
    if(p.len<1)return;
    const strength=p.power/this.maxPull;
    const response=.18+.82*Math.pow(strength,.92);
    const speed=this.maxPull*this.launchGain*response;
    let x=this.ball.x,y=this.ball.y;
    let vx=p.dx/Math.max(p.len,1)*speed,vy=p.dy/Math.max(p.len,1)*speed;
    const dt=.045;
    g.lineStyle(1.5,INK,.48);
    for(let i=0;i<25;i++){
      const nx=x+vx*dt,ny=y+vy*dt+.5*this.gravity*dt*dt;
      if(i%2===0)g.lineBetween(x,y,nx,ny);
      x=nx;y=ny;vy+=this.gravity*dt;
    }
    g.fillStyle(INK,.3);g.fillCircle(this.pointer.x,this.pointer.y,2.5);
    // Subtle pull-strength indicator.
    g.lineStyle(2,RIM,.32);g.beginPath();g.arc(this.ball.x,this.ball.y,this.ball.r+7,-Math.PI/2,-Math.PI/2+Math.PI*2*strength,false);g.strokePath();
  }
}
