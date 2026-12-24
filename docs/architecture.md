# System architecture

Leaf Disease Detection is a static, browser-based application. Two pretrained deep learning models process the same leaf frame on the user's device, while GitHub Pages serves the website and its model assets.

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

The branches describe the two model paths logically. The browser executes species inference and disease inference sequentially against the same frame snapshot. A high-confidence disease result with a different species match is displayed with a disagreement warning. The 80% threshold is a model-score rule, not a measured field-accuracy guarantee. Only eligible disease results can be saved, and scan history contains result metadata rather than uploaded leaf images.

## Components

| Component | Responsibility | Implementation |
| --- | --- | --- |
| Interface | Camera controls, preview, result cards and saved history | `index.html`, `styles.css` |
| Application controller | Camera lifecycle, image preparation, decision rules and result rendering | `app.js` |
| Species recognition | Encode normalized RGB pixels and rank botanical taxa by cosine similarity | `plant-models.js`, `models/species/` |
| Disease recognition | Apply ImageNet normalization, run ResNet50, convert logits to calibrated probabilities | `plant-models.js`, `models/cropguard/` |
| Inference runtime | Execute ONNX models using WebAssembly | ONNX Runtime Web |
| Distribution | HTTPS site and versioned Docker package | GitHub Pages, `Dockerfile`, GitHub Actions |

## Data flow and privacy

On first load, the browser downloads the static UI, ONNX Runtime and trained model assets. Captured or uploaded images are center-cropped and resized on a canvas. Model inputs are RGB tensors shaped `[1, 3, 224, 224]`. Species and disease calculations run locally, with the results combined by the application controller. The camera is released on Stop Camera or page exit. The application stores up to 20 saved disease reports in the device's browser storage, including the predicted crop, condition, confidence and timestamp.

## Deployment

- Live app: [GitHub Pages](https://nannaabhiram.github.io/Leaf-Disease-detection/)
- [GitHub release](https://github.com/nannaabhiram/Leaf-Disease-detection/releases/latest)
- [Public Docker container package](https://github.com/users/nannaabhiram/packages/container/package/leaf-disease-detection)
- The default container exposes HTTP on port 80. Mobile camera use over a network requires HTTPS.
