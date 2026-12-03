import * as THREE from 'three';

import { createFrostTree } from './frost-tree.js';

import { createGoldTree } from './gold-tree.js';

const palettes = {
    gold: { sky: 0x071516, foliage: 0x104f36, metal: 0xf3bd62, bauble: 0xa52838, glow: 0xffc166 },
    ice: { sky: 0x0a1630, foliage: 0x39758a, metal: 0xe2f4ff, bauble: 0x6499fc, glow: 0x9ce9ff }
};

export function createTreeStyles(group, scene, star, materials, height, radius) {
    const ground = -height / 2;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.96, 1, 128),
        new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = ground - 0.15;
    group.add(ring);

    const trees = {};
    let ornamentsHidden = false;
    let wasScattered = false;
    let gatheringSince = null;
    let scatterScale = 0;
    let style, started = null;
    let openingAudio = null;
    let titleReady = false;
    function followOpeningAudio(audio) { openingAudio = audio; }
    function select(key) {
        wasScattered = false;
        gatheringSince = null;
        openingAudio = null;
        const palette = palettes[key];
        if (style !== key) {
            scene.background.setHex(palette.sky);
            scene.fog.color.setHex(palette.sky);
            materials.foliage.color.setHex(palette.foliage);
            materials.metal.color.setHex(palette.metal);
            materials.bauble.color.setHex(palette.bauble);
            materials.bauble.emissive.setHex(palette.bauble).multiplyScalar(0.12);
            star.material.color.setHex(palette.metal);
            star.material.emissive.setHex(palette.glow);
            ring.material.color.setHex(palette.glow);
            if (!trees[key]) {
                trees[key] = key === 'gold' ? createGoldTree(height, radius) : createFrostTree(height, radius);
                group.add(trees[key].root);
            }
            if (style) trees[style].root.visible = false;
            star.visible = key === 'gold';
            style = key;
        }
        started = performance.now();
    }

    function update(now, treeMode, particles, allowOpening, scattered) {
        if (wasScattered && treeMode && allowOpening) gatheringSince = now;
        wasScattered = scattered;
        if (!treeMode || !allowOpening) gatheringSince = null;
        const gatherTime = gatheringSince === null ? Infinity : (now - gatheringSince) / 1000;
        if (gatherTime >= 2) gatheringSince = null;
        const gathering = gatheringSince !== null;
        const reveal = THREE.MathUtils.smoothstep(gatherTime, 0.65, 1.95);
        scatterScale = treeMode ? 1 - THREE.MathUtils.smoothstep(gatherTime, 0.95, 2) : 1;
        const wallTime = started === null ? 5 : (now - started) / 1000;
        if (openingAudio && (!treeMode || !allowOpening || openingAudio.error || openingAudio.ended || wallTime > 6)) {
            openingAudio = null;
        }
        const elapsed = openingAudio ? openingAudio.currentTime : wallTime;
        const growing = treeMode && allowOpening && elapsed < 4;
        titleReady = treeMode && allowOpening && !growing && !gathering;
        ring.visible = growing;
        if (style === 'gold') star.rotation.y = -group.rotation.y;
        const tree = trees[style];
        tree.root.visible = treeMode && reveal > 0;
        tree.root.scale.set(reveal, 1, reveal);
        if (treeMode) tree.update(elapsed, growing, group.rotation.y, now / 1000);
        if (started !== null) {
            if (growing) {
                ring.scale.setScalar(0.2 + 12 * (1 - Math.exp(-2 * elapsed)));
                ring.material.opacity = 0.86 * Math.exp(-1.55 * elapsed);
                for (const p of particles) {
                    if (p.type !== 'PHOTO') continue;
                    const level = (p.posTree.y - ground) / height;
                    const k = THREE.MathUtils.smoothstep((elapsed - 0.5 - 2.45 * level) / 0.78, 0, 1);
                    p.mesh.visible = k > 0;
                    p.mesh.position.copy(p.posTree).multiplyScalar(k);
                    p.mesh.position.y += ground * (1 - k);
                    p.mesh.scale.setScalar(p.baseScale * k);
                }
                const shine = THREE.MathUtils.smoothstep(elapsed, 3.2, 3.7);
                star.scale.setScalar(shine);
                star.material.emissiveIntensity = 1 + 2 * Math.sin(Math.PI * shine);
            } else {
                for (const p of particles) if (p.type === 'PHOTO') p.mesh.visible = true;
                star.scale.setScalar(1);
                star.material.emissiveIntensity = 1;
                started = null;
            }
        }
        if (!growing && style === 'gold') {
            star.material.emissiveIntensity = treeMode ? 1.1 + 0.68 * Math.sin(now * 0.0014) : 1;
        }
        const hideOrnaments = treeMode && !gathering;
        if (ornamentsHidden !== hideOrnaments) {
            for (const p of particles) {
                if (p.type === 'PHOTO') continue;
                p.mesh.visible = !hideOrnaments;
                if (hideOrnaments) {
                    p.mesh.position.copy(p.posTree);
                    p.mesh.scale.setScalar(p.isDust ? 0 : p.baseScale);
                }
            }
            ornamentsHidden = hideOrnaments;
        }
        return gathering || (growing && elapsed < 3.55);
    }
    return { select, update, followOpeningAudio, get scatterScale() { return scatterScale; }, get titleReady() { return titleReady; } };
}
