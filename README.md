<div align="center">

# 🌿 Leaf Disease Detection

**AI-powered plant identification and crop disease screening — directly in your browser.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Open%20Scanner-27864D?style=for-the-badge&logo=githubpages&logoColor=white)](https://nannaabhiram.github.io/Leaf-Disease-detection/)
[![GitHub](https://img.shields.io/badge/GitHub-Repository-24292F?style=for-the-badge&logo=github)](https://github.com/nannaabhiram/Leaf-Disease-detection)

[![Release](https://img.shields.io/github/v/release/nannaabhiram/Leaf-Disease-detection?style=flat-square&color=27864D)](https://github.com/nannaabhiram/Leaf-Disease-detection/releases)
[![License: MIT](https://img.shields.io/badge/Application%20License-MIT-27864D?style=flat-square)](LICENSE)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![ONNX Runtime](https://img.shields.io/badge/ONNX%20Runtime-Web-005CA9?style=flat-square&logo=onnx&logoColor=white)
![ResNet50](https://img.shields.io/badge/Deep%20Learning-ResNet50-477A4B?style=flat-square)
![BioCLIP](https://img.shields.io/badge/Computer%20Vision-BioCLIP%202.5-477A4B?style=flat-square)

[**Try the live website →**](https://nannaabhiram.github.io/Leaf-Disease-detection/)

</div>

---

## Overview

Leaf Disease Detection is a mobile-friendly web application that uses two pretrained deep learning models to identify plants and screen for common crop diseases. Open the live scanner on a phone, grant camera access and point it at a leaf, or upload an existing photo. All image inference happens in the browser.

| 4,271 botanical taxa | 38 health conditions | 14 supported crops |
| :---: | :---: | :---: |
| Automatic species lookup | Disease and healthy classes | Crop-specific screening |

## Live website screenshots

<table>
  <tr>
    <td width="50%" align="center"><strong>Live camera scanner</strong><br><img src="docs/live-scanner.jpg" alt="Leaf Disease Detection website with both models ready and a live camera scanner" width="100%"></td>
    <td width="50%" align="center"><strong>Disease prediction</strong><br><img src="docs/disease-scan.jpg" alt="Actual live website result of apple scab with 90 percent model confidence and a differing species prediction" width="100%"></td>
  </tr>
</table>

*Captured from the deployed application. The example shows the disease model's top prediction and the independent species-model result, including its disagreement warning.*

## Features

- Continuous live rear-camera scanning and photo upload
- Automatic species identification, including maple, mango and neem
- ResNet50 disease prediction with the three leading matches
- Separate species cosine similarity and calibrated disease probabilities
- Uncertainty and unsupported-disease messages for incomplete coverage
- Scan history saved locally on the device
- On-device ONNX inference, with no leaf image uploads to a server

## How it works

1. Capture or upload a leaf image.
2. BioCLIP 2.5 Mobile FastViT generates a visual embedding and matches it against 4,271 botanical taxa.
3. The ResNet50 crop disease classifier evaluates the leaf against 38 trained conditions.
4. The app displays separate identification and disease results, probabilities, and uncertainty guidance.

## System architecture

```mermaid
flowchart TD
    A[Mobile camera or photo upload] --> B[Capture and center-crop<br/>224 × 224 RGB]
    B --> C[BioCLIP 2.5 Mobile FastViT<br/>ONNX species encoder]
    B --> D[ResNet50 CropGuard<br/>ONNX disease classifier]
    C --> E[1024-dimensional embedding]
    E --> F[Cosine similarity against<br/>4,271 taxon embeddings]
    D --> G[38 disease and healthy logits]
    G --> H[Temperature-scaled softmax<br/>T = 0.591]
    F --> I[Compare species and disease results]
    H --> I
    I --> J{Decision}
    J -->|Supported crop and score ≥ 80%| K[Disease suggestion and confidence]
    J -->|Maple, mango or neem match| L[Species match and<br/>disease unavailable]
    J -->|Low confidence or disagreement| M[Uncertain result or warning]
    K --> N[Display result]
    L --> N
    M --> N
    K -->|User saves eligible result| O[(Browser localStorage)]
    P[GitHub Pages static assets] -. model and UI downloads .-> B
```

[Detailed architecture](docs/architecture.md) · [Models and evaluation](docs/models-and-evaluation.md) · [User and deployment guide](docs/user-guide.md) · [Project Wiki](https://github.com/nannaabhiram/Leaf-Disease-detection/wiki)

## Tech stack

| Technology | Purpose |
| --- | --- |
| JavaScript, HTML5, CSS3 | Responsive web interface and camera integration |
| BioCLIP 2.5 Mobile FastViT | Automatic plant species identification |
| ResNet50 | Crop disease image classification |
| ONNX Runtime Web | Browser-based deep learning inference |
| PlantVillage | Annotated crop disease model training dataset |
| GitHub Pages | HTTPS hosting for the live application |

**Project topics:** Deep learning · Machine learning · Computer vision · Leaf disease detection · Plant identification · Image classification · Precision agriculture

## Coverage and evaluation

Disease screening covers apple, blueberry, cherry, corn, grape, orange, peach, bell pepper, potato, raspberry, soybean, squash, strawberry and tomato. Maple, mango and neem are included in the species model; their disease classifiers are currently unavailable.

The quantized ResNet50 produced the expected disease on six labeled PlantVillage smoke-test images. The provided apple scab example ranked as apple scab with a 97.6% model score in a local inference test, and the deployed photo scan shown above returned 90%. The supplied maple image was identified as an Acer species.

The model publisher reports [99.11% accuracy for the original FP32 model](https://huggingface.co/AbhiCommits/cropguard-models) on a leaf-grouped PlantVillage test split. Real-world field accuracy remains unverified. Species cosine scores represent similarity, and the disease logits use CropGuard's published validation temperature (0.591). Both models can misclassify photographs, unsupported species, and unfamiliar conditions. Mango and neem image-level performance remains unverified.

## Getting started

### Use the live app

Open **[Leaf Disease Detection](https://nannaabhiram.github.io/Leaf-Disease-detection/)** on a phone or desktop, allow camera access, and hold one leaf in the frame with good lighting.

### Run locally

```bash
git clone https://github.com/nannaabhiram/Leaf-Disease-detection.git
cd Leaf-Disease-detection
npx http-server . -p 8000
```

Visit `http://localhost:8000`. Camera access on a phone requires HTTPS. The first visit downloads approximately 88 MB of model files.

### Run as a container

A versioned Docker package is built from each release and published to GitHub Container Registry.

```bash
docker pull ghcr.io/nannaabhiram/leaf-disease-detection:1.0.1
docker run --rm -p 8080:80 ghcr.io/nannaabhiram/leaf-disease-detection:1.0.1
```

Visit `http://localhost:8080`. For a mobile device connecting over a network, serve the application over HTTPS to enable camera access. The public GitHub Pages demo already uses HTTPS.

[Release notes and downloads](https://github.com/nannaabhiram/Leaf-Disease-detection/releases) · [Container package](https://github.com/users/nannaabhiram/packages/container/package/leaf-disease-detection)

## License

The original application source code and documentation are distributed under the [MIT License](LICENSE). The pretrained models and their associated files are distributed under the separate licenses stated in [MODEL-CREDITS](MODEL-CREDITS) (MIT for BioCLIP and CC BY-SA 4.0 for CropGuard).

## Model credits

- Species: [BioCLIP 2.5 Mobile FastViT](https://huggingface.co/crazedcodernate/bioclip-2.5-mobile-fastvit), MIT, distilled from BioCLIP 2.5 by Imageomics Institute, trained on iNaturalist 2021. The model and taxon table are redistributed unmodified.
- Disease: [CropGuard](https://huggingface.co/AbhiCommits/cropguard-models), CC BY-SA 4.0, trained on PlantVillage. The static INT8 model is redistributed unmodified under its original license.
- Runtime: [ONNX Runtime Web](https://onnxruntime.ai/).

See [`MODEL-CREDITS`](MODEL-CREDITS) for source links and license details.
