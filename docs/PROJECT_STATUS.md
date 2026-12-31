# AI Powered Crop Intelligence Rover: Subsystem Readiness & Implementation Matrix

> **Authoritative Project Readiness Audit for SIH 2026 Evaluation**  
> **Challenge ID:** SIH26180 | **Team:** Innovex (**SIH-H-B2-048**)  
> **Status Classifications:**  
> • **IMPLEMENTED:** Fully coded, trained, validated with automated tests, and operating in production.  
> • **INTEGRATED:** Functioning end-to-end across multiple hardware/software boundary interfaces.  
> • **PARTIAL:** Core logic functional; field trial scaling or physical sensor integration in progress.  
> • **PLANNED:** Documented in roadmap; architectural design complete for post-hackathon scaling.  

---

## 1. Computer Vision & Perception Stack

| Subsystem / Capability | Implementation State | Verification Evidence / Checkpoint |
|:---|:---:|:---|
| **Pre-Inference Domain Gate** | **IMPLEMENTED** | Rejects non-plant images, human portraits, documents, and blurred frames (`tests/test_domain_validation.py`) |
| **Tier 1 Classification (EfficientNetV2-S)** | **IMPLEMENTED** | 38 classes, 95.13% test accuracy, calibrated with temperature scaling ($T=1.42$, ECE: 0.0803) (`cv/models/efficientnetv2_s_best.pt`) |
| **Tier 2 Canopy Detection (YOLO-PlantDoc)** | **IMPLEMENTED** | 29 disease classes on PlantDoc VOC annotations, mAP@50: 0.3362 (`cv/models/yolo_plantdoc_best.pt`) |
| **Tier 3 Sub-Pixel Segmentation (Mobile-UNet)** | **IMPLEMENTED** | Lightweight 1.90 MB model, 0.7485 mIoU across background, healthy leaf, and necrotic tissue (`cv/models/mobile_unet_best.pt`) |
| **9-Stage Explainability (Grad-CAM)** | **IMPLEMENTED** | Dynamic activation heatmaps generated per inference request with channel-level feature maps (`backend/app/utils/explainability.py`) |
| **Anti-Hallucination Guardrails** | **IMPLEMENTED** | Zero bounding boxes emitted on healthy foliage; Shannon entropy uncertainty flagging on out-of-distribution inputs |

---

## 2. IoT Telemetry & Environmental Intelligence

| Subsystem / Capability | Implementation State | Verification Evidence / Checkpoint |
|:---|:---:|:---|
| **Crop Intelligence Node (ESP32)** | **INTEGRATED** | Dual-mode failover firmware with PCF8574 16x2 I2C LCD, DHT11, soil, rain, and water sensors (`iot/AgriRover_CropIntelligence_ESP32/`) |
| **16x2 I2C LCD Status HUD** | **IMPLEMENTED** | 4-screen rotating display with custom glyphs (degree, checkmark, warning alert, water drop) directly on hardware node |
| **Environmental Disease Risk Engine** | **IMPLEMENTED** | Real-time computation of Rothfusz heat index, vapor pressure deficit, fungal incubation, and waterlogging alerts |
| **Random Forest Crop Recommender** | **IMPLEMENTED** | 22 agronomic cultivars, 99.32% test accuracy trained on 2,200 agronomic field samples (`cv/models/crop_recommender/crop_model.pkl`) |
| **AgriRover 4WD Chassis Control** | **INTEGRATED** | ESP32 motor driver with L293D dual H-bridge driving 4 geared DC motors (`iot/AgriRover_Innovex_SIH/`) |
| **Canopy Robotic Arm** | **PARTIAL** | 4-DOF manipulator with PCA9685 16-channel servo controller for camera articulation (`iot/AgriRover_Innovex_SIH/` and `iot/RoboticArmFInal/`); manual teleoperation verified |
| **Field Camera Gateway (OV2640)** | **INTEGRATED** | ESP32-CAM firmware with WebSocket frame transmission to backend (`iot/ESP32_CAM_SmartCropVision/`) |

---

## 3. Backend & Cloud Infrastructure

| Subsystem / Capability | Implementation State | Verification Evidence / Checkpoint |
|:---|:---:|:---|
| **FastAPI Core Gateway** | **IMPLEMENTED** | High-throughput asynchronous REST & WebSocket routing (`backend/app/main.py`) |
| **Liveness & Readiness Probes** | **IMPLEMENTED** | `/health/live` and `/health/ready` endpoints returning HTTP 200 with component-level statuses |
| **Security & DOS Hardening** | **IMPLEMENTED** | Decompression bomb guard (16 MP limit), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` |
| **XiaoZhi Voice Assistant & MCP** | **INTEGRATED** | 18 Model Context Protocol (MCP) tools implemented for telemetry, CIBRC pesticide search, and budget estimation |
| **Production Cloud Deployment** | **INTEGRATED** | Live HTTPS deployment verified at `https://aipoweredcropintelligencerover.dpdns.org` with DigiCert SSL |
| **Docker Containerization** | **IMPLEMENTED** | Multi-stage Dockerfile running unprivileged `appuser` (UID 1001) with automated healthcheck |

---

## 4. Frontend & User Interface

| Subsystem / Capability | Implementation State | Verification Evidence / Checkpoint |
|:---|:---:|:---|
| **Phone-First Website** | **IMPLEMENTED** | Pages for the leaf, the field, the crops, and how it works (`web/`), tested from 320 to 1920 px wide |
| **Camera Capture Integration** | **IMPLEMENTED** | Phone or laptop camera, a photo from the device, and the two rover cameras (Raspberry Pi and ESP32-CAM) |
| **Damage and Spot Views** | **IMPLEMENTED** | The damaged part or the spots stay bright and the rest of the photo is dark. Positions and confidence stand in a table |
| **Age of Each Reading** | **IMPLEMENTED** | A reading counts as live for 35 seconds. After that the page says how old it is and gives no advice |
