// Distances are relative to the palm, so moving closer to the camera keeps the thresholds stable.
export function createPhotoGesture() {
    let candidate = null;
    let since = 0;
    let protectUntil = 0;
    let lastSample = -Infinity;
    let returnMode = 'TREE';
    let closedBeforeOpening = false;

    function missedSample() {
        candidate = null;
    }

    function interrupt() {
        missedSample();
        closedBeforeOpening = false;
    }

    function update({ gap, indexExtended, otherFingersExtended, fist }, now, mode, hasPhotos) {
        if (now - lastSample > 1200) interrupt();
        lastSample = now;
        let pose = null;
        if (gap <= 0.38) pose = 'CLOSE';
        else if (gap >= 0.50) {
            const openingPair = (closedBeforeOpening && hasPhotos) || mode === 'FOCUS';
            if (openingPair || (indexExtended && !otherFingersExtended && !fist)) pose = 'OPEN';
            else if (indexExtended && otherFingersExtended) pose = 'SCATTER';
            else if (fist) pose = 'TREE';
        } else if (fist) pose = 'TREE';

        if (candidate !== pose) {
            candidate = pose;
            since = now;
        }
        if (!pose || now - since < (pose === 'OPEN' || pose === 'CLOSE' ? 140 : 300)) return null;
        if (mode === 'FOCUS' && now < protectUntil) return null;
        if (pose === 'OPEN') {
            if (mode === 'FOCUS') return null;
            closedBeforeOpening = false;
            if (!hasPhotos) return 'NO_PHOTOS';
            returnMode = mode;
            // Allow time for the photo to fly forward, then stay legible for over a second.
            protectUntil = now + 1800;
            return 'FOCUS_RANDOM';
        }
        if (pose === 'CLOSE') {
            closedBeforeOpening = !fist || mode === 'FOCUS';
            if (mode === 'FOCUS') return returnMode;
            return fist ? 'TREE' : null;
        }
        if (pose === 'SCATTER' || pose === 'TREE') closedBeforeOpening = false;
        return pose;
    }
    return { update, interrupt, missedSample };
}
