# IMU姿勢リアルタイム可視化システム (Web Serial API & Three.js)

本プロジェクトは、IMU（慣性計測装置・MPU6050など）から取得した3軸の姿勢角（Roll / Pitch / Yaw）をマイコン側で計算し、**Web Serial API** を用いてブラウザへ高速転送、**Three.js（WebGL）** で描画した3Dモデルにリアルタイム同期させるシステムです。

専用のネイティブアプリをインストールすることなく、Google Chrome等のWebブラウザのみでデバイスの動きを滑らかに3D可視化することができます。

---

## 📁 構成ファイル

```text
attitude_visualizer/
├── index.html         # 画面の骨組み（HTML）
├── style.css          # 画面のデザイン（CSS）
└── main.js            # 3D描画・シリアル通信ロジック（JavaScript）

## 📊 シリアル通信プロトコル（データ送信形式）

マイコンとブラウザ（JavaScript）間の通信は、パース（解析）が容易で軽量な**カンマ区切り（CSV形式）のテキストプロトコル**を採用しています。

### 送信フォーマット
```text
[Roll],[Pitch],[Yaw]\r\n