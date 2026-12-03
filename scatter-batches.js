import * as THREE from 'three';

// Keep the individual simulation transforms, but submit one draw per ornament type.
export function batchScatterParticles(group, particles) {
    const byType = new Map();
    for (const particle of particles) {
        if (particle.type === 'PHOTO') continue;
        if (!byType.has(particle.type)) byType.set(particle.type, []);
        byType.get(particle.type).push(particle.mesh);
    }
    const batches = [];
    for (const meshes of byType.values()) {
        const { geometry, material } = meshes[0];
        const batch = new THREE.InstancedMesh(geometry, material, meshes.length);
        batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        batch.frustumCulled = false;
        group.add(batch);
        batches.push({batch, meshes});
    }
    const shrink = new THREE.Vector3();
    return function updateBatches(scale) {
        const visible = scale > 0;
        shrink.setScalar(scale);
        for (const {batch, meshes} of batches) {
            batch.visible = visible;
            if (!visible) continue;
            for (let i = 0; i < meshes.length; i++) {
                meshes[i].updateMatrix();
                if (scale < 1) meshes[i].matrix.scale(shrink);
                batch.setMatrixAt(i, meshes[i].matrix);
            }
            batch.instanceMatrix.needsUpdate = true;
        }
    };
}
