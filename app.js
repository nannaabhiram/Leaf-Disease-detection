'use strict';
let labels = [];
const cropNames = {'Cherry_(including_sour)':'Cherry','Corn_(maize)':'Corn (maize)','Pepper_bell':'Bell pepper'};
function formatLabel(raw) {
    const [plant,condition] = raw.split('___');
    const crop = cropNames[plant] || plant.replaceAll('_',' ');
    const disease = condition.replaceAll('_',' ').trim();
    return [crop,disease.charAt(0).toUpperCase()+disease.slice(1)];
}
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
        const response = await fetch('./models/plant38/class_indices.json');
        if (!response.ok) throw new Error('Class labels unavailable');
        const classes = await response.json();
        labels = Array.from({length:38}, (_,index)=>formatLabel(classes[index]));
        const crops = [...new Set(labels.map(([crop])=>crop))];
        el('plant').append(...crops.map(crop=>new Option(crop,crop)),new Option('Other plant (unsupported)','other'));
        model = await tf.loadLayersModel('./models/plant38/model.json');
        if (model.outputs[0].shape.at(-1) !== labels.length) throw new Error('Model label mismatch');
        const warmup = tf.tidy(() => model.predict(tf.zeros([1,224,224,3])));
        await warmup.data(); warmup.dispose();
        el('modelStatus').textContent = '38-class model ready';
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
    const selected = el('plant').value;
    if (selected === 'other') {
        showUnsupported();
        return;
    }
    const prediction = tf.tidy(() => {
        const input = tf.browser.fromPixels(canvas).toFloat().div(255).expandDims(0);
        return model.predict(input);
    });
    let values;
    try { values = Array.from(await prediction.data()); } finally { prediction.dispose(); }
    if (session !== generation || selected !== el('plant').value) return;
    const ranked = values.map((probability,index)=>({probability,index})).sort((a,b)=>b.probability-a.probability);
    const candidates = selected === 'auto' ? ranked : ranked.filter(entry=>labels[entry.index][0] === selected);
    const best = candidates[0];
    const [crop,disease] = labels[best.index];
    const confident = best.probability >= 0.8 && ranked[0].index === best.index;
    const tip = disease === 'Healthy'
        ? 'Continue normal care and check new growth regularly.'
        : 'Keep the plant under observation and seek local agricultural guidance before treatment.';
    current = {crop,disease,score:Math.round(best.probability*100),confident,time:new Date().toISOString()};
    el('crop').textContent = crop.toUpperCase();
    el('diagnosis').textContent = confident ? disease : 'Uncertain leaf match';
    el('resultBadge').textContent = confident ? 'MATCH' : 'UNCERTAIN';
    el('advice').textContent = confident ? tip : 'This could be an unsupported plant. Try a clear, centered leaf photo or select its crop type.';
    el('score').textContent = current.score+'%';
    el('bar').style.width = current.score+'%';
    el('alternatives').replaceChildren(...candidates.slice(0,3).map(({index,probability}) => {
        const li=document.createElement('li'); li.textContent=labels[index].join(' · ');
        const score=document.createElement('span');score.textContent=Math.round(probability*100)+'%';li.append(score);return li;
    }));
    el('save').disabled = !confident;
}
function showUnsupported() {
    current = null;
    el('crop').textContent = 'OTHER PLANT';
    el('diagnosis').textContent = 'Plant not supported';
    el('resultBadge').textContent = 'UNSUPPORTED';
    el('advice').textContent = 'This model has 14 crop types. Tree species such as maple are outside its training classes.';
    el('score').textContent = '—';
    el('bar').style.width = '0%';
    el('alternatives').replaceChildren();
    el('save').disabled = true;
}
el('plant').addEventListener('change', () => {
    if (el('plant').value === 'other') showUnsupported();
    else if (!photo.hidden) classify(photo,generation).catch(console.error);
});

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
