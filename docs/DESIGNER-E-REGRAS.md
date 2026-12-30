# HemoLabel 4.2 · Designer e regras de setor

[Guia de nove páginas](../Guia-HemoLabel-4.2.pdf) · [Migração e validação](VALIDACAO.md)

## Teste em dois minutos

Em **Administração → Formulários → Exemplo com regras**, clique em **Ver formulário**. Mude Destino para Externo, escreva um hospital fictício e digite AB0123 em Lote. Confira o hífen, a aba Conferência e os campos calculados. Volte para Interno e veja o hospital sair do formulário. O prazo de sete dias é um exemplo de treinamento.

Clique em **Continuar editando**. Para levar o exemplo ao Designer, escolha um nome disponível e clique em **Salvar e abrir Designer**. Confira a saída e os dados fictícios antes de testar. Para utilizar o formulário no setor, publique o modelo aprovado.

## Desenho e impressão

| Ação | Como usar |
| --- | --- |
| Grupo | Selecione com Shift ou Vários. Use Ctrl+G e Ctrl+Shift+G. Agrupar uma seleção que já contém grupos forma um grupo único. |
| Redimensionar | Em um item, marque Manter proporção antes de mudar uma dimensão ou puxar uma alça. Com vários itens, aplique uma escala percentual. O ponto de referência da escala é o canto superior esquerdo do conjunto. |
| Alinhar | Arraste da régua para criar uma guia. Mova a guia ou retire-a da etiqueta. O ímã usa guias e margens. Alt durante o movimento permite ajuste livre. |
| Formato | Em Formatos e guias, escolha largura e altura em mm. A margem orienta o alinhamento. O sistema mantém os 5 mm finais da área de desenho reservados para teste. |
| Texto | Escolha família, estilo, alinhamento e quebra por palavras. O ajuste reduz até 2 mm ou conserva o tamanho escolhido se já era menor. Se o texto não couber, corrija o aviso antes de imprimir. |
| Tabela | Escolha até 20 linhas e 20 colunas. Preencha as células com camadas de texto ou de campo antes de girar. Uma mudança posterior de grade exige realinhar o conteúdo. A etiqueta comporta até 120 camadas no total. |
| Menu | Clique com o botão direito sobre o desenho para copiar, duplicar, agrupar, excluir ou centralizar na área útil. |

Os recursos avançados usam a versão 5 do formato de arquivo de modelo. O HemoLabel 4.2 lê as versões 1 a 5. Para editar um desenho novo, guarde o arquivo JSON. A orientação de saída continua independente, inclusive para modelos em pé que imprimem de lado.

## Importar ZPL

O importador trabalha no navegador. Recebe um formato de cada vez, em texto UTF-8 de até 64 KB. Use **Importar ZPL → Usar exemplo**. Selecione o DPI de origem. O sistema reconstitui os elementos em milímetros e mostra uma prévia. Fontes Zebra, posições da linha de base, larguras, áreas livres e espessuras podem variar. Cada texto ou código entra com conteúdo fixo. Para variar o conteúdo, insira um Campo ou desmarque Usar texto fixo no código e escolha o vínculo.

| Comandos aceitos | Limites |
| --- | --- |
| `^XA`, `^XZ`, `^FO`, `^FS` | Um formato, origens positivas ou zero, elementos sem giro |
| `^PW`, `^LL`, `^LH0,0`, `^CI28` | Medidas em pontos. Na falta de largura ou altura, usa as medidas do diálogo |
| `^A0N`, `^FD` | Texto simples em uma linha, até 160 caracteres |
| `^GB`, `^GC` | Caixas, linhas e círculos pretos |
| `^BY`, `^BCN`, `^FD` | Largura simples de módulo e Code 128 sem legenda, ASCII simples |
| `^FX`, `^PQ1` | Comentário terminado com ^FS e uma cópia |

Comandos desconhecidos, parâmetros fora desse conjunto e itens além da área útil interrompem a importação. Imagens `^GFA` geradas por impressão em bitmap não preservam os objetos. Para retomar esses desenhos, use a galeria, o backup completo ou o JSON original. O aplicativo só envia o ZPL que ele próprio gera.

## Regras e cálculos

Selecione um campo em **Administração → Formulários** e use **Regras e cálculos**. As regras ficam no modelo e acompanham o backup. Teste cada possibilidade em **Ver formulário** e com uma impressão de amostra. Ao alterar um setor já publicado, salve o rascunho e publique a revisão aprovada.

- **Texto livre** aceita máscara opcional. Use A para letra, # para dígito e * para letra ou número. Deixe em branco para o hospital. Para montar uma referência, junte dois campos com um separador.
- **Número** permite soma, subtração e multiplicação de dois valores. Os resultados usam até oito casas decimais. Os cálculos destinam-se à identificação e organização do setor. Não use para conduta clínica, dose ou decisão de compatibilidade.
- **Data e hora** usam o relógio local ao abrir ou limpar a etiqueta. A validade soma dias corridos a uma data informada. Confira o prazo aplicável, inclusive quando houver regra por hora.
- **Lista** permite copiar opções de outro campo da mesma tela ou de um modelo salvo. A cópia é independente.
- **Condição** pode controlar visibilidade, obrigatoriedade e destaque. Para exigir um valor só sob condição, marque o campo como Opcional na configuração geral. Um campo oculto perde seu conteúdo. O título vinculado na geração automática acompanha a visibilidade. Textos fixos manuais permanecem. O destaque inverte o texto na impressão monocromática. A condição não altera as barras de um código.
- Referências circulares ou a campos excluídos são recusadas. Campos usados em códigos precisam de valor quando visíveis. Confira também as combinações que o exemplo de publicação não mostra.

## Numeração local

Um campo de texto por modelo pode fornecer um número sequencial. Use o mesmo vínculo em várias posições ou códigos. Cópias do modelo preservam a mesma série. Escolha um prefixo exclusivo ao criar outra série e valide o início. As séries independentes não verificam a unicidade entre PCs, perfis, caminhos ou prefixos.

1. A prévia, o teste do Designer e o cancelamento antes de confirmar não avançam o contador.
2. A reserva ocorre após a confirmação, antes da chamada de impressão ou da entrega do arquivo ZPL ao navegador. As cópias compartilham o mesmo número. Se a fila falhar ou o download for cancelado depois da reserva, o número fica usado. Verifique a fila antes de repetir.
3. Reimprima enquanto a mesma etiqueta estiver aberta, com os mesmos valores. Use **Limpar** para iniciar outra etiqueta. Fechar o aplicativo e reabrir não recupera o preenchimento da série anterior.
4. O contador local usa um bloqueio do navegador para evitar que duas abas reservem o mesmo próximo número. Se outra aba avançar primeiro, confira os dados e use **Limpar**. Navegadores sem suporte ao bloqueio não emitem etiquetas numeradas.
5. Para migrar, pare de emitir no PC anterior. Faça o backup completo mais recente e confira o próximo número no destino. A restauração mantém o maior contador de cada série. O arquivo individual de modelo e o backup da galeria não guardam os contadores. Um backup antigo ou a perda do armazenamento local pode repetir números. Confira o último número utilizado antes de retomar.

## Verificação da entrega

Foram executadas as dez suítes de navegador, uma migração de um backup gerado na 4.0 e 44 comparações de ZPL com os modelos de referência. A verificação foi feita em Chromium, com dados fictícios e impressão simulada. O Windows, as filas, a mídia e os leitores do setor exigem conferência no equipamento real.
