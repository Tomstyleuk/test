import * as THREE from 'three';

export default class WebGLApp {
    static RENDERER_PARAM = {
        clearColor: 0xffffff,
        transparent: 0,
    };

    static SIZE = {
        width: window.innerWidth,
        height: window.innerHeight,
    };

    constructor() {
        this.canvas = null;
        this.renderer = null;
        this.scene = null;
        this.camera = null;
        this.clock = null;
        this.rect = null;
        this.mesh = null;
        this.targetElement = null;
        this.textures = [];
        this.textureResolutions = [];
        this.currentTextureIndex = 0;
        this.targetTextureIndex = 0;

        this.images = [
            './imgs/img1.jpg',
            './imgs/img2.jpg',
            './imgs/img3.jpg',
            './imgs/img4.jpg'
        ];

        this.isRunning = false;

        // Mouse Animation
        this.isHover = false;
        this.itemProgressValues = [0, 0, 0, 0]; // 各画像の個別のuProgress値
        this.previousHoveredIndex = -1; // 前回ホバーされたアイテム
        this.currentAnimation = null; // 現在のアニメーション参照

        this.resize = this.resize.bind(this);
        this.render = this.render.bind(this);
        this.onScroll = this.onScroll.bind(this);

        this.frag = null;
        this.vert = null;
    }


    /**
     * Load shader files
     */
    async loadShaders() {
        try {
            const [vertexResponse, fragmentResponse] = await Promise.all([
                fetch('./shaders/vert.glsl'),
                fetch('./shaders/frag.glsl')
            ]);

            this.vert = await vertexResponse.text();
            this.frag = await fragmentResponse.text();
        } catch (error) {
            console.error('❌ Failed to load shaders:', error);
            throw error;
        }
    }


    /**
     * Init
     * @param {*} canvasId
     * @returns
     */
    init(canvasId) {
        this.canvas = document.getElementById(canvasId);
        if (!this.canvas) {
            console.error(`Canvas with id "${canvasId}" not found`);
            return;
        }

        this.rect = this.canvas.getBoundingClientRect();

        this.renderer = new THREE.WebGLRenderer({
            canvas: this.canvas,
            antialias: true,
            alpha: true,
        });
        const rendererColor = new THREE.Color(WebGLApp.RENDERER_PARAM.clearColor);
        this.renderer.setClearColor(rendererColor, WebGLApp.RENDERER_PARAM.transparent);
        this.renderer.setSize(WebGLApp.SIZE.width, WebGLApp.SIZE.height);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

        this.scene = new THREE.Scene();

        this.camera = new THREE.PerspectiveCamera(
            60,
            WebGLApp.SIZE.width / WebGLApp.SIZE.height,
            0.1,
            10000
        );
        this.setCameraProps();

        this.clock = new THREE.Clock();

        window.addEventListener('resize', this.resize, false);
        window.addEventListener('scroll', this.onScroll, false);
    }


    /**
     * Load images
     */
    async load() {
        try {
            const textureLoader = new THREE.TextureLoader();

            const loadPromises = this.images.map((path, index) => {
                return new Promise((resolve, reject) => {
                    textureLoader.load(
                        path,
                        (texture) => {
                            this.textureResolutions[index] = new THREE.Vector2(
                                texture.image.width,
                                texture.image.height
                            );

                            this.textures[index] = texture;

                            // debug: 各画像の解像度とアスペクト比を確認
                            // const aspect = texture.image.width / texture.image.height;
                            // console.log(`✅ Texture ${ index } loaded: `, {
                            //     path: path,
                            //     width: texture.image.width,
                            //     height: texture.image.height,
                            //     aspect: aspect.toFixed(2)
                            // });

                            resolve(texture);
                        },
                        undefined,
                        (error) => {
                            console.error(`🆖 Error loading texture ${index}: `, error);
                            reject(error);
                        }
                    );
                });
            });
            await Promise.all(loadPromises);
        } catch (error) {
            console.error('Failed to load textures:', error);
        }

        return Promise.resolve();
    }

    /**
     * Create mesh
     */
    async setup() {
        await this.loadShaders();

        this.targetElement = document.querySelector('.list_img img');

        if (!this.targetElement) return;

        const geometry = new THREE.PlaneGeometry(1, 1, 200, 200);
        const material = new THREE.ShaderMaterial({
            uniforms: {
                uTexture: { value: this.textures[0] },
                uTextureResolution: { value: this.textureResolutions[0] },
                uMeshResolution: { value: new THREE.Vector2(1, 1) },
                uProgress: { value: 0 },
                uSpeed: { value: 0 },
                uRotationAxis: { value: new THREE.Vector3(0, 1, 0) }, // y軸回転
                uDistortionAxis: { value: new THREE.Vector3(1, 1, 0) },
                uDistortion: { value: 1 },
            },
            vertexShader: this.vert,
            fragmentShader: this.frag,
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
        });

        this.mesh = new THREE.Mesh(geometry, material);
        this.scene.add(this.mesh);

        this.setupMouseEvents();

        this.updateMeshPosition();

        this.isRunning = true;
    }


    /**
     * Mouse event
     */
    setupMouseEvents() {
        const listItems = document.querySelectorAll('.list li');

        listItems.forEach(item => {
            item.addEventListener('mouseenter', (e) => {
                const index = parseInt(e.currentTarget.dataset.index);

                if (index >= 0 && index < this.textures.length) {
                    this.isHover = true;

                    // 前回ホバーしたアイテムがある場合、そのアニメーションをキャンセルしてリセット
                    if (this.previousHoveredIndex !== -1 && this.previousHoveredIndex !== index) {
                        // 前のアニメーションを停止
                        if (this.currentAnimation) {
                            this.currentAnimation.kill();
                        }

                        // 前のアイテムのuProgressを1→0にリセット
                        gsap.to(this.itemProgressValues, {
                            [this.previousHoveredIndex]: 0,
                            duration: 1,
                            onUpdate: () => {
                                // メッシュが前のインデックスを表示している場合のみ更新
                                if (this.currentTextureIndex === this.previousHoveredIndex) {
                                    this.mesh.material.uniforms.uProgress.value = this.itemProgressValues[this.previousHoveredIndex];
                                }
                            }
                        });
                    }

                    // 新しいアイテムのテクスチャに切り替え
                    this.changeTexture(index);

                    // 現在のアイテムのuProgressを0→1にアニメーション
                    this.currentAnimation = gsap.to(this.itemProgressValues, {
                        [index]: 1,
                        duration: 3,
                        ease: 'power3.out',
                        onUpdate: () => {
                            // メッシュのuProgressを更新
                            this.mesh.material.uniforms.uProgress.value = this.itemProgressValues[index];
                        },
                        onComplete: () => {
                            this.isHover = false;
                        }
                    });

                    // 現在のインデックスを記録
                    this.previousHoveredIndex = index;
                }
            });
        });
    }


    changeTexture(index) {
        if (!this.mesh || !this.mesh.material.uniforms) return;

        this.targetTextureIndex = index;
        this.currentTextureIndex = index;

        // Update texture
        this.mesh.material.uniforms.uTexture.value = this.textures[index];
        this.mesh.material.uniforms.uTextureResolution.value = this.textureResolutions[index];

        // テクスチャ変更時に、そのアイテムの現在のuProgress値を適用
        this.mesh.material.uniforms.uProgress.value = this.itemProgressValues[index];

        // メッシュの解像度も再計算
        this.updateMeshPosition();
    }


    updateMeshPosition() {
        if (!this.mesh || !this.targetElement) return;

        const rect = this.targetElement.getBoundingClientRect();

        const width = rect.width;
        const height = rect.height;

        this.mesh.scale.set(width, height, 1);

        // Update mesh position (convert viewport to WebGL coordinates)
        const x = rect.left + rect.width / 2 - window.innerWidth / 2;
        const y = -(rect.top + rect.height / 2 - window.innerHeight / 2);

        this.mesh.position.set(x, y, 0);

        // Update mesh resolution uniform
        if (this.mesh.material.uniforms.uMeshResolution) {
            this.mesh.material.uniforms.uMeshResolution.value.set(width, height);
        }
    }


    /**
     * Camera
     */
    setCameraProps() {
        const currentWidth = window.innerWidth;
        const currentHeight = window.innerHeight;

        this.camera.aspect = currentWidth / currentHeight;
        this.camera.position.z = this.calcViewportDistance(currentHeight, this.camera.fov);
        this.camera.updateProjectionMatrix();
    }


    /**
     *　HTML上の座標とWebGLのcanvas上の座標を1:1で一致させるために、カメラの適切な距離（Z座標）を計算する関数
     「WebGL空間の1単位 = HTML上の1px」となるようにカメラを配置でき、HTML要素の位置（px）をそのままWebGL座標として使える
     * @param {*} viewportHeight
     * @param {*} cameraFov
     * @returns
     */
    calcViewportDistance(viewportHeight, cameraFov) {
        // FOV（視野角）の半分をラジアンに変換
        const halfFovRad = (cameraFov / 2) * (Math.PI / 180);

        // ビューポート（画面）の高さの半分
        const halfViewportHeight = viewportHeight / 2;

        // カメラの距離を計算して返す
        return halfViewportHeight / Math.tan(halfFovRad);
    }


    /**
     * Scroll
     */
    onScroll() {
        this.updateMeshPosition();
    }


    /**
     * Resize
     */
    resize() {
        const currentWidth = window.innerWidth;
        const currentHeight = window.innerHeight;

        this.rect = this.canvas.getBoundingClientRect();

        this.renderer.setSize(currentWidth, currentHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

        this.setCameraProps();
        this.updateMeshPosition();
    }


    /**
     * Render
     */
    render() {
        if (!this.isRunning) return;

        requestAnimationFrame(this.render);

        this.renderer.render(this.scene, this.camera);
    }

    dispose() {
        this.isRunning = false;
        window.removeEventListener('resize', this.resize);
        window.removeEventListener('scroll', this.onScroll);

        // Remove hover events
        const listItems = document.querySelectorAll('.list li');
        listItems.forEach(item => {
            item.removeEventListener('mouseenter', this.changeTexture);
        });

        // Dispose mesh
        if (this.mesh) {
            this.mesh.geometry.dispose();
            this.mesh.material.dispose();
            this.scene.remove(this.mesh);
        }

        // Dispose textures
        this.textures.forEach(texture => {
            if (texture) texture.dispose();
        });

        if (this.renderer) {
            this.renderer.dispose();
        }
    }
}
