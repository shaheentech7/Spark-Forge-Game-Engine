import React, { useEffect, useRef, useState } from "react";
import { ArrowDown, Play, Rocket, Sparkles } from "lucide-react";
import { usePrefersReducedMotion } from "./homeHelpers";
import { audioEngine } from "../../engine/audio";

interface HeroCanvasPreviewProps {
  onStartCreating: () => void;
  onPlayDemo: () => void;
  onScrollDown: () => void;
}

interface FloatingParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  kind: "star" | "cube" | "pyramid" | "coin" | "sphere";
  color: string;
  rot: number;
  vRot: number;
  depth: number;
}

export const HeroCanvasPreview: React.FC<HeroCanvasPreviewProps> = ({
  onStartCreating,
  onPlayDemo,
  onScrollDown,
}) => {
  const reducedMotion = usePrefersReducedMotion();
  const sectionRef = useRef<HTMLElement | null>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const mouseRef = useRef<{ x: number; y: number; active: boolean }>({ x: 0.5, y: 0.5, active: false });
  const isVisibleRef = useRef<boolean>(true);
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });
  const [typedLength, setTypedLength] = useState<number>(reducedMotion ? 18 : 0);

  const FULL_HEADLINE = "BUILD. PLAY. SHARE.";

  useEffect(() => {
    if (reducedMotion) {
      setTypedLength(FULL_HEADLINE.length);
      return;
    }
    let idx = 4;
    setTypedLength(idx);
    const timer = window.setInterval(() => {
      idx += 1;
      setTypedLength(idx);
      if (idx >= FULL_HEADLINE.length) {
        window.clearInterval(timer);
      }
    }, 52);
    return () => window.clearInterval(timer);
  }, [reducedMotion]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      (entries) => {
        isVisibleRef.current = Boolean(entries[0]?.isIntersecting);
      },
      { threshold: 0.05 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Background parallax starfield + drifting 2D/3D shapes
  useEffect(() => {
    const canvas = bgCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const palette = ["#22d3ee", "#ff9f1c", "#a855f7", "#ff4d8d", "#38bdf8"];
    const shapes: FloatingParticle[] = Array.from({ length: 34 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.00022,
      vy: (Math.random() - 0.5) * 0.00018,
      size: i % 3 === 0 ? 12 + Math.random() * 14 : 2.5 + Math.random() * 4,
      kind:
        i % 7 === 0
          ? "cube"
          : i % 7 === 1
            ? "pyramid"
            : i % 7 === 2
              ? "coin"
              : i % 7 === 3
                ? "sphere"
                : "star",
      color: palette[i % palette.length],
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.015,
      depth: 0.35 + (i % 5) * 0.2,
    }));

    let width = 1280;
    let height = 720;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(320, rect.width);
      height = Math.max(320, rect.height);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    let raf = 0;
    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);

      const mx = (mouseRef.current.x - 0.5) * 38;
      const my = (mouseRef.current.y - 0.5) * 28;

      for (const s of shapes) {
        if (!reducedMotion && isVisibleRef.current) {
          s.x += s.vx;
          s.y += s.vy;
          s.rot += s.vRot;
          if (s.x < -0.05) s.x = 1.05;
          if (s.x > 1.05) s.x = -0.05;
          if (s.y < -0.05) s.y = 1.05;
          if (s.y > 1.05) s.y = -0.05;
        }

        const px = s.x * width + mx * s.depth;
        const py = s.y * height + my * s.depth;

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(s.rot);

        if (s.kind === "star") {
          ctx.fillStyle = s.color;
          ctx.globalAlpha = 0.55;
          ctx.beginPath();
          ctx.arc(0, 0, s.size * 0.65, 0, Math.PI * 2);
          ctx.fill();
        } else if (s.kind === "cube") {
          const r = s.size;
          ctx.strokeStyle = s.color;
          ctx.lineWidth = 1.4;
          ctx.globalAlpha = 0.35;
          ctx.strokeRect(-r / 2, -r / 2, r, r);
          ctx.strokeRect(-r / 2 + 5, -r / 2 - 5, r, r);
        } else if (s.kind === "pyramid") {
          const r = s.size * 0.7;
          ctx.strokeStyle = s.color;
          ctx.lineWidth = 1.5;
          ctx.globalAlpha = 0.36;
          ctx.beginPath();
          ctx.moveTo(0, -r);
          ctx.lineTo(r * 0.9, r * 0.8);
          ctx.lineTo(-r * 0.9, r * 0.8);
          ctx.closePath();
          ctx.stroke();
        } else if (s.kind === "coin") {
          const r = s.size * 0.55;
          ctx.fillStyle = "#ff9f1c";
          ctx.globalAlpha = 0.35;
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 0.65, r, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#fde68a";
          ctx.lineWidth = 1.2;
          ctx.stroke();
        } else {
          const r = s.size * 0.58;
          const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 1, 0, 0, r);
          grad.addColorStop(0, "#ffffff");
          grad.addColorStop(0.5, s.color);
          grad.addColorStop(1, "transparent");
          ctx.globalAlpha = 0.38;
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (!reducedMotion) {
        raf = window.requestAnimationFrame(drawFrame);
      }
    };

    drawFrame();
    return () => {
      window.removeEventListener("resize", resize);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [reducedMotion]);

  // Mini playable-style arcade animation inside the right-side hero preview card
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let t = 0;
    let raf = 0;
    const sparks: Array<{ x: number; y: number; vx: number; vy: number; life: number; color: string }> = [];

    const renderScene = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Deep space sky gradient
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, "#070b14");
      bg.addColorStop(0.65, "#111b36");
      bg.addColorStop(1, "#1b1438");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Perspective cyber grid
      ctx.strokeStyle = "rgba(34, 211, 238, 0.14)";
      ctx.lineWidth = 1;
      for (let gx = 0; gx <= w; gx += 32) {
        ctx.beginPath();
        ctx.moveTo(gx, h - 58);
        ctx.lineTo(gx + (gx - w / 2) * 0.45, h);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(0, h - 58);
      ctx.lineTo(w, h - 58);
      ctx.stroke();

      // Parallax stars
      for (let i = 0; i < 20; i++) {
        const sx = ((i * 73 + t * (12 + (i % 3) * 8)) % (w + 20)) - 10;
        const sy = 20 + ((i * 41) % 120);
        ctx.fillStyle = i % 3 === 0 ? "#22d3ee" : "#e2e8f0";
        ctx.globalAlpha = 0.45 + 0.4 * Math.sin(t * 2 + i);
        ctx.fillRect(sx, sy, 2.2, 2.2);
      }
      ctx.globalAlpha = 1;

      // Ground + floating glowing neon platforms
      const plats = [
        { x: 0, y: h - 42, pw: w, ph: 42, c: "#16213e", top: "#22d3ee" },
        { x: 118, y: h - 104, pw: 106, ph: 14, c: "#312e81", top: "#a855f7" },
        { x: 268, y: h - 146, pw: 112, ph: 14, c: "#431438", top: "#ff4d8d" },
      ];
      for (const p of plats) {
        ctx.fillStyle = p.c;
        ctx.fillRect(p.x, p.y, p.pw, p.ph);
        ctx.fillStyle = p.top;
        ctx.fillRect(p.x, p.y, p.pw, 3);
      }

      // Goal beacon flag on top-right platform
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(352, h - 196, 4, 50);
      ctx.fillStyle = "#10b981";
      ctx.beginPath();
      ctx.moveTo(356, h - 196);
      ctx.lineTo(384, h - 184);
      ctx.lineTo(356, h - 172);
      ctx.closePath();
      ctx.fill();

      // Animated patrol slime enemy
      const slimeX = 248 + Math.sin(t * 1.9) * 52;
      const slimeY = h - 56;
      ctx.fillStyle = "#ff4d8d";
      ctx.beginPath();
      ctx.arc(slimeX, slimeY, 13, Math.PI, 0);
      ctx.lineTo(slimeX + 13, slimeY + 13);
      ctx.lineTo(slimeX - 13, slimeY + 13);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.fillRect(slimeX - 6, slimeY - 4, 4, 4);
      ctx.fillRect(slimeX + 2, slimeY - 4, 4, 4);

      // Jumping hero looping cleanly across ledges
      const cycle = (t * 0.55) % 4;
      let hx = 56;
      let hy = h - 76;
      if (cycle < 1.2) {
        const u = cycle / 1.2;
        hx = 56 + u * 96;
        hy = h - 76 - Math.sin(u * Math.PI) * 86 - u * 52;
      } else if (cycle < 2.5) {
        const u = (cycle - 1.2) / 1.3;
        hx = 152 + u * 150;
        hy = h - 138 - Math.sin(u * Math.PI) * 78 - u * 42;
      } else if (cycle < 3.4) {
        const u = (cycle - 2.5) / 0.9;
        hx = 302 + Math.sin(u * Math.PI) * 18;
        hy = h - 180;
      } else {
        const u = (cycle - 3.4) / 0.6;
        hx = 302 * (1 - u) + 56 * u;
        hy = (h - 180) * (1 - u) + (h - 76) * u - Math.sin(u * Math.PI) * 40;
      }

      // Spawn sparkles on coin grab
      if (!reducedMotion && Math.random() < 0.14) {
        sparks.push({
          x: hx + 12,
          y: hy + 16,
          vx: (Math.random() - 0.5) * 1.8,
          vy: -0.6 - Math.random() * 1.4,
          life: 1,
          color: Math.random() > 0.5 ? "#22d3ee" : "#ff9f1c",
        });
      }

      // Coins floating above ledges
      const coins = [
        { cx: 170, cy: h - 132 },
        { cx: 310, cy: h - 174 },
      ];
      coins.forEach((c, idx) => {
        const bob = Math.sin(t * 4 + idx) * 4;
        const spinW = 4 + Math.abs(Math.cos(t * 3 + idx)) * 6;
        ctx.fillStyle = "#ff9f1c";
        ctx.beginPath();
        ctx.ellipse(c.cx, c.cy + bob, spinW, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });

      // Draw sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.life -= 0.035;
        if (sp.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.fillStyle = sp.color;
        ctx.globalAlpha = sp.life;
        ctx.fillRect(sp.x, sp.y, 3, 3);
      }
      ctx.globalAlpha = 1;

      // Hero body + visor + cape
      ctx.fillStyle = "rgba(34, 211, 238, 0.25)";
      ctx.beginPath();
      ctx.arc(hx + 14, hy + 16, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ff9f1c";
      ctx.beginPath();
      ctx.moveTo(hx + 4, hy + 10);
      ctx.lineTo(hx - 8 - Math.sin(t * 8) * 3, hy + 26);
      ctx.lineTo(hx + 6, hy + 26);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#22d3ee";
      ctx.beginPath();
      ctx.roundRect(hx, hy, 28, 34, 7);
      ctx.fill();

      ctx.fillStyle = "#070b14";
      ctx.beginPath();
      ctx.roundRect(hx + 10, hy + 7, 15, 9, 3);
      ctx.fill();

      ctx.fillStyle = "#67e8f9";
      ctx.fillRect(hx + 14, hy + 10, 8, 3);

      // In-canvas HUD overlay
      ctx.fillStyle = "rgba(7, 11, 20, 0.72)";
      ctx.fillRect(12, 12, 126, 26);
      ctx.strokeStyle = "rgba(34, 211, 238, 0.45)";
      ctx.strokeRect(12, 12, 126, 26);
      ctx.fillStyle = "#ff9f1c";
      ctx.font = "bold 11px monospace";
      ctx.fillText("SCORE: 1,240", 22, 29);

      if (!reducedMotion && isVisibleRef.current) {
        t += 0.025;
        raf = window.requestAnimationFrame(renderScene);
      } else if (!reducedMotion) {
        raf = window.requestAnimationFrame(renderScene);
      }
    };

    renderScene();
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [reducedMotion]);

  const handleHeroMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height);
    mouseRef.current = { x: nx, y: ny, active: true };
    if (!reducedMotion) {
      setTilt({
        rx: (0.5 - ny) * 11,
        ry: (nx - 0.5) * 13,
      });
    }
  };

  return (
    <section
      ref={sectionRef}
      onMouseMove={handleHeroMouseMove}
      onMouseLeave={() => {
        mouseRef.current = { x: 0.5, y: 0.5, active: false };
        setTilt({ rx: 0, ry: 0 });
      }}
      className="relative overflow-hidden min-h-[calc(100vh-4.25rem)] flex flex-col justify-center bg-slate-950 dark:bg-[#070b14] text-white border-b border-cyan-500/20"
    >
      {/* Ambient Moving Neon Radial Orbs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute -top-24 -left-24 w-[460px] h-[460px] rounded-full blur-[120px] opacity-25"
          style={{ background: "radial-gradient(circle, #ff9f1c, transparent 70%)" }}
        />
        <div
          className="absolute top-1/3 -right-24 w-[520px] h-[520px] rounded-full blur-[130px] opacity-25"
          style={{ background: "radial-gradient(circle, #22d3ee, transparent 70%)" }}
        />
        <div
          className="absolute -bottom-32 left-1/3 w-[440px] h-[440px] rounded-full blur-[130px] opacity-20"
          style={{ background: "radial-gradient(circle, #a855f7, transparent 70%)" }}
        />
      </div>

      {/* Starfield & 2D/3D Parallax Shapes Canvas */}
      <canvas
        ref={bgCanvasRef}
        className="pointer-events-none absolute inset-0 w-full h-full"
        aria-hidden="true"
      />

      {/* Hero Foreground Content */}
      <div className="relative z-10 max-w-7xl w-full mx-auto px-4 sm:px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        {/* Left Copy & CTAs */}
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-white/5 border border-cyan-400/35 backdrop-blur-md">
            <span className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
            <span className="font-pixel text-[10px] tracking-wider text-cyan-300 uppercase">
              2D + 3D Arcade Studio
            </span>
          </div>

          <h1
            className="font-arcade text-4xl sm:text-5xl xl:text-6xl font-black tracking-tight leading-[1.06]"
            style={{ textWrap: "balance" }}
          >
            <span className="sf-hero-gradient-text bg-gradient-to-r from-[#ff9f1c] via-[#ff4d8d] to-[#22d3ee] bg-clip-text text-transparent inline-block">
              {FULL_HEADLINE.slice(0, typedLength)}
            </span>
            {typedLength < FULL_HEADLINE.length && (
              <span className="sf-cursor-caret text-cyan-400 ml-1" aria-hidden="true">
                _
              </span>
            )}
          </h1>

          <p className="text-base sm:text-lg text-slate-300 max-w-xl leading-relaxed">
            Create 2D and 3D games right in your browser, no coding needed. Snap together visual When / Then blocks, paint custom characters, and export playable worlds in seconds.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <button
              type="button"
              data-testid="guided-first-game-btn"
              onMouseEnter={() => audioEngine.playUiHover()}
              onClick={() => {
                audioEngine.playUiClick();
                onStartCreating();
              }}
              className="sf-cta-pulse inline-flex items-center gap-2.5 px-7 py-4 rounded-xl bg-gradient-to-r from-[#ff9f1c] to-[#ff6b35] text-slate-950 font-arcade font-extrabold text-sm sm:text-base tracking-wide hover:brightness-110 active:scale-[0.99] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 whitespace-nowrap"
            >
              <Rocket className="w-5 h-5" />
              Start Creating
            </button>

            <button
              type="button"
              data-testid="hero-play-demo-btn"
              onMouseEnter={() => audioEngine.playUiHover()}
              onClick={() => {
                audioEngine.playUiClick();
                onPlayDemo();
              }}
              className="inline-flex items-center gap-2.5 px-6 py-4 rounded-xl bg-cyan-500/10 border-2 border-[#22d3ee]/70 text-[#22d3ee] font-arcade font-bold text-sm sm:text-base hover:bg-cyan-500/20 hover:border-[#22d3ee] hover:shadow-[0_0_24px_rgba(34,211,238,0.35)] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" />
              Play a Demo
            </button>
          </div>

          <p className="text-xs sm:text-sm font-medium text-slate-400 tracking-wide">
            Free · No install · Works on mobile
          </p>
        </div>

        {/* Right Floating 3D-Tilting Mini Game Preview Card */}
        <div className="lg:col-span-5 flex justify-center lg:justify-end">
          <div
            className="sf-float-card w-full max-w-[440px] rounded-2xl p-3 bg-slate-900/75 border border-cyan-400/35 backdrop-blur-xl shadow-[0_24px_70px_rgba(0,0,0,0.65),0_0_40px_rgba(34,211,238,0.16)] transition-transform duration-150 ease-out"
            style={
              reducedMotion
                ? undefined
                : {
                    transform: `perspective(1000px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`,
                  }
            }
          >
            <div className="flex items-center justify-between px-2 pb-2.5">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#ff4d8d]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#ff9f1c]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#22d3ee]" />
                <span className="ml-1 font-pixel text-[9px] text-slate-300 uppercase">
                  LIVE PREVIEW · SPARK QUEST
                </span>
              </div>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 font-pixel text-[8px] text-emerald-300">
                <Sparkles className="w-2.5 h-2.5" />
                60 FPS
              </span>
            </div>

            <div className="relative rounded-xl overflow-hidden border border-white/10 bg-[#070b14]">
              <canvas
                ref={previewCanvasRef}
                width={420}
                height={240}
                className="w-full h-auto block"
                aria-label="Animated preview of a 2D platformer game running in SparkForge"
              />
              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  onPlayDemo();
                }}
                className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950/85 border border-cyan-400/50 text-cyan-300 text-xs font-semibold hover:bg-cyan-500 hover:text-slate-950 transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Play Fullscreen
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Animated Scroll Down Indicator */}
      <button
        type="button"
        onClick={onScrollDown}
        aria-label="Scroll down to explore SparkForge"
        className="sf-arrow-bounce relative z-10 mx-auto mb-5 p-2.5 rounded-full border border-white/15 bg-white/5 text-cyan-300 hover:border-cyan-400 hover:bg-cyan-500/15 transition-colors cursor-pointer"
      >
        <ArrowDown className="w-4 h-4" />
      </button>
    </section>
  );
};
