# Plano de evolução do HemoLabel

O uso principal continua no PC do setor, em português, com arquivos locais, sem servidor de aplicação e sem banco de dados obrigatório. O operador pode preencher o hospital livremente. A impressão deve respeitar as medidas, a resolução e a posição de saída salvas no modelo.

## 4.0 · Estabilidade e recuperação

Implementada e testada em Chromium. A validação da Zebra real depende do equipamento do setor. Veja a [revisão técnica](docs/REVISAO-4.0.md) e o [roteiro de validação](docs/VALIDACAO.md).

- Cópia automática das edições do Designer. Histórico de modelos substituídos e excluídos.
- Backup único, migração dos arquivos anteriores e conferência antes de restaurar.
- Senha local opcional, modo simplificado e diagnóstico do QZ Tray e da fila.
- Verificação da compatibilidade com os modelos anteriores. Documentação e testes reproduzíveis no repositório.

## 4.1 e 4.2 · Entrega conjunta na versão 4.2

Implementadas em um único pacote. O [guia de recursos](docs/DESIGNER-E-REGRAS.md) documenta as restrições da importação ZPL e o comportamento dos contadores locais.

- Designer com grupos, escala proporcional, menu de contexto, guias, margens, centralização, formatos comerciais, ajuste de texto e tabelas.
- Mais símbolos e importação visual de ZPL simples com verificação antes de abrir o desenho.
- Visibilidade, obrigatoriedade e formatação condicionais, máscaras opcionais, cálculos, junção de campos, data, hora, validade em dias, cópia de listas e número sequencial local.
- Exemplo de setor, nova documentação ilustrada, testes de compatibilidade e migração da 4.0.

## 4.3 · Impressoras e lotes

Implementada com [perfis, ajustes de posição, calibração assistida, provas PDF/PNG e lotes locais](docs/LOTES-4.3.md). Leitura de CSV e XLSX, validação dos campos e da saída, vínculos, numeração, conferência física e retomada após interrupção. Até cinco registros por envio. O piloto no equipamento real continua pendente.

## 4.4 · Experiência de uso

Implementada. A Administração reúne ajustes de etiquetas e do computador. A aparência por setor, o tutorial, a ajuda contextual, a tela cheia e os avisos estão no [guia da 4.4](Guia-HemoLabel-4.4.pdf). A validação com usuários iniciantes, Windows, leitor e impressora reais continua pendente. Veja o [roteiro do piloto](docs/VALIDACAO.md).

## 4.5 · Administração de setores

Implementada. O [guia de setores](Guia-HemoLabel-4.5.pdf) apresenta o Painel, a organização de várias etiquetas, a aparência compartilhada, a escolha dos controles do operador, as cópias e a transferência de setores. Cada modelo mantém seus próprios campos e regras. Piloto local pendente.

## 4.6 · Manutenção e preparação para migração

Implementada na edição HTML. O [guia de manutenção](Guia-HemoLabel-4.6.pdf) apresenta o diagnóstico e a conferência de backups. O [documento técnico](docs/MANUTENCAO-4.6.md) descreve o armazenamento, o formato de migração e os limites desta versão.

## 4.7 · Treinamento e revisão antes da impressão

Implementada na edição HTML portátil. O [guia da 4.7](Guia-HemoLabel-4.7.pdf) apresenta o treinamento separado, as versões do Designer, a revisão por setor e a conferência de saída. O [roteiro de homologação](docs/HOMOLOGACAO-4.7.md) orienta os testes pendentes com o equipamento físico.

## Antes de um piloto com contas individuais

Para estudar contas individuais, SQLite e continuidade entre plantões, primeiro mapear os registros oficiais, as permissões e as responsabilidades de cada setor. Preservar a separação entre quem confirma cada etapa e quem imprime.

## 5.0 · Piloto local

O [piloto](docs/PILOTO-5.0.md) usa navegador e serviço local em um único PC. A próxima etapa é a homologação com dados fictícios, testes com equipamento físico, revisão da administração de identidades e do histórico e avaliação dos modelos personalizados e lotes. A 4.7 permanece separada.

## Avaliação posterior de aplicativo Windows

Avaliar Tauri para instalação opcional, dados em arquivos, cópias externas programadas e atualização. Comparar implantação em PCs sem internet, permissões, suporte ao QZ Tray e retorno à versão anterior. Preservar a edição HTML portátil.

## Como acompanhar

As versões futuras descrevem o planejamento, sem datas de entrega. A linha `main` guarda a versão distribuída. A linha `develop` serve para as próximas alterações. Os pacotes ficam em [Releases](https://github.com/flaviocwz/hemolabel/releases). Registre mudanças e limites no [histórico](CHANGELOG.md).
