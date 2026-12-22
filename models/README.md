# Models

`catalog/catalog.json` lists the model packs the web and Android apps can download. Each file has a pinned URL, size and SHA-256. `defaults` names the pack each task uses out of the box; both apps download these on first start.

Only open weights with permissive licenses (Apache-2.0, MIT, BSD). No AGPL or GPL weights such as Ultralytics YOLOv5/v8/v11 or YOLOv7/v9.

## In the catalog

| Pack | Task | License | Size |
| --- | --- | --- | --- |
| text-reader-en (PP-OCRv3 det + rec) | Text reading | Apache-2.0 | 11 MB |

## Candidates

| Model | Task | License | Size | Notes |
| --- | --- | --- | --- | --- |
| PP-OCRv5 English rec | Text reading | Apache-2.0 | 7 MB | Upgrade for rec |
| PP-OCRv4 mobile det | Text boxes | Apache-2.0 | 4 MB | Upgrade for det |
| YOLOX-nano | Object detection | Apache-2.0 | 3 MB | Fine-tune for food and date stamps |
| NanoDet-Plus-m 416 | Object detection | Apache-2.0 | 4 MB | Alternative to YOLOX-nano |
| D-FINE-N | Object detection | Apache-2.0 | 15 MB | Confirm upstream license |
| MobileNetV4-conv-small | Classification | Apache-2.0 | 15 MB | Base for a Food-101 classifier |
| zxing-cpp | Barcodes | Apache-2.0 | n/a | Library, no model |

Blur and lighting checks use classic image processing, so they need no model.
