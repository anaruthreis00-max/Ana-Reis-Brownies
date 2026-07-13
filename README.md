# Ana Reis Brownies - ERP & Controle Financeiro 🍫🚀

Bem-vinda ao sistema ERP integrado de **Ana Reis Brownies**! Um painel de controle financeiro completo, intuitivo e com sincronização automática em nuvem de alta segurança.

## ✨ Recursos Principais da Plataforma

- **🔐 Autenticação com o Google**: Acesso instantâneo e seguro usando a sua conta do Google através do Firebase Authentication.
- **☁️ Sincronização em Nuvem em Tempo Real**: Conexão integrada e contínua com o banco de dados do Firebase Firestore. Todas as suas transações, vendas, produtos, fornecedores e clientes são salvos com segurança para que você nunca perca nenhum dado.
- **📊 Dashboard de Controle Financeiro**:
  - Saldo acumulado (Caixa Geral).
  - Controle de faturamento mensal e despesas.
  - Demonstração do lucro líquido em tempo real.
  - Ticket médio de vendas.
  - Contador de brownies vendidos.
- **📦 Gestão de Estoque Completa**: Ficha detalhada do estoque, quantidade de produtos prontos e matérias-primas.
- **📄 Relatórios e Fluxo de Caixa**: Ficha de fluxo de caixa gerencial, ficha de receitas e despesas por períodos e exportação de relatórios.
- **🎨 Design Altamente Polido**: Interface responsiva elegante baseada no tema chocolate e avelã (Brand Brown & Beige), com transições suaves e sem distrações visuais.

---

## 🛠️ Tecnologias Utilizadas

- **Frontend**: React 18, Vite, TypeScript, Tailwind CSS.
- **Ícones**: Lucide React para elementos consistentes.
- **Banco de Dados & Autenticação**: Google Firebase (Authentication & Cloud Firestore).
- **Animações**: Motion React.

---

## 📈 Estrutura do Projeto

O sistema está modelado de forma modular visando escalabilidade:
- `/src/App.tsx`: Ponto de entrada do controle de estado global e sincronizadores Firebase.
- `/src/firebase.ts`: Inicialização do SDK do Firebase e funções de persistência.
- `/src/components/Sidebar.tsx`: Painel lateral estilizado e responsivo com indicação de perfil do usuário logado e status da conexão com a nuvem.
- `/src/components/LoginView.tsx`: Tela de login unificada contendo autenticação convencional e suporte de ponta para login social Google.
- `/src/components/DashboardView.tsx`: Painel analítico de indicadores.
- `/src/components/ReportView.tsx`: Visualizador de fichas e balanços.

---

*Desenvolvido com carinho para elevar a gestão do ateliê de brownies Ana Reis a um nível profissional.* ✨
