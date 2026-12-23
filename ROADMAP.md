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

## 4.3 · Próxima etapa de impressoras e lotes

Perfis por impressora, deslocamento, calibração, velocidade e intensidade conforme suporte. Prévia de várias etiquetas, leitura de CSV ou Excel, impressão por lote, controle de sequência, compatibilidade entre resoluções e saídas PDF e PNG. Antes de enviar um lote, conferir contagem, fila e amostras. Planejar como evitar repetição após falha.

## 4.4 · Experiência de uso

Reorganizar a Administração, permitir cores e logotipo por setor, incluir tutorial, ajuda contextual, tela cheia do operador e melhorias de acessibilidade e avisos. Validar com usuários iniciantes.

## 5.0 · Estudo de aplicativo Windows

Avaliar Tauri para instalação opcional, dados em arquivos, cópias externas programadas e atualização. Comparar implantação em PCs sem internet, permissões, suporte ao QZ Tray e retorno à versão anterior. Preservar a edição HTML portátil.

## Como acompanhar

As versões futuras descrevem o planejamento, sem datas de entrega. A linha `main` guarda a versão distribuída. A linha `develop` serve para as próximas alterações. Os pacotes ficam em [Releases](https://github.com/flaviocwz/hemolabel/releases). Registre mudanças e limites no [histórico](CHANGELOG.md).
