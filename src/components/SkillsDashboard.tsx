import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  ScrollText,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Edit3,
  X,
  ChevronRight,
  ChevronDown,
  Loader2
} from "lucide-react";
import {
  CustomSkill,
  saveSkill,
  deleteSkill,
  sanitizeCommand
} from "@/services/skillsService";
import { validateInstructionWithGemini } from "@/services/aiService";
import { checkAndIncrementUsage, refundUsage } from "@/services/usageService";
import { toast } from "@/hooks/use-toast";

export interface SkillsDashboardProps {
  skills: CustomSkill[];
  onSkillsChange: (skills: CustomSkill[]) => void;
  onBackToChat: () => void;
  onSelectSkillForChat: (command: string) => void;
  onRequestCreateWithAI?: (topic?: string) => void;
  userId?: string;
  isEn?: boolean;
}

export const SkillsDashboard: React.FC<SkillsDashboardProps> = ({
  skills,
  onSkillsChange,
  onBackToChat,
  onSelectSkillForChat,
  userId,
  isEn = false
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSavingManual, setIsSavingManual] = useState(false);
  const [editingSkill, setEditingSkill] = useState<CustomSkill | null>(null);

  // Form State
  const [formName, setFormName] = useState("");
  const [formCommand, setFormCommand] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formInstructions, setFormInstructions] = useState("");

  // Expandable instructions view for cards
  const [expandedCardId, setExpandedCardId] = useState<string | null>(null);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isModalOpen) setIsModalOpen(false);
        else onBackToChat();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isModalOpen, onBackToChat]);

  const openNewSkillModal = () => {
    setEditingSkill(null);
    setFormName("");
    setFormCommand("");
    setFormDescription("");
    setFormInstructions("");
    setIsModalOpen(true);
  };

  const openEditModal = (skill: CustomSkill) => {
    setEditingSkill(skill);
    setFormName(skill.name);
    setFormCommand(skill.command);
    setFormDescription(skill.description);
    setFormInstructions(skill.instructions);
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    const cleanCmd = sanitizeCommand(formCommand);
    if (!formName.trim()) {
      toast({ title: "Campo obrigatório", description: "Informe o nome da habilidade.", variant: "destructive" });
      return;
    }
    if (!cleanCmd) {
      toast({ title: "Comando inválido", description: "Informe o atalho (ex: exegese).", variant: "destructive" });
      return;
    }
    if (!formInstructions.trim()) {
      toast({ title: "Instruções vazias", description: "Informe o que a IA deve aprender e aplicar.", variant: "destructive" });
      return;
    }

    // Verifica se já existe outra habilidade com o mesmo comando
    const duplicate = skills.find(s => s.command === cleanCmd && s.id !== editingSkill?.id);
    if (duplicate) {
      toast({
        title: "Atalho já em uso",
        description: `O comando /${cleanCmd} já pertence à habilidade "${duplicate.name}". Escolha outro nome de atalho.`,
        variant: "destructive"
      });
      return;
    }

    // Verificação de conformidade de diretrizes e cota compartilhada antes de salvar
    setIsSavingManual(true);
    try {
      const hasQuota = await checkAndIncrementUsage("skill_creation", userId);
      if (!hasQuota) {
        toast({
          title: "Limite de validações atingido",
          description: "Você atingiu a cota de 5 validações/criações a cada 12h.",
          variant: "destructive"
        });
        setIsSavingManual(false);
        return;
      }

      const val = await validateInstructionWithGemini(formInstructions.trim());
      if (!val.valid) {
        await refundUsage("skill_creation");
        toast({
          title: "Diretrizes violadas",
          description: val.reason || "As instruções informadas violam as diretrizes bíblicas e éticas do aplicativo.",
          variant: "destructive"
        });
        setIsSavingManual(false);
        return;
      }
    } catch {
      // continua se offline
    }

    const newSkill: CustomSkill = {
      id: editingSkill ? editingSkill.id : `skill-${Date.now()}`,
      name: formName.trim(),
      command: cleanCmd,
      description: formInstructions.trim().split("\n")[0].slice(0, 100) || `Habilidade /${cleanCmd}`,
      instructions: formInstructions.trim(),
      createdAt: editingSkill ? editingSkill.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const updated = saveSkill(newSkill, userId);
    onSkillsChange(updated);
    setIsSavingManual(false);
    setIsModalOpen(false);
  };

  const handleDelete = (skill: CustomSkill) => {
    if (window.confirm(`Deseja realmente excluir a habilidade "/${skill.command}"?`)) {
      const updated = deleteSkill(skill.id, userId);
      onSkillsChange(updated);
    }
  };

  const filteredSkills = skills.filter(s => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      s.command.toLowerCase().includes(q) ||
      s.description.toLowerCase().includes(q) ||
      s.instructions.toLowerCase().includes(q)
    );
  });

  return (
    <div className="flex flex-col flex-1 min-h-0 w-full max-w-4xl mx-auto py-2 sm:py-4 select-none animate-in fade-in duration-150">
      {/* Barra de Navegação Superior */}
      <div className="flex shrink-0 items-center justify-between py-2 border-b border-border/40 mb-3 gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={onBackToChat}
          className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer shrink-0 whitespace-nowrap select-none"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" />
          <span className="whitespace-nowrap">
            {isEn ? "Back" : "Voltar"}
            <span className="hidden md:inline">{isEn ? " to chat" : " ao chat"}</span>
          </span>
        </button>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Botão de Criação Manual */}
          <button
            type="button"
            onClick={openNewSkillModal}
            className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold bg-sky-500 hover:bg-sky-400 text-slate-950 shadow-md transition-all cursor-pointer active:scale-95 whitespace-nowrap shrink-0 select-none"
            title={isEn ? "Manual Skill" : "Nova Habilidade"}
          >
            <Plus className="h-4 w-4 stroke-[2.5] shrink-0" />
            <span className="whitespace-nowrap">
              <span className="inline sm:hidden">{isEn ? "New" : "Nova"}</span>
              <span className="hidden sm:inline">{isEn ? "Manual Skill" : "Nova Habilidade"}</span>
            </span>
          </button>
        </div>
      </div>

      {/* Conteúdo com rolagem suave */}
      <div className="flex-1 min-h-0 overflow-y-auto space-y-5 pb-12 pr-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        {/* Cabeçalho de Habilidades */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center gap-3">
            <div className="text-foreground shrink-0">
              <ScrollText className="w-7 h-7 sm:w-8 sm:h-8 text-foreground" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-medium tracking-tight text-foreground leading-tight">
              {isEn ? "Skills" : "Habilidades"}
            </h1>
          </div>

          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed max-w-2xl">
            {isEn
              ? "Create custom skills for Complex AI. In chat, type / followed by the skill name to activate specialized learning and instructions instantly."
              : "Crie habilidades personalizadas para a IA Complexa. No chat, digite / e o nome da habilidade para ativar o conhecimento e as instruções de aprendizado instantaneamente."}
          </p>
        </div>

          {/* Barra de Busca */}
          <div className="relative w-full">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground z-10 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isEn ? "Search skills" : "Buscar habilidades"}
              className="w-full bg-[#0f172a]/80 sm:bg-[#0f172a]/70 border border-white/10 rounded-2xl pl-10 pr-3.5 py-2 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-sky-500/80 backdrop-blur-xl transition-colors"
            />
          </div>

          {/* Grid de Cards de Habilidades */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredSkills.map((skill) => {
              const isExpanded = expandedCardId === skill.id;

              return (
                <motion.div
                  key={skill.id}
                  layout
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.18 }}
                  className="rounded-2xl sm:rounded-3xl bg-[#0f172a]/80 sm:bg-[#0f172a]/70 border border-white/10 hover:border-white/20 p-4 sm:p-5 flex flex-col justify-between gap-3.5 shadow-[0_8px_32px_rgba(0,0,0,0.5),0_0_24px_rgba(14,116,224,0.12)] backdrop-blur-xl transition-all relative overflow-hidden"
                >
                  {/* Topo do Card: Badge do comando + Nome */}
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded-lg bg-sky-500/15 text-sky-400 border border-sky-500/25 tracking-tight flex items-center gap-1">
                        <span>/{skill.command}</span>
                      </span>

                      <div className="flex items-center gap-1 text-muted-foreground">
                        <button
                          type="button"
                          onClick={() => openEditModal(skill)}
                          className="p-1.5 rounded-lg hover:bg-white/10 hover:text-foreground transition-colors cursor-pointer"
                          title={isEn ? "Edit skill" : "Editar habilidade"}
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(skill)}
                          className="p-1.5 rounded-lg hover:bg-destructive/20 hover:text-destructive transition-colors cursor-pointer"
                          title={isEn ? "Delete skill" : "Excluir habilidade"}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <h3 className="text-sm sm:text-base font-semibold text-foreground leading-snug">
                      {skill.name}
                    </h3>
                  </div>

                  {/* Instruções da Habilidade unificadas em um único bloco */}
                  <div className="rounded-xl bg-white/[0.03] border border-white/5 p-2.5 text-xs text-muted-foreground space-y-1">
                    <button
                      type="button"
                      onClick={() => setExpandedCardId(isExpanded ? null : skill.id)}
                      className="w-full flex items-center justify-between font-medium text-foreground/90 hover:text-foreground cursor-pointer text-[11px]"
                    >
                      <span className="flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 text-sky-400" />
                        <span>{isEn ? "Instructions" : "Instruções"}</span>
                      </span>
                      <ChevronDown className={`h-3 w-3 text-muted-foreground transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                    </button>

                    <p className={`text-[11px] text-muted-foreground leading-relaxed whitespace-pre-line font-mono ${isExpanded ? "" : "line-clamp-3"}`}>
                      {skill.instructions}
                    </p>
                  </div>

                {/* Rodapé do Card: Ação rápida para testar no chat */}
                <div className="pt-1 border-t border-white/10 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-muted-foreground">
                    Modo Complexo
                  </span>

                  <button
                    type="button"
                    onClick={() => onSelectSkillForChat(skill.command)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-foreground text-xs font-semibold shadow-xs transition-all cursor-pointer active:scale-95"
                  >
                    <span>{isEn ? "Use in Chat" : "Usar no Chat"}</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </motion.div>
            );
          })}

          {filteredSkills.length === 0 && (
            <div className="col-span-full py-12 px-4 rounded-3xl bg-[#0f172a]/80 sm:bg-[#0f172a]/70 border border-dashed border-white/15 text-center space-y-4 shadow-[0_8px_32px_rgba(0,0,0,0.5),0_0_24px_rgba(14,116,224,0.12)] backdrop-blur-xl">
              <ScrollText className="h-10 w-10 text-muted-foreground mx-auto opacity-40" />
              <div className="space-y-1 max-w-md mx-auto">
                <h3 className="text-base font-semibold text-foreground">
                  Nenhuma habilidade criada ainda
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  Crie uma habilidade personalizada para ensinar à IA Complexa como raciocinar.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal de Criação / Edição Manual de Habilidade */}
      <AnimatePresence>
        {isModalOpen && (
          <motion.div
            key="manual-skill-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={() => !isSavingManual && setIsModalOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm select-none"
          >
            <motion.div
              key="manual-skill-modal-card"
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md max-h-[90vh] flex flex-col rounded-3xl bg-[#0f172a]/95 border border-white/10 shadow-[0_20px_60px_rgba(0,0,0,0.65),0_0_28px_rgba(14,116,224,0.12)] backdrop-blur-2xl overflow-hidden"
            >
              {/* Topo do Modal */}
              <div className="flex items-center justify-between px-6 pt-5 pb-2">
                <div className="flex items-center gap-2.5">
                  <ScrollText className="h-4.5 w-4.5 text-sky-400 shrink-0" />
                  <h2 className="font-sans text-base sm:text-lg font-semibold text-foreground tracking-tight">
                    {editingSkill
                      ? (isEn ? "Edit Skill" : "Editar Habilidade")
                      : (isEn ? "New Skill" : "Nova Habilidade")}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => !isSavingManual && setIsModalOpen(false)}
                  disabled={isSavingManual}
                  aria-label={isEn ? "Close" : "Fechar"}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:text-foreground hover:bg-white/[0.08] transition-colors cursor-pointer disabled:opacity-50"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Corpo com formulário */}
              <form onSubmit={handleSave} className="flex-1 overflow-y-auto px-6 pt-3 pb-6 space-y-4 [scrollbar-width:none]">
                {/* Nome */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-muted-foreground">
                    {isEn ? "Name" : "Nome"}
                  </label>
                  <input
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder={isEn ? "e.g. Morphological Exegesis" : "Ex: Exegese Morfológica"}
                    required
                    disabled={isSavingManual}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.06] border border-white/10 text-sm text-foreground placeholder:text-muted-foreground/55 focus:outline-none focus:border-sky-400/70 focus:bg-white/[0.06] transition-all disabled:opacity-50"
                  />
                </div>

                {/* Atalho */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-muted-foreground">
                    {isEn ? "Chat shortcut" : "Atalho no chat"}
                  </label>
                  <div className="relative flex items-center">
                    <span className="absolute left-3.5 z-10 text-sky-400 font-mono font-semibold text-sm pointer-events-none select-none">
                      /
                    </span>
                    <input
                      type="text"
                      value={formCommand}
                      onChange={(e) => setFormCommand(e.target.value)}
                      placeholder="exegese"
                      required
                      disabled={isSavingManual}
                      className="w-full pl-8 pr-3.5 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.06] border border-white/10 font-mono text-sm text-foreground placeholder:text-muted-foreground/55 focus:outline-none focus:border-sky-400/70 focus:bg-white/[0.06] transition-all lowercase disabled:opacity-50"
                    />
                  </div>
                </div>

                {/* Instruções */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-muted-foreground">
                    {isEn ? "Instructions" : "Instruções"}
                  </label>
                  <textarea
                    rows={4}
                    value={formInstructions}
                    onChange={(e) => setFormInstructions(e.target.value)}
                    placeholder={
                      isEn
                        ? "Describe how Complex AI should analyze and respond..."
                        : "Descreva como a IA Complexa deve analisar e responder..."
                    }
                    required
                    disabled={isSavingManual}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.06] border border-white/10 text-sm text-foreground placeholder:text-muted-foreground/55 focus:outline-none focus:border-sky-400/70 focus:bg-white/[0.06] transition-all leading-relaxed resize-none disabled:opacity-50"
                  />
                </div>

                {/* Botões do Rodapé */}
                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    disabled={isSavingManual}
                    className="px-4 py-2 rounded-xl text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-white/[0.06] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {isEn ? "Cancel" : "Cancelar"}
                  </button>

                  <button
                    type="submit"
                    disabled={isSavingManual}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-semibold bg-sky-500 hover:bg-sky-400 text-slate-950 shadow-sm transition-all cursor-pointer active:scale-95 disabled:opacity-50"
                  >
                    {isSavingManual ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>{isEn ? "Validating..." : "Validando..."}</span>
                      </>
                    ) : (
                      <span>
                        {editingSkill
                          ? (isEn ? "Save" : "Salvar")
                          : (isEn ? "Create Skill" : "Criar Habilidade")}
                      </span>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
