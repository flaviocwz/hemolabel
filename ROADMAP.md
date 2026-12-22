# Plano de evolução do HemoLabel

O uso principal continua no PC do setor, em português, com arquivos locais, sem servidor de aplicação e sem banco de dados obrigatório. O operador pode preencher o hospital livremente. A impressão deve respeitar as medidas, a resolução e a posição de saída salvas no modelo.

## 4.0 · Estabilidade e recuperação

Implementada e testada em Chromium. A validação da Zebra real depende do equipamento do setor. Veja a [revisão técnica](docs/REVISAO-4.0.md) e o [roteiro de validação](docs/VALIDACAO.md).

- Cópia automática das edições do Designer. Histórico de modelos substituídos e excluídos.
- Backup único, migração dos arquivos anteriores e conferência antes de restaurar.
- Senha local opcional, modo simplificado e diagnóstico do QZ Tray e da fila.
- Verificação da compatibilidade com os modelos anteriores. Documentação e testes reproduzíveis no repositório.

## 4.1 · Próxima etapa do Designer

1. Agrupar, desagrupar e redimensionar proporcionalmente. Mover e alinhar com guias arrastáveis, margens e centralização na área útil.
2. Estilos de texto, quebra de linha, ajuste automático de tamanho, mais símbolos, menu de contexto, tabelas e formatos comerciais.
3. Investigar importação visual de um subconjunto documentado de ZPL. Identificar comandos sem suporte antes de editar. Trabalhar com exemplos fictícios.

Para liberar a etapa, testar desfazer, atalhos, edição de grupos e saída em 0°, 90°, 180° e 270° nas duas resoluções. Conferir legibilidade antes de reduzir fontes automaticamente.

## 4.2 · Campos e formulários por setor

Planejar condições de visibilidade e obrigatoriedade, máscaras opcionais, campos calculados, concatenação, data e hora, validade, listas reutilizáveis e formatação condicional. Definir regras de numeração sequencial com o setor e tratar reimpressão, reinício e cancelamento. Manter texto livre quando escolhido.

## 4.3 · Impressoras e lotes

Perfis por impressora, deslocamento, calibração, velocidade e intensidade conforme suporte. Prévia de várias etiquetas, leitura de CSV ou Excel, impressão por lote, controle de sequência, compatibilidade entre resoluções e saídas PDF e PNG. Antes de enviar um lote, conferir contagem, fila e amostras. Planejar como evitar repetição após falha.

## 4.4 · Experiência de uso

Reorganizar a Administração, permitir cores e logotipo por setor, incluir tutorial, ajuda contextual, tela cheia do operador e melhorias de acessibilidade e avisos. Validar com usuários iniciantes.

## 5.0 · Estudo de aplicativo Windows

Avaliar Tauri para instalação opcional, dados em arquivos, cópias externas programadas e atualização. Comparar implantação em PCs sem internet, permissões, suporte ao QZ Tray e retorno à versão anterior. Preservar a edição HTML portátil.

## Como acompanhar

As versões futuras descrevem o planejamento, sem datas de entrega. A linha `main` guarda a versão distribuída. A linha `develop` serve para as próximas alterações. Os pacotes ficam em [Releases](https://github.com/flaviocwz/hemolabel/releases). Registre mudanças e limites no [histórico](CHANGELOG.md).
