# Relatório Comparativo Técnico & Diagnóstico Operacional
## Sistema Hospitalar de Referência (Legado SUS) vs. Health Nexus (v2.9.44)

**Data de Emissão:** Dezembro de 2026  
**Documento:** Auditoria de Requisitos Assistenciais e Mapeamento de Evolução de Software  
**Elaboração:** Equipe de Arquitetura e Engenharia Clínica Health Nexus  

---

### Sumário Executivo

Este documento consolida a análise detalhada de **12 telas e árvores de navegação** extraídas de um sistema hospitalar legado consolidado no Sistema Único de Saúde (SUS) e rede conveniada (arquitetura padrão desktop Delphi/Visual Basic utilizada em prontos-socorros e hospitais gerais).

O objetivo é confrontar cada tela operacional, campo de formulário e fluxo de trabalho do sistema de referência com os recursos nativos já desenvolvidos no **Health Nexus**, destacando as vantagens tecnológicas da plataforma moderna e estruturando a implementação imediata das funcionalidades complementares de maior impacto clínico.

---

### 1. Mapeamento e Diagnóstico das Telas de Referência

#### 1.1. Admissão e Atendimento de Pronto-Socorro (Imagem 1)
- **Campos Principais:** Número de Atendimento, Agendamento, Guia C.C., Prontuário, Nome do Paciente, Data, Hora, Convênio, Categoria, Idade, Acomodação/Leito, Local de Atendimento, Médico Responsável, Tipo de Atendimento, Vínculo, Origem, Prioridade, Diagnóstico Inicial, Programa, Especialidade, Frequência, Órgão Solicitante, Hipótese Diagnóstica, Acompanhantes (*Não permite / Necessário*), Dados do Segurado e Senha de Painel.
- **Barra Lateral de Ações:** Finalização, Encaminhamento, Cobrança, Guias, Rastreabilidade de Documentos, Pendências, Serviços, Materiais/Medicamentos, Observação, Obstetrícia, Acompanhantes.

#### 1.2. Prontuário e Histórico de Passagens do Paciente (Imagens 2 e 9 - Breno Coltri)
- **Estrutura de Linha do Tempo:** Lista cronológica de passagens com Data, Descrição/CID e Desfecho (*PACIENTE LIBERADO*).
- **Detalhamento da Passagem Selecionada:** Número único de atendimento, Data de Admissão e Data de Alta, Conclusão do Atendimento, Local/Setor (*ex: PRONTO SOCORRO - VL ABARCA ou TOMOGRAFIA - VL ABARCA*), Tipo de Atendimento (*URG/EMERG ou EXAMES*), Convênio (*SUS/UNIFICAD*), Médico Assistente e Procedimentos.
- **Destaque Crucial para SADT (Imagem 9):** Identificação de passagem originada em **"Atendimento a Paciente Externo"**, com Setor **"TOMOGRAFIA"** e Tipo **"EXAMES"**, demonstrando como os pedidos diagnósticos tramitam como atendimentos especializados.

#### 1.3. Árvores de Processos e Menus de Atendimento (Imagens 3, 6 e 7)
- **Árvore de Atendimento:** Agendamento ambulatorial e por exames, Internação, Ambulatório, Externo, Tratamento Continuado, Pronto-Socorro, Transferência de Paciente Internado, Orçamento de Guias, Acesso e Visitação, Pendências, Reimpressão de Etiquetas de Pulseira e de Amostras Laboratoriais, Finalização e Painel de Senhas.
- **Árvore de Internação:** Alerta de Evolução Médica, Acompanhamento de Enfermagem, Atalhos Médicos, Alta, Atestado, Censo Diário, Checagem de Medicamentos, Consulta de Prescrições, Controle de Permanência Autorizada, Formulário de Vagas, Interconsultas (*Especialista / Solicitante*), Prescrição e Solicitação de Internação.
- **Árvore de Acompanhamento Clínico:** Setores assistenciais, Infecção Hospitalar (SCIH), Relatórios e Estatísticas.

#### 1.4. Prontuário Único / Cadastro Geral SUS (Imagem 8)
- **Dados Cadastrais Unificados:** Número de Prontuário, Nome Social, Nome de Registro, Situação Cadastral (*Ativo com indicador verde*), Último Atendimento, RG com dígito e órgão emissor, CNS (Cartão Nacional de Saúde), Nacionalidade, Naturalidade, Sexo, Nascimento, Estado Civil, Raça/Cor, Religião, Documento/CPF, Número da Pasta de Arquivo Físico, Filiação (*Nome do Pai e Nome da Mãe*), Região/UBS, Endereço completo com CEP de Tupã-SP, telefones, e-mail, Termo LGPD, Convênio e identificador de integração com o sistema **CROSS** (Central de Regulação de Ofertas de Serviços de Saúde).

#### 1.5. Consulta Dinâmica de Atendimentos Multi-Modalidade (Imagens 10 e 11)
- **Módulo Central de Busca e Auditoria:**
  - Seletor de Modalidade do Atendimento: `35 - Internação`, `66 - Pronto Socorro`, `Ambulatório`, `Exames`.
  - Filtros avançados por Nome do Paciente, Setor, Data Inicial/Final, Médico Assistente, Convênio e Guia Operadora / AIH.
  - Grade operacional detalhada com Número Único da Passagem (`26.5.00...`), Nome, Data/Hora, Convênio, Médico, Setor e Modalidade.

---

### 2. Matriz Comparativa: O Que o Health Nexus Já Possui vs. Sistema Legado

| Dimensão Operacional | Sistema Legado de Referência | Health Nexus (v2.9.44) | Status Técnico |
|:---|:---|:---|:---:|
| **Classificação de Risco** | Campo textual simples de "Prioridade" | Protocolo Manchester com 5 cores dinâmicas, temporizadores e cálculo automatizado de escore MEWS e sepse | **Superado** ⭐ |
| **Painel de Chamadas TV** | Módulo de senha simples em terminal | Painel TV Full-Screen com chamada por voz sintetizada em português (pt-BR), re-chamada direta pelo Guia de Fluxo e aviso sonoro | **Superado** ⭐ |
| **Prontuário Médico (PEP) & IA Diagnóstica** | Formulários desacoplados sem auxílio clínico | PEP SOAPE com **IA Diagnóstica (Clinical AI 2.0)**: resumo em 3 linhas, pacotes preditivos de emergência (IAM, AVC, Sepse), ditado por voz (`pt-BR`) e autocomplete CID-10 | **Superado** ⭐ |
| **Interação Medicamentosa & Segurança (CDSS 4D)** | Sem validação automatizada de prescrição | **Motor CDSS em 4 Dimensões** (23 classes ATC/OMS + DCB + OpenFDA): interações fármaco×fármaco (incluindo uso contínuo), alergias, contraindicações por CID-10/sintomas e duplicidade terapêutica | **Superado** ⭐ |
| **Solicitação & Central de Exames (SADT)** | Telas separadas sem auxílio clínico | Módulo CPOE multicomplexidade, Central SADT com priorização por IA (Nexus AI), abertura direta de laudo e devolução automática ao PEP | **Superado** ⭐ |
| **Gestão de Leitos & Observação** | Listagem de texto e formulário de vagas | Censo Hospitalar visual tricolor, Sala de Observação CFM 12h/24h, Kanban por 5 alas e internação direta pelo card flutuante com nome completo | **Superado** ⭐ |
| **Faturamento e Glosas** | Telas de digitação manual de guias | Emissão de guias TISS v4.01, motor de validação anti-glosa e geração de lotes XML | **Superado** ⭐ |
| **Etiquetas & Consulta Dinâmica** | Impressão rígida por terminal | Consulta Dinâmica multi-modalidade, Kit Admissão em 1 clique, rolo térmico e cartelas Pimaco 6180/6281 com posição inicial customizada | **Superado** ⭐ |
| **Histórico do Paciente** | Grid tabular simples com detalhes laterais | Modal com 3 abas interativas, linha do tempo gráfica, aba de evoluções e aba exclusiva de exames solicitados | **Superado** ⭐ |

---

### 3. Status das Recomendações Prioritárias (100% Concluídas na v2.9.44)

Todas as 4 frentes priorizadas na auditoria inicial foram desenvolvidas, testadas e homologadas em produção:

1. **Consulta Dinâmica de Atendimentos (Localizador Geral) — ✅ Concluído:**  
   Painel dedicado no menu lateral para filtrar todas as passagens do hospital por Modalidade (`Pronto Socorro`, `Internação`, `Ambulatório`, `Exames / SADT`), período, médico, convênio e setor, com acesso direto ao prontuário e emissão de etiquetas.

2. **Campos Complementares do Prontuário Único SUS — ✅ Concluído:**  
   Inclusão completa no cadastro de pacientes dos campos *Nome do Pai*, *Naturalidade (Cidade/UF)*, *Número da Pasta / Prontuário Físico* e *ID Paciente CROSS / Regulação*.

3. **Rastreabilidade Explícita de Paciente Externo / SADT — ✅ Concluído:**  
   Central dedicada de Exames & Laboratório (SADT) com aceite técnico, priorização inteligente por IA (Emergência/Urgente/Rotina), digitação de laudos e devolução imediata ao prontuário e relatórios analíticos.

4. **Impressão Térmica e Cartelas Pimaco de Etiquetas Hospitalares — ✅ Concluído:**  
   Módulo completo de emissão de pulseiras (100x30mm) e etiquetas de amostras/tubos (50x30mm) com suporte a impressoras térmicas contínuas, folha A4 e cartelas adesivas Pimaco 6180 (30 un) e 6281 (20 un) com escolha de posição inicial.

---
*Health Nexus — Tecnologia Avançada, Segurança Clínica e Cuidado Humanizado.*
