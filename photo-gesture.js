// Classify consecutive hand samples before changing the scene.
export function createPhotoGesture() {
    let candidate = null;
    let since = 0;
    let pinchHeld = false;
    let protectUntil = 0;
    let lastSample = -Infinity;

    function interrupt() {
        candidate = null;
    }

    function update(extension, pinch, now, photoFocused) {
        if (now - lastSample > 300) interrupt();
        lastSample = now;
        const pose = extension < 1.5 ? 'TREE'
            : pinch < 0.35 ? 'PINCH'
            : pinch >= 0.48 ? (extension > 1.7 ? 'SCATTER' : 'RELEASE') : null;
        if (candidate !== pose) {
            candidate = pose;
            since = now;
        }
        const held = now - since;
        if (pose === 'PINCH' && held >= 140 && !pinchHeld) {
            pinchHeld = true;
            if (photoFocused && now < protectUntil) return null;
            protectUntil = now + 3500;
            return 'FOCUS_RANDOM';
        }
        if (pose && pose !== 'PINCH' && held >= 180) {
            pinchHeld = false;
            if (pose !== 'RELEASE' && held >= 300 && (!photoFocused || now >= protectUntil)) return pose;
        }
        return null;
    }
    return { update, interrupt };
}
