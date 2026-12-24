'use strict';
// Species search uses cosine similarity against the complete 4,271-taxon BioCLIP table.
const plantModels = (() => {
    const base = './models/';
    const size = 224;
    const plane = size * size;
    const genera = {Acer:'Maple',Mangifera:'Mango',Azadirachta:'Neem',Malus:'Apple',Vaccinium:'Blueberry',Vitis:'Grape',Fragaria:'Strawberry',Rubus:'Raspberry',Zea:'Corn (maize)',Citrus:'Orange',Capsicum:'Bell pepper',Glycine:'Soybean',Cucurbita:'Squash'};
    let speciesSession, diseaseSession, taxa, embeddings, diseaseLabels;
    async function loadJson(path) {
        const response = await fetch(base+path);
        if (!response.ok) throw Error('Cannot load '+path);
        return response.json();
    }
    async function initialize() {
        ort.env.wasm.numThreads = 1;
        ort.env.wasm.wasmPaths = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/';
        const options = {executionProviders:['wasm']};
        const [species, diseases, labels, classLabels, tableResponse] = await Promise.all([
            ort.InferenceSession.create(base+'species/flora_student_fp32.onnx',options),
            ort.InferenceSession.create(base+'cropguard/cropguard.static-int8.onnx',options),
            loadJson('species/taxa_labels.json'),
            loadJson('cropguard/classes.json'),
            fetch(base+'species/taxa_table.npy')
        ]);
        if (!tableResponse.ok) throw Error('Species embeddings unavailable');
        const buffer = await tableResponse.arrayBuffer();
        const view = new DataView(buffer);
        if (view.getUint8(0)!==0x93 || view.getUint8(6)!==1) throw Error('Invalid species table');
        const offset = 10 + view.getUint16(8,true);
        embeddings = new Float32Array(buffer,offset,labels.length*1024);
        if (embeddings.length!==labels.length*1024 || classLabels.length!==38) throw Error('Model label mismatch');
        speciesSession=species; diseaseSession=diseases; taxa=labels; diseaseLabels=classLabels;
    }
    function makeInput(canvas, normalize) {
        const pixels = canvas.getContext('2d').getImageData(0,0,size,size).data;
        const tensor = new Float32Array(plane*3);
        const mean=[.485,.456,.406], deviation=[.229,.224,.225];
        for (let channel=0; channel<3; channel++) {
            for (let pixel=0; pixel<plane; pixel++) {
                const value=pixels[pixel*4+channel]/255;
                tensor[channel*plane+pixel]=normalize?(value-mean[channel])/deviation[channel]:value;
            }
        }
        return new ort.Tensor('float32',tensor,[1,3,size,size]);
    }
    function commonName(taxon) {
        const genus=taxon.scientific.split(' ')[0];
        if (taxon.scientific==='Solanum lycopersicum') return 'Tomato';
        if (taxon.scientific==='Solanum tuberosum') return 'Potato';
        if (taxon.scientific==='Prunus persica') return 'Peach';
        if (['Prunus avium','Prunus cerasus'].includes(taxon.scientific)) return 'Cherry';
        return genera[genus] || taxon.common || taxon.scientific;
    }
    async function identify(canvas) {
        const result=await speciesSession.run({image:makeInput(canvas,false)});
        const vector=result.embedding.data;
        if(vector.length!==1024) throw Error('Unexpected species embedding');
        return taxa.map((taxon,index)=>{
            let score=0;
            for(let k=0;k<1024;k++) score+=vector[k]*embeddings[index*1024+k];
            return {name:commonName(taxon),scientific:taxon.scientific,score};
        }).sort((a,b)=>b.score-a.score).slice(0,5);
    }
    async function diagnose(canvas) {
        const result=await diseaseSession.run({input:makeInput(canvas,true)});
        const logits=Array.from(result.logits.data);
        const max=Math.max(...logits);
        // Published CropGuard validation temperature, applied to logits rather than boosting confidence.
        const exp=logits.map(value=>Math.exp((value-max)/.591));
        const total=exp.reduce((sum,value)=>sum+value,0);
        return diseaseLabels.map((raw,index)=>({raw,probability:exp[index]/total})).sort((a,b)=>b.probability-a.probability);
    }
    return {initialize,identify,diagnose};
})();
