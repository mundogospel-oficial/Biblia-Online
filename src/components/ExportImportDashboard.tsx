import React, { useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Database,
  Download,
  Loader2,
  Upload
} from "lucide-react";

export interface ExportImportDashboardProps {
  onBackToChat: () => void;
  onExport: () => void | Promise<void>;
  onImportFile: (file: File) => void | Promise<void>;
  isExporting?: boolean;
  isImporting?: boolean;
  importProgress?: number;
  isEn?: boolean;
}

export const ExportImportDashboard: React.FC<ExportImportDashboardProps> = ({
  onBackToChat,
  onExport,
  onImportFile,
  isExporting = false,
  isImporting = false,
  importProgress = 0,
  isEn = false,
}) => {
  const [isDragging, setIsDragging] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportFile(file);
    }
    if (e.target) {
      e.target.value = "";
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement | HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (isImporting) return;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onImportFile(file);
    }
  };

  const includedItems = isEn
    ? [
        "Conversation history and titles",
        "Images generated in your chats",
        "Saved memories, instructions and response tone",
        "Custom skills"
      ]
    : [
        "Histórico de conversas e títulos",
        "Imagens geradas nos chats",
        "Memórias salvas, instruções e tom das respostas",
        "Habilidades personalizadas"
      ];

  return (
    <div className="flex flex-col flex-1 min-h-0 w-full max-w-3xl mx-auto py-2 sm:py-4 select-none animate-in fade-in duration-150">
      {/* Barra de Navegação Superior */}
      <div className="flex shrink-0 items-center justify-between py-2 border-b border-border/40 mb-3">
        <button
          type="button"
          onClick={onBackToChat}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{isEn ? "Back to chat" : "Voltar ao chat"}</span>
        </button>
      </div>

      {/* Conteúdo */}
      <div className="flex-1 min-h-0 overflow-y-auto space-y-5 pb-28 sm:pb-12 pr-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        {/* Cabeçalho */}
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center gap-3">
            <Database className="w-7 h-7 sm:w-[30px] sm:h-[30px] text-foreground shrink-0" />
            <h1 className="text-2xl sm:text-3xl font-medium tracking-tight text-foreground leading-tight">
              {isEn ? "Export and Import Data" : "Exportar e Importar Dados"}
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            {isEn
              ? "Export an encrypted and secure copy of your conversations, memories, skills and preferences, or import it into another account."
              : "Exporte uma cópia criptografada e segura das suas conversas, memórias, habilidades e preferências, ou importe em outra conta."}
          </p>
        </div>

        {/* Bloco 1: Exportar Dados */}
        <div className="rounded-2xl sm:rounded-3xl bg-[#0f172a]/80 sm:bg-[#0f172a]/70 border border-white/10 p-5 sm:p-6 space-y-5 shadow-[0_8px_32px_rgba(0,0,0,0.5),0_0_24px_rgba(14,116,224,0.12)] backdrop-blur-xl">
          <div className="flex items-start gap-3 border-b border-white/10 pb-4">
            <Download className="h-5 w-5 text-sky-400 shrink-0 mt-1" />
            <div className="space-y-0.5">
              <h2 className="text-base sm:text-lg font-semibold text-foreground">
                {isEn ? "Export Encrypted Data" : "Exportar Dados Criptografados"}
              </h2>
              <p className="text-xs text-muted-foreground">
                {isEn
                  ? "Download your Biblical AI data securely. It can only be opened when imported into an account inside the app."
                  : "Baixe seus dados da IA bíblica de forma segura. Ele só pode ser aberto ao ser importado em uma conta dentro do aplicativo."}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {includedItems.map((item, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-muted-foreground"
              >
                <CheckCircle2 className="h-4 w-4 text-sky-400 shrink-0" />
                <span className="text-foreground/90">{item}</span>
              </div>
            ))}
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={onExport}
              disabled={isExporting}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-60 active:scale-[0.98] text-slate-950 font-semibold text-xs sm:text-sm shadow-md transition-all cursor-pointer shrink-0"
            >
              {isExporting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{isEn ? "Encrypting & exporting..." : "Criptografando e exportando..."}</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  <span>{isEn ? "Export encrypted data" : "Exportar dados criptografados"}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Bloco 2: Importar Dados Criptografados */}
        <div className="rounded-2xl sm:rounded-3xl bg-[#0f172a]/80 sm:bg-[#0f172a]/70 border border-white/10 p-5 sm:p-6 space-y-5 shadow-[0_8px_32px_rgba(0,0,0,0.5),0_0_24px_rgba(14,116,224,0.12)] backdrop-blur-xl">
          <div className="flex items-start gap-3 border-b border-white/10 pb-4">
            <Upload className="h-5 w-5 text-sky-400 shrink-0 mt-1" />
            <div className="space-y-0.5">
              <h2 className="text-base sm:text-lg font-semibold text-foreground">
                {isEn ? "Import Encrypted Data" : "Importar Dados Criptografados"}
              </h2>
              <p className="text-xs text-muted-foreground">
                {isEn
                  ? "Load an encrypted and secure file exported by Biblical AI. The app automatically decrypts and restores the data to this account."
                  : "Carregue um arquivo criptografado e seguro exportado pela IA Bíblica. O app descriptografa automaticamente e restaura os dados nesta conta."}
              </p>
            </div>
          </div>

          <label
            onDragOver={(e) => {
              e.preventDefault();
              if (!isImporting) setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`flex flex-col items-center justify-center text-center gap-3 p-6 rounded-2xl border-2 border-dashed ${
              isDragging
                ? "border-sky-400 bg-sky-500/10"
                : "border-white/15 bg-white/[0.02]"
            } ${isImporting ? "opacity-80 pointer-events-none" : "cursor-pointer"}`}
          >
            <input
              type="file"
              accept=".biblia-vault,application/octet-stream"
              onChange={handleFileChange}
              disabled={isImporting}
              className="sr-only"
            />

            <div className="h-12 w-12 rounded-2xl bg-sky-500/10 border border-sky-500/20 text-sky-400 flex items-center justify-center">
              {isImporting ? (
                <Loader2 className="h-6 w-6 animate-spin" />
              ) : (
                <Upload className="h-6 w-6" />
              )}
            </div>

            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">
                {isImporting
                  ? isEn
                    ? `Decrypting and loading... ${importProgress}%`
                    : `Descriptografando e carregando... ${importProgress}%`
                  : isEn
                    ? "Click to choose or drag your encrypted file here"
                    : "Clique para escolher ou arraste seu arquivo criptografado aqui"}
              </p>
              <p className="text-xs text-muted-foreground">
                {isEn
                  ? "Accepts encrypted and secure files exported by Biblical AI"
                  : "Aceita arquivos criptografados e seguros exportados pela IA Bíblica"}
              </p>
            </div>

            {isImporting ? (
              <div className="w-full max-w-sm h-2 rounded-full bg-white/10 overflow-hidden mt-1">
                <div
                  className="h-full bg-sky-400 transition-all duration-200"
                  style={{ width: `${Math.max(8, importProgress)}%` }}
                />
              </div>
            ) : (
              <span className="mt-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs sm:text-sm shadow-md transition-all">
                <Upload className="h-4 w-4" />
                <span>{isEn ? "Load file" : "Carregar arquivo"}</span>
              </span>
            )}
          </label>
        </div>
      </div>
    </div>
  );
};
