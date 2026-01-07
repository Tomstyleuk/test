varying vec2 vUv;
uniform float uProgress;
uniform float uSpeed;
uniform vec3 uDistortionAxis;
uniform vec3 uRotationAxis;
uniform float uDistortion;

float PI = 3.141592653589793238;

// axis（回転軸）と angle（角度）から、回転用の4×4行列を作る関数
mat4 rotationMatrix(vec3 axis, float angle) {
    // 回転軸を正規化（長さ1）
    axis = normalize(axis);
    
    // 回転行列を作るために、Rodrigues（ロドリゲス）の回転公式を使用
    float s = sin(angle);
    float c = cos(angle);
    float oc = 1.0 - c;
    
    // GLSLでは座標変換を vec4 + mat4 で扱うためmat4で返す
    return mat4(
        oc * axis.x * axis.x + c, oc * axis.x * axis.y - axis.z * s, oc * axis.z * axis.x + axis.y * s, 0.0, oc * axis.x * axis.y + axis.z * s, oc * axis.y * axis.y + c, oc * axis.y * axis.z - axis.x * s, 0.0, oc * axis.z * axis.x - axis.y * s, oc * axis.y * axis.z + axis.x * s, oc * axis.z * axis.z + c, 0.0, 0.0, 0.0, 0.0, 1.0
    );
}

// ベクトルvを、axis軸まわり（今回はY軸）にangle回転させた結果を返す関数
// 回転行列を作って、実際にベクトルを回す処理関数
vec3 rotate(vec3 v, vec3 axis, float angle) {
    // rotationMatrix関数で回転行列を生成
    mat4 m = rotationMatrix(axis, angle);
    
    // vをvec4にして行列を掛ける。回転後のxyzだけを返す
    return (m * vec4(v, 1.0)).xyz;
}

void main() {
    vUv = uv;
    vec3 newpos = position;
    
    // 頂点ごとの回転開始の遅延（左上が先に動いて、中央は少し遅れて、右下はさらに遅れる）
    // uDistortionAxis(1,1,0)
    // dot: a.x * b.x + a.y * b.y + a.z * b.z
    float offset = dot(uDistortionAxis, newpos); // -1 〜 1
    
    // offset を 0〜1 に正規化
    // offset * 0.5は頂点ごとの時間シフト
    float distortion = offset * 0.5 + 0.5;
    
    // 進行度に頂点差分を混ぜる
    // clamp: 0〜1に値を収める
    // 頂点ごとの進行度（0〜1）
    float localProgress = clamp(uProgress * 2.0 - (1.0 - distortion), 0.0, 1.0);
    
    // 回転角度
    float angle = localProgress * PI;
    newpos = rotate(newpos, uRotationAxis, angle);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(newpos, 1.0);
}
