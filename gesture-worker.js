// Classic worker: this MediaPipe version loads its WASM glue with importScripts.
let detector;
self.onmessage = async ({data}) => {
    try {
        if (data.type === 'init') {
            const {FilesetResolver, HandLandmarker} = await import(data.bundle);
            const files = await FilesetResolver.forVisionTasks(data.wasm);
            detector = await HandLandmarker.createFromOptions(files, {
                canvas: new OffscreenCanvas(1, 1),
                baseOptions: {modelAssetPath:data.model, delegate:'CPU'},
                runningMode:'VIDEO', numHands:1
            });
            self.postMessage({ready:true});
        } else {
            const result = detector.detectForVideo(data.frame, data.timestamp);
            self.postMessage({landmarks:result.landmarks});
        }
    } catch (error) {
        self.postMessage({error:String(error.message || error)});
    } finally {
        data.frame?.close();
    }
};
