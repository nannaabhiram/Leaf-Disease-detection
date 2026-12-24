# User and deployment guide

## Demonstration

1. Open the [live website](https://nannaabhiram.github.io/Leaf-Disease-detection/) on a phone or desktop browser.
2. Wait for **Plant and disease models ready**. The first load downloads approximately 88 MB of model files.
3. Select **Start camera** and grant permission, or choose **Upload photo**.
4. Position one leaf in good lighting. The live camera automatically scans successive frames.
5. Read the plant species match, disease result, confidence, and possible alternatives. If the models disagree or the plant lacks a disease classifier, follow the uncertainty warning.
6. Use **Save scan** for eligible disease predictions. Choose **Stop camera** when finished.

The website uses HTTPS, which is required for live camera permission on a phone. Images are analyzed locally in the browser.

## Run from source

Prerequisites: Git, Node.js and npm, and a modern browser.

```bash
git clone https://github.com/nannaabhiram/Leaf-Disease-detection.git
cd Leaf-Disease-detection
npx http-server . -p 8000
```

Open `http://localhost:8000` on the same computer. Use HTTPS for camera access from another device over the network.

## Run the published Docker package

Prerequisite: a running Docker engine.

```bash
docker pull ghcr.io/nannaabhiram/leaf-disease-detection:1.0.1
docker run --rm -p 8080:80 ghcr.io/nannaabhiram/leaf-disease-detection:1.0.1
```

Open `http://localhost:8080`.

The container includes the UI and model files; the browser still retrieves the ONNX Runtime JavaScript and WebAssembly from a CDN. The [release workflow](https://github.com/nannaabhiram/Leaf-Disease-detection/actions) builds, smoke-tests and publishes container images from version tags. GitHub Pages is deployed from the main branch.

## Troubleshooting

| Symptom | Action |
| --- | --- |
| Model loading | Wait for initialization and check the internet connection |
| Camera unavailable | Open over HTTPS, allow camera access or upload an image instead |
| Uncertain result | Try one close, sharp leaf photo under even lighting |
| Unsupported disease | Only the species match is available for that plant |
| Different species and disease suggestions | Verify the plant identity before interpreting the disease result |
