// Gut Overload: Digestive System OS - Application Logic

document.addEventListener('DOMContentLoaded', () => {
  // Mobile Navigation Toggle
  const mobileMenuTrigger = document.getElementById('mobile-menu-trigger');
  const sidebarEl = document.querySelector('sidebar');

  if (mobileMenuTrigger && sidebarEl) {
    mobileMenuTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      sidebarEl.classList.toggle('open');
    });

    document.addEventListener('click', (e) => {
      if (sidebarEl.classList.contains('open') && !sidebarEl.contains(e.target) && e.target !== mobileMenuTrigger) {
        sidebarEl.classList.remove('open');
      }
    });
  }

  // Navigation State
  let currentSlide = 0;
  const slides = document.querySelectorAll('.slide');
  const navItems = document.querySelectorAll('.nav-item');
  const dots = document.querySelectorAll('.dot');
  const prevBtn = document.getElementById('prev-btn');
  const nextBtn = document.getElementById('next-btn');

  // Sidebar Status Elements
  const pHVal = document.getElementById('ph-val');
  const systemStatus = document.getElementById('sys-status');
  const energyOutput = document.getElementById('energy-val');

  // Navigation Functions
  function goToSlide(index) {
    if (index < 0 || index >= slides.length) return;
    
    // Close sidebar on mobile after selecting a slide
    if (sidebarEl && sidebarEl.classList.contains('open')) {
      sidebarEl.classList.remove('open');
    }
    
    // Deactivate previous slide
    slides[currentSlide].classList.remove('active');
    navItems[currentSlide].classList.remove('active');
    dots[currentSlide].classList.remove('active');

    // Activate new slide
    currentSlide = index;
    slides[currentSlide].classList.add('active');
    navItems[currentSlide].classList.add('active');
    dots[currentSlide].classList.add('active');

    // Button states
    prevBtn.disabled = currentSlide === 0;
    nextBtn.disabled = currentSlide === slides.length - 1;

    // Trigger canvas animations restart/adjust when entering specific slides
    if (currentSlide === 1) {
      initSurfaceAreaSim();
    } else {
      stopSurfaceAreaSim();
    }

    if (currentSlide === 6) {
      initChewGame();
    } else {
      stopChewGame();
    }
  }

  // Event Listeners for Nav
  navItems.forEach((item, idx) => {
    item.addEventListener('click', () => goToSlide(idx));
  });

  dots.forEach((dot, idx) => {
    dot.addEventListener('click', () => goToSlide(idx));
  });

  prevBtn.addEventListener('click', () => goToSlide(currentSlide - 1));
  nextBtn.addEventListener('click', () => goToSlide(currentSlide + 1));

  // Keyboard navigation
  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'PageDown') {
      goToSlide(currentSlide + 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
      goToSlide(currentSlide - 1);
    }
  });


  /* ==========================================================================
     SIMULATION 1: Surface Area Digestion Speed (Slide 2)
     ========================================================================== */
  const saCanvas = document.getElementById('surface-area-canvas');
  const saCtx = saCanvas.getContext('2d');
  let saSimRunning = false;
  let saAnimationId = null;

  let bigBlock = null;
  let smallBlocks = [];
  let acidParticles = [];

  class Block {
    constructor(x, y, size, color) {
      this.x = x;
      this.y = y;
      this.size = size;
      this.maxSize = size;
      this.health = 100; // 100% undigested
      this.color = color;
    }

    draw(ctx) {
      if (this.health <= 0) return;
      ctx.save();
      ctx.shadowBlur = 8;
      ctx.shadowColor = this.color;
      ctx.fillStyle = this.color;
      // Draw a rounded block
      ctx.beginPath();
      const radius = Math.min(this.size * 0.1, 5);
      ctx.roundRect(this.x - this.size/2, this.y - this.size/2, this.size, this.size, radius);
      ctx.fill();
      
      // Draw progress overlay (inner core showing undigested part)
      if (this.health > 10) {
        ctx.fillStyle = 'rgba(10, 12, 18, 0.6)';
        ctx.beginPath();
        const coreSize = this.size * (this.health / 100) * 0.8;
        ctx.roundRect(this.x - coreSize/2, this.y - coreSize/2, coreSize, coreSize, radius * 0.5);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  class Acid {
    constructor(x, y, targetX, targetY) {
      this.x = x;
      this.y = y;
      this.vx = (targetX - x) * 0.02 + (Math.random() - 0.5) * 1.5;
      this.vy = (targetY - y) * 0.02 + (Math.random() - 0.5) * 1.5;
      this.size = 2 + Math.random() * 2;
    }

    update() {
      this.x += this.vx;
      this.y += this.vy;
    }

    draw(ctx) {
      ctx.fillStyle = '#00e5ff';
      ctx.shadowBlur = 4;
      ctx.shadowColor = '#00e5ff';
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function initSurfaceAreaSim() {
    // Set proper coordinates based on bounding client dimensions
    const rect = saCanvas.getBoundingClientRect();
    saCanvas.width = rect.width;
    saCanvas.height = rect.height;

    // Reset components
    const centerY = saCanvas.height / 2;
    const bigX = saCanvas.width * 0.25;
    const smallXStart = saCanvas.width * 0.65;

    // Big chunk (volume = 90 * 90 = 8100)
    bigBlock = new Block(bigX, centerY, 90, '#ff3838');

    // Small chunks (total volume equivalent, e.g., 9 blocks of 30*30 = 8100)
    smallBlocks = [];
    const size = 26;
    const gap = 12;
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        const x = smallXStart + (col - 1) * (size + gap);
        const y = centerY + (row - 1) * (size + gap);
        smallBlocks.push(new Block(x, y, size, '#39ff14'));
      }
    }

    acidParticles = [];
    saSimRunning = false;
    document.getElementById('sa-big-label').innerText = '100% Solid';
    document.getElementById('sa-small-label').innerText = '100% Solid';
    
    drawSurfaceArea();
  }

  function drawSurfaceArea() {
    saCtx.clearRect(0, 0, saCanvas.width, saCanvas.height);
    
    // Draw boundary line
    saCtx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    saCtx.lineWidth = 2;
    saCtx.setLineDash([5, 5]);
    saCtx.beginPath();
    saCtx.moveTo(saCanvas.width / 2, 0);
    saCtx.lineTo(saCanvas.width / 2, saCanvas.height);
    saCtx.stroke();
    saCtx.setLineDash([]);

    // Draw Titles
    saCtx.font = 'bold 12px "Share Tech Mono", monospace';
    saCtx.fillStyle = '#ff3838';
    saCtx.textAlign = 'center';
    saCtx.fillText("BIG GULP (1 CHEW)", saCanvas.width * 0.25, 25);
    
    saCtx.fillStyle = '#39ff14';
    saCtx.fillText("TACTICAL CHEWS (30 CHEWS)", saCanvas.width * 0.75, 25);

    // Draw Blocks
    if (bigBlock) bigBlock.draw(saCtx);
    smallBlocks.forEach(b => b.draw(saCtx));

    // Draw Acid particles
    acidParticles.forEach(p => p.draw(saCtx));
  }

  function updateSurfaceAreaSim() {
    if (!saSimRunning) return;

    // Spawn acid particles at random boundaries, targeted towards the blocks
    if (Math.random() < 0.3) {
      // Big chunk acid
      const side = Math.random();
      let sx, sy;
      if (side < 0.25) { sx = 0; sy = Math.random() * saCanvas.height; }
      else if (side < 0.5) { sx = saCanvas.width/2 - 10; sy = Math.random() * saCanvas.height; }
      else if (side < 0.75) { sx = Math.random() * (saCanvas.width/2); sy = 0; }
      else { sx = Math.random() * (saCanvas.width/2); sy = saCanvas.height; }
      
      acidParticles.push(new Acid(sx, sy, bigBlock.x, bigBlock.y));
    }

    if (Math.random() < 0.4) {
      // Small chunks acid
      const side = Math.random();
      let sx, sy;
      const rightHalfMin = saCanvas.width/2 + 10;
      if (side < 0.25) { sx = rightHalfMin; sy = Math.random() * saCanvas.height; }
      else if (side < 0.5) { sx = saCanvas.width; sy = Math.random() * saCanvas.height; }
      else if (side < 0.75) { sx = rightHalfMin + Math.random() * (saCanvas.width/2); sy = 0; }
      else { sx = rightHalfMin + Math.random() * (saCanvas.width/2); sy = saCanvas.height; }

      // Target a random living small block
      const targets = smallBlocks.filter(b => b.health > 0);
      if (targets.length > 0) {
        const target = targets[Math.floor(Math.random() * targets.length)];
        acidParticles.push(new Acid(sx, sy, target.x, target.y));
      }
    }

    // Update acid particles and test collisions
    acidParticles.forEach((p, idx) => {
      p.update();

      // Check bounds
      if (p.x < 0 || p.x > saCanvas.width || p.y < 0 || p.y > saCanvas.height) {
        acidParticles.splice(idx, 1);
        return;
      }

      // Check collision with Big block
      if (bigBlock && bigBlock.health > 0) {
        const dx = Math.abs(p.x - bigBlock.x);
        const dy = Math.abs(p.y - bigBlock.y);
        const radiusLimit = bigBlock.size / 2;
        if (dx < radiusLimit && dy < radiusLimit) {
          // Acid hit. In big block, digestion rate is slow.
          // Volume decreases slowly because of low surface area.
          bigBlock.health -= 0.15; // Slow degradation
          if (bigBlock.health < 0) bigBlock.health = 0;
          acidParticles.splice(idx, 1);
          return;
        }
      }

      // Check collision with Small blocks
      for (let i = 0; i < smallBlocks.length; i++) {
        const b = smallBlocks[i];
        if (b.health > 0) {
          const dx = Math.abs(p.x - b.x);
          const dy = Math.abs(p.y - b.y);
          const radiusLimit = b.size / 2;
          if (dx < radiusLimit && dy < radiusLimit) {
            // Acid hit. Small blocks digest much faster relative to individual volume
            // due to high outer surface area interaction.
            b.health -= 1.8; // Dissolves quickly
            if (b.health < 0) b.health = 0;
            acidParticles.splice(idx, 1);
            return;
          }
        }
      }
    });

    // Update UI Stats
    if (bigBlock) {
      document.getElementById('sa-big-label').innerText = bigBlock.health > 0 
        ? Math.ceil(bigBlock.health) + '% Intact'
        : 'FULLY DISSOLVED (SLOW)';
    }

    const livingSmallBlocks = smallBlocks.filter(b => b.health > 0).length;
    const avgSmallHealth = smallBlocks.reduce((acc, curr) => acc + curr.health, 0) / smallBlocks.length;
    document.getElementById('sa-small-label').innerText = livingSmallBlocks > 0
      ? Math.ceil(avgSmallHealth) + '% Intact'
      : 'FULLY DISSOLVED (FAST)';

    drawSurfaceArea();
    saAnimationId = requestAnimationFrame(updateSurfaceAreaSim);
  }

  function stopSurfaceAreaSim() {
    saSimRunning = false;
    if (saAnimationId) {
      cancelAnimationFrame(saAnimationId);
      saAnimationId = null;
    }
  }

  window.toggleSASim = function() {
    if (saSimRunning) {
      stopSurfaceAreaSim();
      document.getElementById('btn-sa-sim').innerText = 'Resume Sim';
    } else {
      saSimRunning = true;
      document.getElementById('btn-sa-sim').innerText = 'Pause Sim';
      updateSurfaceAreaSim();
    }
  };

  window.resetSASim = function() {
    stopSurfaceAreaSim();
    document.getElementById('btn-sa-sim').innerText = 'Start Acid Attack';
    initSurfaceAreaSim();
  };


  /* ==========================================================================
     SIMULATION 2: Chew Challenge Mini-Game (Slide 7)
     ========================================================================== */
  const gameCanvas = document.getElementById('game-canvas');
  const gameCtx = gameCanvas.getContext('2d');
  let gameRunning = false;
  let chewCount = 0;
  const targetChews = 30;
  
  let gameTimer = 8.0; // 8 seconds gulp limit
  let gameIntervalId = null;
  let gameAnimId = null;
  
  let pizzaSlices = [];

  class FoodPiece {
    constructor(x, y, r, angle, color) {
      this.x = x;
      this.y = y;
      this.vx = (Math.random() - 0.5) * 4;
      this.vy = (Math.random() - 0.5) * 4;
      this.radius = r;
      this.angle = angle;
      this.color = color;
      this.gravity = 0.05;
    }

    update(boundsWidth, boundsHeight) {
      this.vy += this.gravity;
      this.x += this.vx;
      this.y += this.vy;

      // Bounce off boundaries
      if (this.x - this.radius < 0) {
        this.x = this.radius;
        this.vx *= -0.8;
      }
      if (this.x + this.radius > boundsWidth) {
        this.x = boundsWidth - this.radius;
        this.vx *= -0.8;
      }
      if (this.y + this.radius > boundsHeight) {
        this.y = boundsHeight - this.radius;
        this.vy *= -0.6;
        this.vx *= 0.9; // Friction
      }
    }

    draw(ctx) {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.angle);
      
      // Draw stylized food crumb
      ctx.fillStyle = this.color;
      ctx.shadowBlur = 4;
      ctx.shadowColor = this.color;
      ctx.beginPath();
      // Draw triangle-ish slice shape for pizza particles or circle for burger
      ctx.moveTo(-this.radius, -this.radius);
      ctx.lineTo(this.radius, -this.radius);
      ctx.lineTo(0, this.radius);
      ctx.closePath();
      ctx.fill();

      // Cheese detail
      if (this.radius > 6) {
        ctx.fillStyle = '#ff9d00';
        ctx.beginPath();
        ctx.arc(0, -this.radius*0.2, this.radius * 0.3, 0, Math.PI*2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function initChewGame() {
    const rect = gameCanvas.getBoundingClientRect();
    gameCanvas.width = rect.width;
    gameCanvas.height = rect.height;

    chewCount = 0;
    gameTimer = 8.0;
    gameRunning = false;

    // Reset food arrays (Generate 1 massive whole slice of pizza)
    pizzaSlices = [
      new FoodPiece(gameCanvas.width/2, gameCanvas.height/2, 60, 0, '#e5ff00') // Neon yellow/orange pizza
    ];

    document.getElementById('overlay-start').classList.remove('hidden');
    document.getElementById('overlay-result').classList.add('hidden');
    document.getElementById('stat-chews').innerText = '0';
    document.getElementById('stat-timer').innerText = '8.0s';
    document.getElementById('stat-timer-bar').style.width = '100%';

    drawGame();
  }

  function startGame() {
    document.getElementById('overlay-start').classList.add('hidden');
    document.getElementById('overlay-result').classList.add('hidden');
    chewCount = 0;
    gameTimer = 8.0;
    gameRunning = true;
    
    // Spawn initial pieces
    pizzaSlices = [
      new FoodPiece(gameCanvas.width/2, gameCanvas.height/2 - 20, 60, 0, '#ffd700')
    ];

    // Reset status HUD
    pHVal.innerText = '1.5';
    pHVal.className = 'status-val green';
    systemStatus.innerText = 'System Standby';
    systemStatus.className = 'status-val green';
    energyOutput.innerText = '--';

    // Game Timer Loop
    if (gameIntervalId) clearInterval(gameIntervalId);
    gameIntervalId = setInterval(() => {
      if (!gameRunning) return;
      gameTimer -= 0.1;
      if (gameTimer <= 0) {
        gameTimer = 0;
        triggerSwallow(true); // Forced swallow due to timing out!
      }
      document.getElementById('stat-timer').innerText = gameTimer.toFixed(1) + 's';
      document.getElementById('stat-timer-bar').style.width = (gameTimer / 8.0 * 100) + '%';
    }, 100);

    updateGame();
  }

  function drawGame() {
    gameCtx.clearRect(0, 0, gameCanvas.width, gameCanvas.height);

    // Draw Mouth boundary (tech look)
    gameCtx.strokeStyle = 'rgba(0, 229, 255, 0.15)';
    gameCtx.lineWidth = 3;
    gameCtx.strokeRect(5, 5, gameCanvas.width - 10, gameCanvas.height - 10);

    // Draw grid backplate
    gameCtx.strokeStyle = 'rgba(0, 229, 255, 0.04)';
    gameCtx.lineWidth = 1;
    const gridGap = 20;
    for (let x = gridGap; x < gameCanvas.width; x += gridGap) {
      gameCtx.beginPath();
      gameCtx.moveTo(x, 0);
      gameCtx.lineTo(x, gameCanvas.height);
      gameCtx.stroke();
    }
    for (let y = gridGap; y < gameCanvas.height; y += gridGap) {
      gameCtx.beginPath();
      gameCtx.moveTo(0, y);
      gameCtx.lineTo(gameCanvas.width, y);
      gameCtx.stroke();
    }

    // Draw food pieces
    pizzaSlices.forEach(p => p.draw(gameCtx));
  }

  function updateGame() {
    if (!gameRunning) return;

    pizzaSlices.forEach(p => p.update(gameCanvas.width, gameCanvas.height));

    drawGame();
    gameAnimId = requestAnimationFrame(updateGame);
  }

  function stopChewGame() {
    gameRunning = false;
    if (gameIntervalId) clearInterval(gameIntervalId);
    if (gameAnimId) cancelAnimationFrame(gameAnimId);
  }

  function handleChew(clientX, clientY) {
    if (!gameRunning) return;

    chewCount++;
    document.getElementById('stat-chews').innerText = chewCount;

    // Splitting logic
    const tempSlices = [];
    pizzaSlices.forEach(piece => {
      // Only split blocks that are big enough
      if (piece.radius > 6 && tempSlices.length < 50) {
        // Split into 2 or 3 smaller pieces
        const numPieces = 2 + Math.floor(Math.random() * 2);
        for (let i = 0; i < numPieces; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speedFactor = 30 / Math.max(chewCount, 5); // Pieces disperse less as they get smaller
          const childColor = piece.color;
          const childSize = piece.radius * (0.55 + Math.random()*0.1);
          const child = new FoodPiece(
            piece.x + (Math.random() - 0.5) * 15,
            piece.y + (Math.random() - 0.5) * 15,
            childSize,
            angle,
            childColor
          );
          // Add burst velocity outward
          child.vx = Math.cos(angle) * (2 + Math.random() * 3);
          child.vy = Math.sin(angle) * (2 + Math.random() * 3) - 1.5;
          tempSlices.push(child);
        }
      } else if (piece.radius <= 6) {
        // Keep small pieces
        tempSlices.push(piece);
      }
    });

    if (tempSlices.length > 0) {
      pizzaSlices = tempSlices;
    }

    // Add extra decorative text crunch effects on Canvas
    const rect = gameCanvas.getBoundingClientRect();
    const clickX = clientX - rect.left;
    const clickY = clientY - rect.top;
    drawCrunchIndicator(clickX, clickY);
  }

  // Click & Touch chewing listeners
  gameCanvas.addEventListener('mousedown', (e) => {
    e.preventDefault();
    handleChew(e.clientX, e.clientY);
  });

  gameCanvas.addEventListener('touchstart', (e) => {
    e.preventDefault(); // Prevents double click events
    if (e.touches.length > 0) {
      handleChew(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, { passive: false });

  function drawCrunchIndicator(x, y) {
    gameCtx.save();
    gameCtx.fillStyle = '#39ff14';
    gameCtx.font = '900 14px "Share Tech Mono", monospace';
    gameCtx.shadowBlur = 6;
    gameCtx.shadowColor = '#39ff14';
    gameCtx.fillText("CRUNCH!", x - 25, y - 10);
    gameCtx.restore();
  }

  window.swallowFood = function() {
    if (!gameRunning) return;
    triggerSwallow(false);
  };

  function triggerSwallow(forcedByTimer = false) {
    stopChewGame();

    const overlay = document.getElementById('overlay-result');
    const resultTitle = document.getElementById('result-title');
    const resultMsg = document.getElementById('result-message');
    const metricNutrient = document.getElementById('metric-nutrient');
    const metricGrowth = document.getElementById('metric-growth');
    const metricGas = document.getElementById('metric-gas');
    const metricSleep = document.getElementById('metric-sleep');

    overlay.classList.remove('hidden');

    if (chewCount >= targetChews) {
      // OPTIMAL CASE
      resultTitle.innerText = "DIGESTION: FULL OPTIMIZATION";
      resultTitle.style.color = "var(--accent-green)";
      resultMsg.innerHTML = forcedByTimer 
        ? "Time ran out, but you chewed at peak level! Optimal bio-energy release."
        : "Perfect chewing! Food is liquid fuel. Your body will easily absorb maximum growth matrices.";

      metricNutrient.innerText = "100%";
      metricNutrient.className = "value green";
      metricGrowth.innerText = "MAX POWER (98%+)";
      metricGrowth.className = "value green";
      metricGas.innerText = "MINIMAL (STABLE)";
      metricGas.className = "value green";
      metricSleep.innerText = "100% DEEP SLUMBER";
      metricSleep.className = "value green";

      // Update sidebar
      pHVal.innerText = '1.5 (Normal)';
      pHVal.className = 'status-val green';
      systemStatus.innerText = 'Optimal Health';
      systemStatus.className = 'status-val green';
      energyOutput.innerText = '100% MAX';

    } else if (chewCount >= 15) {
      // SUB-OPTIMAL CASE
      resultTitle.innerText = "DIGESTION: WARNING PROTOCOL";
      resultTitle.style.color = "var(--accent-orange)";
      resultMsg.innerHTML = forcedByTimer 
        ? "Swallowing mechanism triggered automatically! Chunks are too big."
        : "You rushed! 15-20 chews is average, but sub-optimal for peak athletic building.";

      metricNutrient.innerText = "60%";
      metricNutrient.className = "value orange";
      metricGrowth.innerText = "THROTTLED (-15%)";
      metricGrowth.className = "value orange";
      metricGas.innerText = "MODERATE (GAS BUILDUP)";
      metricGas.className = "value orange";
      metricSleep.innerText = "75% RESTLESS";
      metricSleep.className = "value orange";

      // Update sidebar
      pHVal.innerText = '1.0 (High Acid)';
      pHVal.className = 'status-val orange';
      systemStatus.innerText = 'Stomach Stress';
      systemStatus.className = 'status-val orange';
      energyOutput.innerText = '60%';

    } else {
      // DANGER/CRITICAL GULP CASE
      resultTitle.innerText = "DIGESTION: ENGINE COLLAPSE!";
      resultTitle.style.color = "var(--accent-red)";
      resultMsg.innerHTML = forcedByTimer 
        ? "OUT OF TIME! Gulp reflex forced a giant boulder down. Stomach alert!"
        : "CRITICAL FAILURE! You swallowed a boulder. Your digestive engine is in crisis mode!";

      metricNutrient.innerText = "15% (85% wasted!)";
      metricNutrient.className = "value critical";
      metricGrowth.innerText = "CRITICAL LIMITER (-35% height block)";
      metricGrowth.className = "value critical";
      metricGas.innerText = "MAXIMUM (EXPLOSIVE FARTS)";
      metricGas.className = "value critical";
      metricSleep.innerText = "40% STRESS DIGESTION";
      metricSleep.className = "value critical";

      // Update sidebar
      pHVal.innerText = '0.5 (Acid Flood)';
      pHVal.className = 'status-val red';
      systemStatus.innerText = 'ACID REFLUX CRITICAL';
      systemStatus.className = 'status-val red';
      energyOutput.innerText = '15% Wasted';
    }
  }

  // Window expose for click triggers
  window.startGame = startGame;
  window.initChewGame = initChewGame;

  // Initialize first slide on load
  goToSlide(0);
});
