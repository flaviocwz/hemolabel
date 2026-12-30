# Troca de versão e conferência no setor

Use dados de treinamento até a equipe aprovar cada modelo. Separe o rolo de teste e o leitor de códigos.

## Piloto da 4.7 no computador do setor

Siga o [roteiro de homologação da 4.7](HOMOLOGACAO-4.7.md) em um perfil de teste antes de mudar de versão. O [guia com telas](../Guia-HemoLabel-4.7.pdf) acompanha a equipe do backup até a saída do treinamento.

## Piloto da 4.6 no computador do setor

- [ ] Encerrar lotes, anotar a última numeração de teste, baixar um backup da 4.5 e preservar a pasta. Não limpar o perfil antigo.
- [ ] Abrir a nova pasta no Windows. Em Manutenção, conferir o backup da 4.5. Esperar o aviso de formato anterior e conferir os totais.
- [ ] Restaurar no perfil de treinamento. Comparar setores, campos, modelo inicial, cópias, histórico e séries. Conferir se os desenhos estão em rascunho. Revisar e publicar após o teste da equipe.
- [ ] Gerar um backup da 4.6. Conferir o JSON salvo e a indicação de que os dados coincidem. Em outro perfil, abrir a simulação, conferir o resumo e fechar sem aplicar.
- [ ] Baixar o relatório TXT. Verificar que o nome da fila, do hospital e de pessoas não estão presentes.
- [ ] Testar as etiquetas no Windows com QZ Tray, impressora, mídia e leitor reais. Reativar os perfis após a calibração. Somente após aprovação local, escolher o posto que continuará cada série.

As 14 suítes em Chromium usam dados de treinamento. Também foram conferidas a migração de um backup da 4.5, a equivalência de 24 saídas dos originais e 20 do Designer e três envios simulados. Uma falha de escrita e um diário interrompido foram simulados. O teste de queda de energia física e a validação com o equipamento e a equipe do posto permanecem pendentes.

## Piloto da 4.5 com setores

- [ ] Fazer backup completo de treinamento na 4.4. Em uma nova pasta, restaurar na 4.5 e conferir os modelos antes de publicar. Guardar uma cópia da versão antiga.
- [ ] Usar dois setores com modelos distintos. Conferir o modelo inicial do programa e o de cada setor. Filtrar a galeria, cancelar uma troca com dados digitados e conferir as cópias depois de usar Limpar.
- [ ] Conferir o aviso, a aparência e os botões em telas pequenas, tema escuro e modo simplificado. Confirmar com a equipe que ocultar atalhos não equivale a restringir acesso.
- [ ] Testar textos longos, hospital livre, valores obrigatórios, listas, posições, códigos, papel e leitura física para cada modelo. Conferir a fila e a resolução no posto.
- [ ] Duplicar o grupo e importar o arquivo de setor em outro perfil de teste. Conferir os nomes, os textos fixos, as séries independentes e a ausência de publicação automática. Conferir os prefixos com os outros postos.
- [ ] Restaurar o backup completo de treinamento em um perfil vazio. Conferir a próxima numeração e os vínculos. Testar Desagrupar e verificar se os desenhos continuam na galeria.

Em Chromium passaram as 13 suítes, a migração de um backup criado na 4.4, 24 comparações de saída dos modelos originais, 20 comparações de exemplos do Designer com a 4.4 e três envios simulados. O uso no Windows com a Zebra, o leitor e o QZ Tray reais ainda exige teste no posto. Consulte o [guia da 4.5](../Guia-HemoLabel-4.5.pdf).

## Piloto da 4.4 com usuários iniciantes

Use uma cópia de treinamento em um perfil separado. Observe a pessoa executar as tarefas sem instruções verbais. Anote onde ela pediu ajuda e repita com o tema escuro. Não registre dados de pacientes.

- [ ] Abrir o programa, concluir ou dispensar o tutorial e encontrá-lo novamente em Ajuda.
- [ ] Escolher o modelo certo, abrir uma explicação pela interrogação e por F1, identificar e corrigir uma pendência.
- [ ] Preencher um hospital livremente e verificar a contagem ao mudar um campo condicional do setor.
- [ ] Entrar e sair da tela cheia e distinguir a ampliação da prévia da orientação de impressão.
- [ ] Conferir papel, fila, resolução, vias e códigos antes e depois de uma emissão de treinamento.
- [ ] Na Administração, acessar a ajuda da seção, personalizar um setor, trocar o modelo e conferir a separação das aparências.
- [ ] Restaurar um backup de treinamento da 4.3 e um da 4.4. Conferir cada cor e logotipo antes de publicar desenhos importados. Usar nomes distintos para modelos de setores diferentes.

A conferência automatizada em Chromium incluiu as 12 suítes de navegador, a restauração de um backup da 4.3, 24 comparações de ZPL dos modelos originais e 20 de exemplos do Designer contra a versão anterior. Impressão simulada. O QR, o leitor, a Zebra, o Windows, o QZ Tray real e a usabilidade com a equipe precisam de conferência no local.

## Impressoras e lotes desde a 4.3

Siga o [guia de perfis e lotes](LOTES-4.3.md). O teste automático usa Chromium com fila simulada. Valide o atalho do Windows e o acesso a arquivos locais no computador do setor. Não inicie o piloto com dados reais.

1. Teste as duas resoluções se houver equipamento disponível. Meça as marcas do padrão de calibração e leia o código TESTE. Registre tolerâncias e resultados locais. Confira rotação, deslocamentos, legibilidade e margens em cada modelo.
2. Importe três linhas com duas, uma e uma vias. Confirme quatro etiquetas. Teste uma quantidade zero e um identificador com zeros no início. Confira os avisos e as provas sem consumir números.
3. Faça um lote pequeno. Simule em ambiente de teste uma falha de fila. Aguarde a estabilização do equipamento, confira cada via e retome com a mesma planilha. Garanta que um arquivo divergente seja recusado e que a reimpressão parcial mantenha o número.
4. Antes de migrar, encerre o lote e faça o backup completo. Confira a reativação do perfil após nova amostra. Registre a autorização do responsável pelo setor antes do uso real.

## Antes de atualizar

1. Salve os desenhos em edição. Registre os nomes da impressora, do modelo inicial e dos modelos publicados. Mantenha a pasta original e o mesmo perfil do navegador.
2. Na 3.9, exporte a galeria em **Designer → Modelos → Backup da galeria**, os padrões em **Administração → Backup → Exportar JSON** e os nomes em **Arquivos → Cadastro e backup de responsáveis → Exportar**. Se não houver desenhos ou nomes, pule a respectiva exportação.
3. A partir da 4.0, escolha **Administração → Backup → Baixar backup completo**. Guarde o JSON fora da pasta do sistema, em local autorizado. Ele contém nomes, imagens e textos fixos sem criptografia. Um preenchimento salvo com senha permanece no navegador de origem.
4. Antes de restaurar em um destino que já está em uso, faça também um backup desse destino. Termine a etiqueta em andamento, salve os ajustes e feche as demais abas do HemoLabel.

## Na nova pasta

1. Extraia todo o ZIP. Abra **INICIAR_HEMOSE.bat** ou **index.html** no Chrome ou Edge com o perfil de uso regular.
2. Entre em **Administração → Backup → Restaurar ou migrar**. Abra o backup completo ou selecione juntos os arquivos da 3.9 segurando Ctrl. Confira a lista e escolha **Restaurar e reabrir**. Para desistir, clique em **Cancelar**.
3. Os padrões da origem substituem os do destino quando incluídos. Os nomes são combinados. Modelos de mesmo nome e conteúdo são ignorados. Arquivos diferentes de mesmo nome recebem numeração. Uma publicação da origem diferente do rascunho aparece com “em uso na origem”. Publicações do destino ficam preservadas.
4. Em **Administração → Impressora**, localize a fila exata e defina o padrão. Confira o DPI na própria impressora. Clique em **Verificar conexão**. Em **Acesso**, configure a senha local se o setor desejar.

## Conferência antes de publicar

- [ ] Nome do setor, títulos, ordem das abas, texto livre para hospital, campos obrigatórios e padrões corretos.
- [ ] Etiqueta de teste com nomes longos, acentos, horários, valores vazios e números com zeros iniciais. Testar os avisos de PAI e prova cruzada nos modelos originais.
- [ ] Saída de teste em **Designer → Testar** com uma cópia. Conferir posição do topo, dimensões no rolo, corte, margens, textos e todos os códigos com o leitor real.
- [ ] Após aprovação, publicar e configurar o modelo inicial. Fechar e reabrir o programa. Conferir modelo, padrão de fila, resolução, senha, tema e quantidade.
- [ ] Em uma etiqueta fictícia, verificar o preenchimento, a confirmação e a limpeza dos dados para a próxima etiqueta.

Se a fila aceitar o comando sem soltar a etiqueta, confira o Windows e a impressora antes de repetir. Pode haver trabalhos aguardando impressão.

## Modelos 4.2

- [ ] Testar campos visíveis e ocultos nos dois estados de cada condição, máscaras, cálculos, data, hora e prazos aprovados.
- [ ] Conferir os textos longos, as quebras, células, guias, dimensões e a leitura dos códigos após mudança de escala.
- [ ] Para numeração, conferir o prefixo e o próximo número. Uma série deve ter um único PC de emissão. Usar o backup completo para migrar, com a emissão parada na origem.
- [ ] Testar reimpressão e mudança de etiqueta em uma série exclusiva de treinamento. Consultar [regras e numeração](DESIGNER-E-REGRAS.md).

## Se algo der errado

- **Edição interrompida**. Abra **Administração → Backup → Histórico e recuperação**, clique em **Recuperar** e procure a cópia em **Designer → Modelos**. A publicação precisa de aprovação separada.
- **Falha na cópia ou pouco espaço**. Exporte o desenho individual. Guarde os backups em local seguro. Remova apenas cópias antigas que a equipe já conferiu. Evite limpar os dados do navegador.
- **Senha esquecida**. A senha fica no perfil local. Consulte a TI e use um backup guardado anteriormente para configurar outra instalação. Preserve os arquivos de origem.
- **Voltar à versão anterior**. Reabra a pasta original no mesmo perfil e confira a fila. Use os arquivos da versão correspondente. Alterações posteriores precisam ser conferidas separadamente. Evite importar um backup completo 4.0 em versões antigas.
