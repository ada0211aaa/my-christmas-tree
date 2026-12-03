import * as THREE from 'three';

export function createTitleOverlay(renderer) {
    // Lift the exact gilded lettering, sleigh and swashes off the supplied artwork.
    const title = document.getElementById('reference-title');
    const texture = new THREE.CanvasTexture(title);
    texture.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.SpriteMaterial({ map: texture, transparent: true, toneMapped: false, depthTest: false, depthWrite: false });
    const sprite = new THREE.Sprite(material);
    const layer = new THREE.Scene();
    layer.add(sprite);
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 4);
    camera.position.z = 1;
    const original = new Image();
    original.onload = () => {
        const ctx = title.getContext('2d');
        ctx.drawImage(original, 466, 13, 740, 167, 0, 0, 740, 167);
        const pixels = ctx.getImageData(0, 0, 740, 167);
        for (let i = 0; i < pixels.data.length; i += 4) {
            const x = (i/4)%740 + 466, y = Math.floor(i/4/740) + 13;
            const gold = pixels.data[i] - pixels.data[i+2];
            const inTitle = y > 76 || (x > 670 && x < 1004);
            const treeTip = y > 163 && Math.abs(x-835) < 16;
            pixels.data[i+3] = inTitle && !treeTip ? Math.min(255,Math.max(0,(gold-2)*8)) : 0;
        }
        ctx.putImageData(pixels,0,0);
        texture.needsUpdate = true;
    };
    original.src = './christmas-reference.png';
    let appeared = null;
    return function drawTitle(visible, now) {
        if (!visible) { appeared = null; return; }
        if (appeared === null) appeared = now;
        const age = (now - appeared) / 1000;
        material.opacity = Math.min(1, age / 0.12);
        material.color.setScalar(1 + 0.9 * Math.exp(-8 * age));
        const width = Math.min(innerWidth * (innerWidth < 700 ? 0.78 : 0.443), innerHeight * 0.80);
        const height = width * title.height / title.width;
        sprite.scale.set(2 * width / innerWidth, 2 * height / innerHeight, 1);
        sprite.position.y = 1 - 0.027 - height / innerHeight;
        const clear = renderer.autoClear;
        renderer.autoClear = false;
        renderer.render(layer, camera);
        renderer.autoClear = clear;
    };
}

export function setupSceneControls() {
    const panel=document.querySelector('.controls-wrapper');
    const toggle=document.getElementById('panel-toggle');
    const enter=document.getElementById('immerse');
    function collapse(closed) {
        panel.classList.toggle('collapsed',closed);
        toggle.setAttribute('aria-expanded',String(!closed));
        toggle.textContent='⚙';
        toggle.setAttribute('aria-label',closed?'展开控制面板':'收起控制面板');
    }
    collapse(matchMedia('(max-width: 700px)').matches);
    toggle.onclick=()=>collapse(!panel.classList.contains('collapsed'));
    async function exit() {
        document.body.classList.remove('immersive');
        if(document.fullscreenElement) await document.exitFullscreen();
        enter.focus({preventScroll:true});
    }
    enter.onclick=async()=>{
        document.body.classList.add('immersive');
        try { await document.documentElement.requestFullscreen(); }
        catch { /* The viewport-only mode also works on mobile Safari. */ }
    };
    document.addEventListener('fullscreenchange',()=>{
        if(!document.fullscreenElement) document.body.classList.remove('immersive');
    });
    document.addEventListener('keydown',e=>{
        if(e.key==='Escape' && document.body.classList.contains('immersive')) exit();
    });
    // A deliberate long press can exit on touch screens without a visible overlay.
    const canvas=document.getElementById('canvas-container');
    let timer;
    canvas.addEventListener('pointerdown',()=>{
        if(document.body.classList.contains('immersive')) timer=setTimeout(exit,850);
    });
    for(const event of ['pointerup','pointercancel','pointermove']) canvas.addEventListener(event,()=>clearTimeout(timer));
    canvas.addEventListener('dblclick',()=>{if(document.body.classList.contains('immersive')) exit();});
}

export function adaptiveQuality(renderer,composer) {
    let level=1, frames=0, total=0;
    let ratio, detail;
    function resize() {
        const mobile=innerWidth<720;
        const cap=Math.min(devicePixelRatio,mobile?1.5:1.8,Math.sqrt(3300000/(innerWidth*innerHeight)));
        ratio=Math.max(.65,cap*level);
        detail=(mobile?.60:1)*level;
        renderer.setPixelRatio(ratio);
        composer.setPixelRatio(ratio);
        renderer.setSize(innerWidth,innerHeight);
        composer.setSize(innerWidth,innerHeight);
    }
    resize();
    let skipResumeFrame = false;
    document.addEventListener('visibilitychange', () => {
        frames = total = 0;
        skipResumeFrame = !document.hidden;
    });
    return {resize,get ratio(){return ratio;},get detail(){return detail;},sample(dt){
        if(document.hidden || dt<=0) return;
        if(skipResumeFrame) { skipResumeFrame=false; return; }
        frames++;total+=dt;
        if(total<3) return;
        const fps=frames/total;
        const next=fps<31?Math.max(.55,level-.15):fps>55?Math.min(1,level+.075):level;
        frames=total=0;
        if(next!==level){level=next;resize();}
    }};
}
