import React, { useEffect, useRef } from "react";

interface LiquidGlassImageGenMatrixProps {
  className?: string;
  roundedClassName?: string;
}

/**
 * Simulação Física de Água + Vidro Líquido + Matriz de Micropontos
 * Componente separado sem alterações na lógica visual/física original e sem jogo da cobrinha.
 */
export const LiquidGlassImageGenMatrix: React.FC<LiquidGlassImageGenMatrixProps> = ({
  className = "w-full h-full",
  roundedClassName = "rounded-[34px]",
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const card = cardRef.current;
    const canvas = canvasRef.current;
    if (!card || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Grade de simulação física da superfície da água
    const SIM_SIZE = 96;
    let waterCurr = new Float32Array(SIM_SIZE * SIM_SIZE);
    let waterPrev = new Float32Array(SIM_SIZE * SIM_SIZE);
    let waterNext = new Float32Array(SIM_SIZE * SIM_SIZE);

    // Paletas luminosas azuladas sutis alinhadas ao tema escuro do app sob o vidro fosco
    const latentPalettes = [
      [
        { x: 0.28, y: 0.32, r: 0.55, color: [38, 130, 218] },
        { x: 0.74, y: 0.45, r: 0.52, color: [56, 152, 235] },
        { x: 0.48, y: 0.76, r: 0.58, color: [88, 166, 240] },
      ],
      [
        { x: 0.70, y: 0.28, r: 0.56, color: [30, 124, 210] },
        { x: 0.30, y: 0.52, r: 0.54, color: [42, 108, 218] },
        { x: 0.55, y: 0.78, r: 0.55, color: [76, 162, 238] },
      ],
      [
        { x: 0.35, y: 0.26, r: 0.56, color: [48, 134, 224] },
        { x: 0.72, y: 0.58, r: 0.54, color: [28, 114, 206] },
        { x: 0.32, y: 0.78, r: 0.52, color: [96, 174, 244] },
      ],
    ];

    const state = {
      time: 0,
      genProgress: 0,
      paletteIndex: 0,
      lastDropTime: 0,
      lastFrameTime: 0,
      pointer: {
        u: -1,
        v: -1,
        prevU: -1,
        prevV: -1,
        active: false,
      },
    };

    interface Dot {
      baseX: number;
      baseY: number;
      u: number;
      v: number;
      col: number;
      row: number;
      seed: number;
    }

    interface MatrixPulse {
      active: boolean;
      pos: number;
      speed: number;
      length: number;
      intensity: number;
    }

    let dots: Dot[] = [];
    let matrixPulses: MatrixPulse[] = [];
    let cols = 0;
    let rows = 0;
    let animId = 0;

    /**
     * Aplica uma perturbação circular na superfície da água
     */
    function disturbWater(u: number, v: number, radius: number, strength: number) {
      if (u < 0 || u > 1 || v < 0 || v > 1) return;
      const cx = u * (SIM_SIZE - 1);
      const cy = v * (SIM_SIZE - 1);
      const rCeil = Math.ceil(radius);
      const minX = Math.max(1, Math.floor(cx - rCeil));
      const maxX = Math.min(SIM_SIZE - 2, Math.ceil(cx + rCeil));
      const minY = Math.max(1, Math.floor(cy - rCeil));
      const maxY = Math.min(SIM_SIZE - 2, Math.ceil(cy + rCeil));

      for (let y = minY; y <= maxY; y++) {
        const dy = y - cy;
        for (let x = minX; x <= maxX; x++) {
          const dx = x - cx;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < radius) {
            const falloff = 0.5 * (1 + Math.cos((Math.PI * dist) / radius));
            const idx = y * SIM_SIZE + x;
            waterPrev[idx] = Math.max(-6, Math.min(6, waterPrev[idx] + strength * falloff));
          }
        }
      }
    }

    /**
     * Avança um passo da equação de onda 2D para simular água líquida
     */
    function stepWaterPhysics() {
      const damping = 0.98;
      for (let y = 1; y < SIM_SIZE - 1; y++) {
        const rowOffset = y * SIM_SIZE;
        for (let x = 1; x < SIM_SIZE - 1; x++) {
          const idx = rowOffset + x;
          const neighbors =
            waterCurr[idx - 1] +
            waterCurr[idx + 1] +
            waterCurr[idx - SIM_SIZE] +
            waterCurr[idx + SIM_SIZE];
          waterNext[idx] = (neighbors * 0.5 - waterPrev[idx]) * damping;
        }
      }
      const temp = waterPrev;
      waterPrev = waterCurr;
      waterCurr = waterNext;
      waterNext = temp;
    }

    /**
     * Amostragem bilinear da altura da água em coordenadas normalizadas [0, 1]
     */
    function sampleWaterHeight(u: number, v: number) {
      const clampedU = Math.max(0, Math.min(1, u));
      const clampedV = Math.max(0, Math.min(1, v));
      const fx = clampedU * (SIM_SIZE - 1);
      const fy = clampedV * (SIM_SIZE - 1);
      const x0 = Math.floor(fx);
      const y0 = Math.floor(fy);
      const x1 = Math.min(SIM_SIZE - 1, x0 + 1);
      const y1 = Math.min(SIM_SIZE - 1, y0 + 1);
      const tx = fx - x0;
      const ty = fy - y0;

      const h00 = waterCurr[y0 * SIM_SIZE + x0];
      const h10 = waterCurr[y0 * SIM_SIZE + x1];
      const h01 = waterCurr[y1 * SIM_SIZE + x0];
      const h11 = waterCurr[y1 * SIM_SIZE + x1];

      const h0 = h00 + (h10 - h00) * tx;
      const h1 = h01 + (h11 - h01) * tx;
      return h0 + (h1 - h0) * ty;
    }

    /**
     * Ajusta resolução do canvas e reconstrói a matriz de micropontos
     */
    function resize() {
      if (!card || !canvas || !ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = card.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      if (w <= 0 || h <= 0) return;

      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const pad = 16;
      const spacing = 10.5;
      const innerW = Math.max(40, w - pad * 2);
      const innerH = Math.max(40, h - pad * 2);

      cols = Math.max(4, Math.floor(innerW / spacing) + 1);
      rows = Math.max(4, Math.floor(innerH / spacing) + 1);

      const stepX = cols > 1 ? innerW / (cols - 1) : 0;
      const stepY = rows > 1 ? innerH / (rows - 1) : 0;

      dots = [];
      for (let r = 0; r < rows; r++) {
        const baseY = pad + r * stepY;
        const v = baseY / h;
        for (let c = 0; c < cols; c++) {
          const baseX = pad + c * stepX;
          const u = baseX / w;
          dots.push({
            baseX,
            baseY,
            u,
            v,
            col: c,
            row: r,
            seed: Math.random() * Math.PI * 2,
          });
        }
      }

      matrixPulses = [];
      for (let c = 0; c < cols; c++) {
        matrixPulses.push({
          active: Math.random() < 0.22,
          pos: Math.random() * rows,
          speed: 0.14 + Math.random() * 0.16,
          length: 5 + Math.floor(Math.random() * 7),
          intensity: 0.25 + Math.random() * 0.35,
        });
      }
    }

    /**
     * Renderiza um brilho ambiente bem sutil ao fundo para destacar a luz nas bolinhas
     */
    function renderLatentImageSynthesis(w: number, h: number, genProgress: number) {
      if (!ctx) return;
      const palette = latentPalettes[state.paletteIndex];
      const fadeOut = genProgress > 1.18 ? Math.max(0, 1 - (genProgress - 1.18) / 0.32) : 1;
      const overallReveal = Math.min(1, Math.max(0, genProgress / 0.9)) * fadeOut;

      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      for (let i = 0; i < palette.length; i++) {
        const orb = palette[i];
        const driftX = Math.sin(state.time * 0.32 + i * 2.1) * 0.06;
        const driftY = Math.cos(state.time * 0.27 + i * 1.7) * 0.06;
        const cx = (orb.x + driftX) * w;
        const cy = (orb.y + driftY) * h;
        const radius = orb.r * Math.max(w, h);

        const verticalWeight = Math.min(1, Math.max(0, (genProgress * 1.15 - orb.y + 0.35) / 0.65));
        const smoothWeight = verticalWeight * verticalWeight * (3 - 2 * verticalWeight);
        const alpha = 0.042 * overallReveal * smoothWeight;

        if (alpha > 0.001) {
          const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
          grad.addColorStop(0, `rgba(${orb.color[0]}, ${orb.color[1]}, ${orb.color[2]}, ${alpha.toFixed(3)})`);
          grad.addColorStop(0.6, `rgba(${orb.color[0]}, ${orb.color[1]}, ${orb.color[2]}, ${(alpha * 0.35).toFixed(3)})`);
          grad.addColorStop(1, "rgba(0, 0, 0, 0)");

          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);
        }
      }

      ctx.restore();
    }

    /**
     * Renderiza a refração da água e anima as bolinhas com fluxos de luz orgânicos
     */
    function renderWaterGlass() {
      if (!card || !ctx) return;
      const rect = card.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      if (w <= 0 || h <= 0) return;

      ctx.clearRect(0, 0, w, h);

      // Ondulação suave contínua na água
      const autoX = 0.5 + Math.cos(state.time * 0.35) * 0.32;
      const autoY = 0.5 + Math.sin(state.time * 0.28) * 0.32;
      disturbWater(autoX, autoY, 5.5, Math.sin(state.time * 1.2) * 0.018);

      // Gota leve periódica para manter a superfície líquida viva
      if (state.time - state.lastDropTime > 4.2) {
        state.lastDropTime = state.time;
        disturbWater(
          0.22 + Math.random() * 0.56,
          0.22 + Math.random() * 0.56,
          7.0,
          0.34
        );
      }

      stepWaterPhysics();

      // Ciclo contemplativo de geração (~18 segundos)
      state.genProgress += 0.0014;
      if (state.genProgress > 1.5) {
        state.genProgress = 0;
        state.paletteIndex = (state.paletteIndex + 1) % latentPalettes.length;
      }

      renderLatentImageSynthesis(w, h, state.genProgress);

      // Atualiza micro-pulsos Matrix verticais sutis
      for (let c = 0; c < matrixPulses.length; c++) {
        const p = matrixPulses[c];
        if (!p.active && Math.random() < 0.009) {
          p.active = true;
          p.pos = -2;
        }
        if (p.active) {
          p.pos += p.speed;
          if (p.pos - p.length > rows) {
            p.active = false;
          }
        }
      }

      const eps = 1.4 / SIM_SIZE;
      const maxRefractionPx = 11.5;
      const activePalette = latentPalettes[state.paletteIndex];
      const cycleFade = state.genProgress > 1.18 ? Math.max(0, 1 - (state.genProgress - 1.18) / 0.32) : 1;

      const diagSweepPos = ((state.time * 0.22) % 1.8) - 0.4;

      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];

        const hC = sampleWaterHeight(d.u, d.v);
        const hL = sampleWaterHeight(d.u - eps, d.v);
        const hR = sampleWaterHeight(d.u + eps, d.v);
        const hU = sampleWaterHeight(d.u, d.v - eps);
        const hD = sampleWaterHeight(d.u, d.v + eps);

        const gradX = (hR - hL) * 0.5;
        const gradY = (hD - hU) * 0.5;

        const laplacian = hL + hR + hU + hD - 4 * hC;
        const caustic = Math.max(0, Math.min(1, -laplacian * 1.35));
        const specular = Math.max(0, Math.min(1, (-gradX * 0.7 - gradY * 0.7) * 1.4));

        // Refração líquida real na posição dos micropontos
        const x = d.baseX + Math.tanh(gradX * 1.05) * maxRefractionPx;
        const y = d.baseY + Math.tanh(gradY * 1.05) * maxRefractionPx;

        const flowField1 =
          Math.sin(d.u * 4.2 + d.v * 3.1 - state.time * 1.15 + Math.sin(d.v * 3.5 + state.time * 0.65) * 1.2);
        const lightRibbon1 = Math.pow(Math.max(0, flowField1), 3.2);

        const flowField2 =
          Math.cos(d.u * 3.4 - d.v * 4.4 + state.time * 0.85 + Math.cos(d.u * 3.0 - state.time * 0.5) * 1.1);
        const lightRibbon2 = Math.pow(Math.max(0, flowField2), 3.8) * 0.75;

        const diagCoord = d.u * 0.65 + d.v * 0.35;
        const diagDist = Math.abs(diagCoord - diagSweepPos);
        const sweepLight = Math.max(0, 1 - diagDist / 0.22);
        const smoothSweep = sweepLight * sweepLight * (3 - 2 * sweepLight) * 0.65;

        const twinklePhase = Math.sin(state.time * 2.6 + d.seed * 4.7);
        const twinkle = twinklePhase > 0.78 ? ((twinklePhase - 0.78) / 0.22) * 0.45 : 0;

        const pulse = matrixPulses[d.col];
        let matrixGlow = 0;
        if (pulse && pulse.active) {
          const diff = pulse.pos - d.row;
          if (diff >= 0 && diff <= pulse.length) {
            matrixGlow = (1 - diff / pulse.length) * pulse.intensity * 1.25;
          }
        }

        const waveOffset = Math.sin(d.u * 4.5 + state.time * 1.1) * 0.025 + hC * 0.02;
        const rawReveal = (state.genProgress * 1.12 - (d.v + waveOffset) + 0.25) / 0.45;
        const clampedReveal = Math.min(1, Math.max(0, rawReveal));
        const resolvedFactor = clampedReveal * clampedReveal * (3 - 2 * clampedReveal) * cycleFade;

        const lightEnergy = Math.min(
          1,
          lightRibbon1 * 0.78 +
            lightRibbon2 * 0.65 +
            smoothSweep +
            caustic * 0.65 +
            specular * 0.45 +
            matrixGlow +
            twinkle
        );

        const waveLens = Math.tanh(hC * 0.45) * 0.45;
        const radius = Math.max(0.45, 0.78 + lightEnergy * 0.55 + resolvedFactor * 0.12 + waveLens);
        const alpha = Math.min(
          0.94,
          0.12 + resolvedFactor * 0.1 + lightEnergy * 0.78
        );

        const tint = activePalette[(d.col + d.row) % activePalette.length].color;
        const tintMix = Math.min(0.45, resolvedFactor * 0.25 + lightRibbon2 * 0.22);

        const r = Math.round((235 + lightEnergy * 20) * (1 - tintMix) + tint[0] * tintMix);
        const g = Math.round((242 + lightEnergy * 13) * (1 - tintMix) + tint[1] * tintMix);
        const b = Math.round(255 * (1 - tintMix) + tint[2] * tintMix);

        if (lightEnergy > 0.34) {
          const haloAlpha = (lightEnergy - 0.34) * 0.22;
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${haloAlpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x, y, radius * 2.5, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function animate(now: number) {
      if (!state.lastFrameTime) state.lastFrameTime = now;
      const dt = Math.min(0.05, (now - state.lastFrameTime) * 0.001);
      state.lastFrameTime = now;
      state.time += dt;

      renderWaterGlass();
      animId = requestAnimationFrame(animate);
    }

    function handlePointerMove(clientX: number, clientY: number) {
      if (!card) return;
      const rect = card.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const localX = clientX - rect.left;
      const localY = clientY - rect.top;
      const u = localX / rect.width;
      const v = localY / rect.height;

      if (state.pointer.active && state.pointer.prevU >= 0) {
        const du = u - state.pointer.prevU;
        const dv = v - state.pointer.prevV;
        const speed = Math.min(1.0, Math.sqrt(du * du + dv * dv) * 20);
        if (speed > 0.015) {
          disturbWater(u, v, 4.8, 0.55 + speed * 0.95);
        }
      } else {
        disturbWater(u, v, 5.2, 0.95);
      }

      state.pointer.active = true;
      state.pointer.prevU = u;
      state.pointer.prevV = v;
      state.pointer.u = u;
      state.pointer.v = v;
    }

    function handleLiquidRipple(clientX: number, clientY: number) {
      if (!card) return;
      const rect = card.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const u = (clientX - rect.left) / rect.width;
      const v = (clientY - rect.top) / rect.height;
      disturbWater(u, v, 6.5, 2.6);
      state.pointer.active = true;
      state.pointer.prevU = u;
      state.pointer.prevV = v;
      state.pointer.u = u;
      state.pointer.v = v;
    }

    function handlePointerLeave() {
      state.pointer.active = false;
      state.pointer.prevU = -1;
      state.pointer.prevV = -1;
    }

    const onMouseMove = (e: MouseEvent) => handlePointerMove(e.clientX, e.clientY);
    const onMouseDown = (e: MouseEvent) => handleLiquidRipple(e.clientX, e.clientY);
    const onMouseLeave = () => handlePointerLeave();
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        const touch = e.touches[0];
        handleLiquidRipple(touch.clientX, touch.clientY);
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        const touch = e.touches[0];
        handlePointerMove(touch.clientX, touch.clientY);
      }
    };
    const onTouchEnd = () => handlePointerLeave();

    card.addEventListener("mousemove", onMouseMove);
    card.addEventListener("mousedown", onMouseDown);
    card.addEventListener("mouseleave", onMouseLeave);
    card.addEventListener("touchstart", onTouchStart, { passive: true });
    card.addEventListener("touchmove", onTouchMove, { passive: true });
    card.addEventListener("touchend", onTouchEnd);

    const resizeObserver = new ResizeObserver(() => resize());
    resizeObserver.observe(card);
    window.addEventListener("resize", resize);

    resize();
    disturbWater(0.5, 0.5, 7.0, 1.4);
    animId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      window.removeEventListener("resize", resize);
      card.removeEventListener("mousemove", onMouseMove);
      card.removeEventListener("mousedown", onMouseDown);
      card.removeEventListener("mouseleave", onMouseLeave);
      card.removeEventListener("touchstart", onTouchStart);
      card.removeEventListener("touchmove", onTouchMove);
      card.removeEventListener("touchend", onTouchEnd);
    };
  }, []);

  return (
    <div className={`relative bg-[#030712] ${roundedClassName} ${className}`}>
      <div
        ref={cardRef}
        className={`ai-gen-liquid-glass-card w-full h-full overflow-hidden cursor-pointer ${roundedClassName}`}
      >
        {/* Camada 1: Simulação Óptica de Água + Matriz de Pontos Refratada */}
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-10" />

        {/* Camada 2: Reflexo de Menisco de Água */}
        <div className="ai-gen-water-meniscus-sheen z-20" />

        {/* Camada 3: Borda Vitrificada */}
        <div className="ai-gen-crystal-inner-rim z-30" />
      </div>
    </div>
  );
};
