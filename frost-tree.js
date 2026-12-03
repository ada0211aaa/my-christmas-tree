import * as THREE from 'three';
import { updateFairyLights } from './tree-lights.js';

// A curved bough carries a high-resolution needle texture. Draw individual
// needles along each twig so the alpha silhouette stays fine at close range.
export function createBough(frosted = true) {
    const needles = frosted ? ['#24424e','#375963','#426873'] : ['#143f2a','#27583b','#386947'];
    const tips = frosted ? ['#a7bed0','#d0deea','#f2f5f8'] : ['#356f47','#52865b','#759265'];
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');
    let seed = 731;
    function random() {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
    }
    function stroke(x,y,u,v,color,width) {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(x,y);
        ctx.lineTo(u,v);
        ctx.stroke();
    }
    ctx.lineCap = 'round';
    stroke(256,1010,256,45,'#676b65',7);
    for (let row=0; row<34; row++) {
        const t = row/34;
        const by = 990-900*t;
        for (const side of [-1,1]) {
            const span = (190-131*t)*(0.78+random()*0.22);
            const rise = 80+48*random();
            const ox = 256 + Math.sin(t*7)*5;
            stroke(ox,by,ox+side*span,by-rise,'#43585c',3);
            for (let n=0; n<48; n++) {
                const f = n/48;
                const x = ox+side*span*f, y = by-rise*f;
                const len = (15+random()*18)*(1-0.36*f);
                const dx = side*len*(n%2 ? 0.75 : -0.24);
                stroke(x,y,x+dx,y-len,needles[n%3],2.6);
                if (random()>0.17) {
                    stroke(x-1,y-1,x+dx-1,y-len-2,
                        tips[n%3],1.8+random()*2.8);
                }
            }
            if (!frosted) continue;
            // Irregular snow pillows sit on the twig, with blue in the hollows.
            for (let n=0;n<36;n++) {
                const f=random(), x=ox+side*span*f, y=by-rise*f;
                const r=(3+random()*6)*(1-0.5*f);
                ctx.fillStyle=['#93acbe','#bfd2df','#e5edf1'][n%3];
                ctx.beginPath();
                ctx.ellipse(x,y-n%3,r*1.7,r,side*-0.43,0,2*Math.PI);
                ctx.fill();
            }
        }
    }
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const geometry = new THREE.PlaneGeometry(1,1,8,24);
    const pos = geometry.attributes.position;
    for(let i=0;i<pos.count;i++){
        const t=pos.getY(i)+0.5, x=pos.getX(i);
        pos.setXYZ(i,x*0.70,0.14*Math.sin(t*Math.PI)-0.18*t-0.16*x*x,t);
    }
    geometry.computeVertexNormals();
    return {geometry,material:new THREE.MeshBasicMaterial({
        map, color:frosted ? 0xb2c5d8 : 0xffffff, alphaTest:0.34,side:THREE.DoubleSide
    })};
}

function snowflake() {
    const sticks = [];
    const segment = (x,y,dx,dy) => sticks.push([x,y,dx,dy]);
    for (let i = 0; i < 6; i++) {
        const angle = i * Math.PI / 3;
        const x = Math.sin(angle), y = Math.cos(angle);
        segment(0,0,x,y);
        for (const d of [0.36,0.64,0.82]) {
            for (const sign of [-1,1]) {
                const length = (1-d)*0.55;
                segment(x*d,y*d,length*(x+sign*y),length*(y-sign*x));
            }
        }
    }
    const mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.018,0.025,1,5),
        new THREE.MeshBasicMaterial({color:0xdbf6ff}),sticks.length);
    const pose = new THREE.Object3D();
    sticks.forEach(([x,y,dx,dy],i) => {
        pose.position.set(x+dx/2,y+dy/2,0);
        pose.rotation.z = -Math.atan2(dx,dy);
        pose.scale.set(1,Math.hypot(dx,dy),1);
        pose.updateMatrix();
        mesh.setMatrixAt(i,pose.matrix);
    });
    return mesh;
}

export function createFrostTree(height, radius) {
    const lightStrands = [];
    const root = new THREE.Group(), tiers = [];
    const {geometry:spray, material:needles} = createBough();
    const silver = new THREE.MeshStandardMaterial({color:0xc2d9f5, metalness:0.82, roughness:0.15});
    const crystal = new THREE.MeshPhysicalMaterial({color:0xb0e7ff, metalness:0.36, roughness:0.12, clearcoat:1});
    const glass = new THREE.MeshPhysicalMaterial({color:0xd9ebff, metalness:0.32, roughness:0.07,
        clearcoat:1, envMapIntensity:1.55, transparent:true, opacity:0.46, depthWrite:false});
    const ball = new THREE.SphereGeometry(1,40,28);
    const cap = new THREE.CylinderGeometry(0.16,0.19,0.20,16);
    const hook = new THREE.TorusGeometry(0.106,0.019,6,16);
    const filament = new THREE.CylinderGeometry(0.009,0.009,1,6);
    const drop = new THREE.LatheGeometry([
        new THREE.Vector2(0,-1),new THREE.Vector2(0.13,-0.38),new THREE.Vector2(0.24,0.48),
        new THREE.Vector2(0.15,0.85),new THREE.Vector2(0,1)
    ],8);
    const lampGeometry = new THREE.SphereGeometry(0.09, 8, 6);
    const lampMaterial = new THREE.MeshBasicMaterial({color:new THREE.Color(0.94,1.85,2.8)});
    const accent = snowflake();
    const pose = new THREE.Object3D();
    for (let i=0; i<10; i++) {
        const t = i/10, r = radius*(1-t)*1.19;
        const tier = new THREE.Group();
        tier.position.y = height*(t-0.44);
        const count = 19-i;
        const bulbs = new THREE.InstancedMesh(lampGeometry,lampMaterial,count);
        lightStrands.push(bulbs);
        const branches = new THREE.InstancedMesh(spray,needles,count*3);
        for (let j=0; j<count; j++) {
            const angle = j/count*2*Math.PI+i*2.4;
            const length = r*(0.91+0.09*Math.sin(j*4+i));
            pose.position.set(0,0,0);
            pose.rotation.set(0,angle,0);
            pose.rotateX(0.07*Math.sin(j*3+i));
            pose.scale.set(length,length,length);
            pose.updateMatrix();
            branches.setMatrixAt(j,pose.matrix);
            pose.rotation.y += Math.PI/count;
            pose.rotation.x = 0.11;
            pose.position.y = 0.65;
            pose.scale.multiplyScalar(0.89);
            pose.updateMatrix();
            branches.setMatrixAt(count+j,pose.matrix);
            // Inner sprays lean up through each tier and keep depth beneath the snow.
            pose.rotation.set(0,angle+0.07,0);
            pose.rotateX(-0.65);
            pose.position.y=0.35;
            pose.scale.set(length*0.91,length*0.82,length*0.83);
            pose.updateMatrix();
            branches.setMatrixAt(count*2+j,pose.matrix);
            branches.setColorAt(j,new THREE.Color(0xe5edf8));
            branches.setColorAt(count+j,new THREE.Color(0x9bb8c5));
            branches.setColorAt(count*2+j,new THREE.Color(0x537c88));
            pose.position.set(Math.sin(angle)*length*.96,-.13*length,Math.cos(angle)*length*.96);
            pose.scale.setScalar(1);
            pose.updateMatrix();
            bulbs.setMatrixAt(j,pose.matrix);
            if ((j+i)%3 === 0) {
                const bead = (j/2+i)%3 !== 1;
                const size = (bead ? 0.22+0.53*(1-t) : 0.36+0.68*(1-t))*(0.9+0.12*Math.cos(i*j));
                const hanging = new THREE.Group();
                hanging.position.set(Math.sin(angle)*length*0.92,-0.12*length,Math.cos(angle)*length*0.92);
                const wire = new THREE.Mesh(filament,silver);
                wire.scale.y=0.28;
                wire.position.y=-0.14;
                hanging.add(wire);
                const body = new THREE.Mesh(bead ? ball : drop,bead ? glass : crystal);
                body.scale.setScalar(size);
                body.position.y=-size-0.36;
                hanging.add(body);
                if (bead) {
                    const crown=new THREE.Mesh(cap,silver), loop=new THREE.Mesh(hook,silver);
                    crown.position.y=-0.38;
                    loop.position.y=-0.24;
                    hanging.add(crown,loop);
                    const inside=accent.clone();
                    inside.scale.setScalar(size*0.63);
                    inside.rotation.y=angle;
                    inside.position.y=body.position.y;
                    hanging.add(inside);
                }
                tier.add(hanging);
            }
        }
        tier.add(branches,bulbs);
        tiers.push(tier);
        root.add(tier);
    }
    const topper = snowflake();
    topper.position.y = height/2+1.2;
    root.add(topper);
    return { root, update(elapsed, growing, rotation, seconds) {
        updateFairyLights(lightStrands, seconds);
        topper.material.color.setHex(0xdbf6ff).multiplyScalar(1.1 + 0.55 * Math.sin(seconds * 1.4));
        for (let i=0; i<tiers.length; i++) {
            const k = growing ? THREE.MathUtils.smoothstep(elapsed,0.5+i*0.22,1.12+i*0.22) : 1;
            tiers[i].visible = k>0;
            tiers[i].scale.setScalar(k);
            tiers[i].position.y = -height/2 + height*(i/10+0.06)*k;
        }
        topper.rotation.y = -rotation;
        topper.scale.setScalar(2.05*(growing ? THREE.MathUtils.smoothstep(elapsed,3.2,3.7) : 1));
    }};
}
