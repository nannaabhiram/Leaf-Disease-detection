# Leaf Disease Detection

A mobile-friendly browser application for preliminary plant health screening. It uses a pretrained MobileNet-based deep learning model to classify 38 leaf conditions across 14 crops, with inference performed on the device.

[Open the live application](https://nannaabhiram.github.io/Leaf-Disease-detection/)

## Features

- Continuous rear-camera scanning with automatic predictions
- Photo upload for existing images
- Automatic crop identification and optional crop selection
- The three leading matches with actual model probabilities
- Uncertainty indication when confidence is below 80% or the selected crop disagrees with the leading prediction
- Explicit unsupported-plant selection, including tree species such as maple
- Local scan history and general plant care guidance

## Supported crops

Apple, blueberry, cherry, corn (maize), grape, orange, peach, bell pepper, potato, raspberry, soybean, squash, strawberry and tomato. Available healthy and disease categories vary by crop. The complete label mapping is in `models/plant38/class_indices.json`.

## Model and evaluation

The model uses a MobileNet backbone trained on the PlantVillage dataset. It expects 224 × 224 RGB inputs with pixel values scaled to [0, 1]. The app center-crops images and uses TensorFlow.js for local inference.

A smoke test on six labeled PlantVillage images returned the correct top-1 class for all six. Results were apple scab (91.8%), corn common rust (approximately 100%), grape black rot (96.0%), potato early blight (99.8%), healthy strawberry (99.5%) and healthy tomato (99.8%). These are individual model scores on a small dataset sample that may overlap training data, not an independent accuracy evaluation. Field accuracy and an 80% real-world accuracy target remain unverified. Unsupported plants and non-leaf images can still produce incorrect high-confidence classifications in automatic mode.

## Run locally

Serve the repository with `npx http-server . -p 8000` and open `http://localhost:8000`. Mobile camera access requires HTTPS. Leaf images stay in the browser.

## Credits

Application implementation and integration: Nanna Abhiram.

The pretrained 38-class model and label mapping are from [Greenathon-Plant-AI](https://github.com/Rishit-dagli/Greenathon-Plant-AI), Copyright 2020 Rishit Dagli, Apache License 2.0. See `MODEL-LICENSE-PLANT38`. Model training data: [PlantVillage Dataset](https://github.com/spMohanty/PlantVillage-Dataset).
