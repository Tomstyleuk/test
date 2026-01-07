uniform sampler2D uTexture;
uniform vec2 uMeshResolution;
uniform vec2 uTextureResolution;
uniform float uProgress;
varying vec2 vUv;

// object-fit: cover
vec2 getCoverUv(vec2 uv, vec2 meshSize, vec2 textureSize) {
    float meshAspect = meshSize.x / meshSize.y;
    float textureAspect = textureSize.x / textureSize.y;
    
    vec2 newUv = uv;
    
    if (meshAspect > textureAspect) {
        // メッシュが横長: Y方向をスケール
        float scale = meshAspect / textureAspect;
        newUv.y = (uv.y - 0.5) * scale + 0.5;
    } else {
        // メッシュが縦長: X方向をスケール
        float scale = textureAspect / meshAspect;
        newUv.x = (uv.x - 0.5) * scale + 0.5;
    }
    
    return newUv;
}

// object-fit: contain - 画像全体を表示する（余白ができる可能性がある）
vec2 getContainUv(vec2 uv, vec2 meshSize, vec2 textureSize) {
    float meshAspect = meshSize.x / meshSize.y;
    float textureAspect = textureSize.x / textureSize.y;
    
    vec2 newUv = uv;
    
    if (meshAspect > textureAspect) {
        // メッシュが横長: X方向を縮小
        float scale = textureAspect / meshAspect;
        newUv.x = (uv.x - 0.5) * scale + 0.5;
    } else {
        // メッシュが縦長: Y方向を縮小
        float scale = meshAspect / textureAspect;
        newUv.y = (uv.y - 0.5) * scale + 0.5;
    }
    
    return newUv;
}

void main() {
    vec2 uv = vUv;
    vec2 adjustedUv = getCoverUv(uv, uMeshResolution, uTextureResolution);
    vec4 tex = texture2D(uTexture, adjustedUv);
    gl_FragColor = tex;
}