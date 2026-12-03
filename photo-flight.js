import * as THREE from 'three';

const world = new THREE.Vector3();
const destination = new THREE.Vector3();
const facing = new THREE.Quaternion();
const branchFacing = new THREE.Quaternion();
const up = new THREE.Vector3(0, 1, 0);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

export function flightProgress(ms, slot, count) {
    const stagger = count > 1 ? 38 * slot / (count - 1) : 0;
    const entering = ms < 250;
    const delay = entering ? stagger : (count > 1 ? 38 - stagger : 0);
    const duration = count > 1 ? 212 : 250;
    if (!entering && ms < 1250) return 1;
    const u = THREE.MathUtils.clamp((ms - (entering ? 0 : 1250) - delay) / duration, 0, 1);
    const eased = u*u*(3-2*u);
    return entering ? eased : 1-eased;
}

export function placeFlyingPhoto(particle, layout, phase, slot, count, camera) {
    const mesh = particle.mesh;
    const progress = flightProgress(phase,slot,count);
    const bend = reducedMotion.matches ? 0 : Math.sin(Math.PI*progress);
    const direction = layout.x === 0 ? (slot%2 ? -1 : 1) : Math.sign(layout.x);
    world.copy(particle.posTree);
    mesh.parent.localToWorld(world);
    destination.set(layout.x, camera.position.y + layout.y, 35);
    world.lerp(destination, progress);
    world.x += direction * bend * 1.8;
    world.y += bend * 2.4;
    mesh.position.copy(mesh.parent.worldToLocal(world));

    mesh.parent.getWorldQuaternion(facing).invert().multiply(camera.quaternion);
    branchFacing.setFromAxisAngle(up, Math.atan2(particle.posTree.x,particle.posTree.z));
    mesh.quaternion.slerpQuaternions(branchFacing,facing,progress);
    mesh.rotateZ(direction*bend*0.13);
    mesh.scale.setScalar(THREE.MathUtils.lerp(particle.baseScale,layout.scale,progress));
    mesh.userData.imagePlane.layers.set(progress > .65 ? 1 : 0);
}

// A soft scrim quiets the scenery behind the photograph during its one-second hold.
export function createPhotoScrim(scene) {
    const material = new THREE.ShaderMaterial({
        uniforms:{amount:{value:0}},transparent:true,depthWrite:false,
        vertexShader:'varying vec2 uv0;void main(){uv0=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:`varying vec2 uv0;uniform float amount;void main(){
            vec2 p=uv0-.5;float edge=smoothstep(.18,.72,length(p));
            gl_FragColor=vec4(.012,.017,.022,amount*(.30+.14*edge));}`
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(1,1),material);
    scene.add(plane);
    return (amount,camera) => {
        plane.visible=amount>0;
        if (!plane.visible) return;
        plane.position.set(0,camera.position.y,32);
        const height=2*(camera.position.z-32)*Math.tan(camera.fov*Math.PI/360);
        plane.scale.set(height*camera.aspect,height,1);
        material.uniforms.amount.value=amount;
    };
}
