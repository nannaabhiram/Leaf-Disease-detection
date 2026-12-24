'use strict';
const labels = [
    ['Pepper', 'Bacterial spot', 'Keep foliage dry and remove severely affected leaves.'],
    ['Pepper', 'Healthy', 'Continue normal watering and monitor leaves.'],
    ['Potato', 'Early blight', 'Remove affected leaves and water the soil rather than foliage.'],
    ['Potato', 'Late blight', 'Isolate affected plants and seek local agricultural guidance promptly.'],
    ['Potato', 'Healthy', 'Continue normal care and inspect new growth.'],
    ['Tomato', 'Early blight', 'Remove affected lower leaves and improve air circulation.'],
    ['Tomato', 'Late blight', 'Isolate affected plants and seek local agricultural guidance promptly.'],
    ['Tomato', 'Healthy', 'Continue normal care and monitor new growth.']
];
const el = id => document.getElementById(id);
const video = el('camera');
const photo = el('photo');
const canvas = document.createElement('canvas');
canvas.width = canvas.height = 224;
let model, stream, generation = 0, current = null;
let history = [];
try { history = JSON.parse(localStorage.getItem('leaf-scan-history') || '[]'); } catch { history = []; }
if (!Array.isArray(history)) history = [];
const ready = (async () => {
    try {
        await tf.ready();
        model = await tf.loadLayersModel('./models/model.json');
        const warmup = tf.tidy(() => model.predict(tf.zeros([1,224,224,3])));
        await warmup.data(); warmup.dispose();
        el('modelStatus').textContent = 'Model ready';
        return true;
    } catch (error) {
        console.error(error);
        el('modelStatus').textContent = 'Model unavailable';
        el('cameraStatus').textContent = 'Could not load the model. Check your connection and reload.';
        return false;
    }
})();
function draw(source) {
    const width = source.videoWidth || source.naturalWidth;
    const height = source.videoHeight || source.naturalHeight;
    const size = Math.min(width,height);
    if (!size) return false;
    canvas.getContext('2d').drawImage(source,(width-size)/2,(height-size)/2,size,size,0,0,224,224);
    return true;
}
async function classify(source, session) {
    if (!(await ready) || session !== generation || !draw(source)) return;
    const prediction = tf.tidy(() => {
        const input = tf.browser.fromPixels(canvas).toFloat().div(127.5).sub(1).expandDims(0);
        return model.predict(input);
    });
    let values;
    try { values = Array.from(await prediction.data()); } finally { prediction.dispose(); }
    if (session !== generation) return;
    const ranked = values.map((probability,index)=>({probability,index})).sort((a,b)=>b.probability-a.probability);
    const best = ranked[0];
    const [crop,disease,tip] = labels[best.index];
    const confident = best.probability >= 0.8;
    current = {crop,disease,score:Math.round(best.probability*100),confident,time:new Date().toISOString()};
    el('crop').textContent = crop.toUpperCase();
    el('diagnosis').textContent = confident ? disease : `Possible ${disease.toLowerCase()}`;
    el('resultBadge').textContent = confident ? 'MATCH' : 'UNCERTAIN';
    el('advice').textContent = confident ? tip : 'Move closer, improve lighting and scan one supported leaf again.';
    el('score').textContent = `${current.score}%`;
    el('bar').style.width = `${current.score}%`;
    el('alternatives').replaceChildren(...ranked.slice(0,3).map(({index,probability}) => {
        const li=document.createElement('li'); li.textContent=labels[index].slice(0,2).join(' · ');
        const score=document.createElement('span');score.textContent=`${Math.round(probability*100)}%`;li.append(score);return li;
    }));
    el('save').disabled = false;
}
function stopCamera() {
    generation++;
    stream?.getTracks().forEach(track=>track.stop());
    stream=null; video.srcObject=null; video.hidden=true;
    el('start').hidden=false;el('start').disabled=false;el('stop').hidden=true;
    el('placeholder').hidden=!photo.hidden;
}
async function scanLoop(session) {
    while(stream && session===generation) {
        try { await classify(video,session); } catch(error) { console.error(error); el('cameraStatus').textContent='Frame analysis failed. Try a different angle.'; }
        await new Promise(resolve=>setTimeout(resolve,850));
    }
}
el('start').addEventListener('click',async()=>{
    stopCamera(); const session=generation;el('start').disabled=true;
    try {
        if (!(await ready) || session!==generation) {el('start').disabled=false;return;}
        const camera=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:640},height:{ideal:480}},audio:false});
        if(session!==generation){camera.getTracks().forEach(track=>track.stop());return;}
        stream=camera; photo.hidden=true;el('placeholder').hidden=true;video.hidden=false;video.srcObject=stream;
        el('start').hidden=true;el('stop').hidden=false;
        await video.play();el('cameraStatus').textContent='Scanning continuously. Hold one leaf steady.';scanLoop(session);
    } catch(error) {if(session===generation){stopCamera();el('cameraStatus').textContent='Camera unavailable. Allow permission or upload a leaf photo.';}}
});
el('stop').addEventListener('click',()=>{stopCamera();el('cameraStatus').textContent='Camera stopped.';});
el('file').addEventListener('change',async event=>{
    const file=event.target.files[0];if(!file)return;stopCamera();const session=generation;
    const url=URL.createObjectURL(file);try{photo.src=url;await photo.decode();if(session!==generation)return;photo.hidden=false;el('placeholder').hidden=true;el('cameraStatus').textContent='Analyzing selected photo…';await classify(photo,session);if(session===generation)el('cameraStatus').textContent='Photo scanned.';}catch(error){el('cameraStatus').textContent='Could not analyze that photo.';}finally{URL.revokeObjectURL(url);event.target.value='';}
});
function renderHistory(){el('empty').hidden=history.length>0;el('history').replaceChildren(...history.map(item=>{const li=document.createElement('li');li.textContent=`${item.crop} · ${item.disease}`;const detail=document.createElement('span');detail.textContent=`${item.score}% · ${new Date(item.time).toLocaleDateString()}`;li.append(detail);return li;}));}
function persist(){try{localStorage.setItem('leaf-scan-history',JSON.stringify(history));}catch{el('cameraStatus').textContent='History could not be stored on this device.';}renderHistory();}
el('save').addEventListener('click',()=>{if(current){history.unshift({...current});history=history.slice(0,20);persist();}});
el('clear').addEventListener('click',()=>{history=[];persist();});
window.addEventListener('pagehide',stopCamera);
renderHistory();
