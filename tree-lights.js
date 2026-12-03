import * as THREE from 'three';

const tint = new THREE.Color();
export function updateFairyLights(strands, seconds) {
    strands.forEach((bulbs, row) => {
        for (let i = 0; i < bulbs.count; i++) {
            const phase = row * 2.17 + i * 2.40;
            const wave = 0.5 + 0.5 * Math.sin(seconds * (1.65 + 0.25 * Math.sin(phase)) + phase);
            tint.setScalar(0.12 + 1.68 * wave * wave);
            bulbs.setColorAt(i, tint);
        }
        bulbs.instanceColor.needsUpdate = true;
    });
}
