/* ==========================================================================
   Sony WH-1000XM6 Cinematic Scrollytelling Core Engine
   ========================================================================== */

// Constants and State Variables
const frameCount = 240;
const images = [];
let loadedCount = 0;
let currentFrame = 0;
let targetFrame = 0;
let backgroundColors = [];

// DOM Elements
const canvas = document.getElementById('canvas-player');
const ctx = canvas.getContext('2d');
const loader = document.getElementById('loader');
const loaderPercent = document.getElementById('loader-percent');
const loaderBarFill = document.getElementById('loader-bar-fill');
const loaderFrameCount = document.getElementById('loader-frame-count');
const loaderStatusText = document.getElementById('loader-status-text');
const loaderProgressCircle = document.getElementById('loader-progress-circle');

const navbar = document.getElementById('navbar');
const hotspotsOverlay = document.getElementById('hotspots-overlay');
const hotspotDrawer = document.getElementById('hotspot-drawer');

// HUD Inputs
const diagState = document.getElementById('diag-state');
const diagAnc = document.getElementById('diag-anc');
const diagAudio = document.getElementById('diag-audio');
const diagPower = document.getElementById('diag-power');
const diagFrame = document.getElementById('diag-frame');
const chapterItems = document.querySelectorAll('.chapter-item');

// Story Blocks
const storyBlocks = document.querySelectorAll('.story-block');

// Hotspot Detail Database
const hotspotDetails = {
    transducer: {
        title: "40mm Carbon Dome Transducer",
        category: "ACOUSTIC TRANSDUCTION",
        type: "Dynamic / Closed",
        dim: "40 mm Diameter",
        desc: "Features a liquid crystal polymer (LCP) diaphragm reinforced with carbon fiber. Delivers ultra-low distortion, high efficiency, and extended high-frequency response up to 50 kHz for true high-resolution wireless audio.",
        drawType: "circle"
    },
    processor: {
        title: "Dual V3 Noise Cancelling Processors",
        category: "SIGNAL INTEGRITY & ANC",
        type: "Sony V3 Custom",
        dim: "Dual-Core 7nm",
        desc: "Processes audio inputs from 8 microphones simultaneously, running active noise cancellation loops 40,000 times per second to neutralize high-frequency and transient urban ambient noises.",
        drawType: "grid"
    },
    cushion: {
        title: "Orthogonal Fit Pressure-Free Cushions",
        category: "ERGONOMIC SYSTEM",
        type: "Memory Foam",
        dim: "Adaptive Contour",
        desc: "Constructed from low-resiliency thermo-foamed polyurethane wrapped in smooth synthetic leather. Matches the user's cranial anatomy to establish a perfect acoustic seal without applying excess pressure.",
        drawType: "deform"
    },
    battery: {
        title: "High-Density Lithium-Polymer Battery",
        category: "POWER ARCHITECTURE",
        type: "Li-Po Dual-Cell",
        dim: "1200 mAh Total",
        desc: "Dual energy packs split across the left and right ear cups to balance weight distribution. Achieves up to 45 hours of playback with ANC active, supporting super-charging (5 hours of play on a 3-minute charge).",
        drawType: "battery"
    }
};

// SVG Drawer Lines Config (relative points on canvas images for frame 160)
// This lets us draw neat dotted lines from the hotspots to the sidebar drawer when open.
let activeHotspotId = null;
let miniCanvasAnimationId = null;
const miniCanvas = document.getElementById('drawer-spec-canvas');
const miniCtx = miniCanvas.getContext('2d');

/* ==========================================================================
   Background Colors Initialization
   ========================================================================== */
function initBackgroundColors() {
    fetch('background_colors.json')
        .then(res => res.json())
        .then(data => {
            backgroundColors = data;
        })
        .catch(err => {
            console.warn("Could not fetch background colors, compiling fallback gradient...");
            backgroundColors = Array.from({ length: frameCount }, (_, i) => {
                const frame = i + 1;
                if (frame < 40) return '#000000';
                if (frame < 80) {
                    const t = (frame - 40) / 40;
                    const val = Math.round(t * 5);
                    return `rgb(${val}, ${val}, ${val})`;
                }
                if (frame < 120) return '#050505';
                if (frame < 160) {
                    const t = (frame - 120) / 40;
                    const r = Math.round(5 + t * 9);
                    const g = Math.round(5 + t * 13);
                    const b = Math.round(5 + t * 16);
                    return `rgb(${r}, ${g}, ${b})`;
                }
                if (frame < 180) {
                    const t = (frame - 160) / 20;
                    const r = Math.round(14 - t * 2);
                    const g = Math.round(18 - t * 6);
                    const b = Math.round(21 - t * 7);
                    return `rgb(${r}, ${g}, ${b})`;
                }
                if (frame < 220) {
                    const t = (frame - 180) / 40;
                    const r = Math.round(12 - t * 6);
                    const g = Math.round(12 - t * 6);
                    const b = Math.round(14 - t * 6);
                    return `rgb(${r}, ${g}, ${b})`;
                }
                const t = (frame - 220) / 20;
                const val = Math.round(6 * (1 - t));
                return `rgb(${val}, ${val}, ${val})`;
            });
        });
}

/* ==========================================================================
   Image Preloading System
   ========================================================================== */
function preloadImages() {
    for (let i = 1; i <= frameCount; i++) {
        const img = new Image();
        img.onload = () => {
            loadedCount++;
            updateLoaderProgress(loadedCount);
            if (loadedCount === frameCount) {
                onAllImagesLoaded();
            }
        };
        img.onerror = () => {
            loadedCount++;
            updateLoaderProgress(loadedCount);
            if (loadedCount === frameCount) {
                onAllImagesLoaded();
            }
        };
        img.src = `ezgif-623fb06473af8705-jpg/ezgif-frame-${String(i).padStart(3, '0')}.jpg`;
        images.push(img);
    }
}

function updateLoaderProgress(count) {
    const percent = Math.round((count / frameCount) * 100);
    loaderPercent.innerText = `${percent}%`;
    loaderFrameCount.innerText = `${count} / ${frameCount} FRAMES`;
    loaderBarFill.style.width = `${percent}%`;

    // Circular ring offset
    const circumference = 2 * Math.PI * 45; // 45 is radius in HTML SVG
    const offset = circumference - (percent / 100) * circumference;
    loaderProgressCircle.style.strokeDashoffset = offset;

    // Creative feedback
    if (percent < 20) {
        loaderStatusText.innerText = "INITIALIZING ACOUSTICS ENGINE...";
    } else if (percent < 45) {
        loaderStatusText.innerText = "DECRYPTING CAD Blueprints...";
    } else if (percent < 70) {
        loaderStatusText.innerText = "COMPILING TRANSDUCER GEOMETRY...";
    } else if (percent < 90) {
        loaderStatusText.innerText = "LOADING SYNTHETIC SPECTRUMS...";
    } else {
        loaderStatusText.innerText = "SYSTEM REVEAL INITIATED.";
    }
}

function onAllImagesLoaded() {
    setTimeout(() => {
        loader.classList.add('loaded');
        document.body.style.overflow = "auto";
        handleScroll();
        currentFrame = targetFrame;
        requestAnimationFrame(updateLoop);
    }, 800);
}

/* ==========================================================================
   Canvas Drawing Loop
   ========================================================================== */
function drawFrame(frameIndex) {
    const img = images[frameIndex];
    if (!img || img.width === 0 || img.height === 0) return;

    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = window.devicePixelRatio || 1;

    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        ctx.resetTransform();
        ctx.scale(dpr, dpr);
    }

    ctx.clearRect(0, 0, w, h);

    const imgW = img.width;
    const imgH = img.height;
    const imgRatio = imgW / imgH;
    const canvasRatio = w / h;

    let drawW, drawH, drawX, drawY;

    // Fit image inside canvas using contain to avoid headphones being cropped
    if (imgRatio > canvasRatio) {
        drawW = w;
        drawH = w / imgRatio;
        drawX = 0;
        drawY = (h - drawH) / 2;
    } else {
        drawH = h;
        drawW = h * imgRatio;
        drawX = (w - drawW) / 2;
        drawY = 0;
    }

    ctx.drawImage(img, drawX, drawY, drawW, drawH);

    // Update container backgrounds dynamically for seamless blending
    const color = backgroundColors[frameIndex] || '#000000';
    document.getElementById('sticky-wrapper').style.backgroundColor = color;
    document.body.style.backgroundColor = color;
}

/* ==========================================================================
   HUD Panel Updates
   ========================================================================== */
function updateHUD(frameIndex) {
    // Sequence Frame
    diagFrame.innerText = `${String(frameIndex + 1).padStart(3, '0')} / ${frameCount}`;

    // Dynamic HUD stats shifts
    if (frameIndex < 60) {
        diagState.innerText = "STANDBY // MONITORING";
        diagState.className = "diag-value glow-green";
        diagAnc.innerText = "ANC: SYSTEM STANDBY";
        diagAnc.style.color = "var(--text-secondary)";
        updateChapterIndicator(1);
    } else if (frameIndex < 120) {
        diagState.innerText = "DECONSTRUCTING CORE...";
        diagState.className = "diag-value";
        diagState.style.color = "#ffaa00";
        diagAnc.innerText = "ANC: INVERTING... -12dB";
        diagAnc.style.color = "#ffaa00";
        updateChapterIndicator(2);
    } else if (frameIndex < 175) {
        diagState.innerText = "EXPLODED BLUEPRINT DATA";
        diagState.className = "diag-value";
        diagState.style.color = "var(--accent-blue)";
        diagAnc.innerText = "ANC: CALIBRATED -48dB";
        diagAnc.style.color = "var(--accent-blue)";
        updateChapterIndicator(3);
    } else if (frameIndex < 215) {
        diagState.innerText = "SYNTHESIZING ACOUSTICS";
        diagState.className = "diag-value";
        diagState.style.color = "#a855f7";
        diagAnc.innerText = "ANC: SYNTHESIS CHECK";
        diagAnc.style.color = "#a855f7";
        updateChapterIndicator(4);
    } else {
        diagState.innerText = "ONLINE // SYNTHESIZED";
        diagState.className = "diag-value glow-green";
        diagAnc.innerText = "ANC: MAX ON (-48dB)";
        diagAnc.style.color = "var(--accent-green)";
        updateChapterIndicator(5);
    }
}

function updateChapterIndicator(chapterNum) {
    chapterItems.forEach(item => {
        if (parseInt(item.getAttribute('data-chapter')) === chapterNum) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });
}

/* ==========================================================================
   Storytelling Text Updates
   ========================================================================== */
function updateStoryBlocks(frameIndex) {
    storyBlocks.forEach(block => block.classList.remove('active'));

    // Decouple story overlay completely on final reveal so CTA has focus
    if (frameIndex >= 210) {
        return; // All text blocks hidden
    }

    if (frameIndex < 60) {
        document.getElementById('story-1').classList.add('active');
    } else if (frameIndex < 120) {
        document.getElementById('story-2').classList.add('active');
    } else if (frameIndex < 180) {
        document.getElementById('story-3').classList.add('active');
    } else {
        document.getElementById('story-4').classList.add('active');
    }
}

/* ==========================================================================
   Interactive Hotspots
   ========================================================================== */
function updateHotspots(frameIndex) {
    // Hotspots only show in Chapter 3 (Exploded blueprint mode, frames 120 to 175)
    if (frameIndex >= 120 && frameIndex <= 175) {
        hotspotsOverlay.classList.add('active');
        drawHotspotLines();
    } else {
        hotspotsOverlay.classList.remove('active');
        closeDrawer();
    }
}

function drawHotspotLines() {
    const svg = document.getElementById('hotspot-lines-svg');
    svg.innerHTML = ''; // Clear existing paths

    if (!activeHotspotId) return;

    // Get current active dot coordinate
    const activeDot = document.getElementById(`hotspot-${activeHotspotId}`);
    if (!activeDot) return;

    const dotRect = activeDot.getBoundingClientRect();
    const svgRect = svg.getBoundingClientRect();

    // Center of the dot relative to the SVG container
    const dotX = dotRect.left - svgRect.left + dotRect.width / 2;
    const dotY = dotRect.top - svgRect.top + dotRect.height / 2;

    // Drawer line target point (we draw line to the right edge towards the drawer)
    // The drawer is at clientWidth - drawerWidth, so let's draw it towards the left border of the drawer
    const drawerX = svgRect.width - (hotspotDrawer.classList.contains('open') ? 350 : 0);
    const drawerY = svgRect.height / 2;

    // Create an elegant glowing polyline
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");

    // Draw a neat horizontal step line: Start -> Horizontal -> Diagonal -> Drawer
    const midX = dotX + (drawerX - dotX) * 0.4;
    const d = `M ${dotX} ${dotY} L ${midX} ${dotY} L ${midX + 50} ${drawerY} L ${drawerX} ${drawerY}`;

    path.setAttribute('d', d);
    path.setAttribute('class', 'hotspot-line-path active');
    svg.appendChild(path);
}

// Bind click handlers to hotspots
document.querySelectorAll('.hotspot-dot').forEach(dot => {
    dot.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        openDrawer(id);
    });
});

function openDrawer(id) {
    activeHotspotId = id;
    const data = hotspotDetails[id];
    if (!data) return;

    // Fill content
    document.getElementById('drawer-category').innerText = data.category;
    document.getElementById('drawer-title').innerText = data.title;
    document.getElementById('drawer-spec-type').innerText = data.type;
    document.getElementById('drawer-spec-dim').innerText = data.dim;
    document.getElementById('drawer-desc').innerText = data.desc;

    // Open panel
    hotspotDrawer.classList.add('open');

    // Trigger SVG redraw
    drawHotspotLines();

    // Start Mini-Canvas technical drawing animation
    startMiniCanvasAnimation(data.drawType);
}

function closeDrawer() {
    activeHotspotId = null;
    hotspotDrawer.classList.remove('open');

    const svg = document.getElementById('hotspot-lines-svg');
    if (svg) svg.innerHTML = ''; // Clear SVG lines

    stopMiniCanvasAnimation();
}

document.getElementById('drawer-close').addEventListener('click', closeDrawer);

/* ==========================================================================
   Hotspot Blueprint Animations (Mini Canvas)
   ========================================================================== */
function startMiniCanvasAnimation(drawType) {
    stopMiniCanvasAnimation();

    const w = miniCanvas.clientWidth;
    const h = miniCanvas.clientHeight;
    miniCanvas.width = w;
    miniCanvas.height = h;

    let angle = 0;
    let scanY = 0;
    let scanDirection = 1;
    let waveOffset = 0;
    let particles = Array.from({ length: 30 }, () => ({
        x: Math.random() * w,
        y: h - Math.random() * 20 - 20,
        speed: 0.5 + Math.random() * 1.5,
        size: 1 + Math.random() * 2,
        opacity: Math.random()
    }));

    function animLoop() {
        miniCtx.fillStyle = '#020203';
        miniCtx.fillRect(0, 0, w, h);

        // Draw Blueprint Grid
        miniCtx.strokeStyle = 'rgba(0, 80, 255, 0.05)';
        miniCtx.lineWidth = 1;
        const gridSize = 15;
        for (let x = 0; x < w; x += gridSize) {
            miniCtx.beginPath();
            miniCtx.moveTo(x, 0);
            miniCtx.lineTo(x, h);
            miniCtx.stroke();
        }
        for (let y = 0; y < h; y += gridSize) {
            miniCtx.beginPath();
            miniCtx.moveTo(0, y);
            miniCtx.lineTo(w, y);
            miniCtx.stroke();
        }

        // Apply Technical Style
        miniCtx.strokeStyle = 'rgba(0, 80, 255, 0.7)';
        miniCtx.shadowColor = 'rgba(0, 80, 255, 0.5)';
        miniCtx.shadowBlur = 8;
        miniCtx.lineWidth = 2;

        const centerX = w / 2;
        const centerY = h / 2;

        if (drawType === 'circle') {
            // Draw Transducer
            angle += 0.015;

            // Concentric rings
            miniCtx.beginPath();
            miniCtx.arc(centerX, centerY, 55, 0, Math.PI * 2);
            miniCtx.stroke();

            miniCtx.strokeStyle = 'rgba(0, 80, 255, 0.4)';
            miniCtx.beginPath();
            miniCtx.arc(centerX, centerY, 35, 0, Math.PI * 2);
            miniCtx.stroke();

            // Spokes
            miniCtx.strokeStyle = 'rgba(0, 80, 255, 0.6)';
            for (let i = 0; i < 8; i++) {
                const spAngle = angle + (i * Math.PI / 4);
                miniCtx.beginPath();
                miniCtx.moveTo(centerX + Math.cos(spAngle) * 15, centerY + Math.sin(spAngle) * 15);
                miniCtx.lineTo(centerX + Math.cos(spAngle) * 55, centerY + Math.sin(spAngle) * 55);
                miniCtx.stroke();
            }

            // Central dome
            miniCtx.fillStyle = 'rgba(0, 80, 255, 0.2)';
            miniCtx.beginPath();
            miniCtx.arc(centerX, centerY, 15, 0, Math.PI * 2);
            miniCtx.fill();
            miniCtx.stroke();

        } else if (drawType === 'grid') {
            // Draw Microchip
            scanY += scanDirection * 0.8;
            if (scanY > h - 40 || scanY < 20) scanDirection *= -1;

            const boxW = 80;
            const boxH = 80;
            const rx = centerX - boxW / 2;
            const ry = centerY - boxH / 2;

            // Circuit nodes outer lines
            miniCtx.strokeStyle = 'rgba(0, 80, 255, 0.3)';
            for (let i = 0; i < 4; i++) {
                const dy = ry + 15 + i * 16;
                // left connections
                miniCtx.beginPath();
                miniCtx.moveTo(rx - 25, dy);
                miniCtx.lineTo(rx, dy);
                miniCtx.stroke();
                // right connections
                miniCtx.beginPath();
                miniCtx.moveTo(rx + boxW, dy);
                miniCtx.lineTo(rx + boxW + 25, dy);
                miniCtx.stroke();
            }

            // Core chip body
            miniCtx.strokeStyle = 'rgba(0, 80, 255, 0.8)';
            miniCtx.fillStyle = 'rgba(0, 80, 255, 0.05)';
            miniCtx.beginPath();
            miniCtx.rect(rx, ry, boxW, boxH);
            miniCtx.fill();
            miniCtx.stroke();

            // Inner silicon detail
            miniCtx.beginPath();
            miniCtx.rect(rx + 15, ry + 15, boxW - 30, boxH - 30);
            miniCtx.stroke();

            // Scanning laser line
            miniCtx.strokeStyle = 'rgba(0, 255, 102, 0.8)';
            miniCtx.shadowColor = 'rgba(0, 255, 102, 0.6)';
            miniCtx.beginPath();
            miniCtx.moveTo(20, scanY);
            miniCtx.lineTo(w - 20, scanY);
            miniCtx.stroke();

        } else if (drawType === 'deform') {
            // Draw Orthogonal deform ear cushions
            waveOffset += 0.05;
            miniCtx.beginPath();

            const cRadiusX = 40;
            const cRadiusY = 60;

            // Draw contour path with micro deformation waves
            for (let a = 0; a <= Math.PI * 2 + 0.1; a += 0.05) {
                const radMod = 1 + Math.sin(a * 8 + waveOffset) * 0.03;
                const dx = centerX + Math.cos(a) * cRadiusX * radMod;
                const dy = centerY + Math.sin(a) * cRadiusY * radMod;
                if (a === 0) miniCtx.moveTo(dx, dy);
                else miniCtx.lineTo(dx, dy);
            }
            miniCtx.stroke();

            // Inner cushion opening
            miniCtx.strokeStyle = 'rgba(0, 80, 255, 0.3)';
            miniCtx.beginPath();
            for (let a = 0; a <= Math.PI * 2 + 0.1; a += 0.05) {
                const radMod = 1 + Math.cos(a * 6 - waveOffset) * 0.02;
                const dx = centerX + Math.cos(a) * (cRadiusX - 15) * radMod;
                const dy = centerY + Math.sin(a) * (cRadiusY - 20) * radMod;
                if (a === 0) miniCtx.moveTo(dx, dy);
                else miniCtx.lineTo(dx, dy);
            }
            miniCtx.stroke();

        } else if (drawType === 'battery') {
            // Battery cells filling
            const batW = 40;
            const batH = 75;
            const batX = centerX - batW / 2;
            const batY = centerY - batH / 2;

            // Outer cell tube
            miniCtx.strokeStyle = 'rgba(0, 80, 255, 0.7)';
            miniCtx.beginPath();
            miniCtx.rect(batX, batY, batW, batH);
            // Cap
            miniCtx.moveTo(centerX - 8, batY);
            miniCtx.lineTo(centerX - 8, batY - 5);
            miniCtx.lineTo(centerX + 8, batY - 5);
            miniCtx.lineTo(centerX + 8, batY);
            miniCtx.stroke();

            // Render bubbles/particles flowing up
            miniCtx.shadowColor = 'rgba(0, 255, 102, 0.6)';
            miniCtx.fillStyle = 'rgba(0, 255, 102, 0.6)';
            particles.forEach(p => {
                p.y -= p.speed;
                if (p.y < batY + 10) {
                    p.y = batY + batH - 10;
                    p.x = batX + 5 + Math.random() * (batW - 10);
                }
                miniCtx.beginPath();
                miniCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                miniCtx.fill();
            });

            // Charge line level
            miniCtx.strokeStyle = 'rgba(0, 255, 102, 0.8)';
            miniCtx.beginPath();
            miniCtx.moveTo(batX, batY + 25);
            miniCtx.lineTo(batX + batW, batY + 25);
            miniCtx.stroke();
        }

        // Render Holographic technical text readouts
        miniCtx.fillStyle = 'rgba(0, 80, 255, 0.45)';
        miniCtx.font = '8px "Share Tech Mono"';
        miniCtx.shadowBlur = 0;
        const currentTick = angle || waveOffset;
        miniCtx.fillText(`NODE_ADDR: 0x${Math.floor(Math.sin(currentTick * 2) * 1000 + 4096).toString(16).toUpperCase()}`, 12, 20);
        miniCtx.fillText(`REF_FREQ: ${(48.0 + Math.sin(currentTick) * 2.4).toFixed(3)} MHz`, 12, 32);
        miniCtx.fillText(`DIAG_STAT: SCANNING_OK`, 12, 44);

        const binText = "10010110 00101100 11010101 11001110 01101001";
        const len = Math.floor(((currentTick % Math.PI) / Math.PI) * binText.length);
        miniCtx.fillText(`DAT_FEED: ${binText.substring(0, len)}`, 12, 56);

        // Reset shadow
        miniCtx.shadowBlur = 0;
        miniCanvasAnimationId = requestAnimationFrame(animLoop);
    }

    animLoop();
}

function stopMiniCanvasAnimation() {
    if (miniCanvasAnimationId) {
        cancelAnimationFrame(miniCanvasAnimationId);
        miniCanvasAnimationId = null;
    }
}

/* ==========================================================================
   Web Audio Simulator Engine & Visualizer
   ========================================================================== */
let audioCtx = null;
let humOsc1 = null;
let humOsc2 = null;
let whiteNoise = null;
let noiseGain = null;
let lowpassFilter = null;
let masterGain = null;
let isAudioInitialized = false;
let isSimulatorPlaying = false;
let isAncOn = false;

const soundscapeBody = document.getElementById('soundscape-body');
const soundscapeToggle = document.getElementById('soundscape-toggle');
const soundIconAnim = document.getElementById('sound-icon-anim');

const ancBtnOff = document.getElementById('anc-btn-off');
const ancBtnOn = document.getElementById('anc-btn-on');
const visCanvas = document.getElementById('soundscape-visualizer');
const visCtx = visCanvas.getContext('2d');
let visAnimationId = null;

// Initialize sound context
function initAudio() {
    if (isAudioInitialized) return;

    // Web Audio API Polyfill
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContextClass();

    // Create Oscillators for deep low-end humming (60Hz engine drone)
    humOsc1 = audioCtx.createOscillator();
    humOsc1.type = 'sawtooth';
    humOsc1.frequency.value = 58;

    humOsc2 = audioCtx.createOscillator();
    humOsc2.type = 'sine';
    humOsc2.frequency.value = 116;

    // Low pass filter to keep it deep and rumbling
    const droneLowpass = audioCtx.createBiquadFilter();
    droneLowpass.type = 'lowpass';
    droneLowpass.frequency.value = 130;

    // Combine drones
    const droneGain = audioCtx.createGain();
    droneGain.gain.value = 0.25;

    humOsc1.connect(droneLowpass);
    humOsc2.connect(droneLowpass);
    droneLowpass.connect(droneGain);

    // Create White Noise buffer for ambient wind/rushing sound
    const bufferSize = 2 * audioCtx.sampleRate;
    const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const outputBuffer = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
        outputBuffer[i] = Math.random() * 2 - 1;
    }

    whiteNoise = audioCtx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;
    whiteNoise.loop = true;

    // Ambient Noise Lowpass
    const noiseFilter = audioCtx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.value = 650;
    noiseFilter.Q.value = 0.6;

    noiseGain = audioCtx.createGain();
    noiseGain.gain.value = 0.12;

    whiteNoise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);

    // Combine all into lowpassFilter node representing headphones physical acoustic dampening + ANC
    lowpassFilter = audioCtx.createBiquadFilter();
    lowpassFilter.type = 'peaking'; // When off, no-op peaking filter
    lowpassFilter.frequency.value = 1000;
    lowpassFilter.Q.value = 1;
    lowpassFilter.gain.value = 0;

    // Connect noise sources to the headphone filter
    droneGain.connect(lowpassFilter);
    noiseGain.connect(lowpassFilter);

    // Master Gain
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.0; // Start muted

    lowpassFilter.connect(masterGain);
    masterGain.connect(audioCtx.destination);

    // Start oscillators
    humOsc1.start();
    humOsc2.start();
    whiteNoise.start();

    isAudioInitialized = true;
}

function startSimulator() {
    if (!isAudioInitialized) {
        initAudio();
    }

    // Resume context if suspended (browser safety)
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }

    // Smooth volume fade in
    masterGain.gain.linearRampToValueAtTime(0.7, audioCtx.currentTime + 0.3);

    soundscapeToggle.querySelector('.btn-text').innerText = "ACOUSTIC SIMULATOR ONLINE";
    soundIconAnim.classList.add('playing');
    soundscapeBody.classList.add('open');

    isSimulatorPlaying = true;
    startVisualizerLoop();
}

function stopSimulator() {
    if (!isAudioInitialized) return;

    // Smooth volume fade out
    masterGain.gain.linearRampToValueAtTime(0.0, audioCtx.currentTime + 0.2);

    setTimeout(() => {
        soundscapeToggle.querySelector('.btn-text').innerText = "INITIALIZE ACOUSTIC SIMULATOR";
        soundIconAnim.classList.remove('playing');
    }, 200);

    soundscapeBody.classList.remove('open');
    isSimulatorPlaying = false;
    stopVisualizerLoop();
}

function applyAncSettings(active) {
    isAncOn = active;

    if (!isAudioInitialized) return;

    if (active) {
        // Active Noise Cancellation: Attenuate the rumble/hum by cutting low-ends aggressively
        // Simulate anti-noise inversion: We set a highpass/lowshelf filter to wipe out frequencies below 300Hz
        lowpassFilter.type = 'lowshelf';
        lowpassFilter.frequency.setValueAtTime(350, audioCtx.currentTime);
        lowpassFilter.gain.linearRampToValueAtTime(-28, audioCtx.currentTime + 0.4); // Subtract 28dB of rumble

        // Slightly lower high frequency wind noise too
        noiseGain.gain.linearRampToValueAtTime(0.02, audioCtx.currentTime + 0.4);

        ancBtnOn.classList.add('active');
        ancBtnOff.classList.remove('active');
    } else {
        // Passive Mode: Restore ambient noise levels
        lowpassFilter.type = 'peaking';
        lowpassFilter.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.3);

        noiseGain.gain.linearRampToValueAtTime(0.12, audioCtx.currentTime + 0.3);

        ancBtnOff.classList.add('active');
        ancBtnOn.classList.remove('active');
    }
}

// Soundscape Click Handlers
soundscapeToggle.addEventListener('click', () => {
    if (isSimulatorPlaying) {
        stopSimulator();
    } else {
        startSimulator();
    }
});

ancBtnOff.addEventListener('click', () => applyAncSettings(false));
ancBtnOn.addEventListener('click', () => applyAncSettings(true));

// Waveform Visualizer Draw Loop
function startVisualizerLoop() {
    stopVisualizerLoop();

    const vw = visCanvas.clientWidth;
    const vh = visCanvas.clientHeight;
    visCanvas.width = vw;
    visCanvas.height = vh;

    let time = 0;

    function renderWaves() {
        visCtx.clearRect(0, 0, vw, vh);

        // Draw baseline grid
        visCtx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
        visCtx.beginPath();
        visCtx.moveTo(0, vh / 2);
        visCtx.lineTo(vw, vh / 2);
        visCtx.stroke();

        time += 0.15;

        if (isAncOn) {
            // ANC Mode: Show Ambient (Red) and Inverted Anti-Noise (Blue) canceling into flatline

            // 1. Ambient Noise Wave (Red)
            visCtx.strokeStyle = 'rgba(239, 68, 68, 0.4)';
            visCtx.lineWidth = 1;
            visCtx.beginPath();
            for (let x = 0; x < vw; x++) {
                const val = Math.sin(x * 0.06 + time) * 12 + (Math.random() * 2 - 1) * 1.5;
                if (x === 0) visCtx.moveTo(x, vh / 2 + val);
                else visCtx.lineTo(x, vh / 2 + val);
            }
            visCtx.stroke();

            // 2. Anti-Phase Wave (Blue) - Inverted from red wave
            visCtx.strokeStyle = 'rgba(59, 130, 246, 0.4)';
            visCtx.beginPath();
            for (let x = 0; x < vw; x++) {
                const val = -(Math.sin(x * 0.06 + time) * 12); // Inverted Phase
                if (x === 0) visCtx.moveTo(x, vh / 2 + val);
                else visCtx.lineTo(x, vh / 2 + val);
            }
            visCtx.stroke();

            // 3. Resultant Wave (Flat line green, perfect silence)
            visCtx.strokeStyle = 'var(--accent-green)';
            visCtx.shadowColor = 'var(--accent-green)';
            visCtx.shadowBlur = 6;
            visCtx.lineWidth = 2;
            visCtx.beginPath();
            for (let x = 0; x < vw; x++) {
                // Near-flat cancellation line
                const val = (Math.random() * 2 - 1) * 0.5;
                if (x === 0) visCtx.moveTo(x, vh / 2 + val);
                else visCtx.lineTo(x, vh / 2 + val);
            }
            visCtx.stroke();
            visCtx.shadowBlur = 0;

        } else {
            // Passive Mode: Loud, erratic soundwave (Blue-Gray)
            visCtx.strokeStyle = '#0050FF';
            visCtx.shadowColor = 'rgba(0, 80, 255, 0.4)';
            visCtx.shadowBlur = 6;
            visCtx.lineWidth = 2;
            visCtx.beginPath();
            for (let x = 0; x < vw; x++) {
                // High amplitude low frequency rumble + high frequency jagged winds
                const val = Math.sin(x * 0.05 + time) * 14 + Math.sin(x * 0.2 - time * 0.5) * 4 + (Math.random() * 2 - 1) * 2;
                if (x === 0) visCtx.moveTo(x, vh / 2 + val);
                else visCtx.lineTo(x, vh / 2 + val);
            }
        }

        // Draw real-time diagnostic technical metadata inside visualizer
        visCtx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        visCtx.font = '7px "Share Tech Mono"';
        visCtx.shadowBlur = 0;
        visCtx.fillText(`DECONSTRUCT_ANC: ACTIVE`, 8, 12);
        visCtx.fillText(`SYS_OUT: ${isAncOn ? 'ANC_ON' : 'BYPASS_ON'}`, 8, 20);
        visCtx.fillText(`ATTN: ${isAncOn ? '-48.2' : '0.0'} dB`, vw - 65, 12);

        visAnimationId = requestAnimationFrame(renderWaves);
    }

    renderWaves();
}

function stopVisualizerLoop() {
    if (visAnimationId) {
        cancelAnimationFrame(visAnimationId);
        visAnimationId = null;
    }
    visCtx.clearRect(0, 0, visCanvas.width, visCanvas.height);
}

/* ==========================================================================
   Checkout Panel Color Swatch Shifting (Canvas Customizer)
   ========================================================================== */
function setupColorCustomizer() {
    const swatches = document.querySelectorAll('.swatch-btn');
    const colorLabel = document.getElementById('color-name');

    swatches.forEach(swatch => {
        swatch.addEventListener('click', (e) => {
            // Update Active swatch status
            swatches.forEach(s => s.classList.remove('active'));
            e.currentTarget.classList.add('active');

            const colorId = e.currentTarget.getAttribute('data-color');
            const colorName = e.currentTarget.getAttribute('data-name');
            colorLabel.innerText = colorName;

            // Apply color filter to Canvas
            applyCanvasFilter(colorId);
        });
    });
}

function applyCanvasFilter(colorId) {
    if (colorId === 'obsidian') {
        canvas.style.filter = 'none';
    } else if (colorId === 'platinum') {
        // High brightness, low contrast, desaturated turns dark charcoal into light aluminum silver
        canvas.style.filter = 'brightness(1.55) contrast(0.95) saturate(0.1)';
    } else if (colorId === 'titanium') {
        // Apply sepia base, rotate hue to blue spectrum, boost saturation and normalize brightness
        canvas.style.filter = 'sepia(0.65) hue-rotate(190deg) saturate(2.4) brightness(0.85) contrast(1.15)';
    }
}

// CTA Preorder Click Glow
document.getElementById('cta-order-now').addEventListener('click', () => {
    alert("SYSTEM DIAGNOSTICS: Pre-order request initiated for Sony WH-1000XM6 (" + document.getElementById('color-name').innerText + "). Redirecting to secure terminal checkout...");
});

/* ==========================================================================
   Core Scroll Mapping Loop & Initialization
   ========================================================================== */
function handleScroll() {
    const container = document.getElementById('scrolly-container');
    if (!container) return;

    // Heights
    const containerHeight = container.scrollHeight - window.innerHeight;
    const scrollPosition = window.scrollY;

    // Map scroll percentage to frame index
    let scrollFraction = scrollPosition / containerHeight;
    if (scrollFraction < 0) scrollFraction = 0;
    if (scrollFraction > 1) scrollFraction = 1;

    targetFrame = Math.min(frameCount - 1, Math.floor(scrollFraction * frameCount));

    // Handle Navbar Glassmorphic Activation
    if (scrollPosition > 50) {
        navbar.classList.add('scrolled');
    } else {
        navbar.classList.remove('scrolled');
    }

    // Toggle CTA block at final frames (last 10% scroll, frame 215+)
    const ctaOverlay = document.getElementById('cta-overlay');
    if (targetFrame >= 212) {
        ctaOverlay.classList.add('active');
    } else {
        ctaOverlay.classList.remove('active');
    }
}

window.addEventListener('scroll', handleScroll);

// Window resize recalculation for Canvas and layout stability
window.addEventListener('resize', () => {
    drawFrame(Math.round(currentFrame));
    if (activeHotspotId) drawHotspotLines();
});

// Interpolated Smooth Animation Loop
function updateLoop() {
    // Smooth Lerping frame indices
    currentFrame += (targetFrame - currentFrame) * 0.085; // 0.085 gives an ultra-premium sliding weight

    const frameToDraw = Math.round(currentFrame);

    // Draw assets and diagnostics
    drawFrame(frameToDraw);
    updateHUD(frameToDraw);
    updateStoryBlocks(frameToDraw);
    updateHotspots(frameToDraw);

    requestAnimationFrame(updateLoop);
}

/* ==========================================================================
   Cursor Ambient Glow Tracker
   ========================================================================== */
function initCursorGlow() {
    const glow = document.createElement('div');
    glow.className = 'cursor-glow';
    document.body.appendChild(glow);

    window.addEventListener('mousemove', (e) => {
        glow.style.left = `${e.clientX}px`;
        glow.style.top = `${e.clientY}px`;
    });
}

// Launch application
initBackgroundColors();
initCursorGlow();
handleScroll();
preloadImages();
setupColorCustomizer();
