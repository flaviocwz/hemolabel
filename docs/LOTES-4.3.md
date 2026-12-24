# Perfis, provas e lotes na versão 4.3

O [guia ilustrado](../Guia-HemoLabel-4.3.pdf) mostra o passo a passo. Use dados fictícios e aprove a amostra com o setor antes da emissão. Valide a fila do Windows, o driver, o QZ Tray local, o leitor e cada combinação de equipamento, rolo, modelo e resolução.

## Perfil de impressão

Em Administração → Impressora, localize a fila, selecione-a e defina como padrão. Em Perfis e calibração, use um perfil por fila e rolo. A largura é transversal à cabeça. O avanço segue o papel. O giro faz parte do modelo. O sistema compara a saída já girada com o perfil e não muda a escala automaticamente. Sem perfil, a impressão individual mantém os padrões anteriores.

- A largura útil da ZT230 fica limitada a 108 mm em 203 DPI e 105,7 mm em 300 DPI. Na ZT231, o limite do perfil é 104 mm. Confira a resolução na etiqueta de configuração do equipamento.
- Ajuste X para a direita e Y para baixo com valores positivos. Valores negativos deslocam em sentido contrário. Aplique em passos pequenos e confira no papel. O sistema verifica os pixels nos desenhos e as origens e molduras nos modelos ZPL nativos. As métricas das fontes nativas são aproximadas.
- Na calibração, as marcas de medida aparecem se couberem. Em rolos de pelo menos 60 × 46 mm há linha de 50 mm, quadrado de 20 mm e código de teste. Para erro crescente ou salto de etiquetas, verifique mídia e sensor e faça a calibração no equipamento. Sensor e método são informações do perfil para conferência manual.
- O perfil avançado permite enviar velocidade ^PR de 2 a 6 pol/s e intensidade relativa ^MD de −10 a +10. Use apenas valores aceitos pela impressora. Zero mantém a configuração existente e omite o comando. Anote os ajustes no painel da Zebra e restaure-os no equipamento ao terminar. Desativar o perfil não restaura parâmetros físicos.
- Segmento + Bolsa conserva o ZPL de referência ^PW960 e ^LL640. No perfil, use o rolo de referência 80 × 120 mm a 203 DPI. Na vista de leitura, os eixos se invertem. Confira o avanço, a posição de todos os campos e os limites reais. A 300 DPI a área diminui, e o lote deste modelo é bloqueado. Os demais modelos usam milímetros, com 203 ou 300 DPI conforme o desenho e o perfil.
- As provas em PDF e PNG são marcadas e não consomem números. O PDF usa as dimensões de saída, inclusive no modelo de pontos fixos. Use 100% ou tamanho real. O PNG mantém os pixels. Leitores de imagem podem ignorar o DPI do nome. Os três modelos nativos usam uma simulação de fontes e o Designer usa o bitmap de impressão.

## Planilhas

Escolha primeiro a etiqueta publicada ou um dos três modelos originais. Em Impressão em lote, baixe a planilha modelo e digite uma linha por registro. A primeira linha contém cabeçalhos únicos. Use até 500 linhas de dados, 100 colunas e 5 MB por arquivo. Um arquivo XLSX pode ter várias abas. Use apenas abas visíveis, sem fórmulas, macros, hiperlinks, mesclagens ou linhas de dados ocultas. A biblioteca considera as origens de data 1900 e 1904. Prefira dd/mm/aaaa e hh:mm. Em CSV use UTF-8 ou Windows-1252, vírgula, ponto e vírgula ou tabulação. Confira a codificação e os acentos.

- Identificadores devem ser texto no Excel desde a digitação. Confira o original se algum dígito se perdeu. Hospital continua livre. Listas usam as opções do formulário. Confira condições, máscaras e campos obrigatórios. Os cálculos usam a hora da conferência inicial do lote. A série é calculada pelo sistema.
- Coluna sem vínculo deixa o campo vazio, mesmo quando existe um padrão para preenchimento manual. A coluna Cópias sem vínculo gera uma via. Com vínculo, preencha todas as quantidades de 1 a 100. Uma coluna só pode alimentar um campo. Memorizar vínculos guarda as posições para o mesmo cabeçalho e modelo. O botão respeita a senha administrativa.
- Confira as miniaturas, selecione as linhas e examine alertas, inclusive repetições. A planilha precisa ser corrigida na origem quando há erros. O PDF de amostras reúne a primeira linha, a de maior texto e a última, sem repetir a mesma linha. A prévia exibe os números previstos.
- Para imprimir, ative um perfil conferido, confirme o resumo e inicie o lote. Cada envio agrupa de 1 a 5 registros em um trabalho de impressão. A quantidade de etiquetas físicas depende das cópias de cada linha. Para trabalhos de identificação crítica, inicie com uma linha por envio. Registre separadamente a quantidade de vias íntegras de cada linha. Antes de repetir uma via, verifique o papel e se o trabalho anterior terminou.
- Verificar fila solicita eventos do QZ Tray, quando disponíveis. Alertas de erro bloqueiam o próximo envio até a revisão. A disponibilidade varia por driver e versão. Pausar e fechar impede novos envios pelo operador. Trabalhos aceitos pela fila ainda podem sair. A Zebra pode repetir a última via ao resolver uma falha. Não esvazie uma fila compartilhada.

## Recuperação

Use um único PC e perfil de navegador por série. A reserva acontece sob bloqueio entre abas antes de enviar o bloco. Se a gravação falhar, o envio é interrompido e pode haver lacuna na numeração. O HemoLabel registra posições, resumos digitais, contagens, identificador da tentativa e estado. A planilha, os textos das linhas e as imagens não ficam nesse registro. O histórico local mantém o lote pendente e a última conferência encerrada. Guarde os comprovantes em local restrito.

Depois de uma interrupção, abra a mesma instalação, selecione o mesmo modelo e use Retomar lote com a planilha original inalterada. Selecione a mesma aba e codificação. O sistema compara arquivo, vínculos, modelo, configuração de saída e o ZPL de cada linha. A retomada não reenvia nenhum item. Verifique todas as vias do bloco que estava em curso. Se houver dúvida, mantenha a pausa. Informe a quantidade total já conferida de cada linha. A reimpressão parcial exige nova confirmação e usa o mesmo número.

Salvar conferência cria um JSON para consulta. Abrir conferência compara a cópia com o registro local e não substitui o contador. Um backup antigo ou o arquivo de conferência, isoladamente, não prova a última impressão. O armazenamento do navegador pode ser perdido com queda de energia, troca de pasta ou limpeza de dados. Nessa situação, suspenda os envios e reconcilie a numeração com o responsável. A opção administrativa Perdi o arquivo original arquiva as pendências sem reenviar e sem devolver números. Só a use depois de verificar a fila e a saída física. Não há garantia de impressão única em caso de falha física.

Termine o lote antes de mudar padrões, republicar modelos, restaurar backup ou trocar de computador. O backup completo inclui os vínculos e os perfis. Na restauração, os perfis ficam desativados para teste no destino. A restauração mantém o maior contador conhecido de cada série. O backup completo não inclui os arquivos nem o diário de lotes. Preserve a pasta anterior e os arquivos de conferência em local autorizado. Proteja também provas, planilhas e arquivos ZPL.

## Componentes locais

Papa Parse 5.5.3 para CSV, SheetJS CE 0.20.3 para XLSX e pdf-lib 1.17.1 para PDF. Bibliotecas e licenças acompanham o sistema em js/vendor. Não há serviço de conversão remoto. As bibliotecas são carregadas na pasta extraída, sem instalação pelo operador.

## Referências

[Guia ZT200](https://www.zebra.com/content/dam/support-dam/en/documentation/unrestricted/guide/product/zt200-ug-en.pdf) · [Reimpressão Zebra](https://docs.zebra.com/us/en/printers/software/zpl-pg/c-zpl-zpl-commands/r-zpl-jz.html) · [Eventos do QZ Tray](https://qz.io/docs/printer-status) · [Fila do Windows](https://learn.microsoft.com/en-us/windows/win32/printdocs/job-info-2) · [Armazenamento local](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage)

