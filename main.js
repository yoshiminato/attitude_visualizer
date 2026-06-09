// ==========================================
// 1. Three.js のセットアップ（画面の描画）
// ==========================================
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true });

renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// ライティング（光の当たり具合）
const ambientLight = new THREE.AmbientLight(0x404040, 2);
scene.add(ambientLight);
const dirLight = new THREE.DirectionalLight(0xffffff, 1);
dirLight.position.set(5, 10, 7).normalize();
scene.add(dirLight);

// 3Dオブジェクト（MPU6050モジュールを模した直方体）
const geometry = new THREE.BoxGeometry(3, 0.5, 2); 
const materials = [
    new THREE.MeshLambertMaterial({color: 0xff0000}), // 右面 (赤)
    new THREE.MeshLambertMaterial({color: 0xaa0000}), // 左面
    new THREE.MeshLambertMaterial({color: 0x00ff00}), // 上面 (緑)
    new THREE.MeshLambertMaterial({color: 0x00aa00}), // 下面
    new THREE.MeshLambertMaterial({color: 0x0000ff}), // 正面 (青)
    new THREE.MeshLambertMaterial({color: 0x0000aa})  // 背面
];
const board = new THREE.Mesh(geometry, materials);
scene.add(board);

// グリッド（床面のガイド線）
const gridHelper = new THREE.GridHelper(10, 10, 0x888888, 0x444444);
gridHelper.position.y = -2;
scene.add(gridHelper);

camera.position.set(0, 3, 5);
camera.lookAt(0, 0, 0);

// アニメーションループ
function animate() {
    requestAnimationFrame(animate);
    renderer.render(scene, camera);
}
animate();

// ウィンドウサイズ変更時のリサイズ処理
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});


// ==========================================
// 2. Web Serial API によるデータ受信・回転適用
// ==========================================
const connectBtn = document.getElementById('connectBtn');
const anglesDiv = document.getElementById('angles');

connectBtn.addEventListener('click', async () => {
    try {
        const port = await navigator.serial.requestPort();
        await port.open({ baudRate: 115200 });
        
        // 1. まずUIを接続済みに変更する
        connectBtn.textContent = "接続済み";
        connectBtn.disabled = true;
        connectBtn.style.backgroundColor = "#28a745";

        // 2. ESP32の自動リセット（再起動）が終わるまで1.5秒待つ
        await new Promise(resolve => setTimeout(resolve, 1500));

        const textDecoder = new TextDecoderStream();
        const readableStreamClosed = port.readable.pipeTo(textDecoder.writable);
        const reader = textDecoder.readable
            .pipeThrough(new TransformStream(new LineBreakTransformer()))
            .getReader();

        // データ受信ループ
        while (true) {
            const { value, done } = await reader.read();
            if (done) {
                reader.releaseLock();
                break;
            }
            if (value) {
                parseAndApplyRotation(value);
            }
        }
    } catch (error) {
        console.error("シリアル通信エラー:", error);
        alert("通信が切断されました。配線やマイコンの状態を確認してください。");
        
        // 3. エラーが起きたらボタンを「マイコンに接続」に戻す
        connectBtn.textContent = "マイコンに接続";
        connectBtn.disabled = false;
        connectBtn.style.backgroundColor = "#007bff";
    }
});

// データをパースして3Dの角度に反映する関数
function parseAndApplyRotation(line) {
    const parts = line.split(',');
    if (parts.length === 3) {
        const roll  = parseFloat(parts[0]);
        const pitch = parseFloat(parts[1]);
        const yaw   = parseFloat(parts[2]);

        if (!isNaN(roll) && !isNaN(pitch) && !isNaN(yaw)) {
            anglesDiv.textContent = `Roll: ${roll.toFixed(2)} | Pitch: ${pitch.toFixed(2)} | Yaw: ${yaw.toFixed(2)}`;
            board.rotation.x = THREE.MathUtils.degToRad(roll);
            board.rotation.z = THREE.MathUtils.degToRad(-pitch);
            board.rotation.y = THREE.MathUtils.degToRad(-yaw);
        }
    }
}

// 改行コード（\r\n）分割クラス
class LineBreakTransformer {
    constructor() { this.container = ''; }
    transform(chunk, controller) {
        this.container += chunk;
        const lines = this.container.split('\r\n');
        this.container = lines.pop();
        lines.forEach(line => controller.enqueue(line));
    }
    flush(controller) { controller.enqueue(this.container); }
}