import * as THREE from 'three';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';



const fullscreenVertex = 'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,1.,1.);}';
function makeFlurries(scene) {
    const layers=[];
    // Depth, point diameter, density, fall speed, opacity and edge softness.
    for(const [z,size,count,speed,opacity,blur] of [
        [-28,0.10,290,0.8,0.36,0.29],[-4,0.13,165,1.55,0.55,0.22],
        [22,0.23,54,1.95,0.29,0.47],[1,0.085,38,-0.19,0.64,0.35]
    ]){
        const geometry=new THREE.BufferGeometry(), pos=[], seeds=[];
        for(let n=0;n<count;n++){
            pos.push((Math.random()-0.5)*115,(Math.random()-0.5)*64,z+(Math.random()-0.5)*10);
            seeds.push(Math.random(),Math.random(),Math.random());
        }
        geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
        geometry.setAttribute('seed',new THREE.Float32BufferAttribute(seeds,3));
        const uniforms={time:{value:0},pixels:{value:500},size:{value:size},speed:{value:speed},
            opacity:{value:opacity},blur:{value:blur},tint:{value:new THREE.Color(speed<0?0xf0c275:0xc3d4dd)}};
        const material=new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
            vertexShader:`attribute vec3 seed;uniform float time,pixels,size,speed;varying float alpha;
            void main(){vec3 p=position;p.y=mod(p.y+32.-time*speed*(0.65+seed.x),64.)-32.;
            p.x+=sin(time*0.32+seed.y*19.+p.y*0.11)*(0.35+seed.z);
            vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
            gl_PointSize=clamp(pixels*size*(0.55+seed.y)/max(1.,-mv.z),1.,24.);alpha=0.35+0.65*seed.z;}`,
            fragmentShader:`uniform float opacity,blur;uniform vec3 tint;varying float alpha;
            void main(){float r=length(gl_PointCoord-0.5);float a=1.-smoothstep(0.5-blur,0.5,r);
            gl_FragColor=vec4(tint,opacity*alpha*a);}`});
        const points=new THREE.Points(geometry,material);
        points.frustumCulled=false;scene.add(points);layers.push({geometry,uniforms,count});
    }
    return layers;
}

export function createForestScene(scene, groundY) {
    const plate = new THREE.TextureLoader().load('./christmas-clean-plate.png');
    plate.colorSpace = THREE.SRGBColorSpace;
    const skyUniforms = {plate:{value:plate}, crop:{value:new THREE.Vector2(1,1)}};
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
        depthWrite:false,depthTest:false,uniforms:skyUniforms,vertexShader:fullscreenVertex,
        fragmentShader:`varying vec2 vUv; uniform sampler2D plate; uniform vec2 crop;
        void main(){gl_FragColor=texture2D(plate,(vUv-.5)*crop+.5);}`
    }));
    sky.renderOrder=-200;sky.frustumCulled=false;scene.add(sky);
    // Snow grain, shallow drifts, contact shadow and concentric light etched into the ground.
    const groundUniforms={snow:{value:new THREE.Color()},gold:{value:new THREE.Color()},time:{value:0}};
    const floor=new THREE.Mesh(new THREE.PlaneGeometry(310,260),new THREE.ShaderMaterial({
        uniforms:groundUniforms,transparent:true,depthWrite:false,
        vertexShader:'varying vec3 world;void main(){vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
        fragmentShader:`varying vec3 world;uniform vec3 snow,gold;uniform float time;
        float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        void main(){vec2 p=world.xz;float r=length(p);float grain=hash(floor(p*15.));
        float drift=.5+.5*sin(.31*p.x+.20*p.y+1.2*sin(.15*p.y));
        float pool=exp(-.0019*r*r);float shade=1.-.7*exp(-.018*dot(p,p));
        vec3 color=snow*(.48+.24*drift+.10*grain+.65*pool)*shade;
        float ring=exp(-18.*abs(r-10.6))+.43*exp(-23.*abs(r-10.93));
        color+=gold*ring*(.40+.06*sin(time*.6));
        gl_FragColor=vec4(mix(vec3(.025,.018,.012),gold,clamp(ring,0.,1.)), .11*exp(-.032*r*r)+.48*ring);}`}));
    floor.rotation.x=-Math.PI/2;floor.position.y=groundY;floor.renderOrder=-50;scene.add(floor);
    const layers=makeFlurries(scene);
    const foot=new THREE.Vector3(0,groundY,0);
    // Screen-space reflection sampled from the actual scene. Keep it faint and
    // compress it into the narrow area of snow beneath the tree.
    const reflection=new ShaderPass({uniforms:{tDiffuse:{value:null},foot:{value:0},width:{value:.16},strength:{value:0}},
        vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:`uniform sampler2D tDiffuse;uniform float foot,width,strength;varying vec2 vUv;
        void main(){vec3 c=texture2D(tDiffuse,vUv).rgb;float d=foot-vUv.y;
        if(d>0. && d<.17){float x=(vUv.x-.5)/width;float mask=exp(-25.*d-x*x);
        vec2 uv=vec2(vUv.x+sin(vUv.y*740.)*.001,foot+d*1.9);
        c+=texture2D(tDiffuse,uv).rgb*mask*strength;}gl_FragColor=vec4(c,1.);}`});
    function theme(key){
        const ice=key==='ice';

        groundUniforms.snow.value.setHex(ice?0x58718b:0x657875);
        groundUniforms.gold.value.setHex(ice?0xb6d8f1:0xd6b679);
        document.body.dataset.theme=key;
    }
    function update(time,camera,ratio,detail,treeMode){
        groundUniforms.time.value = time;
        const relativeAspect = camera.aspect / (1672/941);
        skyUniforms.crop.value.set(Math.min(1,relativeAspect), Math.min(1,1/relativeAspect));
        foot.set(0,groundY,0).project(camera);
        reflection.uniforms.foot.value=foot.y*.5+.5;
        reflection.uniforms.width.value=.18/camera.aspect;
        reflection.uniforms.strength.value=treeMode?.11:0;
        for(const layer of layers){
            layer.uniforms.time.value=time;
            layer.uniforms.pixels.value=innerHeight*ratio/(2*Math.tan(camera.fov*Math.PI/360));
            layer.geometry.setDrawRange(0,Math.round(layer.count*detail));
        }
    }
    return {theme,update,reflection};
}
