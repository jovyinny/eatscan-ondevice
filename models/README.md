# Models

`catalog/catalog.json` lists the model packs the web and Android apps can download. Each file has a pinned URL, size and SHA-256. `defaults` names the pack each task uses out of the box; both apps download these on first start.

Only open weights. Permissive licenses (Apache-2.0, MIT, BSD) come first. Ultralytics YOLO (AGPL-3.0) is allowed because this repo will be public, so the project license must stay AGPL-compatible while it ships. YOLO-NAS weights are not allowed because they restrict commercial use.

## In the catalog

Each model comes in two sizes. Small downloads by default; medium is a choice on the Models page.

| Pack | Size tier | Task | License | Size |
| --- | --- | --- | --- | --- |
| text-reader-en (PP-OCRv3 det + rec) | Small | Expiry, ingredients, water | Apache-2.0 | 11 MB |
| text-reader-latin-m (PP-OCRv4 det + PP-OCRv5 Latin rec) | Medium | Same, plus French, Swahili, Portuguese | Apache-2.0 | 13 MB |
| food-finder (YOLO11n, COCO) | Small | Nutrition estimate, storage | AGPL-3.0 | 5 MB |
| food-finder-m (YOLO11s, COCO) | Medium | Same, more and smaller items | AGPL-3.0 | 19 MB |

Server sizes (PP-OCRv5 det 88 MB, PP-OCRv4 server 113 MB) are left out: too big for the phones we target.

## Release gate

A model enters the catalog only when it beats the current pack on our test sets and stays under 1.5 s p90 on a 2 GB reference phone.

| Task | Test set | Metrics |
| --- | --- | --- |
| Expiry, ingredients, water (OCR) | 50 photos each in English, French, Arabic and Swahili, including dot-matrix dates | CER, date-parse exact match (target 90%), latency |
| Nutrition (meal estimate) | 50 photos per dish for the top 15 African dishes, split by source | top-1, top-5, confusion matrix, calibration for "not sure" |
| Storage (food items) | 50 market photos: cassava, plantain, yam, mango, tomato, onion, okra, avocado, kale | mAP50, per-class recall |
| Barcodes | 50 local products | decode rate, database hit rate |

The rules after the model are where we win: dot joining and CLAHE before OCR for inkjet dates, then date parsing with validation, allergen and pH rules, and an honest "not sure" when confidence is low.

## Next up, for Africa

| Model | Task | License | Size | Status |
| --- | --- | --- | --- | --- |
| PP-OCRv5 latin rec (monkt/paddleocr-onnx @ 7b02d0a) | English, French, Portuguese, Swahili text | Apache-2.0 | 8 MB | URL and CORS checked, needs the gate |
| PP-OCRv5 arabic rec (same repo) | North African labels | Apache-2.0 | 9 MB | URL checked, optional pack |
| MobileNetV4-conv-small fine-tuned | African dishes (KenyanFood13, Nigerian sets) | Apache-2.0, dataset licenses to confirm | 4 MB int8 | To train |
| YOLO11n fine-tuned | African market produce | AGPL-3.0 | 6 MB | To train |
| zxing-cpp / zxing-wasm | Barcodes, with Open Food Facts (ODbL) | Apache-2.0 | <1 MB | Library |

Gaps: no open Amharic OCR model. The FAO West Africa and Kenya food composition tables are the best nutrition source, but FAO terms need permission for commercial use. Open Food Facts coverage is thin outside South and North Africa.

## Candidates

| Model | Task | License | Size | Notes |
| --- | --- | --- | --- | --- |
| PP-OCRv5 English rec | Text reading | Apache-2.0 | 7 MB | Upgrade for rec |
| PP-OCRv4 mobile det | Text boxes | Apache-2.0 | 4 MB | Upgrade for det |
| YOLOv8n | Object detection | AGPL-3.0 | 6 MB | Ultralytics, widest tooling |
| YOLOX-nano | Object detection | Apache-2.0 | 3 MB | Fine-tune for food and date stamps |
| NanoDet-Plus-m 416 | Object detection | Apache-2.0 | 4 MB | Alternative to YOLOX-nano |
| D-FINE-N | Object detection | Apache-2.0 | 15 MB | Confirm upstream license |
| MobileNetV4-conv-small | Classification | Apache-2.0 | 15 MB | Base for a Food-101 classifier |
| zxing-cpp | Barcodes | Apache-2.0 | n/a | Library, no model |

Blur and lighting checks use classic image processing, so they need no model.
