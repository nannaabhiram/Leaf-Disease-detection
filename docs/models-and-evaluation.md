# Models and evaluation

## Plant species model

BioCLIP 2.5 Mobile FastViT is a pretrained student vision encoder distilled from BioCLIP 2.5. The app feeds it a 224 × 224 RGB image scaled to [0,1]. The model outputs a 1,024-dimensional L2-normalized embedding. A matrix of 4,271 taxon embeddings is used to calculate cosine similarity and rank possible species. The score reflects semantic similarity; it is not a calibrated probability of correct identification.

The taxonomy includes maple (Acer), mango (Mangifera indica) and neem (Azadirachta indica). Their disease classifiers are currently unavailable in the app.

## Crop disease model

CropGuard is a pretrained ResNet50 model fine-tuned on PlantVillage. The app uses the publicly available static INT8 ONNX export. Input RGB pixels are scaled to [0,1] and normalized using ImageNet mean and standard deviation. The 38 output logits represent trained healthy and disease conditions for 14 crops.

For logits `z`, the app computes `softmax(z / 0.591)` using the model publisher's reported validation temperature. The controller uses an 80% confidence threshold and displays an uncertainty or disagreement warning as appropriate. Confidence scores do not establish accuracy for real-world images.

Disease screening is available for apple, blueberry, cherry, corn, grape, orange, peach, bell pepper, potato, raspberry, soybean, squash, strawberry and tomato.

## Evaluation

| Check | Observed outcome |
| --- | --- |
| Six labeled PlantVillage image smoke tests | All six correctly classified by the quantized disease model |
| User-provided apple scab example | Apple scab ranked first, 97.6% in local inference; 90% in the live photo scan |
| User-provided maple example | Acer species ranked first |
| Browser initialization | Both ONNX models initialized successfully on the deployed website |
| Container smoke tests | Website, class labels and species model served successfully |

The test images may overlap the models' training data, and the user examples are individual observations. These checks are not an independent field accuracy evaluation. The model publisher reports 99.11% accuracy for its original FP32 CropGuard model on a leaf-grouped PlantVillage test split. Field performance of the quantized browser deployment remains unverified. Mango and neem taxonomy coverage has been confirmed, while image-level performance has not been independently evaluated.

## Limitations

The models have finite training coverage and may disagree or predict a wrong match for unsupported plants, multiple leaves, occlusion, uncontrolled lighting, or unfamiliar disease patterns. The app is intended for preliminary screening. It does not provide expert diagnosis or treatment prescriptions.

## Sources and licenses

- [BioCLIP 2.5 Mobile FastViT](https://huggingface.co/crazedcodernate/bioclip-2.5-mobile-fastvit) (MIT) — species encoder and taxon table.
- [CropGuard](https://huggingface.co/AbhiCommits/cropguard-models) (CC BY-SA 4.0) — disease model and class labels.
- [PlantVillage](https://github.com/spMohanty/PlantVillage-Dataset) — crop leaf disease dataset.
- [ONNX Runtime Web](https://onnxruntime.ai/) — browser inference runtime.
