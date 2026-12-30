# HemoLabel 4.7 no posto de trabalho

Use uma pasta e um perfil de navegador reservados para teste. Trabalhe com dados fictícios, uma série de teste e material de descarte. A equipe deve conferir os resultados no equipamento do setor antes de liberar qualquer modelo. [Guia com telas](../Guia-HemoLabel-4.7.pdf).

## Conferência da equipe

- [ ] Na 4.6, terminar os lotes e guardar a pasta e o backup completo em local seguro. Anotar a última numeração. Evitar emitir a mesma série em dois postos.
- [ ] Extrair a 4.7 em outra pasta. Abrir **INICIAR_HEMOSE.bat** no Windows com o navegador usado no posto. Em **Manutenção**, conferir uma cópia de teste da 4.6. Restaurar no perfil de teste e comparar os modelos, os campos, as séries e os setores. Revisar os rascunhos e os perfis inativos.
- [ ] No **Painel**, abrir **Revisar modelos**. Verificar se os campos usados apenas para cálculos podem ficar fora da etiqueta. A tela mostra o desenho publicado quando ele existe. O Designer abre o rascunho, que pode ser diferente.
- [ ] No Designer, guardar uma versão antes de mudar o giro, uma regra e uma medida. Comparar, recuperar e desfazer. Conferir se o modelo em uso pelo operador ficou intacto. Gerar um backup completo da 4.7 e restaurar em um perfil vazio para conferir as versões.
- [ ] Em **Treinamento**, começar pelo exemplo pronto. Conferir a faixa amarela. Preencher um original com **Preencher exemplo**. Trocar de modelo e baixar uma prova. Recarregar a página e conferir a permanência da faixa.
- [ ] Conferir a fila com o QZ Tray. Imprimir o mínimo de amostras de teste em material separado. Conferir a marca **TREINAMENTO - SEM VALIDADE** em cada via, inclusive nas duas partes do modelo duplo após o corte. Se uma marca faltar, suspender o uso no equipamento e separar as vias. Descartar as amostras.
- [ ] Encerrar o treino, verificar que a faixa saiu e comparar a numeração, os nomes, o tema, as publicações, a fila e os perfis com o estado anterior. Repetir com cópias de modelos de teste, incluindo série e lote. Conferir o encerramento de um lote antes de sair.
- [ ] Em **Conferir saída**, trocar a resolução para verificar o aviso de incompatibilidade e voltar à correta. Com a impressora desligada, observar que a fila pode continuar cadastrada no Windows.
- [ ] Em ambiente controlado, fazer uma prova física final com dados fictícios e série de teste. A marca do treinamento pode cobrir códigos e outras áreas. Conferir escala, giro, margens, leitura de cada código, corte e separação das partes no equipamento de destino. Registrar aprovação e descartar as amostras.

## Limites da edição local

**Treinamento.** O adaptador em `js/storage.js` usa `sessionStorage` com o prefixo `hemolabel.practice.v1.` na aba de prática. A produção continua no armazenamento local do navegador. A senha administrativa configurada no posto continua valendo. Uma aba duplicada pode herdar uma cópia da sessão, e o navegador pode reabrir abas antigas. Encerre o treino explicitamente em cada uma. Ele não remove arquivos baixados nem trabalhos na fila.

A cópia opcional inclui desenhos, publicações, setores, imagens, textos fixos, regras e valores iniciais dos modelos. Confira antes se existem dados pessoais. Não transfere os contadores, os responsáveis cadastrados ou os perfis de produção. O início de uma série no treino pode coincidir com números oficiais. O backup completo e a restauração ficam indisponíveis. Importações e exportações individuais de desenhos continuam possíveis. Revise qualquer arquivo antes de levá-lo à produção.

**Impressão.** `js/training.js` acrescenta a identificação ao ZPL e confere sua presença antes do envio. A confirmação de papel real ocorre antes de reservar a numeração do envio. O treino evita aplicar os ajustes de velocidade e intensidade do perfil. A identificação de teste faz parte do arquivo gerado e pode ser removida por edição externa. `js/readiness.js` compara configurações cadastradas. O QZ Tray informa se a fila foi encontrada. A confirmação da mídia instalada e da impressão física cabe ao operador.

**Versões.** `js/versions.js` relaciona as referências ao nome do modelo. Volte ao mesmo nome para localizar uma referência antiga. Evite reutilizar nomes de desenhos excluídos. A comparação usa dados de exemplo, compara camadas pela ordem e aponta alterações de estilo. Reordenar um conjunto pode afetar várias linhas. Guardar versões usa espaço do navegador, em especial com imagens. Varie os nomes das revisões e evite incluir dados pessoais.

O formato 2 do backup completo passa a incluir `versions`. A 4.7 aceita o formato 2 da 4.6 sem essa seção e mantém o suporte anterior ao formato 1. A restauração reúne versões por identificador e preserva a publicação local. Use a 4.7 para recuperar versões nomeadas. Os arquivos individuais e de setor não transportam esse histórico.

**Continuidade.** O treino deve ficar fora de qualquer migração de dados oficiais. A edição local não registra autoria autenticada de compatibilização ou liberação, e o histórico de desenhos não identifica quem executou uma etapa. Para o estudo da 5.0, validar permissões por setor, troca de plantão e continuidade de uma pendência por outra pessoa autorizada. Manter a possibilidade de o mesmo profissional autorizado concluir as duas etapas.
