// ==============================================================
// ENDLESS CSS 3D CORRIDOR ENGINE — 'TALBIFOREVER'
// ==============================================================

class CorridorEngine {
  constructor() {
    this.stage = document.getElementById('stage');
    this.camera = document.getElementById('camera');
    this.world = document.getElementById('world');
    this.statusText = document.getElementById('status-text');
    this.statusDot = document.getElementById('status-dot');
    this.speedometer = document.getElementById('speed-display');
    this.warpStreaks = document.getElementById('warp-streaks');
    this.canvas = document.getElementById('speed-lines-canvas');
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    this.btnEnterDashboard = document.getElementById('btn-enter-dashboard');
    this.talbiBeacon = document.getElementById('talbi-beacon');
    this.portalFlash = document.getElementById('portal-flash');

    // 3D Corridor Dimensions
    this.corridorW = 720;
    this.corridorH = 560;
    this.segmentLength = 600;
    this.numSegments = 8;
    this.totalDepth = this.segmentLength * this.numSegments; // 4800px

    // Motion & Physics State
    this.cameraZ = 0;
    this.baseSpeed = 3.5;
    this.rushSpeed = 26.0;
    this.currentSpeed = this.baseSpeed;
    this.targetSpeed = this.baseSpeed;
    this.isStopped = false;
    this.isRushing = false;
    this.clickHoldTimer = null;
    this.mouseDownTime = 0;

    // Mouse Pointer Parallax Tilt
    this.mouseX = window.innerWidth / 2;
    this.mouseY = window.innerHeight / 2;
    this.rotX = 0;
    this.rotY = 0;
    this.targetRotX = 0;
    this.targetRotY = 0;

    // Canvas Speedlines Particles
    this.particles = [];
    this.numParticles = 70;

    // Data for Artwork on all 4 walls
    this.wallArtData = {
      left: [
        {
          title: "Marlboro Western Reserve",
          subtitle: "Virginia Flue-Cured Leaf",
          badge: "Est. 1924",
          bg: "linear-gradient(135deg, #7f1d1d, #450a0a)",
          border: "#ef4444"
        },
        {
          title: "Lucky Strike Toasted",
          subtitle: "Fire-Roasted Kentucky Burley",
          badge: "Bullseye 1871",
          bg: "linear-gradient(135deg, #991b1b, #1f2937)",
          border: "#dc2626"
        },
        {
          title: "Dunhill Royal Warrant",
          subtitle: "Duke St. St. James London",
          badge: "By Royal Appointment",
          bg: "linear-gradient(135deg, #1e3a8a, #0f172a)",
          border: "#3b82f6"
        },
        {
          title: "Chesterfield Vintage",
          subtitle: "Flue Cured Sun-Ripened",
          badge: "Satisfy 1896",
          bg: "linear-gradient(135deg, #78350f, #1c1917)",
          border: "#d97706"
        }
      ],
      right: [
        {
          title: "Sobranie Black Russian",
          subtitle: "24k Gold Foil Tipped Cigarettes",
          badge: "Imperial Court",
          bg: "linear-gradient(135deg, #18181b, #000000)",
          border: "#eab308"
        },
        {
          title: "Camel Turkish Blend",
          subtitle: "Sun-Cured Izmir & Samsun",
          badge: "Since 1913",
          bg: "linear-gradient(135deg, #92400e, #451a03)",
          border: "#f59e0b"
        },
        {
          title: "American Spirit 100%",
          subtitle: "Whole Leaf Natural Additive-Free",
          badge: "Santa Fe 1982",
          bg: "linear-gradient(135deg, #0369a1, #082f49)",
          border: "#38bdf8"
        },
        {
          title: "Parliament Recessed",
          subtitle: "Patented Aerodynamic Filter Tip",
          badge: "Cool Airflow",
          bg: "linear-gradient(135deg, #1d4ed8, #0f172a)",
          border: "#60a5fa"
        }
      ],
      ceiling: [
        {
          title: "Micro-Filtration Core",
          subtitle: "Acetate Fiber Chamber Blueprint",
          badge: "Filtration Spec",
          bg: "linear-gradient(135deg, #312e81, #0f172a)",
          border: "#818cf8"
        },
        {
          title: "Celestial Tobacco Route",
          subtitle: "Transatlantic Trade Charter 1892",
          badge: "Maritime Vault",
          bg: "linear-gradient(135deg, #064e3b, #022c22)",
          border: "#34d399"
        },
        {
          title: "Cured Leaf Botanical",
          subtitle: "Nicotiana Tabacum Flue Architecture",
          badge: "Specimen 04",
          bg: "linear-gradient(135deg, #713f12, #1c1917)",
          border: "#eab308"
        },
        {
          title: "Aromatic Vapor Chamber",
          subtitle: "Charcoal Bound Molecular Diffusion",
          badge: "Assay Lab",
          bg: "linear-gradient(135deg, #581c87, #1e1b4b)",
          border: "#c084fc"
        }
      ],
      floor: [
        {
          title: "Bonded Tax Stamp Vault",
          subtitle: "Federal Revenue Series 1934",
          badge: "Certified Stamp",
          bg: "linear-gradient(135deg, #1e293b, #090d16)",
          border: "#f59e0b"
        },
        {
          title: "Antique Matchbox Archive",
          subtitle: "Phosphorus Safety Friction Strike",
          badge: "Stockholm 1912",
          bg: "linear-gradient(135deg, #3f3f46, #090d16)",
          border: "#ef4444"
        },
        {
          title: "24k Ingot Filter Mold",
          subtitle: "Precision Stamping Die for Sobranie",
          badge: "Master Tooling",
          bg: "linear-gradient(135deg, #422006, #090d16)",
          border: "#facc15"
        },
        {
          title: "Purveyor Master Seal",
          subtitle: "Bonded Tobacco Warehouse Guarantee",
          badge: "Licensed 21+",
          bg: "linear-gradient(135deg, #111827, #03060a)",
          border: "#10b981"
        }
      ]
    };

    this.segments = [];
    this.initCorridor();
    this.initCanvas();
    this.bindEvents();
    this.animate = this.animate.bind(this);
    requestAnimationFrame(this.animate);
  }

  initCorridor() {
    this.world.innerHTML = '';
    this.segments = [];

    const halfW = this.corridorW / 2;
    const halfH = this.corridorH / 2;

    for (let i = 0; i < this.numSegments; i++) {
      const zPos = -i * this.segmentLength;
      const segmentGroup = document.createElement('div');
      segmentGroup.className = 'corridor-segment';
      segmentGroup.style.position = 'absolute';
      segmentGroup.style.transformStyle = 'preserve-3d';
      segmentGroup.style.transform = `translate3d(0, 0, ${zPos}px)`;

      const artIdx = i % 4;

      // 1. LEFT WALL
      const leftWall = document.createElement('div');
      leftWall.className = 'wireframe-surface';
      leftWall.style.width = `${this.segmentLength}px`;
      leftWall.style.height = `${this.corridorH}px`;
      leftWall.style.transform = `translate3d(-${halfW}px, -${halfH}px, 0) rotateY(90deg) translate3d(-${this.segmentLength / 2}px, 0, 0)`;
      leftWall.appendChild(this.createFramedArt(this.wallArtData.left[artIdx], 260, 360));
      segmentGroup.appendChild(leftWall);

      // 2. RIGHT WALL
      const rightWall = document.createElement('div');
      rightWall.className = 'wireframe-surface';
      rightWall.style.width = `${this.segmentLength}px`;
      rightWall.style.height = `${this.corridorH}px`;
      rightWall.style.transform = `translate3d(${halfW}px, -${halfH}px, 0) rotateY(-90deg) translate3d(${this.segmentLength / 2}px, 0, 0)`;
      rightWall.appendChild(this.createFramedArt(this.wallArtData.right[artIdx], 260, 360));
      segmentGroup.appendChild(rightWall);

      // 3. CEILING
      const ceiling = document.createElement('div');
      ceiling.className = 'wireframe-ceiling';
      ceiling.style.width = `${this.corridorW}px`;
      ceiling.style.height = `${this.segmentLength}px`;
      ceiling.style.transform = `translate3d(-${halfW}px, -${halfH}px, 0) rotateX(-90deg) translate3d(0, -${this.segmentLength / 2}px, 0)`;
      ceiling.appendChild(this.createFramedArt(this.wallArtData.ceiling[artIdx], 380, 220));
      segmentGroup.appendChild(ceiling);

      // 4. FLOOR
      const floor = document.createElement('div');
      floor.className = 'wireframe-floor';
      floor.style.width = `${this.corridorW}px`;
      floor.style.height = `${this.segmentLength}px`;
      floor.style.transform = `translate3d(-${halfW}px, ${halfH}px, 0) rotateX(90deg) translate3d(0, ${this.segmentLength / 2}px, 0)`;
      
      // Runway Light Guides on floor
      const leftLight = document.createElement('div');
      leftLight.className = 'runway-light-strip';
      leftLight.style.left = '40px';
      const rightLight = document.createElement('div');
      rightLight.className = 'runway-light-strip';
      rightLight.style.right = '40px';
      floor.appendChild(leftLight);
      floor.appendChild(rightLight);

      // Embedded glass vitrine picture on floor
      floor.appendChild(this.createFramedArt(this.wallArtData.floor[artIdx], 360, 220));
      segmentGroup.appendChild(floor);

      this.world.appendChild(segmentGroup);

      this.segments.push({
        el: segmentGroup,
        z: zPos
      });
    }

    // 5. Destination 'talbiforever' horizon beacon
    this.destinationEl = document.getElementById('talbiforever-destination');
    if (!this.destinationEl) {
      this.destinationEl = document.createElement('div');
      this.destinationEl.id = 'talbiforever-destination';
      this.destinationEl.innerHTML = `
        <div class="talbi-beacon" id="talbi-beacon">
          <div class="talbi-badge">
            <span>Destination</span>
          </div>
          <h1 class="talbi-title">talbiforever</h1>
          <p style="font-size: 11px; color: #cbd5e1; letter-spacing: 0.12em; text-transform: uppercase; margin-top: 6px;">
            The Sanctuary of Fine Tobaccos & Sovereign Blends
          </p>
          <div class="talbi-portal-btn">
            <span>Enter Vault Dashboard</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
          </div>
        </div>
      `;
      this.world.appendChild(this.destinationEl);
    }
  }

  createFramedArt(item, width, height) {
    const frame = document.createElement('div');
    frame.className = 'hung-picture-frame';
    frame.style.width = `${width}px`;
    frame.style.height = `${height}px`;
    frame.style.left = '50%';
    frame.style.top = '50%';
    frame.style.transform = `translate(-50%, -50%) translateZ(12px)`;

    frame.innerHTML = `
      <div class="art-canvas" style="background: ${item.bg}; border: 1.5px solid ${item.border};">
        <div class="art-badge">${item.badge}</div>
        <div style="margin-top: auto; space-y: 2px;">
          <h4 class="art-title">${item.title}</h4>
          <p class="art-subtitle">${item.subtitle}</p>
        </div>
      </div>
    `;
    return frame;
  }

  initCanvas() {
    if (!this.canvas || !this.ctx) return;
    this.resizeCanvas();
    window.addEventListener('resize', () => this.resizeCanvas());

    this.particles = [];
    for (let i = 0; i < this.numParticles; i++) {
      this.particles.push({
        x: (Math.random() - 0.5) * window.innerWidth * 1.5,
        y: (Math.random() - 0.5) * window.innerHeight * 1.5,
        z: Math.random() * 1000 + 100,
        pz: Math.random() * 1000 + 100,
        len: Math.random() * 30 + 15,
        color: Math.random() > 0.4 ? '#f59e0b' : '#38bdf8'
      });
    }
  }

  resizeCanvas() {
    if (!this.canvas) return;
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  bindEvents() {
    // 1. Mouse Tracking for Parallax Head/Camera Tilt
    window.addEventListener('mousemove', (e) => {
      this.mouseX = e.clientX;
      this.mouseY = e.clientY;

      // Range: ~ -15deg to +15deg
      const normX = (this.mouseX / window.innerWidth) - 0.5;
      const normY = (this.mouseY / window.innerHeight) - 0.5;

      this.targetRotY = -normX * 22;
      this.targetRotX = normY * 16;
    });

    // 2. Click to Stop / Pause (short click < 200ms)
    window.addEventListener('mousedown', (e) => {
      // Don't trigger if clicking interactive buttons
      if (e.target.closest('.hud-interactive') || e.target.closest('#talbi-beacon')) return;

      this.mouseDownTime = Date.now();
      this.clickHoldTimer = setTimeout(() => {
        // Held down > 200ms => RUSH AHEAD!
        this.startRush();
      }, 190);
    });

    window.addEventListener('mouseup', (e) => {
      if (e.target.closest('.hud-interactive') || e.target.closest('#talbi-beacon')) return;

      clearTimeout(this.clickHoldTimer);
      const pressDuration = Date.now() - this.mouseDownTime;

      if (this.isRushing) {
        this.stopRush();
      } else if (pressDuration < 200) {
        // It was a quick single click => Toggle Stop / Resume!
        this.toggleStop();
      }
    });

    // Touch support for mobile devices
    window.addEventListener('touchstart', (e) => {
      if (e.target.closest('.hud-interactive') || e.target.closest('#talbi-beacon')) return;
      this.mouseDownTime = Date.now();
      const touch = e.touches[0];
      this.mouseX = touch.clientX;
      this.mouseY = touch.clientY;
      this.clickHoldTimer = setTimeout(() => this.startRush(), 200);
    }, { passive: true });

    window.addEventListener('touchend', (e) => {
      if (e.target.closest('.hud-interactive') || e.target.closest('#talbi-beacon')) return;
      clearTimeout(this.clickHoldTimer);
      if (this.isRushing) {
        this.stopRush();
      } else if (Date.now() - this.mouseDownTime < 200) {
        this.toggleStop();
      }
    });

    // 3. Navigation to Dashboard
    this.btnEnterDashboard?.addEventListener('click', () => this.warpToDashboard());
    const beacon = document.getElementById('talbi-beacon');
    beacon?.addEventListener('click', () => this.warpToDashboard());

    // Keyboard Shortcuts (Space to toggle, Shift / ArrowUp to rush)
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space') {
        e.preventDefault();
        this.toggleStop();
      } else if (e.code === 'ShiftLeft' || e.code === 'ArrowUp') {
        this.startRush();
      } else if (e.code === 'Enter') {
        this.warpToDashboard();
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'ShiftLeft' || e.code === 'ArrowUp') {
        this.stopRush();
      }
    });
  }

  toggleStop() {
    this.isStopped = !this.isStopped;
    if (this.isStopped) {
      this.targetSpeed = 0;
      this.updateStatusHUD('PAUSED / CLICK TO GLIDE', 'stopped');
    } else {
      this.targetSpeed = this.baseSpeed;
      this.updateStatusHUD('GLIDING TOWARD TALBIFOREVER', 'normal');
    }
  }

  startRush() {
    if (this.isStopped) this.isStopped = false;
    this.isRushing = true;
    this.targetSpeed = this.rushSpeed;
    this.warpStreaks?.classList.add('active');
    this.updateStatusHUD('HYPER-RUSH ENGAGED', 'rushing');
    if (this.stage) {
      this.stage.style.perspective = '480px'; // Dynamically expands FOV for warp tunnel vision
    }
  }

  stopRush() {
    this.isRushing = false;
    this.targetSpeed = this.isStopped ? 0 : this.baseSpeed;
    this.warpStreaks?.classList.remove('active');
    if (this.stage) {
      this.stage.style.perspective = '750px';
    }
    this.updateStatusHUD(this.isStopped ? 'PAUSED / CLICK TO GLIDE' : 'GLIDING TOWARD TALBIFOREVER', this.isStopped ? 'stopped' : 'normal');
  }

  updateStatusHUD(text, state) {
    if (this.statusText) this.statusText.textContent = text;
    if (this.statusDot) {
      this.statusDot.className = 'status-indicator-dot';
      if (state === 'rushing') this.statusDot.classList.add('rushing');
      if (state === 'stopped') this.statusDot.classList.add('stopped');
    }
  }

  warpToDashboard() {
    if (this.portalFlash) {
      this.portalFlash.classList.add('flash-active');
    }
    setTimeout(() => {
      window.location.href = '/?entered=true';
    }, 450);
  }

  animate() {
    // Smooth Speed Lerping
    this.currentSpeed += (this.targetSpeed - this.currentSpeed) * 0.12;

    // Advance camera forward
    this.cameraZ += this.currentSpeed;

    // Update speedometer HUD
    if (this.speedometer) {
      this.speedometer.textContent = `${Math.round(this.currentSpeed * 12)} KM/H`;
    }

    // Camera Rotation Lerp (Pointer Parallax)
    this.rotX += (this.targetRotX - this.rotX) * 0.08;
    this.rotY += (this.targetRotY - this.rotY) * 0.08;

    // Apply 3D Transforms to Camera Rig
    this.camera.style.transform = `rotateX(${this.rotX.toFixed(2)}deg) rotateY(${this.rotY.toFixed(2)}deg)`;

    // Endless Segment Recycling Loop
    this.segments.forEach(seg => {
      // Relative distance of segment to current camera
      const relZ = seg.z + this.cameraZ;

      // If segment has passed behind camera (> 400px), teleport it to the far end
      if (relZ > 400) {
        seg.z -= this.totalDepth;
      }

      seg.el.style.transform = `translate3d(0, 0, ${seg.z + this.cameraZ}px)`;
    });

    // Position 'talbiforever' horizon beacon in front
    if (this.destinationEl) {
      // Anchored at fixed forward horizon distance (e.g. -2400px relative to camera)
      const beaconZ = -2200;
      this.destinationEl.style.transform = `translate(-50%, -50%) translate3d(0, 0, ${beaconZ}px)`;
    }

    // Render Canvas Warp Speed Lines when rushing
    if (this.ctx && this.canvas) {
      this.renderSpeedLines();
    }

    requestAnimationFrame(this.animate);
  }

  renderSpeedLines() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const cx = w / 2;
    const cy = h / 2;

    ctx.clearRect(0, 0, w, h);

    if (this.currentSpeed < 6) return;

    const intensity = Math.min(1, (this.currentSpeed - 6) / (this.rushSpeed - 6));
    ctx.lineWidth = 2 * intensity;

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];

      p.z -= this.currentSpeed * 1.5;
      if (p.z <= 10) {
        p.z = 1000;
        p.pz = 1000;
        p.x = (Math.random() - 0.5) * w * 1.5;
        p.y = (Math.random() - 0.5) * h * 1.5;
      }

      const k = 400 / p.z;
      const px = p.x * k + cx;
      const py = p.y * k + cy;

      const pk = 400 / p.pz;
      const prevX = p.x * pk + cx;
      const prevY = p.y * pk + cy;

      p.pz = p.z;

      if (px >= 0 && px <= w && py >= 0 && py <= h) {
        ctx.strokeStyle = p.color;
        ctx.globalAlpha = intensity * (1 - p.z / 1000);
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(px, py);
        ctx.stroke();
      }
    }
  }
}

// Initialize on page load
window.addEventListener('DOMContentLoaded', () => {
  window.corridorApp = new CorridorEngine();
});
