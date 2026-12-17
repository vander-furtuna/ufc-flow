<h1 align="center">
  <img width="100%" alt="UFC Flow Banner" src="public/banner.jpg">
</h1>

<h3 align="center">
  🌊 UFC Flow
</h3>

<p align="center">Acompanhe seu fluxo acadêmico de forma interativa, simule sua grade e visualize seus pré-requisitos na UFC.</p>

## ✅ Sobre o projeto

O **UFC Flow** é uma plataforma web interativa desenvolvida para facilitar a visualização de fluxogramas e matrizes curriculares dos cursos da **Universidade Federal do Ceará (UFC)**. Ela auxilia os discentes a planejarem seu progresso acadêmico, entenderem a malha de pré-requisitos e correquisitos de forma intuitiva, além de simular e montar grades horárias para os semestres seguintes.

O projeto foi construído utilizando tecnologias modernas de desenvolvimento frontend e foi estruturado sob rigorosos princípios de Engenharia de Software e Gerenciamento de Configuração de Software (GCS).

---

## ⚙️ Tecnologias

Tecnologias utilizadas no desenvolvimento da plataforma:

<div align="center"> 
  <div style="display: inline_block"><br>
    <img align="center" alt="TypeScript icon" title="TypeScript" height="56" width="56" src="https://user-images.githubusercontent.com/101757815/218615230-79d0d48c-800f-42ee-aa31-e65631f4a4d9.svg">
    <img align="center" alt="React.js icon" title="React.js" height="56" width="56" src="https://user-images.githubusercontent.com/101757815/218615819-bd5190f0-5501-4cb2-bffc-86f0b2d2039e.svg">
    <img align="center" alt="Next.js icon" title="Next.js" height="56" width="56" src="https://user-images.githubusercontent.com/101757815/218617171-46ee14bb-7a75-4068-b174-afd57d835c72.svg">
    <img align="center" alt="Tailwind CSS Icon" title="Tailwind CSS" height="56" width="56" src="https://github.com/user-attachments/assets/92dee76c-e17a-4b13-8d5e-ef2e3fc470a5">
  </div>
</div>

---

## ✨ Funcionalidades Principais

- **Visualização Interativa de Fluxogramas**: Renderização dinâmica e interativa das matrizes curriculares usando `@xyflow/react` (React Flow).
- **Simulação de Grade**: Planejamento do próximo semestre com controle automático de pré-requisitos e validação de conflitos de horários.
- **Detalhamento de Disciplinas**: Janelas informativas com código, ementa (quando disponível), carga horária e requisitos.
- **Histórico e Progresso Escolar**: Marcação visual de disciplinas concluídas, em andamento ou planejadas.
- **Modo Escuro & Claro (Dark Mode/Light Mode)**: Suporte completo e dinâmico a temas visuais com `next-themes` e Tailwind CSS.
- **Web Scraping Integrado**: Integração com dados públicos da universidade para extração automatizada de grades e turmas.

---

## 🧰 Ferramentas necessárias

O UFC Flow usa **Node.js 26** e o **pnpm 12** como gerenciador de pacotes (a versão exata fica no campo `packageManager` do [package.json](package.json)).

### Node.js 26

Instale com um gerenciador de versões, como o [fnm](https://github.com/Schniz/fnm):

```bash
fnm install 26
fnm use 26
```

### pnpm 12

O Node 26 não traz mais o `corepack`, então instale o pnpm pelo npm:

```bash
npm install -g pnpm@12
```

### 🔍 Verificando a instalação

```bash
node --version  # v26.x
pnpm --version  # 12.x
```

---

## 🚀 Rodando o projeto

Siga as instruções abaixo para executar o projeto localmente.

### 1. Pré‑requisitos

- **Git** instalado em sua máquina.
- **Node.js 26** e **pnpm 12** (veja a seção [Ferramentas necessárias](#-ferramentas-necessárias) acima).

---

### 2. Clonar o repositório

Abra o seu terminal (Bash no Linux ou PowerShell/Git Bash no Windows) e execute:

```bash
git clone https://github.com/vander-furtuna/ufc-flow.git
cd ufc-flow
```

---

### 3. Configurar as variáveis de ambiente

Copie o modelo de variáveis de ambiente [.env.example](.env.example) para criar o seu arquivo local `.env.local`:

#### 🐧 Linux:

```bash
cp .env.example .env.local
```

#### 🪟 Windows:

```powershell
copy .env.example .env.local
```

Abra o arquivo `.env.local` e configure os valores necessários. Exemplo básico:

```env
NEXT_PUBLIC_CURRENT_YEAR=2026
NEXT_PUBLIC_CURRENT_SEMESTER=1
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

> 💡 **Nota**: O arquivo `.env.local` é ignorado pelo Git (conforme definido no [.gitignore](.gitignore)) para proteger suas credenciais e configurações locais.

---

### 4. Instalar as dependências

```bash
pnpm install
```

---

### 5. Execução em Modo de Desenvolvimento

Para rodar o servidor de desenvolvimento local com hot-reload (recarregamento automático):

```bash
pnpm dev
```

Acesse [http://localhost:3000](http://localhost:3000) no seu navegador para visualizar o UFC Flow em funcionamento.

---

### 6. Build e Execução em Produção

Para gerar a build otimizada de produção e iniciar o servidor:

1. Gerar a build otimizada:
   ```bash
   pnpm build
   ```
2. Iniciar o servidor de produção:
   ```bash
   pnpm start
   ```

Por padrão, a aplicação de produção estará disponível em [http://localhost:3000](http://localhost:3000).

---

## 🛠️ Qualidade de Código & CI (Integração Contínua)

O repositório possui fluxos de validação de qualidade de código automatizados via GitHub Actions (definidos em [.github/workflows/ci.yml](.github/workflows/ci.yml)). Antes de enviar qualquer alteração, rode localmente os mesmos comandos do CI:

1. **Formatação (Prettier)**: verifica a formatação de todos os arquivos (`pnpm format` corrige):
   ```bash
   pnpm format:check
   ```
2. **Linting (oxlint)**: avisa sobre desvios nos padrões de código (`pnpm lint:fix` corrige o que for automático):
   ```bash
   pnpm lint
   ```
3. **Typecheck (TypeScript 7)**: gera os tipos das rotas do Next.js e valida os tipos de toda a base de código:
   ```bash
   pnpm typecheck
   ```
4. **Build local**: verifica se o processo de compilação encerra com sucesso:
   ```bash
   pnpm build
   ```

---

## 📄 Gerenciamento de Configuração & Controle de Mudanças

Este projeto segue formalidades rígidas de GCS, documentadas no [PLANO_GERENCIAMENTO_CONFIGURACAO.md](PLANO_GERENCIAMENTO_CONFIGURACAO.md).

- **Commits**: Seguem a especificação de **Conventional Commits** (ex: `feat(agenda): adiciona popup de detalhes`).
- **Branches**: Adota o GitFlow simplificado, onde toda mudança entra via Pull Request (PR) na branch `develop` antes de ser congelada e enviada para a branch `master` sob uma tag versionada.
- **Itens de Configuração (ICs)**: Mapeados detalhadamente no documento [CONFIGURATION_ITEMS.md](CONFIGURATION_ITEMS.md).

---

Desenvolvido com 💙 para a comunidade acadêmica da **Universidade Federal do Ceará**.
