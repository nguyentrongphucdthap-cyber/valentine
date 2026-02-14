function initChallenge() {
    const container = document.getElementById('grid-container');
    const overlay = document.getElementById('success-overlay');
    const bigHeart = document.querySelector('.big-heart');

    if (!container || !overlay) return;

    overlay.classList.add('hidden');
    overlay.style.overflow = 'visible';
    if (bigHeart) {
        bigHeart.style.transform = 'scale(1)';
        bigHeart.style.opacity = '1';
    }

    container.innerHTML = '';

    const heartPattern = [
        [0, 1, 1, 0, 0, 0, 1, 1, 0, 0],
        [1, 1, 1, 1, 0, 1, 1, 1, 1, 0],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [0, 1, 1, 1, 1, 1, 1, 1, 1, 0],
        [0, 0, 1, 1, 1, 1, 1, 1, 0, 0],
        [0, 0, 0, 1, 1, 1, 1, 0, 0, 0],
        [0, 0, 0, 0, 1, 1, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
    ];

    let bricksToHit = 0;
    heartPattern.forEach((row) => row.forEach((cell) => {
        if (cell) bricksToHit += 1;
    }));

    let hitCount = 0;

    for (let r = 0; r < 10; r += 1) {
        for (let c = 0; c < 10; c += 1) {
            const brick = document.createElement('div');
            brick.className = 'grid-brick';

            const isHeart = heartPattern[r][c] === 1;
            if (isHeart) brick.classList.add('hint');

            brick.addEventListener('click', () => {
                if (brick.classList.contains('active')) return;

                if (isHeart) {
                    brick.classList.add('active');
                    hitCount += 1;
                    gsap.to(brick, { scale: 1.15, duration: 0.1, yoyo: true, repeat: 1 });

                    if (hitCount === bricksToHit) {
                        setTimeout(showSuccess, 450);
                    }
                } else {
                    gsap.to(brick, { x: 4, duration: 0.05, yoyo: true, repeat: 3 });
                    brick.style.background = '#2a1a21';
                }
            });

            container.appendChild(brick);
        }
    }
}

function showSuccess() {
    const overlay = document.getElementById('success-overlay');
    if (!overlay) return;

    overlay.classList.remove('hidden');
    gsap.fromTo('#success-overlay', { opacity: 0 }, { opacity: 1, duration: 0.6 });
    gsap.from('.big-heart', { scale: 0, rotation: 180, duration: 0.9, ease: 'back.out(1.7)' });
}

document.getElementById('btn-challenge-next').addEventListener('click', () => {
    const heart = document.querySelector('.big-heart');
    if (!heart) {
        switchScene('scene-3d');
        return;
    }

    gsap.to(heart, {
        scale: 50,
        opacity: 0,
        duration: 1.35,
        ease: 'power2.inOut',
        onStart: () => {
            const overlay = document.getElementById('success-overlay');
            if (overlay) overlay.style.overflow = 'hidden';
        },
        onComplete: () => {
            switchScene('scene-3d');
        }
    });
});
