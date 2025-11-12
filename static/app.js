'use strict';

const socket = io();
// const video = document.querySelector('videoElement'); // OLD: tried to select a <videoElement> tag that does not exist
const video = document.querySelector('#videoElement'); // NEW: select the <video id="videoElement"> element correctly
const canvas = document.createElement('canvas');
const ctx = canvas.getContext('2d');  
const feedbacnelemenet = document.getElementById('serverFeedback');
// const framePreviewCanvas = document.getElementById('previewCanvas'); // OLD: overlay canvas hiding the live video
const framePreviewCanvas = document.getElementById('previewCanvas'); // NEW: separate canvas pane to display processed frames
const framePreviewCtx = framePreviewCanvas ? framePreviewCanvas.getContext('2d') : null; // NEW: drawing context for side-by-side preview

video.addEventListener('loadedmetadata', () => {
    // canvas.width = 0; canvas.height = 0; // OLD: canvas kept default 300x150 which made frames blurry
    canvas.width = video.videoWidth; // NEW: match canvas to the camera stream width
    canvas.height = video.videoHeight; // NEW: match canvas to the camera stream height
    if (framePreviewCanvas) {
        // framePreviewCanvas.width = 0; framePreviewCanvas.height = 0; // OLD: preview size wasn't synced to the stream
        framePreviewCanvas.width = video.videoWidth; // NEW: keep preview canvas dimensions in sync
        framePreviewCanvas.height = video.videoHeight; // NEW: keep preview canvas dimensions in sync
    }
});

let stream = null;
let frameCount = 0;
let lastFrameTimestamp = performance.now();
let latencyMeasurements = [];
// let cameraActive; // OLD: flag was missing which caused ReferenceError
let cameraActive = false; // NEW: explicit flag to guard the frame loop
const startBtn = document.getElementById('startBtn');

startBtn.addEventListener('click', () => {
    // cameraActive = true; startCamera(); // OLD: implicit activation without comment
    cameraActive = true; // NEW: turn the flag on when starting the camera
    startCamera();
});

async function startCamera() {
    stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    console.log ('Camera started' ,stream );
    console.log(stream.getTracks());       // every track
    console.log(stream.getVideoTracks());  // only video tracks
    console.log(stream.getAudioTracks());  // only audio tracks
    video.srcObject = stream;
    // video.style.opacity = '0'; // OLD: hid live camera when the preview overlaid it
    video.style.opacity = ''; // NEW: keep live camera visible so user sees both feeds
    await video.play();
    cameraActive = true; // NEW: ensure the flag is on once stream is ready
    processFrames();    
}
function processFrames() {
    if (!cameraActive) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    // const imageData = canvas.toDataURL('image/jpeg', 0.6); // OLD: low JPEG quality (60%) made preview look blocky
    const imageData = canvas.toDataURL('image/jpeg', 0.95); // NEW: higher JPEG quality (95%) for clearer frames
    // if (framePreview) { framePreview.src = imageData; } // OLD: using <img> led to heavy flicker
    if (framePreviewCanvas && framePreviewCtx) {
        // framePreviewCtx.clearRect(0, 0, framePreviewCanvas.width, framePreviewCanvas.height); // OLD: preview wasn't being updated
        framePreviewCtx.clearRect(0, 0, framePreviewCanvas.width, framePreviewCanvas.height); // NEW: remove previous frame before drawing
        framePreviewCtx.drawImage(canvas, 0, 0, framePreviewCanvas.width, framePreviewCanvas.height); // NEW: display the exact frame sent to the server
    }
// feedbacnelemenet.textContent = imageData.slice(0, 80) + '...'; // OLD: rapid DOM updates caused scroll-area flicker
    socket.emit('frame_datachannel', { image: imageData, timestamp: performance.now() });
    // setTimeout(sendFrame, 83); // OLD: referenced missing sendFrame function
    setTimeout(processFrames, 83); // NEW: rerun the same function every ~83ms (~12 FPS)
}


socket.on('connect', () => {
    console.log('Connected to server');
    startCamera();
});

socket.on('feedback_datachannel', data => {
    document.getElementById('serverFeedback').textContent = JSON.stringify(data, null, 2)
});