# HemoLabel 3.5

Editor e visualizador local de etiquetas em português, com geração de ZPL e impressão pelo QZ Tray. Os três modelos originais continuam disponíveis. O Designer cria novos desenhos e permite disponibilizar uma versão revisada no formulário deste navegador.

- [Guia ilustrado do Designer 3.5](Guia-Designer-3.5.pdf) · 5 páginas
- [Manual do formulário original 2.3](Manual-HemoLabel-2.3.pdf) · 12 páginas
- [Consulta rápida do formulário](Consulta-rapida-HemoLabel-2.3.pdf) · 1 página
- [Instalação, impressora, atualização e backup](LEIA-ME.txt)

## Como começar no Windows

1. Extraia o ZIP inteiro em uma nova pasta. Guarde a versão anterior e os backups. Abra **INICIAR_HEMOSE.bat** ou **index.html** no Edge ou Chrome. A edição funciona offline, sem banco de dados ou servidor.
2. Abra **Administração → Padrões → Designer de etiquetas**. Em **Modelos → Exemplos**, escolha **Usar exemplo com códigos** para experimentar ou **Em branco** para começar do zero. Confira as medidas e a resolução real da impressora.
3. Use **Texto** para títulos e **Campo** para vincular o valor digitado pelo operador. Para criar um novo campo, selecione **+ Campos extras**. Depois de salvá-lo, use **Campo** ou um código para vinculá-lo ao desenho.
4. Arraste o elemento e ajuste o tamanho pelos quadradinhos. A grade tem intervalos de 5 mm, com encaixe a cada 1 mm. Use Alt para soltar o encaixe, as setas para mover 0,1 mm e Shift com as setas para 1 mm.
5. Nomeie o desenho e clique em **Salvar**. Em **Testar**, baixe o ZPL ou imprima uma amostra com dados fictícios. Para imprimir, abra o QZ Tray instalado no Windows e selecione a fila em **Administração → Impressora**. O botão **Definir como padrão** guarda a escolha para o HemoLabel.
6. Confira fisicamente o tamanho, a mídia, o corte, as informações e a leitura dos códigos no equipamento de destino. Após aprovação do setor, clique em **Publicar** e confira a prévia final. A confirmação registra uma escolha local do usuário. O sistema não autentica aprovadores nem verifica se houve teste físico.
7. No formulário, escolha a etiqueta em **Meus modelos** ou abra a **Galeria**. O operador verá os campos vinculados. Trocar entre um modelo personalizado e outro desenho pode limpar o preenchimento, com confirmação quando houver dados.
8. Editar e salvar mantém a versão em uso. Para substituí-la, repita a conferência e a publicação. Em **Modelos → Organizar → Retirar do formulário**, remova a opção do formulário e preserve o rascunho.

## Galeria de modelos

- Abra **Modelos** no Designer para ver os rascunhos. A aba **Exemplos** traz quatro desenhos para adaptar, incluindo lote e validade, com Data Matrix, e destino e volume, com QR Code. As miniaturas mostram valores de exemplo e os textos fixos do desenho.
- Clique na **estrela** para marcar um favorito. A marcação fica neste navegador e é compartilhada pelas duas galerias. A busca aceita parte do nome ou da categoria, mesmo sem acentos.
- Em **Organizar**, escolha ou digite uma categoria, crie uma cópia com outro nome ou retire a publicação. Para excluir um desenho publicado, retire-o do formulário primeiro.
- O selo **Rascunho alterado** indica que o desenho salvo difere do modelo em uso. A galeria do operador mostra apenas a versão publicada. Alterar a categoria ou marcar um favorito não muda a etiqueta impressa.
- Use **Backup da galeria** depois de salvar as alterações. O arquivo JSON contém todos os rascunhos, categorias e favoritos e inclui uma cópia da versão publicada quando ela difere do rascunho. As configurações, a fila, o cadastro de responsáveis e o preenchimento do formulário ficam fora desse arquivo.
- Em **Restaurar galeria**, escolha um backup ou vários arquivos individuais 3.1, 3.4 ou 3.5. Revise a lista e clique em **Adicionar à galeria**. Desenhos com o mesmo nome e conteúdo são ignorados, mantendo as categorias e favoritos locais. Se o conteúdo for diferente, a cópia recebe um número no nome. Versões publicadas diferentes do rascunho recebem a indicação **em uso na origem**. A restauração adiciona rascunhos e preserva as publicações locais.
- A seleção de arquivos aceita até 24 MB no total. O espaço disponível no navegador pode ser menor. Se a gravação falhar, guarde os arquivos exportados e confira o espaço disponível.

## Ferramentas e limites

- Textos, retângulos, elipses, linhas e sete símbolos, com rotação em passos de 90°, ordem, bloqueio, duplicação e histórico. A prévia de desenho traz a marca de teste nos 5 mm inferiores. Essa área fica vazia na versão publicada.
- Além dos 14 campos originais, cada modelo pode ter até 30 campos de texto livre, data ou lista, com preenchimento obrigatório ou opcional. Texto e lista aceitam valores iniciais. Os campos usados em códigos sempre exigem valor.
- Code 128 usa caracteres ASCII imprimíveis. QR Code e Data Matrix aceitam acentos em UTF-8. Cada código suporta até 160 caracteres, conforme o tamanho disponível. Deixe espaço livre. Teste no leitor correto, inclusive entradas longas e zeros à esquerda. Os códigos são genéricos. O sistema não verifica conformidade com regras de identificação como ISBT 128 ou GS1.
- PNG, JPEG, WebP e SVG simples de até 4 MB. O editor converte as imagens para preto e branco e as incorpora ao modelo. No máximo 12 imagens e 120 elementos por desenho. Use o botão de códigos para valores variáveis.
- Modelos personalizados usam o mesmo bitmap para a prévia e o ZPL em faixas `^GFA` a 203 ou 300 DPI. Os arquivos podem ser maiores do que o ZPL nativo. Padrão, Moderno e Segmento + Bolsa usam os geradores originais. Os destaques clínicos automáticos desses modelos não são adicionados ao desenho livre.

## Dados e segurança

Use apenas dados fictícios em testes. O uso assistencial depende de validação e aprovação institucional. A ausência de avisos não garante que todos os elementos estão legíveis ou completos. A conexão ao QZ Tray não comprova que a impressora está pronta.

A biblioteca, as publicações e as preferências ficam no armazenamento do navegador, dependente do perfil e do caminho do arquivo. O painel é local e não tem controle de acesso. Limpar dados, mudar o caminho ou interromper uma gravação pode causar perda. O modo privado e a falta de espaço podem impedir a persistência. Mantenha cópias externas autorizadas.

Na versão 3.1 ou 3.4, abra cada desenho e use **Modelos → Exportar modelo**. Na versão 3.5, selecione os arquivos juntos em **Restaurar galeria**. Para abrir um único modelo no editor e conferir antes de salvar, use **Importar JSON → Salvar**. As publicações são locais e precisam ser refeitas no destino. O backup administrativo e o cadastro de responsáveis são separados.

A exportação do modelo inclui textos fixos, imagens, opções e padrões. Não coloque dados pessoais nesses elementos ou no repositório. O ZPL contém os dados impressos sem criptografia. O preenchimento salvo com senha em **Arquivos** usa uma única posição no navegador. Para recuperar dados de modelo personalizado, abra a mesma versão publicada.

## Desenvolvimento

Para testar, use Python 3, Playwright, Pillow, zxing-cpp e o executável Chromium no PATH. Execute `python tests/designer.py`, `python tests/publication.py` e `python tests/gallery.py`. As rotinas usam servidor local temporário, dados fictícios e uma fila simulada. O segundo teste também decodifica códigos da imagem reconstruída do ZPL. O terceiro verifica os quatro exemplos, os filtros, a restauração sem substituição e o bloqueio de gravação se os dados mudarem em outra aba.

Para regerar a biblioteca de códigos com Node.js, entre na pasta `tools`, execute `npm install` e depois `npm run build`. O pacote do aplicativo já inclui a biblioteca pronta.

## Direitos

O projeto não tem licença de código aberto definida. A biblioteca QZ Tray 2.3.0 permanece sob sua [licença LGPL 2.1](js/LICENCA-QZ.txt). A biblioteca de códigos incorpora partes de bwip-js 4.11.4 e do Barcode Writer in Pure PostScript sob [licença MIT](js/LICENCA-BWIP.txt). A divulgação não concede direitos sobre marcas institucionais.
