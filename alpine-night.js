// Canvas-painted scenery is generated once per aspect ratio. All motion stays in WebGL.
import * as THREE from 'three';

export function paintValley(aspect) {
    const canvas=document.createElement('canvas');
    const h=1024, w=Math.round(h*Math.min(3,Math.max(.4,aspect)));
    canvas.width=w;canvas.height=h;
    const c=canvas.getContext('2d');
    let state=821;
    const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
    const shape=(points,color)=>{
        c.fillStyle=color;c.beginPath();c.moveTo(...points[0]);
        for(const p of points.slice(1))c.lineTo(...p);
        c.closePath();c.fill();
    };
    function glow(x,y,r,color){
        const g=c.createRadialGradient(x,y,0,x,y,r);
        g.addColorStop(0,color);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
    }
    const sky=c.createLinearGradient(0,0,0,h);
    for(const [p,col] of [[0,'#071123'],[.30,'#112943'],[.54,'#486079'],[.68,'#243d53'],[1,'#25394e']])sky.addColorStop(p,col);
    c.fillStyle=sky;c.fillRect(0,0,w,h);
    for(let i=0;i<w*.85;i++){
        const x=rand()*w,y=rand()*h*.53,r=.24+rand()**4*1.35;
        c.fillStyle='rgba(218,232,246,'+(.18+rand()*.58)+')';c.beginPath();c.arc(x,y,r,0,7);c.fill();
    }
    const mx=w*(aspect<.8?.79:.765),my=h*.145,mr=Math.min(w*.037,30);
    glow(mx,my,mr*3.4,'rgba(168,211,248,.27)');
    c.save();c.beginPath();c.arc(mx,my,mr,0,7);c.clip();
    c.fillStyle='#d4e9fa';c.fillRect(mx-mr,my-mr,2*mr,2*mr);
    for(let i=0;i<360;i++){
        const x=rand()*2-1,y=rand()*2-1;
        c.fillStyle='rgba(78,111,144,'+(.025+.085*rand())+')';c.beginPath();
        c.ellipse(mx+mr*x,my+mr*y,mr*(.014+rand()*.15),mr*(.02+rand()*.1),rand()*3,0,7);c.fill();
    }
    c.restore();
    for(let layer=0;layer<2;layer++){
        let ridge=[];
        for(let i=0;i<=180;i++){
            const t=i/180;
            const peak=Math.abs(Math.sin(t*12+layer*2))*.067+Math.abs(Math.sin(t*34+layer))*.026;
            ridge.push([t*w,h*(.51+layer*.057-peak-.018*Math.sin(8*t)+.035*Math.sin(t*Math.PI))+rand()*6]);
        }
        shape([...ridge,[w,h*.7],[0,h*.7]],layer?'#24374c':'#42546c');
        for(let i=0;i<180;i++){
            const [x,y]=ridge[i],[nx,ny]=ridge[i+1],depth=(layer?16:24)+rand()*20;
            shape([[x,y],[nx,ny],[nx-depth*.45,ny+depth],[x-depth*.3,y+depth*.52]],
                ny>y?(layer?'#697b89':'#9aa9b8'):(layer?'#43576c':'#647992'));
        }
    }
    const shore=h*.596;
    const lake=c.createLinearGradient(0,shore,0,h*.86);
    lake.addColorStop(0,'#293e52');lake.addColorStop(1,'#112d42');
    c.fillStyle=lake;c.fillRect(0,shore,w,h*.30);
    for(let i=0;i<w;i++){
        c.fillStyle='rgba(152,185,200,'+(rand()*.14)+')';
        c.fillRect(rand()*w,shore+rand()*h*.2,1+rand()*10,.6);
    }
    function pine(x,y,size){
        c.fillStyle='#172d37';c.fillRect(x-size*.017,y-size*.9,size*.034,size*.9);
        for(let j=0;j<9;j++){
            const t=(j+1)/9,base=y-size+size*t,r=size*(.02+t*.195);
            shape([[x,base-size*.24],[x+r*.56,base-size*.068],[x+r,base],[x+r*.28,base-size*.022],[x,base+size*.015],[x-r,base]],'#213a45');
            shape([[x,base-size*.23],[x+r*.58,base-size*.063],[x+r*.82,base-size*.023],[x+r*.17,base-size*.062],[x-r*.74,base-size*.018]],j%2?'#8296a5':'#627d91');
        }
    }
    for(let i=0;i<w*.42;i++)pine(rand()*w,shore+rand()*5,6+rand()*33);
    function cabin(x,y,scale,close){
        c.save();c.translate(x,y);c.scale(scale,scale);
        shape([[-34,-37],[0,-66],[38,-37],[38,0],[-34,0]],'#42332e');
        for(let row=0;row<6;row++){c.fillStyle=row%2?'#594139':'#4d3832';c.fillRect(-33,-36+row*6,70,4);}
        shape([[-41,-35],[-2,-74],[44,-35],[37,-34],[-2,-64],[-33,-33]],'#273542');
        shape([[-43,-38],[-2,-77],[46,-38],[39,-35],[-3,-66],[-34,-35]],'#cbd5df');
        c.fillStyle='#414047';c.fillRect(16,-66,6,16);
        for(const wx of [-24,7]){
            glow(wx+7,-19,close?26:14,'rgba(255,176,78,.32)');
            c.fillStyle='#f8bd6c';c.fillRect(wx,-29,15,21);
            c.fillStyle='#fff1ba';c.fillRect(wx+1,-27,5,8);
            c.fillStyle='#704c37';c.fillRect(wx+7,-29,1.5,21);c.fillRect(wx,-19,15,1.5);
        }
        if(close){
            for(let i=-32;i<=32;i+=5){let y=-67+Math.abs(i)*.86;glow(i,y,3,'#ffd895');}
        }
        c.restore();
    }
    for(let i=0;i<27;i++){
        const x=w*(.62+rand()*.37),s=.10+rand()*.20,y=shore-3-rand()*17;
        cabin(x,y,s,false);
        for(let j=0;j<11;j++){c.fillStyle='rgba(253,188,109,'+(.23*(1-j/12))+')';c.fillRect(x+(rand()-.5)*7,shore+4+j*2,1+rand()*6,1);}
    }
    // Snowbanks and nearer trees frame the lake, leaving open space behind the model.
    for(const side of [-1,1]){
        const edge=side<0?0:w;
        shape([[edge,h*.64],[edge-side*w*.15,h*.68],[edge-side*w*.40,h*.77],[edge-side*w*.5,h*.88],[edge,h]],'#8293a5');
        for(let i=0;i<24;i++){
            const f=rand()**1.7,x=edge-side*w*.26*f;
            pine(x,h*(.72+.062*(1-f)),h*(.06+.20*(1-f))* (.55+rand()*.7));
        }
    }
    cabin(w*(aspect<.8?.006:.065),h*.785,Math.min(w*.0024,2.95),true);
    const texture=new THREE.CanvasTexture(canvas);
    texture.colorSpace=THREE.SRGBColorSpace;
    return texture;
}
