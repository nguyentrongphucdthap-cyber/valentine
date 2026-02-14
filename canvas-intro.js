const canvas = document.getElementById('intro-canvas');
const ctx = canvas.getContext('2d');
const btnNext = document.getElementById('btn-intro-next');

let particles = [];
let animationDone = false;
let startTime = null;

function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    initParticles();
}

let resizeTimeout;
window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(resize, 200);
});

class Particle {
    constructor(x, y) {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.baseX = x;
        this.baseY = y;
        this.size = Math.random() * 2 + 1;
        this.color = '#ff6a88';
        this.ease = 0.045 + Math.random() * 0.05;
        this.angle = Math.random() * Math.PI * 2;
        this.floatSpeed = Math.random() * 0.02 + 0.01;
    }

    draw() {
        ctx.fillStyle = this.color;
        ctx.beginPath();
        const x = this.x;
        const y = this.y;
        const s = this.size * 2;
        ctx.moveTo(x, y + s / 4);
        ctx.quadraticCurveTo(x, y, x + s / 2, y);
        ctx.quadraticCurveTo(x + s, y, x + s, y + s / 4);
        ctx.quadraticCurveTo(x + s, y + s / 2, x + s / 2, y + s * 0.75);
        ctx.quadraticCurveTo(x, y + s / 2, x, y + s / 4);
        ctx.fill();
    }

    update() {
        this.x += (this.baseX - this.x) * this.ease;
        this.y += (this.baseY - this.y) * this.ease;

        if (animationDone) {
            this.angle += this.floatSpeed;
            this.x += Math.cos(this.angle) * 0.28;
            this.y += Math.sin(this.angle) * 0.28;
        }
    }
}

function initParticles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const lineOneSize = Math.min(canvas.width / 10, 82);
    const lineTwoSize = Math.min(canvas.width / 8, 98);

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';

    ctx.font = `600 ${lineOneSize}px 'Sora'`;
    ctx.textBaseline = 'bottom';
    ctx.fillText('Happy Valentine', canvas.width / 2, canvas.height / 2 - 18);

    ctx.font = `700 ${lineTwoSize}px 'Dancing Script'`;
    ctx.textBaseline = 'top';
    ctx.fillText('Khánh Như', canvas.width / 2, canvas.height / 2 + 16);

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    particles = [];

    const gap = Math.max(3, Math.floor(canvas.width / 360));

    for (let y = 0; y < imageData.height; y += gap) {
        for (let x = 0; x < imageData.width; x += gap) {
            const index = (y * imageData.width + x) * 4;
            if (imageData.data[index + 3] > 128) {
                particles.push(new Particle(x, y));
            }
        }
    }
}

function animate(timestamp) {
    if (!startTime) startTime = timestamp;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    particles.forEach((particle) => {
        particle.update();
        particle.draw();
    });

    if (!animationDone && timestamp - startTime > 3000) {
        animationDone = true;
        if (btnNext.classList.contains('hidden')) {
            btnNext.classList.remove('hidden');
            gsap.fromTo(btnNext, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.9, ease: 'back.out(1.6)' });
        }
    }

    requestAnimationFrame(animate);
}

setTimeout(() => {
    resize();
    requestAnimationFrame(animate);
}, 350);
