import { useEffect, useRef } from 'react';

/**
 * ParticleBackground
 * Recreates the reference portfolio's layered dark background:
 * 1. Deep black/navy vertical gradient (#030712 -> #000000) with two slowly drifting
 *    ambient blurred aura orbs, micro-dot grid, and subtle noise overlay.
 * 2. Interactive 2D Canvas ConstellationField: slowly drifting white particles with
 *    dynamic 140px triangular/polygonal proximity lines, smooth edge wrap-around,
 *    soft glow accents, and gentle cursor attraction + cursor constellation links.
 */

const MAX_PARTICLES = 80;
const LINK_DISTANCE = 140;
const LINK_DISTANCE_SQ = LINK_DISTANCE * LINK_DISTANCE;
const MOUSE_ATTRACT_DISTANCE = 180;
const MOUSE_LINK_DISTANCE = 185;
const EDGE_WRAP_PAD = 18;
const EDGE_FADE_MARGIN = 16;

function createParticle(width, height) {
  const r = Math.random() * 1.2 + 0.6;
  return {
    x: Math.random() * width,
    y: Math.random() * height,
    vx: (Math.random() - 0.5) * 0.14,
    vy: (Math.random() - 0.5) * 0.14,
    r,
    drawRadius: r * 1.3,
  };
}

function getTargetParticleCount(width) {
  return Math.min(MAX_PARTICLES, Math.max(16, Math.floor(width / 18)));
}

function getEdgeFade(x, y, width, height) {
  const minEdgeDist = Math.min(
    x + EDGE_WRAP_PAD,
    width + EDGE_WRAP_PAD - x,
    y + EDGE_WRAP_PAD,
    height + EDGE_WRAP_PAD - y
  );
  if (minEdgeDist <= 0) return 0;
  if (minEdgeDist >= EDGE_FADE_MARGIN) return 1;
  return minEdgeDist / EDGE_FADE_MARGIN;
}

export default function ParticleBackground() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let prefersReducedMotion = motionQuery.matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const particles = [];
    const initialCount = getTargetParticleCount(width);
    for (let i = 0; i < initialCount; i++) {
      particles.push(createParticle(width, height));
    }

    const mouse = {
      x: 0,
      y: 0,
      active: false,
    };

    let rafId = null;
    let lastTime = performance.now();

    const applySize = () => {
      const nextWidth = window.innerWidth;
      const nextHeight = window.innerHeight;
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);

      if (width > 0 && height > 0) {
        const scaleX = nextWidth / width;
        const scaleY = nextHeight / height;
        for (let i = 0; i < particles.length; i++) {
          particles[i].x *= scaleX;
          particles[i].y *= scaleY;
        }
      }

      width = nextWidth;
      height = nextHeight;
      dpr = nextDpr;

      const targetCount = getTargetParticleCount(width);
      while (particles.length < targetCount) {
        particles.push(createParticle(width, height));
      }
      if (particles.length > targetCount) {
        particles.length = targetCount;
      }

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const updateParticles = (dt60) => {
      const wrapMinX = -EDGE_WRAP_PAD;
      const wrapMaxX = width + EDGE_WRAP_PAD;
      const wrapMinY = -EDGE_WRAP_PAD;
      const wrapMaxY = height + EDGE_WRAP_PAD;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        p.x += p.vx * dt60;
        p.y += p.vy * dt60;

        // Gentle mouse attraction (non-cumulative positional nudge matching reference)
        if (mouse.active) {
          const dx = mouse.x - p.x;
          const dy = mouse.y - p.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < MOUSE_ATTRACT_DISTANCE * MOUSE_ATTRACT_DISTANCE) {
            p.x += dx * 0.001 * dt60;
            p.y += dy * 0.001 * dt60;
          }
        }

        // Seamless off-screen wrap-around
        if (p.x < wrapMinX) p.x = wrapMaxX;
        else if (p.x > wrapMaxX) p.x = wrapMinX;

        if (p.y < wrapMinY) p.y = wrapMaxY;
        else if (p.y > wrapMaxY) p.y = wrapMinY;
      }
    };

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);

      const fades = new Array(particles.length);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        fades[i] = getEdgeFade(p.x, p.y, width, height);
      }

      // 1. Dynamic particle-to-particle constellation lines (140px threshold)
      ctx.lineWidth = 0.85;
      for (let i = 0; i < particles.length; i++) {
        const p1 = particles[i];
        const fade1 = fades[i];
        if (fade1 <= 0) continue;

        for (let j = i + 1; j < particles.length; j++) {
          const fade2 = fades[j];
          if (fade2 <= 0) continue;

          const p2 = particles[j];
          const dx = p1.x - p2.x;
          const dy = p1.y - p2.y;
          const distSq = dx * dx + dy * dy;

          if (distSq < LINK_DISTANCE_SQ) {
            const dist = Math.sqrt(distSq);
            const opacity = (1 - dist / LINK_DISTANCE) * 0.18 * Math.min(fade1, fade2);
            if (opacity > 0.004) {
              ctx.beginPath();
              ctx.moveTo(p1.x, p1.y);
              ctx.lineTo(p2.x, p2.y);
              ctx.strokeStyle = `rgba(255, 255, 255, ${opacity})`;
              ctx.stroke();
            }
          }
        }
      }

      // 2. Cursor-to-particle constellation links (185px threshold)
      if (mouse.active && !prefersReducedMotion) {
        ctx.lineWidth = 0.9;
        const mouseLinkDistSq = MOUSE_LINK_DISTANCE * MOUSE_LINK_DISTANCE;

        for (let i = 0; i < particles.length; i++) {
          const fade = fades[i];
          if (fade <= 0) continue;

          const p = particles[i];
          const dx = mouse.x - p.x;
          const dy = mouse.y - p.y;
          const distSq = dx * dx + dy * dy;

          if (distSq < mouseLinkDistSq) {
            const dist = Math.sqrt(distSq);
            const opacity = (1 - dist / MOUSE_LINK_DISTANCE) * 0.24 * fade;
            if (opacity > 0.004) {
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(mouse.x, mouse.y);
              ctx.strokeStyle = `rgba(255, 255, 255, ${opacity})`;
              ctx.stroke();
            }
          }
        }
      }

      // 3. Draw constellation particles & soft outer glow on focal nodes
      for (let i = 0; i < particles.length; i++) {
        const fade = fades[i];
        if (fade <= 0) continue;

        const p = particles[i];

        if (p.r > 1.35) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.drawRadius * 2.4, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(147, 197, 253, ${0.075 * fade})`;
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.drawRadius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${0.34 * fade})`;
        ctx.fill();
      }
    };

    const tick = (now) => {
      if (prefersReducedMotion || document.hidden) return;

      // Normalize to 60fps reference speed, capped to prevent tab-switch jumps
      const elapsedMs = now - lastTime;
      lastTime = now;
      const dt60 = Math.min(elapsedMs / (1000 / 60), 3);

      updateParticles(dt60);
      drawFrame();
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (prefersReducedMotion) {
        drawFrame();
        return;
      }
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    const handleResize = () => {
      applySize();
      if (prefersReducedMotion) {
        drawFrame();
      }
    };

    const handlePointerMove = (e) => {
      if (e.pointerType === 'touch') {
        mouse.active = false;
        return;
      }
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;
    };

    const handleMouseLeave = () => {
      mouse.active = false;
    };

    const handleVisibility = () => {
      if (document.hidden) {
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
      } else if (!prefersReducedMotion) {
        startLoop();
      }
    };

    const handleMotionChange = (e) => {
      prefersReducedMotion = e.matches;
      startLoop();
    };

    applySize();
    startLoop();

    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('blur', handleMouseLeave);
    document.addEventListener('mouseleave', handleMouseLeave);
    document.addEventListener('visibilitychange', handleVisibility);
    if (motionQuery.addEventListener) {
      motionQuery.addEventListener('change', handleMotionChange);
    } else if (motionQuery.addListener) {
      motionQuery.addListener(handleMotionChange);
    }

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('blur', handleMouseLeave);
      document.removeEventListener('mouseleave', handleMouseLeave);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (motionQuery.removeEventListener) {
        motionQuery.removeEventListener('change', handleMotionChange);
      } else if (motionQuery.removeListener) {
        motionQuery.removeListener(handleMotionChange);
      }
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="particle-bg-layer"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 0,
        pointerEvents: 'none',
        userSelect: 'none',
        overflow: 'hidden',
        background: 'linear-gradient(to bottom, #030712 0%, #000000 100%)',
      }}
    >
      {/* Slowly drifting blurred ambient aura orbs (adapted to portfolio blue accents) */}
      <div className="particle-aura-orb-1" />
      <div className="particle-aura-orb-2" />

      {/* Subtle architectural micro-dot grid */}
      <div className="particle-dot-grid" />

      {/* Ultra-subtle fractal noise layer */}
      <div className="particle-noise-overlay" />

      {/* Interactive 2D Canvas ConstellationField */}
      <canvas
        ref={canvasRef}
        style={{
          position: 'relative',
          display: 'block',
          width: '100%',
          height: '100%',
        }}
      />

      <style>{`
        .particle-aura-orb-1 {
          position: absolute;
          top: -10%;
          left: 10%;
          width: 45vw;
          height: 45vw;
          border-radius: 9999px;
          background: radial-gradient(circle, rgba(37, 99, 235, 0.22) 0%, transparent 70%);
          filter: blur(160px);
          opacity: 0.24;
          pointer-events: none;
          animation: portfolioFloatOrb1 25s ease-in-out infinite;
          will-change: transform;
        }

        .particle-aura-orb-2 {
          position: absolute;
          bottom: -15%;
          right: 5%;
          width: 50vw;
          height: 50vw;
          border-radius: 9999px;
          background: radial-gradient(circle, rgba(29, 78, 216, 0.18) 0%, transparent 70%);
          filter: blur(160px);
          opacity: 0.22;
          pointer-events: none;
          animation: portfolioFloatOrb2 30s ease-in-out infinite;
          will-change: transform;
        }

        .particle-dot-grid {
          position: absolute;
          inset: 0;
          background-image: radial-gradient(rgba(255, 255, 255, 0.04) 1px, transparent 1px);
          background-size: 32px 32px;
          opacity: 0.30;
          pointer-events: none;
        }

        .particle-noise-overlay {
          position: absolute;
          inset: 0;
          opacity: 0.12;
          pointer-events: none;
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.035'/%3E%3C/svg%3E");
        }

        @keyframes portfolioFloatOrb1 {
          0%, 100% {
            transform: translate(0, 0) scale(1);
          }
          33% {
            transform: translate(10%, -15%) scale(1.15);
          }
          66% {
            transform: translate(-5%, 10%) scale(0.9);
          }
        }

        @keyframes portfolioFloatOrb2 {
          0%, 100% {
            transform: translate(0, 0) scale(1);
          }
          50% {
            transform: translate(-10%, 15%) scale(1.1);
          }
        }

        @media (max-width: 768px) {
          .particle-aura-orb-1 {
            width: 60vw;
            height: 60vw;
            filter: blur(130px);
          }
          .particle-aura-orb-2 {
            width: 65vw;
            height: 65vw;
            filter: blur(130px);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .particle-aura-orb-1,
          .particle-aura-orb-2 {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
}
