import { createArcAura } from './arc-aura.js?v=2';

(() => {
    const dialog = document.getElementById('verse-gate');
    const canvas = document.getElementById('portal-energy');
    const trigger = document.getElementById('gate-enter-btn');
    const context = canvas?.getContext('2d');
    if (!dialog || !trigger || !context) return;

    const auraCanvas = document.getElementById('arc-aura');
    const aura = createArcAura(auraCanvas);
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const turn = Math.PI * 2;
    const colors = ['#7270df', '#8676f4', '#a9a7f7', '#c0b3ff'];
    let sparkCount = 0;
    let filamentCount = 0;
    let radius = 0;
    let rimGradient;
    let haloGradient;
    let frame = 0;
    let lastDraw = 0;
    let time = 0;
    let charge = 0;

    function fraction(value) {
        return value - Math.floor(value);
    }

    function noise(key) {
        return fraction(Math.sin(key * 127.1 + 19.2) * 43758.5453);
    }

    function point(angle, distance) {
        return { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance };
    }

    function resize() {
        aura?.resize();
        const width = canvas.clientWidth;
        if (!width) return;

        const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.65);
        canvas.width = Math.round(width * pixelRatio);
        canvas.height = canvas.width;
        radius = canvas.width / 2.56;
        sparkCount = width < 540 ? 31 : 45;
        filamentCount = width < 540 ? 9 : 14;

        context.setTransform(radius, 0, 0, radius, canvas.width / 2, canvas.height / 2);
        rimGradient = context.createConicGradient?.(-2.15, 0, 0)
            ?? context.createLinearGradient(-0.85, -0.85, 0.85, 0.85);
        rimGradient.addColorStop(0, '#e2dfff');
        rimGradient.addColorStop(0.15, '#7473df');
        rimGradient.addColorStop(0.36, '#6558e5');
        rimGradient.addColorStop(0.54, '#c4bcfe');
        rimGradient.addColorStop(0.72, '#6053db');
        rimGradient.addColorStop(0.92, '#9293ef');
        rimGradient.addColorStop(1, '#e2dfff');

        haloGradient = context.createRadialGradient(0, 0, 0.65, 0, 0, 1.26);
        haloGradient.addColorStop(0, '#28217d00');
        haloGradient.addColorStop(0.32, '#2f298f36');
        haloGradient.addColorStop(0.54, '#5249ce5e');
        haloGradient.addColorStop(0.74, '#3428932d');
        haloGradient.addColorStop(1, '#24207300');

        draw(time, charge);
    }

    function drawBoundary(seconds, power) {
        const distortion = 1 + power * 0.55;
        for (const lane of [0, 1, 2]) {
            const distance = [1, 0.974, 1.028][lane];
            const brightness = [0.88, 0.5, 0.28][lane];
            const width = [0.0035, 0.0024, 0.0017][lane];
            context.beginPath();
            for (let index = 0; index <= 196; index += 1) {
                const angle = index * turn / 196;
                const ripple = Math.sin(angle * 13 - seconds * 3.5 + lane) * 0.008
                    + Math.sin(angle * 31 + seconds * 6.1 - lane) * 0.005
                    + Math.sin(angle * 59 - seconds * 8.7) * 0.0028;
                const vertex = point(angle, distance + ripple * distortion);
                if (index === 0) context.moveTo(vertex.x, vertex.y);
                else context.lineTo(vertex.x, vertex.y);
            }
            context.closePath();

            context.strokeStyle = rimGradient;
            if (lane === 0) {
                context.globalAlpha = 0.27 + power * 0.13;
                context.lineWidth = 0.041;
                context.stroke();
                context.globalAlpha = 0.56;
                context.lineWidth = 0.013 + power * 0.004;
                context.stroke();
            }
            context.globalAlpha = brightness;
            context.lineWidth = width;
            context.stroke();
        }
    }

    function drawFilaments(seconds, power) {
        for (let index = 0; index < filamentCount; index += 1) {
            const seed = noise(index + 32);
            const angle = (index + seed * 0.72) * turn / filamentCount + seconds * 0.069;
            const span = 0.24 + noise(index + 85) * 0.35;
            const passage = fraction(seconds * (0.26 + 0.24 * seed) + seed);
            const pulse = Math.sin(Math.PI * passage);
            const distance = 0.905 + noise(index + 114) * 0.064;
            const color = colors[index % colors.length];
            const start = point(angle, distance + 0.014);
            const bend = point(angle + span * 0.55, distance - 0.044 - pulse * 0.014);
            const end = point(angle + span, distance + 0.017);
            const fade = context.createLinearGradient(start.x, start.y, end.x, end.y);
            fade.addColorStop(0, color + '00');
            fade.addColorStop(0.4, color);
            fade.addColorStop(0.66, color);
            fade.addColorStop(1, color + '00');

            context.beginPath();
            context.moveTo(start.x, start.y);
            context.quadraticCurveTo(bend.x, bend.y, end.x, end.y);
            context.strokeStyle = fade;
            context.lineWidth = 0.018;
            context.globalAlpha = pulse * 0.18;
            context.stroke();
            context.lineWidth = 0.003 + pulse * 0.002;
            context.globalAlpha = pulse * (0.45 + power * 0.16);
            context.stroke();

        }
    }

    function drawOrbit(seconds, power) {
        for (let arc = 0; arc < 4; arc += 1) {
            const direction = arc % 2 === 0 ? 1 : -1;
            const rhythm = seconds * (1.52 + arc * 0.14) + arc * 1.2;
            const pulse = 0.5 + 0.5 * Math.sin(rhythm);
            const speed = seconds * (0.49 + arc * 0.065) + Math.sin(rhythm * 0.72) * 0.17;
            const angle = speed * direction + arc * 1.65;
            const span = (0.31 + pulse * 0.26 + power * 0.16) * direction;
            const track = (arc % 2 === 0 ? 1.045 : 0.955) + Math.sin(rhythm * 0.84) * 0.017;
            const color = colors[arc];
            const tail = point(angle - span, track - 0.017);
            const bend = point(angle - span * 0.53, track + 0.035 + pulse * 0.02);
            const tip = point(angle, track + Math.cos(rhythm) * 0.013);
            const light = context.createLinearGradient(tail.x, tail.y, tip.x, tip.y);
            light.addColorStop(0, color + '00');
            light.addColorStop(0.32, color + '80');
            light.addColorStop(0.67, color);
            light.addColorStop(0.86, '#ebe6ff');
            light.addColorStop(1, color + '00');

            context.beginPath();
            context.moveTo(tail.x, tail.y);
            context.quadraticCurveTo(bend.x, bend.y, tip.x, tip.y);
            context.strokeStyle = light;
            context.lineWidth = 0.016 + pulse * 0.016;
            context.globalAlpha = 0.26 + pulse * 0.14 + power * 0.08;
            context.stroke();
            context.lineWidth = 0.0032 + pulse * 0.003;
            context.globalAlpha = 0.72 + pulse * 0.25;
            context.stroke();
        }
    }

    function drawFlares(seconds, power) {
        for (let spark = 0; spark < sparkCount; spark += 1) {
            const progress = seconds * (0.29 + noise(spark) * 0.28) + noise(spark + 10);
            const phase = fraction(progress);
            const angle = (spark / sparkCount + noise(spark + 100) * 0.13) * turn
                + phase * (noise(spark + 80) - 0.5) * 0.22;
            const distance = 0.968 + phase * (0.12 + power * 0.10);
            const head = point(angle, distance);
            const tail = point(angle - 0.022, distance - 0.016);
            context.beginPath();
            context.moveTo(tail.x, tail.y);
            context.lineTo(head.x, head.y);
            context.strokeStyle = colors[spark % colors.length];
            context.lineWidth = 0.002 + noise(spark) * 0.004;
            context.globalAlpha = Math.sin(Math.PI * phase) * (0.55 + power * 0.32);
            context.stroke();
        }

        for (let flare = 0; flare < 5; flare += 1) {
            const progress = seconds * (0.46 + flare * 0.035) + flare * 0.92;
            const phase = fraction(progress);
            const angle = noise(Math.floor(progress) + flare * 17) * turn;
            const envelope = Math.pow(Math.sin(Math.PI * phase), 3);
            context.beginPath();
            for (let joint = 0; joint <= 9; joint += 1) {
                const across = joint / 9;
                const distance = 1.01 + Math.sin(across * Math.PI) * (0.045 + power * 0.06)
                    + (noise(joint + flare * 16 + Math.floor(progress)) - 0.5) * 0.045 * envelope;
                const vertex = point(angle + across * (0.33 + power * 0.19), distance);
                if (joint === 0) context.moveTo(vertex.x, vertex.y);
                else context.lineTo(vertex.x, vertex.y);
            }
            context.strokeStyle = '#6559e5';
            context.globalAlpha = envelope * 0.32;
            context.lineWidth = 0.026;
            context.stroke();
            context.strokeStyle = '#d6ceff';
            context.globalAlpha = envelope * 0.92;
            context.lineWidth = 0.004 + power * 0.0015;
            context.stroke();
        }
    }

    function drawTunnel(seconds, power) {
        const opening = Math.max(0, (power - 0.5) * 2);
        if (opening === 0) return;

        for (let index = 0; index < 32; index += 1) {
            const seed = noise(440 + index);
            const phase = fraction(seconds * (0.91 + seed * 0.36) + seed);
            const angle = (index + seed * 0.7) * turn / 32;
            const distance = 0.22 + phase * 0.99;
            const head = point(angle, distance);
            const tail = point(angle - 0.052 * (1 - phase), Math.max(0.19, distance - 0.27 * phase));
            context.beginPath();
            context.moveTo(tail.x, tail.y);
            context.lineTo(head.x, head.y);
            context.lineWidth = 0.002 + phase * 0.0035;
            context.globalAlpha = Math.sin(Math.PI * phase) * opening * (0.4 + seed * 0.51);
            context.strokeStyle = colors[index % colors.length];
            context.stroke();
        }

        for (let wave = 0; wave < 3; wave += 1) {
            const phase = fraction(seconds * 0.95 + wave / 3);
            const angle = seconds * -0.78 + wave * 2.2;
            context.beginPath();
            context.arc(0, 0, 0.24 + phase * 0.91, angle, angle + 1.42);
            context.strokeStyle = '#aea2fa';
            context.lineWidth = 0.003 + phase * 0.006;
            context.globalAlpha = Math.sin(Math.PI * phase) * opening * 0.58;
            context.stroke();
        }
    }

    function draw(seconds, power) {
        if (!radius) return;

        aura?.draw(seconds, power);
        context.clearRect(-1.3, -1.3, 2.6, 2.6);
        context.globalCompositeOperation = 'source-over';
        context.globalAlpha = 0.82 + power * 0.18;
        context.fillStyle = haloGradient;
        context.fillRect(-1.26, -1.26, 2.52, 2.52);

        context.lineCap = 'round';
        context.lineJoin = 'round';
        context.globalCompositeOperation = 'lighter';
        drawFilaments(seconds, power);
        drawBoundary(seconds, power);
        drawOrbit(seconds, power);
        drawFlares(seconds, power);
        drawTunnel(seconds, power);
    }

    function tick(timestamp) {
        if (timestamp - lastDraw >= 22) {
            const elapsed = lastDraw ? Math.min((timestamp - lastDraw) / 1000, 0.065) : 0;
            lastDraw = timestamp;
            const opening = dialog.classList.contains('is-opening');
            const target = opening ? 1 : trigger.matches(':hover') ? 0.43 : 0;
            charge += (target - charge) * Math.min(elapsed * 9, 1);
            time += elapsed * (1 + charge * 1.7);
            draw(time, charge);
        }
        frame = requestAnimationFrame(tick);
    }

    function syncMotion() {
        if (!dialog.open || document.hidden || motion.matches) {
            if (frame) cancelAnimationFrame(frame);
            frame = 0;
            lastDraw = 0;
            if (dialog.open && !document.hidden) draw(time, 0);
            return;
        }

        if (!frame) {
            charge = 0;
            frame = requestAnimationFrame(tick);
        }
    }

    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    if (aura) resizeObserver.observe(auraCanvas);
    new MutationObserver(syncMotion).observe(dialog, { attributes: true, attributeFilter: ['open'] });
    document.addEventListener('visibilitychange', syncMotion);
    motion.addEventListener('change', syncMotion);
    syncMotion();
})();
