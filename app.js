'use strict';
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
let stream, generation = 0, current = null;
let history = [];
try { history = JSON.parse(localStorage.getItem('leaf-scan-history') || '[]'); } catch { history = []; }
if (!Array.isArray(history)) history = [];
const ready = (async () => {
    try {
        await plantModels.initialize();
        el('modelStatus').textContent = 'Plant and disease models ready';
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
function renderMatches(entries) {
    el('alternatives').replaceChildren(...entries.map(({name,detail})=>{
        const li=document.createElement('li'); li.textContent=name;
        const score=document.createElement('span'); score.textContent=detail; li.append(score); return li;
    }));
}
async function classify(source, session) {
    if (!(await ready) || session !== generation || !draw(source)) return;
    // Snapshot each frame so the two models receive the same pixels, even if another scan starts.
    const frame=document.createElement('canvas');frame.width=frame.height=224;
    frame.getContext('2d').drawImage(canvas,0,0);
    const species=await plantModels.identify(frame);
    if(session!==generation) return;
    const ranked=await plantModels.diagnose(frame);
    if(session!==generation) return;
    const identified=species[0];
    const best=ranked[0];
    const [crop,disease]=formatLabel(best.raw);
    const extraSpecies=['Maple','Mango','Neem'];
    const isExtra=extraSpecies.includes(identified.name);
    const cropAgreement=identified.name===crop;
    const reliable=best.probability>=.8;
    el('speciesMatch').textContent=identified.name+' · '+identified.scientific;
    el('speciesDetails').textContent='Species similarity '+identified.score.toFixed(2)+' (cosine score)';
    if(isExtra || (!reliable && !cropAgreement)) {
        current=null;
        el('crop').textContent=identified.name.toUpperCase();
        el('diagnosis').textContent=isExtra?'Disease model unavailable':'Uncertain plant or disease';
        el('resultBadge').textContent=isExtra?'SPECIES MATCH':'UNCERTAIN';
        el('advice').textContent=isExtra?'The species model suggests this plant. A trained disease classifier for it is not available.':'The species and disease models disagree. Try another clear photo.';
        el('score').textContent='—';el('bar').style.width='0%';
        renderMatches(species.slice(0,3).map(taxon=>({name:taxon.name+' · '+taxon.scientific,detail:taxon.score.toFixed(2)})));
        el('save').disabled=true;
        return;
    }
    current={crop,disease,score:Math.round(best.probability*100),confident:reliable,time:new Date().toISOString()};
    el('crop').textContent=crop.toUpperCase();
    el('diagnosis').textContent=reliable?disease:'Uncertain disease match';
    el('resultBadge').textContent=reliable?'MATCH':'UNCERTAIN';
    el('advice').textContent=reliable?(cropAgreement?'Both models suggest the same crop.':'The crop-disease model suggests this result; the species model differs. Verify the plant before treatment.'):'Try another close, well-lit image of the leaf.';
    el('score').textContent=current.score+'%';el('bar').style.width=current.score+'%';
    renderMatches(ranked.slice(0,3).map(entry=>({name:formatLabel(entry.raw).join(' · '),detail:Math.round(entry.probability*100)+'%'})));
    el('save').disabled=!reliable;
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
