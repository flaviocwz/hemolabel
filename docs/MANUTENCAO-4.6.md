# Manutenção e migração na edição HTML 4.6

[Guia ilustrado](../Guia-HemoLabel-4.6.pdf) · [Roteiro para o piloto](VALIDACAO.md)

## Separação dos módulos

| Arquivo | Responsabilidade |
| --- | --- |
| `js/storage.js` | Centraliza as chaves, leituras e gravações de localStorage. Confere a escrita, calcula o espaço estimado e recupera o diário antes de carregar o tema. |
| `js/workspace.js` | Mantém o histórico, as cópias de edição, o acesso local e a persistência dos setores. |
| `js/backup-format.js` | Lê e grava o documento de intercâmbio. Distingue os formatos 1 e 2. Confere a integridade do formato 2. |
| `js/transfer.js` | Monta um plano de alterações, valida cada seção e aplica o plano apenas após a confirmação de restauração. Usa as regras de importação da galeria, dos setores e das séries. |
| `js/maintenance.js` | Apresenta o diagnóstico, a comparação do conteúdo, a simulação e o relatório em texto. |

O armazenamento permanece no perfil local do navegador. O caminho do HTML, o perfil e as políticas do navegador podem afetar a disponibilidade dos dados. A edição 4.6 não requer servidor ou SQLite. Uma futura troca do armazenamento precisa definir as transações no destino e adaptar os chamadores síncronos. Nenhum dado é enviado para banco remoto nesta versão.

## O arquivo de troca

O JSON completo tem `format` igual a `HemoLabel-workspace`. Em arquivos gerados na 4.6, `version` é 2, `release` é a versão do programa e `exportedAt` é a data em UTC. As seções incluem preferências, cadastro de responsáveis, setores, identidades, perfis de impressão, ligações de colunas, contadores, rascunhos, publicações, histórico, edições interrompidas, tema e modo de uso. O limite é 20 MB por operação de leitura. A importação pela tela Backup também aceita até 100 arquivos individuais compatíveis por vez.

O objeto `integrity` contém o algoritmo SHA-256 e o resultado em hexadecimal. O navegador usa Web Crypto sobre o conteúdo em UTF-8, sem o próprio objeto de integridade. A serialização ordena as chaves por ordem de código UTF-16, usa a representação JSON do JavaScript para valores simples e preserva a ordem dos vetores. A comparação com o posto considera apenas as seções de dados, ignorando a data e a soma. A verificação detecta corrupção acidental. Não é assinatura digital, controle de origem ou criptografia. Arquivos de formato 1 passam pelas validações estruturais existentes, com aviso sobre a ausência da soma. Versões desconhecidas são recusadas.

O backup exclui a senha administrativa, o preenchimento da etiqueta, a cópia protegida desse preenchimento, a planilha de entrada e o progresso do lote. Mesmo assim pode conter informações pessoais nos campos de cadastro, imagens, textos e padrões. O relatório TXT é gerado separadamente com data, contagens, estimativa de espaço e mensagens fixas. A estimativa conta dois bytes por unidade UTF-16 das chaves e valores conhecidos. A cota real depende do navegador.

## Conferir e restaurar

A conferência não grava dados. Ela usa o mesmo cálculo de mudanças da restauração. Exibe o que aconteceria neste perfil, sem prometer que o navegador terá espaço para a gravação. Se o perfil local estiver ilegível, repita a conferência num perfil de teste preservando o original.

Na restauração, as versões importadas entram como rascunhos. Publicações locais são mantidas. Caso haja conflito de nomes na galeria, o destino é calculado pela rotina de restauração. Os vínculos e a escolha inicial acompanham esse mapeamento quando disponível. Setores de mesmo nome ou identificador são mantidos. Perfis importados exigem nova aprovação. Os contadores preservam o maior valor reservado por série. Interrompa a emissão na origem e confira a última etiqueta física antes de usar o novo posto.

A confirmação compara o estado atual com o revisado. O lote local impede a restauração. Cópias automáticas alteradas depois da revisão invalidam o plano. Quando disponível, a restauração usa a mesma trava do navegador usada pela numeração. Feche as outras abas antes de migrar. O mecanismo não coordena navegadores, perfis ou computadores diferentes.

## Falha de gravação e retorno

O diário guarda os valores anteriores de uma lista restrita de chaves antes de uma gravação conjunta. Um erro dispara a reversão. Se a aba fechar no meio da operação, o próximo carregamento tenta concluir a reversão. A proteção cobre operações agrupadas, como a troca de um desenho com inclusão no histórico. O diário ocupa espaço temporário. Dados ainda em digitação ou que não chegaram ao disco podem se perder. Uma cópia externa conferida continua necessária.

Para retornar à versão anterior, preserve a pasta, o perfil e o backup gerado nela. A 4.5 não lê o formato completo 2. Caso a emissão já tenha recomeçado na versão nova, confira a numeração e os registros do setor antes de qualquer retorno. Não retome uma série a partir de uma cópia desatualizada.
