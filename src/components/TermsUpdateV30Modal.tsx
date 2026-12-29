import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase, isSupabaseConfigured } from "@/integrations/supabase/client";
import { syncKeyToSupabase } from "@/services/userSyncService";
import { logLegalAccessEvent } from "@/services/legalLogService";

const TERMS_KEY_PREFIX = "biblia_terms_update_v30_seen_";
const WELCOME_KEY_PREFIX = "biblia_welcome_v30_seen_";
const TERMS_SUPABASE_REF = "TERMS_UPDATE_V30_SEEN";
const WELCOME_SUPABASE_REF = "WELCOME_V30_SEEN";

const getAccountTermsKey = (userId: string) => `${TERMS_KEY_PREFIX}${userId}`;
const getAccountWelcomeKey = (userId: string) => `${WELCOME_KEY_PREFIX}${userId}`;

const TERMS_UP_STYLES = `
  .terms-up-overlay {
    position: fixed;
    inset: 0;
    z-index: 9999;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    background: rgba(0, 0, 0, 0.88);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    overflow: hidden;
    overscroll-behavior: none;
    touch-action: none;
    animation: termsUpFadeIn 0.2s ease-out both;
    font-family: "Inter", system-ui, -apple-system, sans-serif;
    box-sizing: border-box;
  }

  .terms-up-overlay *, .terms-up-overlay *::before, .terms-up-overlay *::after {
    box-sizing: border-box;
  }

  .terms-up-card {
    position: relative;
    width: 100%;
    max-width: 512px;
    max-height: 80vh;
    max-height: 80dvh;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    margin: auto;
    border-radius: 16px;
    background: linear-gradient(135deg, rgba(12, 14, 18, 0.92) 0%, rgba(5, 7, 10, 0.96) 100%);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    border: 1px solid rgba(56, 189, 248, 0.25);
    box-shadow: 0 24px 70px rgba(0, 0, 0, 0.75);
    color: #ffffff;
    animation: termsUpModalIn 0.24s cubic-bezier(0.16, 1, 0.3, 1) both;
  }

  .terms-up-glow-top {
    position: absolute;
    top: -96px;
    left: -64px;
    width: 240px;
    height: 240px;
    background: rgba(56, 189, 248, 0.15);
    border-radius: 9999px;
    filter: blur(90px);
    pointer-events: none;
  }

  .terms-up-glow-bottom {
    position: absolute;
    bottom: -96px;
    right: -64px;
    width: 240px;
    height: 240px;
    background: rgba(2, 132, 199, 0.15);
    border-radius: 9999px;
    filter: blur(90px);
    pointer-events: none;
  }

  .terms-up-header {
    flex-shrink: 0;
    position: relative;
    z-index: 10;
    padding: 16px 24px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  }

  .terms-up-badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: #38bdf8;
    margin-bottom: 4px;
  }

  .terms-up-title {
    margin: 0;
    font-family: "Playfair Display", Georgia, serif;
    font-size: 18px;
    font-weight: 700;
    line-height: 1.375;
    letter-spacing: -0.02em;
    color: #ffffff;
  }

  .terms-up-subtitle {
    margin: 2px 0 0;
    font-size: 12px;
    font-weight: 300;
    color: rgba(224, 242, 254, 0.7);
  }

  .terms-up-body {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    touch-action: auto;
    padding: 16px 24px;
    position: relative;
    z-index: 10;
  }

  .terms-up-content {
    display: flex;
    flex-direction: column;
    gap: 18px;
    font-size: 13px;
    font-weight: 300;
    line-height: 1.625;
    color: rgba(224, 242, 254, 0.8);
  }

  .terms-up-content h3 {
    margin: 0 0 6px;
    font-family: "Playfair Display", Georgia, serif;
    font-size: 14px;
    font-weight: 500;
    color: #ffffff;
  }

  .terms-up-content p {
    margin: 0;
  }

  .terms-up-content p + p {
    margin-top: 6px;
  }

  .terms-up-content ul {
    margin: 6px 0 0;
    padding-left: 4px;
    list-style-type: disc;
    list-style-position: inside;
  }

  .terms-up-content li + li {
    margin-top: 4px;
  }

  .terms-up-content strong {
    color: #ffffff;
    font-weight: 500;
  }

  .terms-up-note {
    margin-top: 6px !important;
    color: rgba(224, 242, 254, 0.9);
    font-style: italic;
  }

  .terms-up-law {
    margin-top: 12px !important;
    padding-top: 12px;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
    color: rgba(255, 255, 255, 0.9);
    font-style: italic;
  }

  .terms-up-footer {
    flex-shrink: 0;
    position: relative;
    z-index: 10;
    padding: 14px 24px;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
    display: flex;
    align-items: center;
    justify-content: flex-end;
    background: rgba(0, 0, 0, 0.25);
  }

  .terms-up-btn {
    width: 100%;
    padding: 10px 28px;
    border-radius: 9999px;
    font-size: 12px;
    font-weight: 600;
    background: linear-gradient(to bottom, #7dd3fc, #38bdf8);
    color: #051224;
    border: 1px solid #bae6fd;
    box-shadow: 0 4px 20px rgba(56, 189, 248, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.6);
    text-align: center;
    cursor: pointer;
    transition: filter 0.2s ease;
  }

  .terms-up-btn:hover {
    filter: brightness(1.05);
  }

  @media (min-width: 640px) {
    .terms-up-card { border-radius: 24px; }
    .terms-up-title { font-size: 20px; }
    .terms-up-subtitle { font-size: 13px; }
    .terms-up-body { padding: 20px 24px; }
    .terms-up-content { font-size: 14px; }
    .terms-up-content h3 { font-size: 15px; }
    .terms-up-btn { width: auto; font-size: 14px; }
  }

  @keyframes termsUpFadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }

  @keyframes termsUpModalIn {
    from { opacity: 0; transform: translate3d(0, 14px, 0) scale(0.96); }
    to { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
  }
`;

export const TermsUpdateV30Modal = () => {
  const { user, loading } = useAuth();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let active = true;
    let timerId: number | null = null;

    const isTermsSeenLocally = (userId: string) => {
      try {
        return localStorage.getItem(getAccountTermsKey(userId)) === "true";
      } catch {
        return false;
      }
    };

    const isWelcomeSeenLocally = (userId: string) => {
      try {
        return localStorage.getItem(getAccountWelcomeKey(userId)) === "true";
      } catch {
        return false;
      }
    };

    const scheduleModal = (userId: string) => {
      if (!active || timerId !== null || isTermsSeenLocally(userId)) return;
      timerId = window.setTimeout(() => {
        if (active && !isTermsSeenLocally(userId)) {
          setVisible(true);
        }
      }, 3000);
    };

    const handleWelcomeDismissed = (event: Event) => {
      const customEvent = event as CustomEvent<{ userId?: string }>;
      if (!user?.sub) return;
      if (customEvent.detail?.userId && customEvent.detail.userId !== user.sub) return;
      scheduleModal(user.sub);
    };

    window.addEventListener("biblia-v30-dismissed", handleWelcomeDismissed);

    const checkAndSchedule = async () => {
      if (loading || !user?.sub) {
        if (active) setVisible(false);
        return;
      }

      if (typeof navigator !== "undefined") {
        const ua = navigator.userAgent || "";
        if (/googlebot|bingbot|applebot|chrome-lighthouse|pagespeed/i.test(ua)) {
          if (active) setVisible(false);
          return;
        }
      }

      try {
        if (sessionStorage.getItem("auth_pending_verification") === "true") {
          if (active) setVisible(false);
          return;
        }
      } catch {}

      if (isTermsSeenLocally(user.sub)) {
        if (active) setVisible(false);
        return;
      }

      let welcomeSeen = isWelcomeSeenLocally(user.sub);

      if (isSupabaseConfigured) {
        try {
          const { data: authData, error: authError } = await supabase.auth.getUser();
          if (!active) return;

          if (authError || !authData?.user || authData.user.id !== user.sub) {
            setVisible(false);
            return;
          }

          if (authData.user.user_metadata?.terms_update_v30_seen === true) {
            try {
              localStorage.setItem(getAccountTermsKey(user.sub), "true");
            } catch {}
            setVisible(false);
            return;
          }

          if (authData.user.user_metadata?.welcome_v30_seen === true) {
            welcomeSeen = true;
          }

          const { data: notesRows, error: notesError } = await supabase
            .from("user_notes")
            .select("verse_reference, note_text")
            .eq("user_id", authData.user.id)
            .in("verse_reference", [TERMS_SUPABASE_REF, WELCOME_SUPABASE_REF]);

          if (!active) return;

          if (!notesError && Array.isArray(notesRows)) {
            const termsRow = notesRows.find((r) => r.verse_reference === TERMS_SUPABASE_REF);
            const welcomeRow = notesRows.find((r) => r.verse_reference === WELCOME_SUPABASE_REF);

            if (termsRow?.note_text === "true") {
              try {
                localStorage.setItem(getAccountTermsKey(user.sub), "true");
              } catch {}
              setVisible(false);
              return;
            }

            if (welcomeRow?.note_text === "true") {
              welcomeSeen = true;
            }
          }
        } catch {
          // Mantém verificação resiliente
        }
      }

      if (welcomeSeen) {
        scheduleModal(user.sub);
      }
    };

    checkAndSchedule();

    return () => {
      active = false;
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
      window.removeEventListener("biblia-v30-dismissed", handleWelcomeDismissed);
    };
  }, [user?.sub, loading]);

  const handleAccept = async () => {
    setVisible(false);
    if (!user?.sub) return;

    const userId = user.sub;
    try {
      localStorage.setItem(getAccountTermsKey(userId), "true");
    } catch {}

    try {
      await Promise.allSettled([
        syncKeyToSupabase(TERMS_SUPABASE_REF, "true"),
        isSupabaseConfigured
          ? supabase.auth.updateUser({
              data: {
                terms_update_v30_seen: true,
              },
            })
          : Promise.resolve(),
        logLegalAccessEvent("terms_accept", {
          metadata: {
            version: "3.0",
            source: "terms_update_v30_modal",
          },
        }),
      ]);
    } catch {}
  };

  if (!visible) return null;

  return (
    <>
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&family=Playfair+Display:wght@400;600;700&display=swap"
      />
      <style>{TERMS_UP_STYLES}</style>

      <div
        id="biblia-terms-modal"
        className="terms-up-overlay"
        role="dialog"
        aria-modal="true"
        aria-labelledby="terms-up-modal-title"
      >
        <div className="terms-up-card">
          <div className="terms-up-glow-top"></div>
          <div className="terms-up-glow-bottom"></div>

          <div className="terms-up-header">
            <div className="terms-up-badge">
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
              <span>Atualização • Termos de Uso</span>
            </div>
            <h2 id="terms-up-modal-title" className="terms-up-title">
              Mudança nos termos de uso do app
            </h2>
            <p className="terms-up-subtitle">
              Termos de Uso e Política de Privacidade – Biblia Online
            </p>
          </div>

          <div className="terms-up-body">
            <div className="terms-up-content">
              <div>
                <h3>1. Aceitação dos Termos</h3>
                <p>Ao acessar, cadastrar-se ou utilizar o site e o aplicativo Bíblia Online, o usuário declara ter lido, compreendido e concordado integralmente com estes Termos de Uso e Política de Privacidade. Caso o usuário não concorde com qualquer uma das disposições estabelecidas neste documento, deve abster-se imediatamente de utilizar os nossos serviços e funcionalidades.</p>
              </div>

              <div>
                <h3>2. Uso da Inteligência Artificial (IA) e Isenção de Responsabilidade</h3>
                <p>A Inteligência Artificial disponibilizada pela plataforma atua exclusivamente como ferramenta auxiliar para pesquisas, consultas e estudos bíblicos.</p>
                <ul>
                  <li><strong>Ausência de Aconselhamento:</strong> As respostas e interações geradas por IA não substituem, sob nenhuma hipótese, o aconselhamento humano, seja ele pastoral, teológico, médico, jurídico, financeiro ou psicológico.</li>
                  <li><strong>Inconsistências e &quot;Alucinações&quot;:</strong> Embora a plataforma adote medidas contínuas para mitigar erros, o usuário reconhece que sistemas de IA podem gerar conteúdos incorretos, imprecisos ou fora de contexto (&quot;alucinações&quot;). Tais respostas possuem caráter estritamente informativo e não devem ser utilizadas como fonte única para decisões pessoais.</li>
                  <li><strong>Escopo de Aplicação:</strong> Os avisos sobre as limitações da IA aplicam-se a todas as funcionalidades baseadas nessa tecnologia, incluindo a IA bíblica, o suporte rápido de IA , Criador de imagens com IA e demais ferramentas integradas.</li>
                  <li><strong>Recomendação de Segurança:</strong> Desaconselha-se expressamente o envio ou compartilhamento de dados pessoais sensíveis, senhas, documentos ou informações financeiras no ambiente de chat com a IA.</li>
                </ul>
              </div>

              <div>
                <h3>3. Privacidade e Proteção de Dados</h3>
                <p>A segurança e a privacidade das informações dos usuários são compromissos prioritários do Bíblia Online. Adotamos medidas técnicas e administrativas aptas a proteger os dados pessoais contra acessos não autorizados, perdas ou alterações. Contudo, tendo em vista a natureza dos ambientes digitais, o usuário reconhece que nenhum sistema é inexpugnável. Ocorrendo qualquer incidente de segurança relevante, a plataforma agirá com prontidão para mitigar os impactos, em estrita conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018 - LGPD).</p>
              </div>

              <div>
                <h3>4. Ferramenta de Geração de Imagens</h3>
                <p>O recurso de geração visual destina-se exclusivamente à criação de artes com versículos, trechos e mensagens de cunho cristão e edificante.</p>
                <ul>
                  <li><strong>Uso Proibido:</strong> É proibida a utilização da ferramenta para gerar conteúdos ofensivos, ilícitos, que prejudicam o próximo, de jeito incompatível com a finalidade espiritual e ética da plataforma.</li>
                  <li><strong>Mecanismos de Controle e Sanções:</strong> A ferramenta conta com filtros automatizados que podem aplicar suspensões temporárias preventivas. Qualquer tentativa de burlar esses controles ou fazer uso indevido do sistema sujeitará a conta do usuário à análise técnica e humana, podendo acarretar o banimento definitivo, sem prejuízo das penalidades legais cabíveis.</li>
                </ul>
              </div>

              <div>
                <h3>5. Contas de Usuário e Credenciais</h3>
                <p>Ao criar uma conta no aplicativo, o usuário responsabiliza-se integralmente pela manutenção da confidencialidade de suas credenciais de acesso (e-mail e senha) e por todas as atividades realizadas sob sua conta. O acesso é estritamente pessoal e intransferível, sendo vedado o compartilhamento de credenciais com terceiros.</p>
              </div>

              <div>
                <h3>6. Modificações dos Termos de Uso</h3>
                <p>A Bíblia Online reserva-se o direito de revisar, alterar ou atualizar estes Termos a qualquer tempo, visando ao aprimoramento dos serviços ou ao cumprimento de exigências legais. Em caso de alterações substanciais que impactem os direitos dos usuários, envidaremos esforços razoáveis para notificá-los por meio da plataforma ou e-mail cadastrado. O uso continuado dos serviços após a publicação das alterações constituirá aceitação tácita dos novos Termos.</p>
              </div>

              <div>
                <h3>7. Suporte e Atendimento ao Usuário</h3>
                <p>O atendimento a dúvidas, solicitações de suporte e reclamações deve ser canalizado prioritariamente através do Fórum, integrado ao sistema da plataforma. Para maior agilidade, o usuário poderá optar pelo Suporte Rápido de IA, ciente de que se trata de um atendimento automatizado sujeito a eventuais inconsistências informacionais.</p>
              </div>

              <div>
                <h3>8. Exclusão de Conta e Eliminação de Dados</h3>
                <p>O usuário possui o direito de encerrar sua conta e solicitar a exclusão de seus dados a qualquer momento. O procedimento pode ser realizado diretamente pelo aplicativo, na seção de configurações da conta, resultando no desligamento e remoção automatizada dos dados. Alternativamente, a solicitação pode ser formalizada por meio do nosso Portal de Direitos de Dados. Para cumprir o marco legal da internet (Lei nº 12.965), guardamos os dados da conta excluída por 6 meses de forma segura, sendo excluído automaticamente depois de 6 meses.</p>
              </div>

              <div>
                <h3>9. Direitos sobre os Dados e Limitação de Responsabilidade por Terceiros</h3>
                <p>Por meio do Portal de Direitos de Dados disponível em nosso site, o usuário pode exercer suas prerrogativas legais, solicitando:</p>
                <ul>
                  <li>Confirmação e acesso aos seus dados pessoais;</li>
                  <li>Correção de dados incompletos, inexatos ou desatualizados;</li>
                  <li>Exclusão permanente da conta e dados vinculados;</li>
                  <li>Portabilidade dos dados, mediante envio de relatório seguro ao e-mail cadastrado.</li>
                </ul>
                <p className="terms-up-note">Isenções e Revisão: A plataforma garante o direito de revisão humana para casos de banimentos aplicados ao usuário. A Bíblia Online não se responsabiliza pela transmissão não autorizada de dados efetuada diretamente pelo próprio usuário a serviços externos, tampouco por indisponibilidades técnicas decorrentes de ataques cibernéticos ou falhas de infraestrutura alheias ao seu controle direto.</p>
              </div>

              <div>
                <h3>10. Atendimento e Canais de Suporte</h3>
                <p>Garantimos ao usuário o direito de suporte para o uso adequado da plataforma. O atendimento inicial, o Suporte Rápido é  intermediado por sistemas automatizados de Inteligência Artificial para otimização de tempo. Caso a resposta automatizada não solucione a demanda de maneira satisfatória, o usuário poderá acionar a opção Fórum no site, direcionando a solicitação para nossa equipe especializada. O fórum está sujeito a prazos de resposta que variam conforme a demanda do serviço.</p>
              </div>

              <div>
                <h3>11. Avaliações, Feedbacks e Melhoria Contínua</h3>
                <p>O usuário é incentivado a enviar avaliações, comentários e sugestões de melhoria por meio do Fórum. Toda contribuição é tratada como subsídio para o aprimoramento da plataforma. Caso identifique imprecisões geradas pela IA nesses canais, o usuário deve acionar a ferramenta de Fórum para os devidos ajustes.</p>
              </div>

              <div>
                <h3>12. Transparência no Processamento e Treinamento de IA</h3>
                <p>Ao utilizar o chat da plataforma, o usuário interage com um modelo de Inteligência Artificial. Os dados podem ser usados para treinamentos por terceiros, sendo submetidos a processos rigorosos de ocultação de dados pessoais. Por isso o usuário tem o dever de não compartilhar informações pessoais com a IA. Nosso sistema tem travas rigorosas para impedir treinamento de dados, mas apesar das proteções pode ocorrer processamento de dados por terceiros. O processamento de dados pessoais são feitos com cautela por terceiros, não sendo usados para treinamento e aperfeiçoamento (fora da IA).</p>
              </div>

              <div>
                <h3>13. Coleta de Dados, Finalidades e Transferência Internacional</h3>
                <p>Coletamos dados estritamente necessários para a operação e segurança da plataforma, tais como nome, endereço de e-mail e registros de acesso, foto de perfil, senha, cumprindo as disposições do Marco Civil da Internet (Lei nº 12.965/2014) e da LGPD. Para garantir alta disponibilidade, a plataforma utiliza infraestrutura em nuvem de ponta (como Supabase e Vercel), o que pode envolver a transferência internacional de dados para servidores localizados no exterior. Tais prestadores adotam padrões globais rígidos de segurança da informação compatíveis com a legislação brasileira.</p>
              </div>

              <div>
                <h3>14. Direitos do Titular dos Dados e Encarregado (Art. 18 e 41 da LGPD)</h3>
                <p>A plataforma é operada pelo canal Mundo Gospel, focado em integrar cristãos em uma comunidade para cristãos. Em qualquer dúvida ou contato pessoal envie um email para: suporte.mundogospel@gmail.com</p>
                <p>Em conformidade com o Artigo 18 da LGPD, o usuário, na condição de titular dos dados pessoais, pode a qualquer momento pedir, o acesso aos dados, a correção de dados incorretos, a anonimização, bloqueio ou eliminação de dados desnecessários, bem como a revogação do consentimento.</p>
                <p>As solicitações referentes à proteção de dados e ao exercício dos direitos do titular devem ser enviadas para o Portal de direito de dados, ou pelo email: suporte.mundogospel@gmail.com</p>
              </div>

              <div>
                <h3>15. Gerenciamento e Uso de Cookies</h3>
                <p>A plataforma utiliza:</p>
                <ul>
                  <li><strong>Cookies Essenciais:</strong> Indispensáveis para o funcionamento do sistema, autenticação de sessão e segurança;</li>
                  <li><strong>Cookies Analíticos:</strong> Utilizados (de forma opcional) para compreender o comportamento de navegação e melhorar a performance da aplicação. O usuário pode gerenciar suas preferências e aceite de cookies não essenciais a qualquer momento por meio do banner de consentimento disponibilizado na plataforma.</li>
                </ul>
              </div>

              <div>
                <h3>16. Proteção de Menores de Idade</h3>
                <p>A Bíblia Online incentiva o estudo bíblico por jovens e adolescentes, respeitando o Artigo 14 da LGPD e o Estatuto da Criança e do Adolescente (ECA):</p>
                <ul>
                  <li><strong>Adolescentes (entre 12 e 18 anos):</strong> Devem utilizar a plataforma sob a orientação e supervisão de seus pais ou responsáveis legais.</li>
                  <li><strong>Crianças (menores de 12 anos):</strong> O cadastro e o fornecimento de qualquer dado pessoal somente podem ser realizados com o consentimento específico pelo responsável.</li>
                </ul>
                <p className="terms-up-note">Caso os pais ou responsáveis queiram excluir a conta do menor, poderão solicitar a exclusão imediata da conta e das informações por meio do Portal de direito de dados.</p>
              </div>

              <div>
                <h3>17. Segurança e Proteção (Sentinel Security)</h3>
                <p>Para manter um ambiente seguro contra fraudes e acessos indevidos, nossa plataforma realiza um monitoramento contínuo. Se você encontrar uma &quot;tela azul&quot; no aplicativo, entenda que é uma medida automática de segurança para proteger a sua conta. Para normalizar o acesso, basta realizar o login na sua conta pelo botão “entrar e remover bloqueio” ou solicitar uma revisão pelo nosso fórum. Embora possamos restringir o uso em casos de atividades mal-intencionadas, asseguramos que todo usuário tem o direito de solicitar uma revisão do bloqueio a qualquer momento.</p>
              </div>

              <div>
                <h3>18. Serviços de Terceiros e Processamento Terceirizado</h3>
                <p>Para viabilizar as funcionalidades avançadas da aplicação, a Bíblia Online integra APIs de processamento de dados e modelos de linguagem mantidos por terceiros. Os dados pessoais identificáveis são removidos das requisições enviadas à IA sempre que viável. No entanto, o usuário é ostensivamente alertado a não inserir dados sigilosos, financeiros ou sensíveis no chat. Para tratar de assuntos confidenciais, o usuário deve recorrer exclusivamente ao fórum</p>
              </div>

              <div>
                <h3>19. Natureza do Serviço e Diretrizes de Comunidade</h3>
                <p>A Bíblia Online é um serviço de acesso público e gratuito destinado ao fomento e estudo da fé cristã. A utilização da plataforma está condicionada ao uso ético, respeitoso e alinhado com suas finalidades institucionais. Recomendamos que usuários que não concordem com os valores éticos e cristãos promovidos pela plataforma observem estritamente as diretrizes de convivência e respeitem o propósito comunitário do aplicativo.</p>
              </div>

              <div>
                <h3>20. Propriedade Intelectual e Legislação Aplicável</h3>
                <p>Todos os direitos de propriedade intelectual referentes ao software, código-fonte, interface visual, layout, arquitetura de sistema, bases de dados e conteúdos originais do Bíblia Online pertencem exclusivamente aos seus desenvolvedores e mantenedores, sendo protegidos pela legislação brasileira de direitos autorais e de software (Lei nº 9.610/1998 e Lei nº 9.609/1998). O acesso e uso da plataforma não concedem ao usuário qualquer licença, cessão ou direito de cópia, engenharia reversa ou reprodução não autorizada desses elementos.</p>
              </div>

              <div>
                <h3>21. Fotos e Arquivos Compartilhados</h3>
                <p>Ao enviar imagens ou arquivos para a IA, lembre-se de que eles são processados por sistemas parceiros para gerar as respostas que você busca. Para sua segurança e privacidade, pedimos que não compartilhe fotos pessoais, documentos ou arquivos que não estejam relacionados ao estudo bíblico. Recomendamos usar apenas conteúdos que façam parte da sua pesquisa dentro do aplicativo.</p>
              </div>

              <div>
                <h3>22. Programa Beta</h3>
                <p>O acesso às funcionalidades em versão Beta é disponibilizado sem coleta de dados adicionais. Tratam-se de recursos finalizados para lançamento antecipado, que não apresentam riscos e destinam-se exclusivamente ao teste de novas funções pelo usuário. Sendo sujeitas descontinuações, remoções sem aviso prévio.</p>
              </div>

              <p className="terms-up-law">Este documento é regido, interpretado e sujeito integralmente às leis vigentes da República Federativa do Brasil.</p>
            </div>
          </div>

          <div className="terms-up-footer">
            <button
              type="button"
              id="biblia-terms-accept"
              onClick={handleAccept}
              className="terms-up-btn"
            >
              Aceito
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
