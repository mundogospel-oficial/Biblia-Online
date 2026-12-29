import React, { useState, useRef, useEffect, useCallback } from "react";
import { ArrowLeft, Undo2, Redo2, Pencil, Type, Check } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface UploadedImageEditorModalProps {
  isOpen: boolean;
  imageUrl: string | null;
  fileName?: string;
  onClose: () => void;
  onSave?: (savedDataUrl: string, savedFile?: File) => void;
  isEn?: boolean;
}

const PALETTE_COLORS = [
  "#000000",
  "#ef4444",
  "#eab308",
  "#10b981",
  "#06b6d4",
  "#d946ef",
  "#ffffff",
];

export const UploadedImageEditorModal: React.FC<UploadedImageEditorModalProps> = ({
  isOpen,
  imageUrl,
  fileName = "imagem.png",
  onClose,
  onSave,
  isEn = false,
}) => {
  const [activeTool, setActiveTool] = useState<"draw" | "text">("draw");
  const [activeColor, setActiveColor] = useState<string>("#ef4444");
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [textInputVisible, setTextInputVisible] = useState(false);
  const [textInputValue, setTextInputValue] = useState("");
  const [textPos, setTextPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const historyRef = useRef<ImageData[]>([]);
  const historyIndexRef = useRef<number>(-1);
  const baseImageRef = useRef<HTMLImageElement | null>(null);

  const saveHistoryState = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const currentState = ctx.getImageData(0, 0, canvas.width, canvas.height);
    // Remove redo forward states
    historyRef.current = historyRef.current.slice(0, historyIndexRef.current + 1);
    historyRef.current.push(currentState);
    historyIndexRef.current = historyRef.current.length - 1;

    setCanUndo(historyIndexRef.current > 0);
    setCanRedo(false);
  }, []);

  const handleUndo = () => {
    if (historyIndexRef.current <= 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    historyIndexRef.current -= 1;
    const prevState = historyRef.current[historyIndexRef.current];
    if (prevState) {
      ctx.putImageData(prevState, 0, 0);
    }
    setCanUndo(historyIndexRef.current > 0);
    setCanRedo(historyIndexRef.current < historyRef.current.length - 1);
  };

  const handleRedo = () => {
    if (historyIndexRef.current >= historyRef.current.length - 1) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    historyIndexRef.current += 1;
    const nextState = historyRef.current[historyIndexRef.current];
    if (nextState) {
      ctx.putImageData(nextState, 0, 0);
    }
    setCanUndo(true);
    setCanRedo(historyIndexRef.current < historyRef.current.length - 1);
  };

  // Inicializa imagem no canvas
  useEffect(() => {
    if (!isOpen || !imageUrl) return;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      baseImageRef.current = img;
      const canvas = canvasRef.current;
      if (!canvas) return;

      // Definir tamanho nativo da imagem com teto para performance
      const maxWidth = 1920;
      const maxHeight = 1080;
      let { width, height } = img;

      if (width > maxWidth || height > maxHeight) {
        const ratio = Math.min(maxWidth / width, maxHeight / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }

      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        // Inicializa pilha de histórico
        historyRef.current = [ctx.getImageData(0, 0, width, height)];
        historyIndexRef.current = 0;
        setCanUndo(false);
        setCanRedo(false);
      }
    };
    img.src = imageUrl;
  }, [isOpen, imageUrl]);

  // Conversão de coordenadas para escala do canvas
  const getCanvasCoords = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    
    let clientX = 0;
    let clientY = 0;

    if ("touches" in e) {
      if (e.touches.length === 0) return { x: 0, y: 0 };
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  };

  // Funções de desenho
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (activeTool === "text") {
      const coords = getCanvasCoords(e);
      setTextPos(coords);
      setTextInputValue("");
      setTextInputVisible(true);
      return;
    }

    const coords = getCanvasCoords(e);
    isDrawingRef.current = true;
    lastPointRef.current = coords;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.beginPath();
    ctx.arc(coords.x, coords.y, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = activeColor;
    ctx.fill();
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || activeTool !== "draw") return;
    const coords = getCanvasCoords(e);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx || !lastPointRef.current) return;

    ctx.beginPath();
    ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
    ctx.lineTo(coords.x, coords.y);
    ctx.strokeStyle = activeColor;
    ctx.lineWidth = Math.max(4, Math.round(canvas.width / 220));
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();

    lastPointRef.current = coords;
  };

  const stopDrawing = () => {
    if (isDrawingRef.current) {
      isDrawingRef.current = false;
      lastPointRef.current = null;
      saveHistoryState();
    }
  };

  // Inserção de texto no canvas
  const handleCommitText = () => {
    if (!textInputValue.trim()) {
      setTextInputVisible(false);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const fontSize = Math.max(22, Math.round(canvas.width / 32));
    ctx.font = `600 ${fontSize}px system-ui, -apple-system, sans-serif`;
    ctx.fillStyle = activeColor;
    ctx.textBaseline = "middle";

    // Adiciona sombra suave para contraste legível
    ctx.shadowColor = "rgba(0, 0, 0, 0.8)";
    ctx.shadowBlur = 6;
    ctx.shadowOffsetX = 1;
    ctx.shadowOffsetY = 2;

    ctx.fillText(textInputValue, textPos.x, textPos.y);

    // Reset de sombra
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;

    setTextInputVisible(false);
    setTextInputValue("");
    saveHistoryState();
  };

  // Salvar imagem editada
  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dataUrl = canvas.toDataURL("image/png", 0.95);
    
    // Converte para File caso necessário
    canvas.toBlob((blob) => {
      const savedFile = blob ? new File([blob], fileName || "imagem_editada.png", { type: "image/png" }) : undefined;
      if (onSave) {
        onSave(dataUrl, savedFile);
      }
      onClose();
    }, "image/png", 0.95);
  };

  if (!isOpen || !imageUrl) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[99999] flex flex-col justify-between bg-[#121418] text-white select-none safe-area-top safe-area-bottom"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Barra Superior: Voltar à Esquerda, Desfazer/Refazer/Salvar à Direita */}
        <div className="w-full flex items-center justify-between px-3 sm:px-6 py-3 z-50 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10 text-white transition-colors cursor-pointer active:scale-95"
            title={isEn ? "Back" : "Voltar"}
            aria-label="Voltar"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={handleUndo}
              disabled={!canUndo}
              className="p-2 text-white/80 hover:text-white disabled:opacity-30 transition-colors cursor-pointer"
              title={isEn ? "Undo" : "Desfazer"}
              aria-label="Desfazer"
            >
              <Undo2 className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={handleRedo}
              disabled={!canRedo}
              className="p-2 text-white/80 hover:text-white disabled:opacity-30 transition-colors cursor-pointer"
              title={isEn ? "Redo" : "Refazer"}
              aria-label="Refazer"
            >
              <Redo2 className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-1.5 rounded-full bg-white text-black font-semibold text-xs sm:text-sm hover:bg-white/90 active:scale-95 transition-all shadow-md cursor-pointer ml-1"
            >
              {isEn ? "Save" : "Salvar"}
            </button>
          </div>
        </div>

        {/* Área Central: Canvas Interativo da Imagem */}
        <div className="flex-1 min-h-0 w-full flex items-center justify-center p-2 sm:p-4 overflow-hidden relative">
          <canvas
            ref={canvasRef}
            onMouseDown={startDrawing}
            onMouseMove={draw}
            onMouseUp={stopDrawing}
            onMouseLeave={stopDrawing}
            onTouchStart={startDrawing}
            onTouchMove={draw}
            onTouchEnd={stopDrawing}
            className="max-w-full max-h-[60vh] sm:max-h-[68vh] object-contain rounded-xl shadow-2xl touch-none cursor-crosshair bg-black/40"
          />

          {/* Modal / Overlay de Inserção de Texto */}
          {textInputVisible && (
            <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
              <div className="bg-[#1c1d22] border border-white/15 p-4 rounded-2xl max-w-sm w-full shadow-2xl flex flex-col gap-3">
                <p className="text-xs text-white/70 font-medium">
                  {isEn ? "Insert Text on Image:" : "Inserir Texto na Imagem:"}
                </p>
                <input
                  type="text"
                  value={textInputValue}
                  onChange={(e) => setTextInputValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleCommitText();
                    }
                  }}
                  autoFocus
                  placeholder={isEn ? "Type here..." : "Digite aqui..."}
                  className="w-full bg-white/10 border border-white/20 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-white transition-colors"
                  style={{ color: activeColor }}
                />
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setTextInputVisible(false)}
                    className="px-3 py-1.5 rounded-lg text-xs text-white/70 hover:text-white"
                  >
                    {isEn ? "Cancel" : "Cancelar"}
                  </button>
                  <button
                    type="button"
                    onClick={handleCommitText}
                    className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-white text-black hover:bg-white/90"
                  >
                    <Check className="h-4 w-4 inline mr-1" />
                    {isEn ? "Add" : "Adicionar"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Barra Inferior: Paleta de Cores e Ferramentas (Esboço / Texto) */}
        <div className="w-full flex flex-col items-center gap-3.5 pb-6 sm:pb-8 pt-2 px-4 z-50 shrink-0">
          {/* Paleta de Cores em Bolinhas */}
          <div className="flex items-center justify-center gap-3 sm:gap-4.5 bg-black/30 backdrop-blur-md px-4 py-2 rounded-full border border-white/5">
            {PALETTE_COLORS.map((color) => {
              const isSelected = activeColor === color;
              return (
                <button
                  key={color}
                  type="button"
                  onClick={() => setActiveColor(color)}
                  className={`relative rounded-full transition-all duration-150 cursor-pointer ${
                    isSelected
                      ? "h-7 w-7 sm:h-8 sm:w-8 scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#121418]"
                      : "h-5 w-5 sm:h-6 sm:w-6 hover:scale-105 opacity-80 hover:opacity-100"
                  }`}
                  style={{
                    backgroundColor: color,
                    border: color === "#000000" ? "1px solid rgba(255,255,255,0.2)" : "none",
                  }}
                  title={color}
                  aria-label={color}
                />
              );
            })}
          </div>

          {/* Botões de Ferramentas: Esboço e Texto */}
          <div className="flex items-center justify-center gap-6 sm:gap-8">
            {/* Esboço */}
            <div className="flex flex-col items-center gap-1">
              <button
                type="button"
                onClick={() => setActiveTool("draw")}
                className={`h-12 w-12 sm:h-13 sm:w-13 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-lg active:scale-95 ${
                  activeTool === "draw"
                    ? "bg-white text-black"
                    : "bg-white/10 text-white hover:bg-white/15"
                }`}
                title={isEn ? "Sketch / Draw" : "Esboço"}
                aria-label="Esboço"
              >
                <Pencil className="h-5 w-5" />
              </button>
              <span className="text-[11px] font-medium text-white/80 select-none">
                {isEn ? "Sketch" : "Esboço"}
              </span>
            </div>

            {/* Texto */}
            <div className="flex flex-col items-center gap-1">
              <button
                type="button"
                onClick={() => setActiveTool("text")}
                className={`h-12 w-12 sm:h-13 sm:w-13 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-lg active:scale-95 ${
                  activeTool === "text"
                    ? "bg-white text-black"
                    : "bg-white/10 text-white hover:bg-white/15"
                }`}
                title={isEn ? "Add Text" : "Texto"}
                aria-label="Texto"
              >
                <Type className="h-5 w-5" />
              </button>
              <span className="text-[11px] font-medium text-white/80 select-none">
                {isEn ? "Text" : "Texto"}
              </span>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
