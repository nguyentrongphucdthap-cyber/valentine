let scene;
let camera;
let renderer;
let heart;
let floatingPhotos = [];
let animationId;
let controls;
let threeInitialized = false;
let hasResizeListener = false;
let storyCleanup = null;
const requiredGiftIds = ['2', '3', '4'];
const viewedGiftIds = new Set();
let currentOpenGiftId = null;
let finalGiftAutoOpened = false;
let autoOpenTimerId = null;
let musicPlayer = null;
let musicReady = false;
let musicPlaying = false;
let musicInitialized = false;

function initThreeScene() {
    const container = document.getElementById('three-container');
    if (!container) return;

    if (renderer) {
        cancelAnimationFrame(animationId);
        if (controls) controls.dispose();
        renderer.dispose();
        container.innerHTML = '';
        floatingPhotos = [];
    }

    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x180b11, 0.0022);

    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enableZoom = true;
    controls.minDistance = 20;
    controls.maxDistance = 95;
    controls.enabled = false;

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.75);
    scene.add(ambientLight);

    const pointLight = new THREE.PointLight(0xff6f91, 1.2, 120);
    pointLight.position.set(12, 16, 10);
    scene.add(pointLight);

    const fillLight = new THREE.PointLight(0xffdbe4, 0.6, 120);
    fillLight.position.set(-20, -10, 8);
    scene.add(fillLight);

    const heartShape = new THREE.Shape();
    const x = 0;
    const y = 0;
    heartShape.moveTo(x + 5, y + 5);
    heartShape.bezierCurveTo(x + 5, y + 5, x + 4, y, x, y);
    heartShape.bezierCurveTo(x - 6, y, x - 6, y + 7, x - 6, y + 7);
    heartShape.bezierCurveTo(x - 6, y + 11, x - 3, y + 15.4, x + 5, y + 19);
    heartShape.bezierCurveTo(x + 12, y + 15.4, x + 16, y + 11, x + 16, y + 7);
    heartShape.bezierCurveTo(x + 16, y + 7, x + 16, y, x + 10, y);
    heartShape.bezierCurveTo(x + 7, y, x + 5, y + 5, x + 5, y + 5);

    const extrudeSettings = {
        depth: 4,
        bevelEnabled: true,
        bevelSegments: 4,
        steps: 2,
        bevelSize: 1.5,
        bevelThickness: 1.5
    };

    const geometry = new THREE.ExtrudeGeometry(heartShape, extrudeSettings);
    const material = new THREE.MeshPhongMaterial({
        color: 0xff6587,
        emissive: 0x8f1e3a,
        specular: 0x221118,
        shininess: 38
    });

    heart = new THREE.Mesh(geometry, material);
    heart.scale.set(0.42, 0.42, 0.42);
    heart.rotation.x = Math.PI;
    scene.add(heart);

    const planeGeometry = new THREE.PlaneGeometry(3, 4);
    for (let i = 0; i < 30; i += 1) {
        const planeMaterial = new THREE.MeshBasicMaterial({
            color: Math.random() > 0.5 ? 0xff9ab0 : 0xfff0f4,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.62
        });

        const photo = new THREE.Mesh(planeGeometry, planeMaterial);
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(Math.random() * 2 - 1);
        const radius = 24 + Math.random() * 20;

        photo.position.x = radius * Math.sin(phi) * Math.cos(theta);
        photo.position.y = radius * Math.sin(phi) * Math.sin(theta);
        photo.position.z = radius * Math.cos(phi);
        photo.lookAt(0, 0, 0);
        scene.add(photo);

        floatingPhotos.push({
            mesh: photo,
            speed: Math.random() * 0.005 + 0.002,
            axis: new THREE.Vector3(Math.random(), Math.random(), Math.random()).normalize()
        });
    }

    camera.position.z = threeInitialized ? 35 : 60;

    if (!threeInitialized) {
        gsap.to(camera.position, {
            z: 35,
            duration: 3.8,
            ease: 'power3.out',
            onUpdate: () => camera.lookAt(0, 0, 0),
            onComplete: () => {
                controls.enabled = true;
            }
        });
        threeInitialized = true;
    } else {
        controls.enabled = true;
    }

    animateThree();

    if (!hasResizeListener) {
        window.addEventListener('resize', onWindowResize, false);
        hasResizeListener = true;
    }

    initBackgroundMusic();
    initFloatingBlessings();
    initGiftProgressUI();
}

function onWindowResize() {
    if (!camera || !renderer) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

function animateThree() {
    animationId = requestAnimationFrame(animateThree);

    if (controls) controls.update();

    if (heart) {
        heart.rotation.y += 0.005;
        heart.rotation.z = Math.sin(Date.now() * 0.001) * 0.1;
    }

    floatingPhotos.forEach((photoItem) => {
        photoItem.mesh.position.applyAxisAngle(photoItem.axis, photoItem.speed);
        photoItem.mesh.lookAt(0, 0, 0);
    });

    renderer.render(scene, camera);
}

document.querySelectorAll('.gift-item').forEach((btn) => {
    btn.addEventListener('click', (event) => {
        event.stopPropagation();
        const giftId = btn.getAttribute('data-gift');
        if (giftId === '5' && viewedGiftIds.size < requiredGiftIds.length) return;
        openGift(giftId);
    });
});

function openGift(id) {
    const modal = document.getElementById('modal-container');
    const body = document.getElementById('modal-body');
    const modalContent = document.querySelector('.modal-content');
    if (!modal || !body || !modalContent) return;

    modal.classList.remove('hidden');
    body.innerHTML = '';
    body.className = '';
    clearStoryState();
    modalContent.classList.remove('modal-full');
    currentOpenGiftId = id;

    if (id === '2') {
        body.classList.add('gift-kawaii', 'gift-kawaii-claw');
        body.innerHTML = `
            <div class="kawaii-panel">
                <span class="kawaii-sticker sticker-left">🎀</span>
                <span class="kawaii-sticker sticker-right">✨</span>
                <h3>Máy gắp thú mini</h3>
                <p>Giữ nút trái/phải để canh vị trí, sau đó bấm <strong>Gắp</strong>.</p>
                <div class="claw-machine-container">
                    <div id="crane-game-ui">
                        <div class="rail"></div>
                        <div id="claw-cable"></div>
                        <div id="claw"><i class="fas fa-hand-holding-heart"></i></div>
                        <div class="prize" data-name="Ảnh kỷ niệm 1" data-type="image" data-src="img/7.png" data-icon="fa-image" data-color="#ffd1e2" style="left: 16%;"><i class="fas fa-image"></i></div>
                        <div class="prize" data-name="Lời chúc 1" data-type="wish" data-message="Chúc luôn vui vẻ và gặp thật nhiều điều may mắn." data-icon="fa-heart" data-color="#ff5f84" style="left: 36%;"><i class="fas fa-heart"></i></div>
                        <div class="prize" data-name="Ảnh kỷ niệm 2" data-type="image" data-src="img/8.png" data-icon="fa-camera" data-color="#a7d6ff" style="left: 56%;"><i class="fas fa-camera"></i></div>
                        <div class="prize" data-name="Lời chúc 2" data-type="wish" data-message="Mong mọi dự định đều thuận lợi và trọn vẹn." data-icon="fa-comment-dots" data-color="#ffffff" style="left: 76%;"><i class="fas fa-comment-dots"></i></div>
                    </div>
                </div>

                <div class="claw-controls">
                    <button id="btn-left" class="btn-claw-move" aria-label="Sang trái">◀</button>
                    <button id="btn-claw-action" class="btn-claw-action">Gắp</button>
                    <button id="btn-right" class="btn-claw-move" aria-label="Sang phải">▶</button>
                </div>
                <div id="claw-result"></div>
            </div>
        `;
        initCraneGameLogic();
    } else if (id === '3') {
        modalContent.classList.add('modal-full');
        body.classList.add('gift-kawaii', 'gift-kawaii-wish');
        body.innerHTML = `
            <div class="kawaii-panel wish-page">
                <span class="kawaii-sticker sticker-left">💌</span>
                <span class="kawaii-sticker sticker-right">🌸</span>
                <h3>Lời chúc sinh nhật</h3>
                <div class="wish-stage" id="wish-stage">
                    <p class="wish-line-center" id="wish-line-center"></p>
                    <p class="wish-tap-hint" id="wish-tap-hint">Chạm vào màn hình để tiếp tục</p>
                </div>
                <div class="wish-calendar hidden" id="wish-calendar">
                    <p class="calendar-title">Tháng 4</p>
                    <div class="calendar-grid">
                        <span class="calendar-head">T2</span><span class="calendar-head">T3</span><span class="calendar-head">T4</span><span class="calendar-head">T5</span><span class="calendar-head">T6</span><span class="calendar-head">T7</span><span class="calendar-head">CN</span>
                        <span class="calendar-day muted">31</span><span class="calendar-day">1</span><span class="calendar-day">2</span><span class="calendar-day">3</span><span class="calendar-day">4</span><span class="calendar-day">5</span><span class="calendar-day">6</span>
                        <span class="calendar-day">7</span><span class="calendar-day">8</span><span class="calendar-day">9</span><span class="calendar-day">10</span><span class="calendar-day">11</span><span class="calendar-day">12</span><span class="calendar-day marked">13</span>
                        <span class="calendar-day">14</span><span class="calendar-day">15</span><span class="calendar-day">16</span><span class="calendar-day">17</span><span class="calendar-day">18</span><span class="calendar-day">19</span><span class="calendar-day">20</span>
                    </div>
                </div>
            </div>
        `;
        initWishStory();
    } else if (id === '4') {
        modalContent.classList.add('modal-full');
        body.classList.add('gift-kawaii', 'gift-kawaii-bouquet');
        body.innerHTML = `
            <div class="kawaii-panel bouquet-page">
                <span class="kawaii-sticker sticker-left">🌷</span>
                <span class="kawaii-sticker sticker-right">💖</span>
                <h3>Một bó hoa thật</h3>
                <div class="bouquet-stage">
                    <div class="bouquet-paper back-paper"></div>
                    <div class="bouquet-flowers" id="bouquet-flowers"></div>
                    <div class="bouquet-stems" id="bouquet-stems"></div>
                    <div class="bouquet-wrap">
                        <div class="bouquet-paper front-paper"></div>
                        <div class="bouquet-ribbon"></div>
                    </div>
                </div>
                <p>Bó hoa này được gói riêng cho Khánh Như.</p>
            </div>
        `;
        initBouquetScene();
    } else if (id === '5') {
        body.classList.add('gift-kawaii');
        body.innerHTML = `
            <div class="kawaii-panel wish-page">
                <span class="kawaii-sticker sticker-left">🎁</span>
                <span class="kawaii-sticker sticker-right">💘</span>
                <h3>Món quà cuối cùng</h3>
                <div class="wish-stage" id="final-story-stage">
                    <p class="wish-line-center" id="final-story-line"></p>
                    <p class="wish-tap-hint" id="final-story-hint">Chạm vào màn hình để tiếp tục</p>
                </div>
            </div>
        `;
        initFinalStory();
    }
}

function closeModal() {
    const modal = document.getElementById('modal-container');
    const modalContent = document.querySelector('.modal-content');
    if (modal) modal.classList.add('hidden');
    if (modalContent) modalContent.classList.remove('modal-full');
    markGiftViewed(currentOpenGiftId);
    currentOpenGiftId = null;
    clearStoryState();
}

document.querySelector('.btn-close').addEventListener('click', closeModal);
document.getElementById('modal-container').addEventListener('click', (event) => {
    if (event.target.id === 'modal-container') closeModal();
});

function clearStoryState() {
    if (storyCleanup) {
        storyCleanup();
        storyCleanup = null;
    }
}

function markGiftViewed(giftId) {
    if (!requiredGiftIds.includes(giftId)) return;
    if (viewedGiftIds.has(giftId)) return;

    viewedGiftIds.add(giftId);
    updateGiftProgressUI();
}

function initGiftProgressUI() {
    updateGiftProgressUI();
}

function updateGiftProgressUI() {
    const progressMessage = document.getElementById('gift-progress-message');
    const finalGiftButton = document.getElementById('gift-final');

    requiredGiftIds.forEach((giftId) => {
        const giftButton = document.querySelector(`.gift-item[data-gift="${giftId}"]`);
        if (!giftButton) return;
        giftButton.classList.toggle('viewed', viewedGiftIds.has(giftId));
    });

    const viewedCount = viewedGiftIds.size;
    if (progressMessage) {
        if (viewedCount < requiredGiftIds.length) {
            progressMessage.textContent = `Đã xem ${viewedCount}/3 món quà. Xem hết để mở món quà cuối.`;
        } else {
            progressMessage.textContent = 'Đã mở khóa món quà cuối. Tự động mở sau 1 giây...';
        }
    }

    if (finalGiftButton) {
        const unlocked = viewedCount >= requiredGiftIds.length;
        finalGiftButton.classList.toggle('hidden', !unlocked);

        if (unlocked && !finalGiftAutoOpened) {
            finalGiftAutoOpened = true;
            if (autoOpenTimerId) clearTimeout(autoOpenTimerId);
            autoOpenTimerId = setTimeout(() => {
                openGift('5');
            }, 1000);
        }
    }
}

function initFloatingBlessings() {
    const sceneRoot = document.getElementById('scene-3d');
    if (!sceneRoot) return;

    let layer = document.getElementById('floating-blessings-layer');
    if (layer) return;

    layer = document.createElement('div');
    layer.id = 'floating-blessings-layer';
    layer.className = 'floating-blessings-layer';

    for (let i = 0; i < 26; i += 1) {
        const heart = document.createElement('span');
        heart.className = 'heart-particle';
        heart.textContent = '❤';
        heart.style.left = `${Math.random() * 100}%`;
        heart.style.top = `${15 + Math.random() * 78}%`;
        heart.style.setProperty('--heart-duration', `${6 + Math.random() * 6}s`);
        heart.style.setProperty('--heart-delay', `${Math.random() * 6}s`);
        heart.style.setProperty('--heart-size', `${11 + Math.random() * 12}px`);
        heart.style.setProperty('--heart-shift', `${-18 + Math.random() * 36}px`);
        layer.appendChild(heart);
    }

    sceneRoot.appendChild(layer);
}

function initFinalStory() {
    const stage = document.getElementById('final-story-stage');
    const line = document.getElementById('final-story-line');
    const hint = document.getElementById('final-story-hint');
    if (!stage || !line || !hint) return;

    const lines = [
        'Như có nhớ hong',
        'Quà đó Phúc nói là gì',
        'là tặng sớm',
        'đúng ra hôm nay mới tặng nè',
        'nhưng nghĩ Như hong lấy đâu nên vậy đó',
        'thôi được rồi ha',
        'Happy Valentine'
    ];
    let step = 0;

    const render = () => {
        line.textContent = lines[step];
        hint.textContent = step === lines.length - 1 ? 'Chạm để xem lại từ đầu' : 'Chạm vào màn hình để tiếp tục';
        gsap.fromTo(line, { opacity: 0, y: 14, scale: 0.98 }, { opacity: 1, y: 0, scale: 1, duration: 0.4, ease: 'power2.out' });
    };

    const handleTap = () => {
        step = (step + 1) % lines.length;
        render();
    };

    stage.addEventListener('click', handleTap);
    render();

    storyCleanup = () => {
        stage.removeEventListener('click', handleTap);
    };
}

function initBackgroundMusic() {
    if (musicInitialized) return;
    musicInitialized = true;

    const toggleButton = document.getElementById('btn-music-toggle');
    if (toggleButton) {
        toggleButton.addEventListener('click', () => {
            if (!musicReady || !musicPlayer) return;
            if (musicPlaying) {
                musicPlayer.pauseVideo();
                musicPlaying = false;
                toggleButton.textContent = 'Nhạc: Tắt';
            } else {
                musicPlayer.playVideo();
                musicPlaying = true;
                toggleButton.textContent = 'Nhạc: Bật';
            }
        });
    }

    // Fallback in case autoplay is blocked: first user click will resume music.
    document.addEventListener(
        'click',
        () => {
            if (!musicReady || !musicPlayer || musicPlaying) return;
            musicPlayer.playVideo();
            musicPlaying = true;
            if (toggleButton) toggleButton.textContent = 'Nhạc: Bật';
        },
        { once: true }
    );
}

window.onYouTubeIframeAPIReady = function onYouTubeIframeAPIReady() {
    const host = document.getElementById('bgm-player');
    if (!host) return;

    musicPlayer = new YT.Player('bgm-player', {
        width: '1',
        height: '1',
        videoId: 'T7ksmtaVeOk',
        playerVars: {
            autoplay: 1,
            controls: 0,
            disablekb: 1,
            modestbranding: 1,
            rel: 0,
            playsinline: 1,
            mute: 1,
            loop: 1,
            playlist: 'T7ksmtaVeOk,v9L5EUtYuG8'
        },
        events: {
            onReady: () => {
                musicReady = true;
                // Start immediately when site loads.
                musicPlayer.mute();
                musicPlayer.playVideo();
                musicPlaying = true;
                const toggleButton = document.getElementById('btn-music-toggle');
                if (toggleButton) toggleButton.textContent = 'Nhạc: Bật';

                // Try to unmute after autoplay starts (may still be blocked by browser policy).
                setTimeout(() => {
                    try {
                        musicPlayer.unMute();
                        musicPlayer.setVolume(70);
                    } catch (error) {
                        // ignore browser autoplay restrictions
                    }
                }, 1200);
            },
            onStateChange: (event) => {
                const toggleButton = document.getElementById('btn-music-toggle');
                if (event.data === YT.PlayerState.PLAYING) {
                    musicPlaying = true;
                    if (toggleButton) toggleButton.textContent = 'Nhạc: Bật';
                } else if (event.data === YT.PlayerState.PAUSED || event.data === YT.PlayerState.ENDED) {
                    musicPlaying = false;
                    if (toggleButton) toggleButton.textContent = 'Nhạc: Tắt';
                }
            }
        }
    });
};

window.addEventListener('load', () => {
    initBackgroundMusic();
});

function initWishStory() {
    const stage = document.getElementById('wish-stage');
    const line = document.getElementById('wish-line-center');
    const hint = document.getElementById('wish-tap-hint');
    const calendar = document.querySelector('.wish-calendar');
    if (!stage || !line || !hint || !calendar) return;

    const messages = [
        'một năm thì có 365 ngày, 12 tháng, 52 tuần',
        'nhưng trong số đó ngày đặc biệt đối với Phúc nhất',
        'Là ngày 13 tháng 4'
    ];
    let step = 0;
    const finalStep = messages.length;

    const renderStep = () => {
        if (step < finalStep) {
            line.textContent = messages[step];
            line.classList.remove('hidden');
            calendar.classList.add('hidden');
            hint.textContent = 'Chạm vào màn hình để tiếp tục';

            gsap.fromTo(line, { opacity: 0, y: 18, scale: 0.98 }, { opacity: 1, y: 0, scale: 1, duration: 0.45, ease: 'power2.out' });
            return;
        }

        line.classList.add('hidden');
        calendar.classList.remove('hidden');
        hint.textContent = 'Chạm để xem lại từ đầu';
        gsap.fromTo(calendar, { opacity: 0, y: 14, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: 'power2.out' });
    };

    const handleTap = () => {
        step = (step + 1) % (finalStep + 1);
        renderStep();
    };

    stage.addEventListener('click', handleTap);
    renderStep();

    storyCleanup = () => {
        stage.removeEventListener('click', handleTap);
    };
}

function initBouquetScene() {
    const flowersHost = document.getElementById('bouquet-flowers');
    const stemsHost = document.getElementById('bouquet-stems');
    const stage = document.querySelector('.bouquet-stage');
    if (!flowersHost || !stemsHost || !stage) return;

    flowersHost.innerHTML = '';
    stemsHost.innerHTML = '';

    const flowerSources = [
        'img/flower1.png',
        'img/flower2.png',
        'img/flower3.png',
        'img/flower4.png',
        'img/flower5.png',
        'img/flower6.png'
    ];

    const layout = [
        { x: 34, y: 22, scale: 0.86, z: 3, rot: -16 },
        { x: 44, y: 20, scale: 0.94, z: 4, rot: -8 },
        { x: 55, y: 18, scale: 1.02, z: 5, rot: 0 },
        { x: 66, y: 20, scale: 0.95, z: 4, rot: 8 },
        { x: 75, y: 23, scale: 0.85, z: 3, rot: 14 },
        { x: 28, y: 30, scale: 0.82, z: 2, rot: -18 },
        { x: 39, y: 28, scale: 0.9, z: 4, rot: -12 },
        { x: 50, y: 27, scale: 1, z: 6, rot: -3 },
        { x: 61, y: 28, scale: 0.96, z: 5, rot: 5 },
        { x: 71, y: 30, scale: 0.88, z: 3, rot: 12 },
        { x: 33, y: 36, scale: 0.82, z: 3, rot: -14 },
        { x: 45, y: 35, scale: 0.9, z: 4, rot: -6 },
        { x: 56, y: 35, scale: 0.94, z: 5, rot: 2 },
        { x: 67, y: 36, scale: 0.88, z: 4, rot: 8 }
    ];

    layout.forEach((item, index) => {
        const flower = document.createElement('img');
        flower.className = 'bouquet-flower';
        flower.src = flowerSources[index % flowerSources.length];
        flower.alt = `Flower ${index + 1}`;
        flower.style.left = `${item.x}%`;
        flower.style.top = `${item.y}%`;
        flower.style.zIndex = String(10 + item.z);
        flower.style.transform = `translate(-50%, -50%) scale(${item.scale}) rotate(${item.rot}deg)`;
        flowersHost.appendChild(flower);

        const stem = document.createElement('span');
        stem.className = 'bouquet-stem';
        stem.style.left = `${50 + (item.x - 50) * 0.18}%`;
        stem.style.height = `${130 + item.z * 16}px`;
        stem.style.transform = `translateX(-50%) rotate(${(item.x - 50) * 0.2}deg)`;
        stem.style.zIndex = String(2 + Math.min(item.z, 3));
        stemsHost.appendChild(stem);
    });

    const flowers = Array.from(document.querySelectorAll('.bouquet-flower'));
    gsap.fromTo(stage, { opacity: 0, scale: 0.92, y: 20 }, { opacity: 1, scale: 1, y: 0, duration: 0.7, ease: 'power2.out' });

    flowers.forEach((flower, index) => {
        const delay = index * 0.06;
        gsap.fromTo(flower, { opacity: 0, y: 18 }, { opacity: 1, y: 0, delay, duration: 0.48, ease: 'power2.out' });
        gsap.to(flower, {
            y: `-=${4 + (index % 3)}`,
            duration: 2.2 + index * 0.12,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut'
        });
    });
}

function initCraneGameLogic() {
    const game = document.getElementById('crane-game-ui');
    const cable = document.getElementById('claw-cable');
    const claw = document.getElementById('claw');
    const result = document.getElementById('claw-result');
    const btnLeft = document.getElementById('btn-left');
    const btnRight = document.getElementById('btn-right');
    const btnAction = document.getElementById('btn-claw-action');
    const prizes = Array.from(document.querySelectorAll('.prize'));

    if (!game || !cable || !claw || !result || !btnLeft || !btnRight || !btnAction) return;

    let clawPos = 50;
    let moveInterval = null;
    let isDropping = false;

    const setClawPosition = (nextPos) => {
        clawPos = Math.max(8, Math.min(92, nextPos));
        claw.style.left = `${clawPos}%`;
        cable.style.left = `${clawPos}%`;
    };

    const startMove = (delta) => {
        if (isDropping) return;
        if (moveInterval) clearInterval(moveInterval);
        moveInterval = setInterval(() => setClawPosition(clawPos + delta), 40);
    };

    const stopMove = () => {
        if (!moveInterval) return;
        clearInterval(moveInterval);
        moveInterval = null;
    };

    const addHoldMoveListeners = (button, delta) => {
        button.addEventListener('mousedown', () => startMove(delta));
        button.addEventListener('mouseup', stopMove);
        button.addEventListener('mouseleave', stopMove);
        button.addEventListener('touchstart', (event) => {
            event.preventDefault();
            startMove(delta);
        }, { passive: false });
        button.addEventListener('touchend', stopMove);
    };

    const getClawCenterX = () => {
        const gameRect = game.getBoundingClientRect();
        return gameRect.left + (clawPos / 100) * gameRect.width;
    };

    const pickPrize = () => {
        const clawX = getClawCenterX();
        let nearest = null;
        let nearestDistance = Infinity;

        prizes.forEach((prize) => {
            if (prize.classList.contains('caught')) return;
            const prizeRect = prize.getBoundingClientRect();
            const prizeX = prizeRect.left + prizeRect.width / 2;
            const distance = Math.abs(clawX - prizeX);
            if (distance < nearestDistance) {
                nearestDistance = distance;
                nearest = prize;
            }
        });

        return nearestDistance <= 30 ? nearest : null;
    };

    const disableControls = (disabled) => {
        btnAction.disabled = disabled;
        btnLeft.disabled = disabled;
        btnRight.disabled = disabled;
    };

    const resetClaw = () => {
        claw.innerHTML = '<i class="fas fa-hand-holding-heart"></i>';
        setClawPosition(clawPos);
        claw.style.top = '15px';
        cable.style.height = '18px';
    };

    const runDrop = () => {
        if (isDropping) return;

        const remainingPrizes = prizes.filter((prize) => !prize.classList.contains('caught'));
        if (remainingPrizes.length === 0) {
            result.textContent = 'Bạn đã gắp hết quà rồi!';
            return;
        }

        isDropping = true;
        stopMove();
        disableControls(true);

        const dropDepth = game.clientHeight - 62;
        claw.style.top = `${dropDepth}px`;
        cable.style.height = `${Math.max(18, dropDepth - 3)}px`;

        setTimeout(() => {
            const pickedPrize = pickPrize();

            if (pickedPrize) {
                const icon = pickedPrize.dataset.icon;
                const color = pickedPrize.dataset.color || '#ff5f84';
                claw.innerHTML = `<i class="fas ${icon}" style="color:${color};"></i>`;
                pickedPrize.classList.add('caught');
            }

            claw.style.top = '15px';
            cable.style.height = '18px';

            setTimeout(() => {
                if (pickedPrize) {
                    renderClawPrizeResult(result, pickedPrize);
                } else {
                    result.innerHTML = '<p class="claw-miss-text">Suýt nữa trúng rồi, thử lại nhé!</p>';
                }

                disableControls(false);
                isDropping = false;

                setTimeout(resetClaw, 900);
            }, 720);
        }, 720);
    };

    addHoldMoveListeners(btnLeft, -1.6);
    addHoldMoveListeners(btnRight, 1.6);
    btnAction.addEventListener('click', runDrop);

    setClawPosition(50);
    resetClaw();
    result.textContent = 'Canh thẳng vào biểu tượng rồi bấm gắp.';
}

function renderClawPrizeResult(result, prize) {
    const type = prize.dataset.type;
    if (type === 'image') {
        const src = prize.dataset.src;
        const name = prize.dataset.name || 'Ảnh kỷ niệm';
        result.innerHTML = `
            <div class="claw-reward-card">
                <p class="claw-reward-title">Đã gắp được: ${name}</p>
                <img class="claw-reward-image" src="${src}" alt="${name}">
            </div>
        `;
        return;
    }

    const message = prize.dataset.message || `Tuyệt vời! Đã gắp được ${prize.dataset.name || 'một món quà'}.`;
    result.innerHTML = `
        <div class="claw-reward-card">
            <p class="claw-reward-title">Lời chúc</p>
            <p class="claw-reward-text">${message}</p>
        </div>
    `;
}
