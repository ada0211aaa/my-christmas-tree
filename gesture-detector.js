const base = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3';
const model = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

// The caller awaits each result before sampling again, so old frames never queue.
export async function createGestureDetector() {
    if (window.Worker && window.OffscreenCanvas && window.createImageBitmap) {
        const worker = new Worker(new URL('./gesture-worker.js', import.meta.url));
        let pending;
        function finish(error, value) {
            if (!pending) return;
            clearTimeout(pending.timer);
            const {resolve,reject} = pending;
            pending = null;
            if (error) reject(error);
            else resolve(value);
        }
        worker.onmessage = ({data}) => finish(data.error ? new Error(data.error) : null, data);
        worker.onerror = event => finish(new Error(event.message || '识别线程异常'));
        function request(data, transfers, timeout) {
            return new Promise((resolve,reject) => {
                const timer = setTimeout(()=>finish(new Error('识别响应超时')),timeout);
                pending = {resolve,reject,timer};
                try { worker.postMessage(data,transfers); }
                catch (error) { data.frame?.close(); finish(error); }
            });
        }
        try {
            await request({type:'init',bundle:base+'/vision_bundle.mjs',wasm:base+'/wasm',model},[],45000);
            return {
                async detectForVideo(video,timestamp) {
                    const frame = await createImageBitmap(video);
                    return request({type:'frame',frame,timestamp},[frame],4000);
                },
                close(){ worker.terminate(); finish(new Error('识别已停止')); }
            };
        } catch (error) {
            worker.terminate();
            console.warn('手势识别切换到兼容模式',error);
        }
    }
    const {FilesetResolver,HandLandmarker} = await import('@mediapipe/tasks-vision');
    const files = await FilesetResolver.forVisionTasks(base+'/wasm');
    const detector = await HandLandmarker.createFromOptions(files,{
        baseOptions:{modelAssetPath:model,delegate:'GPU'}, runningMode:'VIDEO',numHands:1
    });
    return {
        synchronous:true,
        detectForVideo:(video,timestamp)=>detector.detectForVideo(video,timestamp),
        close:()=>detector.close()
    };
}
