# Models

`catalog/catalog.json` lists the model packs the web and Android apps can download. Each file has a pinned URL, size and SHA-256. `defaults` names the pack each task uses out of the box; both apps download these on first start.

Only open weights. Permissive licenses (Apache-2.0, MIT, BSD) come first. Ultralytics YOLO (AGPL-3.0) is allowed because this repo will be public, so the project license must stay AGPL-compatible while it ships. YOLO-NAS weights are not allowed because they restrict commercial use.

## In the catalog

| Pack | Task | License | Size |
| --- | --- | --- | --- |
| text-reader-en (PP-OCRv3 det + rec) | Text reading | Apache-2.0 | 11 MB |

## Candidates

| Model | Task | License | Size | Notes |
| --- | --- | --- | --- | --- |
| PP-OCRv5 English rec | Text reading | Apache-2.0 | 7 MB | Upgrade for rec |
| PP-OCRv4 mobile det | Text boxes | Apache-2.0 | 4 MB | Upgrade for det |
| YOLO11n | Object detection | AGPL-3.0 | 6 MB | Ultralytics, easy fine-tune and ONNX export |
| YOLOv8n | Object detection | AGPL-3.0 | 6 MB | Ultralytics, widest tooling |
| YOLOX-nano | Object detection | Apache-2.0 | 3 MB | Fine-tune for food and date stamps |
| NanoDet-Plus-m 416 | Object detection | Apache-2.0 | 4 MB | Alternative to YOLOX-nano |
| D-FINE-N | Object detection | Apache-2.0 | 15 MB | Confirm upstream license |
| MobileNetV4-conv-small | Classification | Apache-2.0 | 15 MB | Base for a Food-101 classifier |
| zxing-cpp | Barcodes | Apache-2.0 | n/a | Library, no model |

Blur and lighting checks use classic image processing, so they need no model.
