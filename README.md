# Leaf Disease Detection

A mobile-friendly browser application for preliminary plant health screening. It uses a trained MobileNetV2 classifier to estimate eight leaf conditions for tomato, potato and bell pepper plants.

## Features

- Continuous rear-camera scanning with automatic predictions
- Photo upload for previously captured leaf images
- Confidence scores and the three leading matches
- Uncertainty indication below 80% model confidence
- Suggestions for general plant care and a local scan history
- On-device inference with TensorFlow.js; leaf images are not uploaded

## Run locally

Serve the repository with a static HTTP server, for example `npx http-server . -p 8000`. Open `http://localhost:8000`. Camera access on a phone requires HTTPS. The published website is https://nannaabhiram.github.io/Leaf-Disease-detection/.

## Model and evaluation

The model takes 224 × 224 RGB images normalized to [-1, 1]. Input images are center-cropped. The model predicts eight trained categories: pepper bacterial spot/healthy, potato early blight/late blight/healthy, and tomato early blight/late blight/healthy. The displayed probability is model confidence. Field accuracy and the 80% accuracy target have not been independently validated. Unsupported crops or non-leaf images may produce misleading classifications.

## Credits

Application implementation: Nanna Abhiram. The trained MobileNetV2 model and its class mapping are from [ManojAhire/plant-disease-project](https://github.com/ManojAhire/plant-disease-project), MIT license. The model topology has been converted for TensorFlow.js inference compatibility, retaining the original trained weights. See `MODEL-LICENSE` for the original license.
