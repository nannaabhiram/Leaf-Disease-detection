# Leaf Disease Detection

A phone-friendly web app for automatic plant identification and preliminary crop disease screening. Open the [live scanner](https://nannaabhiram.github.io/Leaf-Disease-detection/) and grant camera access, or upload a leaf photo.

## Features

- Continuous camera scanning and photo upload
- Automatic species lookup from 4,271 botanical taxa, including maple, mango and neem
- ResNet50 disease predictions for 38 conditions across 14 crops
- Separate species cosine similarity and calibrated disease probabilities
- Uncertainty and unsupported-disease messages
- Saved crop disease scans on the device
- Local ONNX inference; photos are not uploaded

## Technologies and topics

- **Deep learning and machine learning** — pretrained neural networks for plant identification and disease classification
- **Computer vision** — image recognition from live camera frames and uploaded leaf photos
- **Leaf disease detection and plant identification** — ResNet50 and BioCLIP 2.5 Mobile FastViT
- **ONNX Runtime Web** — browser-based inference with JavaScript, HTML and CSS
- **Precision agriculture** — preliminary plant health screening for mobile users

## Coverage and limitations

Species identification uses a mobile BioCLIP 2.5 student encoder and its taxon embedding table. Maple, mango and neem are included in the species model. These three plants do not currently have a trained disease classifier in this app. Other species can be suggested by the species model. Disease screening covers apple, blueberry, cherry, corn, grape, orange, peach, bell pepper, potato, raspberry, soybean, squash, strawberry and tomato. Both models can misclassify photographs, particularly isolated leaves and field images. Species cosine scores are similarities rather than calibrated probabilities. CropGuard logits use its published validation temperature (0.591); calibration on real-world phone images has not been established.

## Evaluation

The new quantized ResNet50 produced the expected disease on six labeled PlantVillage smoke-test images. The provided apple scab example was ranked as apple scab with a 97.6% model score. The supplied maple leaf image was identified as an Acer species. These are limited inference checks, not an independent field evaluation. Mango and neem species labels are verified in the model taxonomy, but image-level performance on those species remains unverified. For CropGuard's original fp32 model, the model author reports 99.11% accuracy on a leaf-grouped PlantVillage test split; that benchmark does not measure phone-camera field accuracy.

## Run locally

Serve the repository using `npx http-server . -p 8000`, then visit `http://localhost:8000`. HTTPS is required for camera access on mobile. The first model load downloads approximately 88 MB of model files.

## Model credits

- Species: [BioCLIP 2.5 Mobile FastViT](https://huggingface.co/crazedcodernate/bioclip-2.5-mobile-fastvit), MIT, distilled from BioCLIP 2.5 by Imageomics Institute, trained on iNaturalist 2021. Model and taxon table are redistributed unmodified.
- Disease: [CropGuard](https://huggingface.co/AbhiCommits/cropguard-models), CC BY-SA 4.0, trained on PlantVillage. The published static INT8 model is redistributed unmodified under its original license.
- Runtime: ONNX Runtime Web.

See `MODEL-CREDITS` for source links and license details.
