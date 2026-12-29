# Bíblia Online - AI Studio Build

## Informações do Projeto

Aplicação desenvolvida e mantida via **Google AI Studio Build**.

## Como executar o projeto localmente?

1. **Requisitos**: Node.js & npm instalados.
2. **Passos de Instalação e Execução**:

```sh
# Passo 1: Instale as dependências necessárias
npm install

# Passo 2: Inicie o servidor de desenvolvimento
npm run dev
```

## Tecnologias Utilizadas

- **Vite** & **TypeScript**
- **React** & **Tailwind CSS**
- **Express / Node.js** (API Backend / Serverless)
- **Supabase** (Autenticação, Banco de Dados PostgreSQL & Edge Functions)
- **Google Gemini API** (IA Bíblica)

## Estrutura do Projeto

- `server.ts` — Servidor Express (API de IA, tradução bilíngue, geração de imagens e proxy seguro) + middleware Vite em desenvolvimento
- `api/` — Ponto de entrada serverless para deploy
- `src/pages/` — Páginas principais (Leitor, IA Bíblica, Criar Imagens, Devocional, Busca, Favoritos, Conta)
- `src/components/` — Componentes de interface, segurança, biometria, mapas e planos de leitura (`ui/` contém apenas os primitivos ativos)
- `src/services/` — Integrações de API, sincronização de dados, cotas de uso, notificações e biometria
- `src/contexts/` — Contextos globais de autenticação e idioma
- `src/hooks/` — Hooks reutilizáveis (voz, PWA, mobile, toast, segurança)
- `src/lib/` — Dados bíblicos, utilitários e camada de segurança (`src/lib/security/`)
- `src/data/` — Catálogos estáticos (mapas bíblicos, situações e fundos temáticos)
- `src/integrations/supabase/` — Cliente e tipagens do Supabase
- `src/test/` — Testes automatizados com Vitest
- `supabase/` — Migrações SQL, agendamento de notificações e Edge Function `daily-verse-push`
- `public/` — Ativos públicos, ícones PWA, manifestos e Service Workers

## Como realizar o Build e Implantação?

Para gerar os arquivos otimizados de produção:

```sh
npm run build
```

A implantação é gerenciada diretamente pelo ambiente do **Google AI Studio**.
