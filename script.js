const state = {
    currentScene: 'scene-intro',
    scenes: ['scene-intro', 'scene-album', 'scene-challenge', 'scene-3d'],
    photos: [
        { url: 'img/1.png', caption: 'Nét cười dịu dàng', fallback: 'Khoảnh khắc 1' },
        { url: 'img/2.png', caption: 'Rạng rỡ thật xinh', fallback: 'Khoảnh khắc 2' },
        { url: 'img/3.png', caption: 'Một ngày đáng nhớ', fallback: 'Khoảnh khắc 3' },
        { url: 'img/4.png', caption: 'Góc ảnh thật đẹp', fallback: 'Khoảnh khắc 4' },
        { url: 'img/5.png', caption: 'Khoảnh khắc nhẹ nhàng', fallback: 'Khoảnh khắc 5' },
        { url: 'img/6.png', caption: 'Valentine đặc biệt', fallback: 'Khoảnh khắc 6' }
    ]
};

function switchScene(sceneId) {
    const current = document.querySelector('.scene.active');
    const next = document.getElementById(sceneId);

    if (!next) return;
    state.currentScene = sceneId;

    if (current) {
        current.style.opacity = '0';
        setTimeout(() => {
            current.classList.remove('active');
            next.classList.add('active');
            setTimeout(() => {
                next.style.opacity = '1';
                handleSceneInit(sceneId);
            }, 50);
        }, 900);
    } else {
        next.classList.add('active');
        next.style.opacity = '1';
        handleSceneInit(sceneId);
    }
}

function handleSceneInit(sceneId) {
    if (sceneId === 'scene-album') {
        initAlbum();
    } else if (sceneId === 'scene-challenge') {
        initChallenge();
    } else if (sceneId === 'scene-3d') {
        initThreeScene();
    }
}

let currentPhotoIdx = 0;

function initAlbum() {
    const stack = document.getElementById('album-stack');
    if (!stack) return;

    currentPhotoIdx = 0;
    stack.innerHTML = '';

    state.photos.forEach((photo, i) => {
        const card = document.createElement('div');
        card.className = 'photo-card';
        card.style.zIndex = String(state.photos.length - i);
        card.innerHTML = `
            <img src="${photo.url}" alt="Khánh Như">
            <div class="photo-caption">${photo.caption}</div>
        `;

        const image = card.querySelector('img');
        image.addEventListener('error', () => {
            if (card.classList.contains('fallback-photo')) return;
            card.classList.add('fallback-photo');

            const fallback = document.createElement('div');
            fallback.className = 'photo-fallback';
            fallback.textContent = photo.fallback || 'Khoảnh khắc đẹp';
            card.insertBefore(fallback, card.querySelector('.photo-caption'));
        });

        stack.appendChild(card);
    });
}

document.getElementById('btn-album-next').addEventListener('click', () => {
    const cards = document.querySelectorAll('.photo-card');
    if (currentPhotoIdx >= cards.length) return;

    const card = cards[currentPhotoIdx];
    card.style.transform = 'translateX(-150%) rotate(-18deg)';
    card.style.opacity = '0';
    currentPhotoIdx += 1;

    if (currentPhotoIdx === cards.length) {
        setTimeout(() => switchScene('scene-challenge'), 700);
    }
});

document.getElementById('btn-intro-next').addEventListener('click', () => {
    switchScene('scene-album');
});

window.addEventListener('load', () => {
    const intro = document.getElementById('scene-intro');
    if (intro) intro.style.opacity = '1';
});
