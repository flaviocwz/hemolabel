# Revisão técnica da versão 4.0

A revisão cobriu os fluxos locais do formulário, Designer, galeria, publicação, importação e impressão. O objetivo foi preservar os geradores de ZPL e reduzir o risco de perda durante a edição e a troca de computador. O HemoLabel permanece uma aplicação HTML com JavaScript local e sem banco de dados.

## O que mudou

| Situação examinada | Tratamento na versão 4.0 |
| --- | --- |
| Fechar o navegador com um modelo alterado | O Designer agenda a cópia 550 ms após a última alteração estável. Tenta gravar também quando a aba perde visibilidade e ao sair. Evita gravar a cada movimento do ponteiro. |
| Duas edições simultâneas | Cada sessão do Designer tem uma chave para a cópia. A gravação de um modelo confere se o conteúdo lido ainda é o atual. |
| Substituir ou excluir | Preserva o desenho anterior antes da alteração. Guarda até 15 entradas para a galeria inteira. Recuperar sempre cria uma cópia com nome livre. |
| Migração em partes | O sistema verifica o conjunto antes da gravação. A conferência detecta mudanças locais entre a leitura e a confirmação. |
| Erro durante a restauração | Registra os valores anteriores das chaves alteradas. Em caso de falha tenta desfazer as escritas. Se o registro permanecer, repete a recuperação na próxima abertura antes de ler os padrões. |
| Troca de fila enquanto o QZ Tray conecta | Confere a fila escolhida antes da confirmação. O diagnóstico consulta a conexão e o nome da fila sem enviar ZPL. |
| Cadastro local de nomes inválido | Uma gravação posterior verifica a estrutura antes de substituir o cadastro. |
| Acesso por atalhos da interface | Administração, os dois atalhos de impressora e o cadastro de responsáveis usam a mesma verificação de senha opcional. |

## Dados e limites

- **Designer**. A cópia contém o documento, incluindo imagens, textos e valores iniciais. Não inclui a seleção, ações de desfazer, arraste em curso ou formulários auxiliares ainda sem confirmação. Salvar na galeria ou confirmar o descarte limpa a cópia daquela edição. O aviso de falha exige salvar ou exportar antes de fechar.
- **Backup**. O JSON inclui preferências, padrão de fila, tema, modo, responsáveis, modelos com categorias e favoritos, publicações, histórico e edições interrompidas. O importador aceita até 100 arquivos e 20 MB por operação. A cota real do navegador pode ser menor. A importação combina as 15 versões históricas mais recentes. As edições interrompidas ficam separadas. A publicação no destino exige revisão.
- **Privacidade**. A cópia de segurança fica sem criptografia. Use armazenamento autorizado e evite informações pessoais em textos fixos, imagens e padrões. A exportação e a cópia automática não leem o preenchimento do operador. O registro individual de Arquivos usa a proteção e a senha próprias já existentes. O ZPL gerado pode conter dados pessoais.
- **Senha local**. A Administração usa Web Crypto, PBKDF2 com SHA-256, 600 mil iterações e sal aleatório de 16 bytes. O verificador fica no perfil, fora da exportação. A senha reduz mudanças acidentais pela interface. Quem controla o PC, os arquivos ou o armazenamento do navegador pode alterar a instalação. Restrinja o acesso ao Windows e feche a Administração ao terminar. Não há autenticação central, trilha de autoria ou recuperação por e-mail.
- **Persistência**. O armazenamento do navegador depende de política, perfil e origem. O comportamento de arquivos locais pode mudar com o navegador e o caminho. Feche outras janelas ao migrar. A recuperação depende de espaço para o registro temporário. Queda de energia antes da gravação em disco, modo privado, limpeza de dados ou falha do computador podem causar perda. Guarde uma cópia externa.
- **Impressão**. Detectar o QZ Tray e a fila não comprova o estado do rolo, a resolução física, a leitura ou o corte. Os modelos livres exigem validação própria. Nenhum alerta clínico adicional é inferido de novos campos.

## Verificações

Testes automatizados com Chromium, dados fictícios e filas simuladas. Veja [como reproduzir as suítes](../tests/README.md).

| Verificação | Resultado |
| --- | --- |
| Três modelos originais em 24 combinações contra a base fornecida | ZPL idêntico nas 24 comparações |
| Cinco exemplos do Designer em 203 e 300 DPI, teste e produção, contra a 3.9 | ZPL idêntico nas 20 comparações |
| Orientação, reconstrução da imagem e leitura de códigos | Quatro posições verificadas nas duas resoluções |
| Recuperação, migração, falha simulada de escrita, senha e mudança de acesso em outra aba | Fluxos exercitados em ambiente isolado |
| Teclado, seleção, galeria, setores e publicação | Suítes concluídas sem erros |

A comparação histórica adicional foi executada com as versões anteriores disponíveis durante a revisão. Os testes no repositório cobrem as funções da versão atual. O navegador gerenciado do teste bloqueou a navegação direta por `file://`. A execução em Windows pelo inicializador, o desligamento físico e a impressão em equipamento real ficam para o [roteiro local de validação](VALIDACAO.md).
