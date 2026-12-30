# HemoLabel 5.0 · Piloto local

**Pré-lançamento para exercícios com dados fictícios.** Use [o pacote x64 do piloto](https://github.com/flaviocwz/hemolabel/releases/tag/v5.0-piloto.1) e execute **INICIAR_HEMOLABEL_5.bat**. O serviço local usa SQLite e contas individuais para registrar as etapas do plantão. Cada pedido de teste exige conferência física. As vias têm a marca PILOTO - SEM VALIDADE.

[Guia da equipe](Guia-HemoLabel-5.0.pdf) · [Instalação, segurança e restauração](docs/PILOTO-5.0.md) · [Versão estável 4.7](https://github.com/flaviocwz/hemolabel/releases/tag/v4.7)

O fluxo protegido atende aos três modelos originais e a setores com formulário simples. A importação assistida da 4.7 aproveita dados de configuração. O Designer, os lotes e os modelos livres continuam na edição anterior. Os arquivos HTML e o iniciador antigos na raiz deste repositório pertencem à 4.7. O pacote da 5.0 contém apenas o piloto.

---

# HemoLabel 4.7

Editor e visualizador local de etiquetas em português, com geração de ZPL e impressão pelo QZ Tray. Os três modelos originais continuam disponíveis. O Designer cria novos desenhos e permite disponibilizar uma versão revisada no formulário deste navegador.

[Baixar o pacote para Windows](https://github.com/flaviocwz/hemolabel/releases/latest) · [Guia ilustrado 4.7](Guia-HemoLabel-4.7.pdf) · [Histórico de versões](CHANGELOG.md) · [Planejamento](ROADMAP.md)

## Comece pela versão 4.7

1. Na versão anterior, encerre os lotes e salve os desenhos. Use **Administração → Backup → Baixar backup completo**. Guarde a pasta e o arquivo originais.
2. Extraia o ZIP da 4.7 em outra pasta. Abra **INICIAR_HEMOSE.bat** no Windows. Em **Administração → Manutenção**, use **Conferir backup** para conferir o arquivo da versão antiga sem substituir os dados locais.
3. Se o destino já estiver em uso, guarde também uma cópia dele. Em **Administração → Backup → Restaurar ou migrar**, selecione o arquivo de origem. Confira o resumo antes de confirmar. A página recarrega. Os modelos chegam como rascunhos.
4. Confira a próxima numeração, a impressora, os setores e os modelos. Teste no papel e publique os aprovados. Mantenha a emissão de cada série em um único computador.

### O que mudou na 4.7

- **Administração → Treinamento** abre um ambiente temporário nesta aba. Escolha o exemplo fictício ou copie os modelos e setores do posto. A faixa amarela identifica a sessão. A fila e os contadores da produção ficam de fora. A impressora usa papel de verdade. Descarte as vias de teste. Use **Voltar à produção → Encerrar treinamento** ao terminar.
- **Designer → Versões e comparação** guarda versões nomeadas do modelo, compara o editor com uma referência e permite voltar ao desenho escolhido sem publicá-lo. Use Ctrl + Z para desfazer. Para ampliar um detalhe, segure Ctrl e gire a roda do mouse sobre o desenho.
- **Administração → Painel → Revisar modelos** mostra os desenhos do setor, o estado da publicação, as regras, os campos sem vínculo direto com a impressão, a série e os ajustes de saída.
- **Conferir saída** compara a etiqueta com a fila e o perfil selecionados. **Verificar fila** consulta o QZ Tray sem enviar etiquetas. Verifique o rolo físico, o corte e a leitura dos códigos.
- O backup completo da 4.7 inclui as versões nomeadas. Use a 4.7 para restaurá-las. A edição local continua sem contas individuais ou autenticação da autoria das etapas.

[Guia ilustrado](Guia-HemoLabel-4.7.pdf) · [Limites e testes da 4.7](docs/HOMOLOGACAO-4.7.md)

### Manutenção e cópias de segurança

- O painel **Manutenção** mostra o espaço estimado usado pelo HemoLabel, o número de setores, rascunhos, publicações e séries já iniciadas. Ele sinaliza vínculos ausentes, setores com modelos sem publicação, edições interrompidas e lotes pendentes.
- **Conferir backup** verifica um arquivo completo e permite simular a restauração. Na origem, observe se o conteúdo ainda coincide com o do navegador. É comum haver diferenças no destino. Uma conferência bem-sucedida não testa a impressora nem garante espaço livre.
- **Baixar relatório de suporte** produz um TXT com contagens e avisos técnicos. O relatório não leva dados preenchidos, nomes, senhas, modelo de etiqueta, nome de setor ou fila da impressora.
- Os backups completos da 4.6 e da 4.7 usam o formato 2 com SHA-256 para detectar danos acidentais. O formato 1 das versões 4.0 a 4.5 continua legível com verificação estrutural. **A 4.5 não lê o novo backup completo.** Preserve o arquivo antigo para eventual retorno.
- Os dados continuam no perfil deste navegador. A soma de verificação não protege a confidencialidade nem comprova autoria. Use arquivos de origem conhecida e guarde cópias externas em local autorizado.

[Guia de manutenção](Guia-HemoLabel-4.6.pdf) · [Formato e limites técnicos](docs/MANUTENCAO-4.6.md) · [Conferência no posto](docs/VALIDACAO.md)

### Administração de setores desde a 4.5

[Guia ilustrado de setores](Guia-HemoLabel-4.5.pdf)

1. Abra **Administração → Painel → Novo setor**. Dê um nome ao grupo e marque os modelos da equipe. Para criar um modelo com abas, abra **Formulários**. O Designer também pode criar modelos sem abas. Os três originais continuam em **Todos os modelos**.
2. Escolha a etiqueta de abertura do grupo, o número de cópias, um aviso curto e quais botões mostrar. Em **Aparência**, escolha **Setor · nome da equipe** para personalizar todos os seus modelos. Esses ajustes são visuais. A senha administrativa é local e os setores não isolam dados nem autenticam profissionais.
3. Em **Ver modelos do setor**, confira os rascunhos e as publicações. Use **Abrir no Designer** para revisar. O operador vê o setor depois da primeira publicação. Ao escolher o setor, ele vê apenas os modelos publicados do grupo. Se o modelo inicial estiver indisponível, abre o primeiro publicado em ordem alfabética.
4. Para mudar o agrupamento, abra **Configurar**. O vínculo usa o nome do desenho no catálogo local. Desmarque um modelo antes de movê-lo para outro setor. Ao apagar um desenho, confira se ficou algum vínculo ausente antes de reutilizar o nome. **Desagrupar** remove os ajustes do grupo e preserva os desenhos e as publicações.

| Preciso de | Onde fazer | Resultado |
| --- | --- | --- |
| Outra equipe neste PC | Painel → Duplicar | Cria um setor independente e rascunhos com nomes novos. O cabeçalho usa o nome de destino. |
| Copiar um setor entre PCs | Painel → Exportar e depois Importar | Um arquivo JSON de até 20 MB com os ajustes do grupo e a última versão salva dos modelos. Revise textos, campos, códigos e aparência antes de publicar. |
| Continuar o trabalho em outro PC | Backup → Baixar backup completo | Inclui os setores, os contadores, as configurações locais e os modelos. Interrompa a emissão na origem e revise o resumo no destino. |

**Numeração e privacidade.** Cada série duplicada ou importada isoladamente precisa de um prefixo novo e começa no valor inicial do desenho. Confirme com os outros postos se o prefixo está livre. A verificação do programa é local. O arquivo de setor não contém contadores, preenchimentos do operador, cadastro de responsáveis, senha ou fila. Ele pode conter dados em valores iniciais, textos fixos, imagens e na orientação da equipe. Guarde o arquivo em local autorizado.

**Atualização da 4.4.** O agrupamento é opcional. Modelos antigos podem continuar avulsos depois da revisão e publicação. Em uma restauração completa, o programa mantém setores locais com o mesmo nome ou identificador e informa os vínculos não aplicados. Use o resumo e o Painel para conferir os nomes. O backup só da galeria não inclui os grupos.

### Recursos de uso diário desde a 4.4

- **Conheça a tela em 4 passos** destaca os controles sem preencher ou enviar etiquetas. O convite aparece no primeiro uso. Para repetir, abra **Ajuda**.
- Use **F1** no campo ou clique na interrogação da seção. O contador inclui os campos obrigatórios ativos em todas as abas. Os avisos de erro podem ser dispensados. A contagem não substitui a conferência.
- **Tela cheia** amplia o trabalho do operador e esconde Administração e Arquivos. Use Esc ou **Sair da tela cheia** para voltar. O botão de quatro cantos abaixo da etiqueta amplia só a prévia.
- Em **Administração → Aparência**, escolha o setor, defina o nome do cabeçalho, uma das seis cores e, se desejar, uma imagem local PNG ou JPG de até 2 MB. Clique em **Salvar aparência**. Para voltar ao padrão, use **Usar aparência original** e salve.
- Fora dos grupos, cada formulário com abas usa uma identidade vinculada ao nome do modelo. Os originais e os modelos avulsos sem abas usam a mesma opção HEMOSE. Confira a identidade ao mudar ou reutilizar um nome. Cor e logotipo afetam apenas a interface.
- As aparências acompanham o **backup completo**. O arquivo da galeria e o de configurações isoladas não levam a aparência. Importar um backup antigo mantém as identidades locais. Confira o resumo de restauração e revise os rascunhos, principalmente se houver modelos de mesmo nome.
- A edição HTML continua local e portátil, com senha administrativa opcional. Não há conta individual, assinatura técnica ou comprovação de autoria nesta versão.

[Guia rápido da 4.4](Guia-HemoLabel-4.4.pdf) · [Conferência antes do uso](docs/VALIDACAO.md)

### Perfis de impressão e lotes

1. Em **Administração → Impressora**, localize a fila ZPL, defina como padrão e abra **Perfis e calibração**. Confira impressora, rolo e resolução. Imprima uma amostra, meça e só depois ative o perfil.
2. Selecione o modelo na tela principal. Em **Impressão em lote**, use **Baixar planilha modelo** ou abra um CSV ou XLSX. Confira a aba, ligue as colunas e revise as miniaturas e a contagem. Comece com um registro por envio.
3. Se houver falha, verifique a fila e as etiquetas antes de repetir. Use **Retomar lote** no mesmo navegador e a mesma planilha original. Uma confirmação do QZ Tray indica envio à fila. A impressora pode repetir uma via ao corrigir a falta de papel.
4. A opção **Prova PDF / PNG** usa a orientação de saída e não reserva a série. Use dados fictícios para os testes. Os modelos anteriores continuam disponíveis individualmente sem perfil ativo.

[Guia ilustrado da 4.3](Guia-HemoLabel-4.3.pdf) · [Limites e recuperação do lote](docs/LOTES-4.3.md) · [Validação no setor](docs/VALIDACAO.md)

## Designer e formulários da 4.2

1. Para conhecer as regras, abra **Administração → Formulários → Exemplo com regras → Ver formulário**. Escolha **Externo** e teste o campo Hospital com texto livre. Digite AB0123 em Lote e confira os resultados em Conferência.
2. Para desenhar, abra **Administração → Padrões → Designer de etiquetas**. Experimente **Formatos e guias**, a ferramenta **Tabela** e **Importar ZPL → Usar exemplo**.
3. Para emitir números sequenciais, use uma série por instalação. A confirmação de envio ou exportação ZPL reserva o número mesmo se o envio falhar. Use **Limpar** para avançar. Ao mudar de PC, use o backup completo e verifique o próximo número antes de liberar a emissão.

[Guia ilustrado da 4.2](Guia-HemoLabel-4.2.pdf) · [Recursos, numeração e comandos ZPL compatíveis](docs/DESIGNER-E-REGRAS.md)

## Guias

- [Guia ilustrado do Designer 3.9](Guia-Designer-3.9.pdf) · 10 páginas
- [Manual do formulário original 2.3](Manual-HemoLabel-2.3.pdf) · 12 páginas
- [Consulta rápida do formulário](Consulta-rapida-HemoLabel-2.3.pdf) · 1 página
- [Instalação, impressora, atualização e backup](LEIA-ME.txt)

## Administração e recuperação

| Quero | Onde encontrar |
| --- | --- |
| Trocar o nome no cabeçalho, a cor ou o logotipo do setor | **Administração → Aparência** |
| Retomar uma edição ou recuperar um desenho apagado | **Administração → Backup → Histórico e recuperação** |
| Levar configurações, responsáveis e modelos para outro PC | **Administração → Backup → Baixar backup completo** |
| Simplificar a tela ou configurar a senha local | **Administração → Acesso** |
| Escolher a impressora padrão e testar a conexão sem imprimir | **Administração → Impressora** |

A cópia automática guarda o trabalho do Designer após uma pausa na edição. Use **Salvar** para guardar o modelo na galeria. O histórico mantém as últimas 15 substituições e exclusões da galeria inteira. Recuperar cria um rascunho separado. Os dados preenchidos para impressão ficam fora da cópia automática e do backup.

## Antes de trocar de pasta

Da 3.5 até a 3.9, salve os desenhos e exporte a galeria, as configurações e os responsáveis. Guarde os arquivos e a pasta antiga. Na 4.7, abra **Administração → Backup → Restaurar ou migrar** e selecione juntos os arquivos que tiver. A partir da 4.0, basta um backup completo. Verifique o resumo, a impressora e a resolução. Os modelos recebidos entram como rascunhos para revisão e publicação.

O backup contém nomes, padrões e textos fixos sem criptografia. Guarde-o somente em local autorizado. Leia o [roteiro de migração e conferência](docs/VALIDACAO.md) e a [revisão técnica](docs/REVISAO-4.0.md).

## Desenhar em pé e imprimir de lado

1. Abra **Administração → Padrões → Designer de etiquetas**. Escolha um modelo salvo ou experimente **Modelos → Exemplos → Rastreio vertical**.
2. Mantenha o desenho na posição mais fácil de ler. No painel direito, em **Posição de impressão**, escolha para onde deve ir o topo do desenho.

| Opção | Giro no papel | Saída de um desenho de 60 × 100 mm |
| --- | --- | --- |
| Normal | Sem giro | 60 × 100 mm |
| Direita | 90° no sentido horário | 100 × 60 mm |
| Esquerda | 90° no sentido anti-horário | 100 × 60 mm |
| Invertida | 180° | 60 × 100 mm |

3. Clique em **Ver saída**. A primeira medida é a largura através do rolo e a segunda é o comprimento na direção de avanço. Compare com a mídia e a largura útil do cabeçote. Acima de 110 mm de largura há um aviso adicional. A largura real depende do equipamento, mesmo abaixo desse limite. O aplicativo não reduz a imagem para caber.
4. Use **Salvar** e **Testar**. Confira uma amostra na impressora com dados fictícios. Após aprovação, use **Publicar**. Um rascunho alterado precisa ser publicado novamente para mudar a saída do operador.
5. Na tela do operador, **Ver desenho** permite ler o modelo em sua posição original. **Ver impressão** mostra a posição salva. O botão de girar a prévia e o zoom continuam afetando apenas a visualização.

A posição acompanha cada desenho na galeria, na publicação, na cópia, na exportação JSON e no backup. Modelos anteriores abrem sem giro. Modelos com giro usam a versão 4 do formato de desenho e exigem HemoLabel 3.9 ou posterior. As versões anteriores não conseguem restaurar um pacote que contenha esse formato. Selecionar **Normal** volta ao formato anterior do modelo. Os três modelos originais do sistema mantêm o ZPL original.

## Formulários por setor

1. Em **Administração → Formulários**, comece com **Novo formulário**, **Exemplo de estoque** ou **Copiar campos HEMOSE**. Esta última opção cria um formulário independente com os nomes e tipos dos 14 campos. O responsável passa a ser texto livre. Os dados digitados, os padrões do operador e as regras clínicas dos modelos originais ficam de fora.
2. Nomeie o modelo e as abas. Use **+ Campo** em cada aba. Escolha **Obrigatório** ou **Opcional**. Texto livre mantém zeros à esquerda e permite digitar qualquer hospital. Número aceita decimais. Data pode começar no dia atual. Hora aceita um horário inicial. Para uma lista, separe as opções com `|`. São até 30 campos no total. Cada aba precisa de um campo.
3. Use as setas para reordenar campos e abas. **Mostrar na aba** move o campo. Uma aba vazia pode ser excluída. **Ver formulário** permite testar a navegação sem guardar o preenchimento.
4. Clique em **Salvar e abrir Designer**. O rascunho fica na galeria e o primeiro desenho usa 102 mm de largura e altura variável. Ajuste as medidas à mídia. Para alterar o formulário dentro do Designer, clique em **Abas e campos** e salve as mudanças. Editar com outro nome cria uma cópia.
5. A opção **Gerar desenho com todos os campos** refaz o desenho e as medidas. Para preservar um desenho personalizado, deixe-a desmarcada, ajuste os títulos fixos e vincule manualmente os campos novos em **Campo**. Se um campo excluído ainda estiver vinculado, remova o vínculo antes. A confirmação de publicação informa quais campos permanecem apenas no formulário. Campos vinculados a códigos precisam de valor.
6. Confira os vínculos, os textos longos e a leitura dos códigos no equipamento. Use **Testar** e publique somente após a aprovação do setor. O operador pode escolher o modelo em **Meus modelos**. Para iniciar sempre nele, selecione-o em **Administração → Formulários → Ao iniciar o HemoLabel** e salve as configurações. Se a publicação estiver indisponível, o sistema avisa e abre o modelo original configurado.
7. Ao conferir ou imprimir, o sistema abre a aba do primeiro campo obrigatório pendente. Use **Limpar** para recomeçar com os valores iniciais. O formulário de cada setor acompanha o modelo no **Backup da galeria**. A escolha do modelo inicial fica no backup de configurações. Após restaurar, teste e publique os rascunhos novamente.

Desde a 4.5, um setor pode reunir vários modelos independentes. Cada modelo pode ter suas próprias abas, campos e regras. Os ajustes do formulário são feitos por modelo. As preferências do grupo ficam no Painel.

## Como começar no Windows

1. Extraia o ZIP inteiro em uma nova pasta. Guarde a versão anterior e os backups. Abra **INICIAR_HEMOSE.bat** ou **index.html** no Edge ou Chrome. A edição funciona offline, sem banco de dados ou servidor.
2. Abra **Administração → Padrões → Designer de etiquetas**. Em **Modelos → Exemplos**, escolha **Usar exemplo com códigos** para experimentar ou **Em branco** para começar do zero. Confira as medidas e a resolução real da impressora.
3. Use **Texto** para títulos e **Campo** para vincular o valor digitado pelo operador. Para criar um novo campo, selecione **+ Campos extras**. Depois de salvá-lo, use **Campo** ou um código para vinculá-lo ao desenho.
4. Arraste o elemento e ajuste o tamanho pelos quadradinhos. A grade tem intervalos de 5 mm, com encaixe a cada 1 mm. Use Alt para soltar o encaixe, as setas para mover 0,1 mm e Shift com as setas para 1 mm.
5. Nomeie o desenho e clique em **Salvar**. Em **Testar**, baixe o ZPL ou imprima uma amostra com dados fictícios. Para imprimir, abra o QZ Tray instalado no Windows e selecione a fila em **Administração → Impressora**. O botão **Definir como padrão** guarda a escolha para o HemoLabel.
6. Confira fisicamente o tamanho, a mídia, o corte, as informações e a leitura dos códigos no equipamento de destino. Após aprovação do setor, clique em **Publicar** e confira a prévia final. A confirmação registra uma escolha local do usuário. O sistema não autentica aprovadores nem verifica se houve teste físico.
7. No formulário, escolha a etiqueta em **Meus modelos** ou abra a **Galeria**. O operador verá os campos vinculados. Trocar entre um modelo personalizado e outro desenho pode limpar o preenchimento, com confirmação quando houver dados.
8. Editar e salvar mantém a versão em uso. Para substituí-la, repita a conferência e a publicação. Em **Modelos → Organizar → Retirar do formulário**, remova a opção do formulário e preserve o rascunho.

## Atalhos do Designer

No modo **Desenho**, clique em um item na etiqueta ou na lista **Camadas**. Use **Atalhos** na barra inferior para consultar as teclas. Quando estiver digitando, o navegador permite selecionar, copiar, recortar, colar e apagar texto normalmente. Para voltar ao desenho, pressione Enter na caixa de texto ou clique na camada.

| Teclas | O que acontece |
| --- | --- |
| Ctrl+C, Ctrl+X e Ctrl+V | Copiar, recortar e colar uma ou várias camadas |
| Ctrl+Shift+V | Colar nas coordenadas originais, se couber |
| Delete ou Backspace | Excluir a seleção |
| Ctrl+D | Duplicar mantendo a cópia anterior disponível para colar |
| Ctrl+A | Selecionar todas as camadas desbloqueadas |
| Ctrl+Z, Ctrl+Y ou Ctrl+Shift+Z | Desfazer ou refazer uma ação |
| F2 e Enter | Editar um texto fixo e voltar ao desenho |
| Setas ou Shift com setas | Mover 0,1 mm ou 1 mm |
| Esc | Cancelar o arraste ou desmarcar. Sem seleção, pode sair do Designer |
| Ctrl+S | Salvar o rascunho na biblioteca |
| Ctrl+/ | Abrir o painel de atalhos |

Para levar itens a outro modelo, copie a seleção, salve o desenho atual e abra o destino em **Modelos**. Use Ctrl+V. Confira os vínculos e qualquer sobreposição antes de salvar. A colagem mantém as distâncias e a ordem das camadas. Os campos extras necessários acompanham os itens. Se já existir um campo com o mesmo nome ou identificador e outra configuração, o Designer cancela a colagem para evitar trocar o vínculo.

As cópias de elementos ficam na memória da aba até fechar o Designer. Elas contêm o desenho e as definições dos campos usados, inclusive textos fixos e valores iniciais. Os preenchimentos do operador ficam de fora. A cópia de elementos não usa a área de transferência do Windows. Para trazer texto de outro programa, cole em uma caixa de texto. Para trazer uma figura, use **Imagem**.

**Ctrl+G** agrupa e **Ctrl+Shift+G** desagrupa. Clique com o botão direito no desenho para abrir o menu de edição. Use a escala percentual para redimensionar vários objetos ou marque **Manter proporção** em um item.

## Alinhar e distribuir

Para pôr três campos em coluna, clique em **Vários** em **Camadas** e escolha os três. Abra **Alinhar e distribuir** à direita. Clique em **Esquerda** e depois em **Vertical** em **Espaços iguais**. Os campos das pontas mantêm a altura e o do meio passa a ter o mesmo espaço acima e abaixo.

- **Selecionar.** Clique com Shift ou Ctrl para incluir ou retirar itens. Também é possível arrastar uma moldura a partir de um espaço vazio para selecionar os itens inteiramente dentro dela. **Todas** ou Ctrl+A seleciona as camadas desbloqueadas. Esc cancela um arraste ou limpa a seleção.
- **Escolher a referência.** Use **Seleção** para alinhar dentro do conjunto. Em **Último item selecionado**, o item destacado em verde permanece no lugar e os demais se alinham a ele. Em **Área útil da etiqueta**, o conjunto inteiro se move sem alterar as distâncias internas. Um item sozinho tem a opção **Posicionar na etiqueta**.
- **Igualar espaços.** Selecione pelo menos três itens e escolha **Horizontal** ou **Vertical**. O editor mede a distância entre as bordas e mantém os extremos no lugar. Pode haver diferença de 0,1 mm pelo arredondamento. Se faltar espaço, afaste os extremos e tente de novo.
- **Medir e encaixar.** As réguas em milímetros partem do canto superior esquerdo. As guias cor-de-rosa ajudam a aproximar bordas e centros enquanto você arrasta. O encaixe nas guias tem prioridade sobre a grade. Segure Alt para mover livremente. Ative ou desative **Grade**, **Guias** e **Réguas** separadamente. Essas marcas ficam fora da impressão.
- **Mover e corrigir.** Arraste o conjunto, use as setas para ajustes finos ou Ctrl+D para duplicar. Ctrl+Z desfaz a ação e Ctrl+Y a refaz. As camadas bloqueadas ficam paradas.

## Galeria de modelos

- Abra **Modelos** no Designer para ver os rascunhos. A aba **Exemplos** traz cinco desenhos para adaptar, incluindo lote e validade, com Data Matrix, e destino e volume, com QR Code. As miniaturas mostram valores de exemplo e os textos fixos do desenho.
- Clique na **estrela** para marcar um favorito. A marcação fica neste navegador e é compartilhada pelas duas galerias. A busca aceita parte do nome ou da categoria, mesmo sem acentos.
- Em **Organizar**, escolha ou digite uma categoria, crie uma cópia com outro nome ou retire a publicação. Para excluir um desenho publicado, retire-o do formulário primeiro.
- O selo **Rascunho alterado** indica que o desenho salvo difere do modelo em uso. A galeria do operador mostra apenas a versão publicada. Alterar a categoria ou marcar um favorito não muda a etiqueta impressa.
- Use **Backup da galeria** depois de salvar as alterações. O arquivo JSON contém todos os rascunhos, categorias e favoritos e inclui uma cópia da versão publicada quando ela difere do rascunho. As configurações, a fila, o cadastro de responsáveis e o preenchimento do formulário ficam fora desse arquivo.
- Em **Restaurar galeria**, escolha um backup ou vários arquivos individuais 3.1, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9, 4.0 ou 4.2. Revise a lista e clique em **Adicionar à galeria**. Desenhos com o mesmo nome e conteúdo são ignorados, mantendo as categorias e favoritos locais. Se o conteúdo for diferente, a cópia recebe um número no nome. Versões publicadas diferentes do rascunho recebem a indicação **em uso na origem**. A restauração adiciona rascunhos e preserva as publicações locais.
- A seleção de arquivos aceita até 24 MB no total. O espaço disponível no navegador pode ser menor. Se a gravação falhar, guarde os arquivos exportados e confira o espaço disponível.

## Ferramentas e limites

- Textos, retângulos, elipses, linhas, tabelas e 16 símbolos, com rotação em passos de 90°, ordem, bloqueio, duplicação e histórico. O desenho e a amostra reservam uma faixa de teste nos 5 mm inferiores do desenho. A faixa gira junto com a etiqueta e fica em branco na versão publicada.
- Além dos 14 campos originais, cada modelo pode ter até 30 campos de texto livre, data ou lista, com preenchimento obrigatório ou opcional. Texto e lista aceitam valores iniciais. Os campos usados em códigos sempre exigem valor.
- Code 128 usa caracteres ASCII imprimíveis. QR Code e Data Matrix aceitam acentos em UTF-8. Cada código suporta até 160 caracteres, conforme o tamanho disponível. Deixe espaço livre. Teste no leitor correto, inclusive entradas longas e zeros à esquerda. Os códigos são genéricos. O sistema não verifica conformidade com regras de identificação como ISBT 128 ou GS1.
- PNG, JPEG, WebP e SVG simples de até 4 MB. O editor converte as imagens para preto e branco e as incorpora ao modelo. No máximo 12 imagens e 120 elementos por desenho. Use o botão de códigos para valores variáveis.
- Modelos personalizados usam o mesmo bitmap para a prévia e o ZPL em faixas `^GFA` a 203 ou 300 DPI. Os arquivos podem ser maiores do que o ZPL nativo. Padrão, Moderno e Segmento + Bolsa usam os geradores originais. Os destaques clínicos automáticos desses modelos não são adicionados ao desenho livre.

## Dados e segurança

Use apenas dados fictícios em testes. O uso assistencial depende de validação e aprovação institucional. A ausência de avisos não garante que todos os elementos estão legíveis ou completos. A conexão ao QZ Tray não comprova que a impressora está pronta.

A biblioteca, as publicações e as preferências ficam no armazenamento do navegador, dependente do perfil e do caminho do arquivo. A senha opcional limita o acesso pela interface local. Proteja também a conta do Windows e o perfil do navegador. Limpar dados, mudar o caminho ou interromper uma gravação pode causar perda. O modo privado e a falta de espaço podem impedir a persistência. Mantenha cópias externas autorizadas.

Na versão 3.1 ou 3.4, abra cada desenho e use **Modelos → Exportar modelo**. Na versão 4.7, selecione os arquivos juntos em **Restaurar galeria**. Para abrir um único modelo no editor e conferir antes de salvar, use **Importar JSON → Salvar**. As publicações são locais e precisam ser refeitas no destino. O backup completo da 4.0 reúne as configurações e o cadastro.

A exportação do modelo inclui textos fixos, imagens, opções e padrões. Não coloque dados pessoais nesses elementos ou no repositório. O ZPL contém os dados impressos sem criptografia. O preenchimento salvo com senha em **Arquivos** usa uma única posição no navegador. Para recuperar dados de modelo personalizado, abra a mesma versão publicada.

## Referências de interação

A seleção por moldura e a referência no último item seguem a documentação do CorelDRAW sobre [seleção](https://product.corel.com/help/CorelDRAW/540111148/CorelDRAW-pt-BR/CorelDRAW-Select-objects.html) e [alinhamento e distribuição](https://product.corel.com/help/CorelDRAW/540111148/CorelDRAW-pt-BR/CorelDRAW-Align-and-distribute-objects.html). O Illustrator descreve [guias inteligentes](https://helpx.adobe.com/illustrator/desktop/measure-and-align/grids-and-guides/work-with-smart-guides.html) e [réguas](https://helpx.adobe.com/illustrator/desktop/measure-and-align/grids-and-guides/about-rulers.html). No HemoLabel, a área útil preserva os 5 mm inferiores do teste. As ferramentas de alinhamento funcionam localmente sem instalar bibliotecas adicionais.

### Orientação da mídia em ZPL

A documentação da Zebra explica que [^PO](https://docs.zebra.com/us/en/printers/software/zpl-pg/c-zpl-zpl-commands/r-zpl-po.html) inverte a impressão em 180° e que [^FW](https://docs.zebra.com/us/en/printers/software/zpl-pg/c-zpl-zpl-commands/r-zpl-fw.html) atua sobre campos que aceitam orientação. O Designer já envia gráficos [^GF](https://docs.zebra.com/us/en/printers/software/zpl-pg/c-zpl-zpl-commands/r-zpl-gf.html). Por isso, o motor gira o bitmap binário com coordenadas inteiras antes de empacotar as linhas. A 90° ou 270°, a largura em pontos [^PW](https://docs.zebra.com/us/en/printers/software/zpl-pg/c-zpl-zpl-commands/r-zpl-pw.html) e o comprimento [^LL](https://docs.zebra.com/us/en/printers/software/zpl-pg/c-zpl-zpl-commands/r-zpl-ll.html) trocam de valor. A contagem de bytes por linha e as faixas são calculadas depois do giro. Nenhum ajuste permanente de orientação é enviado à impressora.

O [NIIMBlue](https://github.com/MultiMote/niimblue/blob/main/src/components/dialogs/LabelPropsEditor.svelte) separa a direção de impressão e a largura na cabeça térmica. O [zpl-image](https://github.com/metafloor/zpl-image/blob/master/zpl-image.js) trata as quatro orientações antes da codificação. O [brother_ql](https://github.com/pklaus/brother_ql/blob/master/brother_ql/conversion.py) confere as dimensões depois da rotação. São referências técnicas. A implementação do HemoLabel usa o Canvas local do navegador, sem novas dependências.

## Desenvolvimento

Use a linha `main` para a versão distribuída e `develop` para desenvolvimento. O pacote de uso diário inclui os recursos locais. O repositório também traz ferramentas e dez suítes de teste. Consulte [testes e dependências](tests/README.md).

Para regerar a biblioteca de códigos com Node.js, entre na pasta `tools`, execute `npm install` e depois `npm run build`. O pacote do aplicativo já inclui a biblioteca pronta.

## Direitos

O projeto não tem licença de código aberto definida. A biblioteca QZ Tray 2.3.0 permanece sob sua [licença LGPL 2.1](js/LICENCA-QZ.txt). A biblioteca de códigos incorpora partes de bwip-js 4.11.4 e do Barcode Writer in Pure PostScript sob [licença MIT](js/LICENCA-BWIP.txt). A divulgação não concede direitos sobre marcas institucionais.
