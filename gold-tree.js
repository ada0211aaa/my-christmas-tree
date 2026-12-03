import * as THREE from 'three';
import { updateFairyLights } from './tree-lights.js';
import { createBough } from './frost-tree.js';

// Fold the ribbon across its width. Narrow outer strips form the stitched edges.
function wovenRibbon(height, radius) {
    const vertices = [], indices = [], colors = [];
    const bands = [-1,-0.87,0,0.87,1];
    for (let i=0; i<=320; i++) {
        const t=i/320, a=t*Math.PI*8+0.8;
        const r=radius*(1-t)*1.05+0.15;
        const y=height*(t-0.5)+0.25*Math.sin(a*3);
        for (let j=0; j<bands.length; j++) {
            const b=bands[j], fold=Math.sin(a*2.2)*0.35;
            const reach=r+(1-b*b)*0.10+b*fold*0.24;
            vertices.push(reach*Math.cos(a),y+b*(0.17+0.12*(1-t)),reach*Math.sin(a));
            const color=new THREE.Color([0xf7ce81,0xc49550,0x986329,0xc49550,0xffdf99][j]);
            colors.push(color.r,color.g,color.b);
            if (i && j) {
                const n=i*5+j;
                indices.push(n-6,n-1,n,n-6,n,n-5);
            }
        }
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return new THREE.Mesh(geo,new THREE.MeshStandardMaterial({
        vertexColors:true,side:THREE.DoubleSide,roughness:0.38,metalness:0.62
    }));
}

export function createGoldTree(height,radius) {
    const lightStrands = [];
    const root=new THREE.Group(), tiers=[];
    const {geometry,material}=createBough(false);
    const enamel=new THREE.MeshPhysicalMaterial({metalness:0.46,roughness:0.19,clearcoat:1});
    const brass=new THREE.MeshStandardMaterial({color:0xc7a459,metalness:0.8,roughness:0.29});
    const bulb=new THREE.MeshBasicMaterial({color:new THREE.Color(2.9,1.45,0.52)});
    const sphere=new THREE.SphereGeometry(1,32,24);
    const cap=new THREE.CylinderGeometry(0.14,0.18,0.18,14);
    const hoop=new THREE.TorusGeometry(0.085,0.014,5,16);
    const pose=new THREE.Object3D();
    for (let i=0;i<14;i++) {
        const t=i/14, tier=new THREE.Group();
        const count=22-i, r=radius*(1-t)*1.18;
        const sprays=new THREE.InstancedMesh(geometry,material,count*3);
        const bulbs=new THREE.InstancedMesh(sphere,bulb,count);
        lightStrands.push(bulbs);
        const balls=Math.ceil(count/4);
        const baubles=new THREE.InstancedMesh(sphere,enamel,balls);
        const caps=new THREE.InstancedMesh(cap,brass,balls);
        const hooks=new THREE.InstancedMesh(hoop,brass,balls);
        for(let j=0;j<count;j++) {
            const a=j/count*Math.PI*2+i*2.4;
            const len=r*(0.94+0.08*Math.sin(j*3.4+i));
            for(let k=0;k<3;k++) {
                pose.position.set(0,k*0.27,0);
                pose.rotation.set(0,a+k*Math.PI/count,0);
                pose.rotateX(0.08*Math.sin(a+i)-0.20*k);
                pose.scale.setScalar(len*(1-0.1*k));
                pose.updateMatrix();
                sprays.setMatrixAt(j+k*count,pose.matrix);
                sprays.setColorAt(j+k*count,new THREE.Color([0xdbe5cb,0xabc8b1,0x8ba79a][k]));
            }
            pose.position.set(Math.sin(a)*len*0.85,-0.10*len,Math.cos(a)*len*0.85);
            pose.rotation.set(0,a,0);
            pose.scale.setScalar(0.045+0.025*(1+Math.sin(j+i)));
            pose.updateMatrix();
            bulbs.setMatrixAt(j,pose.matrix);
            if(j%4) continue;
            const n=j/4, size=(0.22+0.48*(1-t))*(0.9+0.13*Math.sin(i+j));
            pose.position.y-=size+0.13;
            pose.scale.setScalar(size);
            pose.updateMatrix();
            baubles.setMatrixAt(n,pose.matrix);
            baubles.setColorAt(n,new THREE.Color([0x8e1324,0xf1bc68,0xb52b30,0xc7904c][(i+n)%4]));
            pose.position.y+=size;
            pose.scale.setScalar(size*1.5);
            pose.updateMatrix();
            caps.setMatrixAt(n,pose.matrix);
            pose.position.y+=size*0.23;
            pose.updateMatrix();
            hooks.setMatrixAt(n,pose.matrix);
        }
        tier.add(sprays,bulbs,baubles,caps,hooks);
        tiers.push(tier);
        root.add(tier);
    }
    const ribbon=wovenRibbon(height,radius);
    root.add(ribbon);
    return { root, update(elapsed,growing,rotation,seconds) {
        updateFairyLights(lightStrands, seconds);
        for(let i=0;i<tiers.length;i++) {
            const t=i/tiers.length;
            const k=growing ? THREE.MathUtils.smoothstep(elapsed,0.5+t*2.2,1.12+t*2.2) : 1;
            tiers[i].visible=k>0;
            tiers[i].position.y=-height/2+height*(t+0.045)*k;
            tiers[i].scale.setScalar(k);
        }
        const rise=growing ? THREE.MathUtils.smoothstep(elapsed,0.5,3.2) : 1;
        ribbon.geometry.setDrawRange(0,Math.floor(ribbon.geometry.index.count*rise/3)*3);
    }};
}
