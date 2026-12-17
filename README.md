# HemoLabel 3.1

Editor visual de etiquetas em português para uso local no Windows. A versão 3.1 reúne o desenho livre da etapa 3.0, os vínculos com o formulário e a geração de ZPL para testes. Os três modelos originais continuam disponíveis no formulário.

## Começar

1. No GitHub, use **Code → Download ZIP**. No Windows, clique com o botão direito no ZIP e escolha **Extrair Tudo**. Mantenha a pasta anterior.
2. Abra **INICIAR_HEMOSE.bat** ou abra **index.html** no Edge ou Chrome. O editor funciona sem servidor e sem internet.
3. Clique em **Administração → Padrões → Designer de etiquetas**. O desenho inicial usa dados fictícios.
4. Use **Modelos → Em branco** ou edite o exemplo. Ajuste largura, altura e DPI. Arraste os elementos e mova os quadrados azuis para mudar o tamanho.
5. Clique em **Campo** e, à direita, escolha **Vincular ao formulário**. Para usar o mesmo valor duas vezes, duplique o campo. Os títulos fixos são criados em **Texto**.
6. Para testar o vínculo, preencha a tela principal com dados fictícios antes de abrir o Designer. Troque **Dados fictícios** por **Dados do formulário** e clique em **Prévia**.
7. Dê um nome ao desenho e clique em **Salvar**. Em **Modelos**, clique no nome para reabrir. Para criar uma cópia, altere o nome e salve.
8. Clique em **Testar**. Confira todas as áreas e escolha **Baixar ZPL** ou **Imprimir teste**. Para a impressão direta, instale e abra o QZ Tray no Windows e configure a fila em **Administração → Impressora**.

## Ferramentas

- Caixas de texto, campos vinculados aos 14 campos existentes, retângulos, elipses, linhas e sete símbolos.
- Grade de 5 mm, encaixe de 1 mm, setas para ajuste de 0,1 mm, Shift + seta para 1 mm e Alt ao arrastar para ignorar o encaixe.
- Posição e tamanho em milímetros, alinhamento, negrito, rotação em passos de 90°, bloqueio, duplicação, ordem das camadas e histórico de desfazer/refazer.
- Botão **Como usar o Designer** no editor. As instruções de operação do formulário estão no [manual ilustrado da versão 2.3](Manual-HemoLabel-2.3.pdf) e na [folha de consulta rápida](Consulta-rapida-HemoLabel-2.3.pdf).

## Limites e segurança

O Designer é experimental. A amostra inclui uma faixa de teste que ocupa os últimos 5 mm e indica que a impressão não tem validade. Novos desenhos ficam na biblioteca do editor, separados dos modelos operacionais. Confira cortes, sobreposição, contraste, resolução, mídia e fila. Os alertas de texto não detectam todos os problemas. O sistema não verifica se uma impressora física está pronta.

O uso assistencial depende de avaliação e aprovação formal pela instituição. As amostras do editor não devem ser usadas em atendimento. Utilize somente dados fictícios nos testes. O arquivo ZPL reproduz o conteúdo visível sem criptografia.

## Dados locais e atualização

Antes de trocar de versão, exporte as configurações e os responsáveis separadamente. Consulte o [LEIA-ME](LEIA-ME.txt). Salve os modelos com **Modelos → Exportar modelo** e restaure cada arquivo com **Importar JSON → Salvar**. A biblioteca depende do navegador, perfil e caminho do arquivo. O backup administrativo não inclui os desenhos.

O JSON de um desenho contém posições, formas, nomes, textos fixos e referências aos campos. Não inclua dados pessoais em textos fixos, nomes de modelos, exemplos ou arquivos enviados ao GitHub.

## Implementação

A interface usa JavaScript e Canvas nativos. O motor em `js/label-engine.js` desenha o modelo em milímetros a 203 ou 300 DPI. A imagem monocromática é convertida em faixas ZPL ^GFA. Isso preserva o desenho da prévia e pode gerar arquivos maiores que os modelos de texto nativo. Os geradores originais estão em `js/app.js`.

Para verificar o Designer no ambiente de desenvolvimento com Python 3, Pillow, Playwright e Chromium disponíveis, execute `python tests/designer.py`. O teste usa dados fictícios, uma porta temporária na interface local e um simulador de impressão. Essas dependências servem apenas para testes.

## Direitos

O projeto não tem licença de código aberto definida. A biblioteca QZ Tray 2.3.0 permanece sob sua [licença LGPL 2.1](js/LICENCA-QZ.txt). A divulgação deste repositório não concede direitos sobre marcas institucionais.
