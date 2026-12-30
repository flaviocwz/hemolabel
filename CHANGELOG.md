# Histórico do HemoLabel

## 5.0 · Piloto 1

- Contas, autorizações por setor, proteção de sessão e confirmação de cada ato com senha individual.
- Serviço local com SQLite, histórico por revisão, troca de plantão, pedidos idempotentes e conferência no papel.
- Três etiquetas nativas marcadas, formulário simples para outros setores, tela escura, prévia e configuração de fila.
- Cópia verificada e restauração em diretório novo. [Roteiro do piloto](docs/PILOTO-5.0.md).

## 4.7 · Treinamento, versões e conferência de saída

- Treinamento temporário por aba com exemplo fictício, cópia opcional dos modelos e setores, séries separadas, aviso de impressão física e marca nas saídas. Cada parte de Segmento + Bolsa recebe a marca no ZPL.
- Versões nomeadas no Designer e no backup completo. Comparação com rascunho, publicação e histórico do modelo. Recuperação no editor com opção de desfazer.
- Zoom no ponto indicado pelo mouse com Ctrl e roda, atualização do desenho durante o arrasto e liberação de telas temporárias.
- Revisão de modelos por setor. Conferência de posição, tamanho, DPI, perfil e mídia, com consulta opcional da fila no QZ Tray.
- [Guia ilustrado](Guia-HemoLabel-4.7.pdf) e [roteiro de homologação](docs/HOMOLOGACAO-4.7.md).

## 4.6 · Manutenção e preparação para migração

- Painel de verificação do posto, alertas de pendências e relatório de suporte sem dados preenchidos ou nomes de cadastro.
- Conferência de backups sem gravação, comparação com os dados locais e simulação das mudanças. Formato 2 com SHA-256 e leitura de arquivos anteriores.
- Acesso ao armazenamento separado das regras, do formato dos arquivos e da interface. Recuperação antes da leitura do tema. Gravação conjunta do histórico e do desenho quando há substituição ou exclusão.
- Nova conferência de alterações antes de restaurar, inclusive em cópias automáticas e contadores. Ao limpar uma etiqueta, a quantidade inicial do setor volta imediatamente.
- [Guia ilustrado de manutenção](Guia-HemoLabel-4.6.pdf) e [documentação técnica](docs/MANUTENCAO-4.6.md).

## 4.5 · Administração de setores

- Painel de setores, modelos salvos e publicações. A antiga seção Setores passa a se chamar Formulários.
- Vários modelos por setor, abertura direta no Designer, escolha inicial, aviso, cópias, botões visíveis e identidade visual do grupo. O operador pode filtrar a galeria e cancelar a troca de modelo sem perder os dados.
- Duplicação, importação e exportação de setor. As cópias entram como rascunhos, com nomes livres e novos prefixos de numeração. O backup completo preserva a relação entre grupos e modelos.
- Validação antes de salvar, recuperação de gravações interrompidas e aviso de alterações feitas em outra aba. A edição HTML continua local. Ainda não há autenticação individual.
- [Guia ilustrado para as equipes](Guia-HemoLabel-4.5.pdf) e [roteiro de conferência](docs/VALIDACAO.md).

## 4.4 · Experiência de uso

- Menu da Administração reorganizado por tarefa, com explicação para cada seção.
- Aparência por setor, com seis cores, título, imagem local, prévia e restauração pelo backup completo. O ZPL permanece independente.
- Tutorial interativo de quatro passos, ajuda pela interrogação ou F1, tela cheia do operador e ampliação separada da prévia.
- Contagem dos campos obrigatórios ativos, indicação de pendências, foco visível, avisos persistentes de erro e suporte à preferência por movimento reduzido.
- Guia de seis páginas e testes de migração, temas, telas estreitas e uso pelo teclado. A validação com a equipe e o equipamento do setor ainda é necessária.

## 4.3 · Perfis, provas e impressão em lote

- Perfis por fila e rolo, ajuste de posição, teste de calibração, velocidade e intensidade opcionais. A impressão individual continua disponível sem perfil.
- Provas marcadas em PDF ou PNG, miniaturas e visualização na orientação de saída.
- Leitura local de CSV e XLSX, planilha modelo, vínculos memorizados por cabeçalho e validação de todas as linhas.
- Grupos de 1 a 5 registros por envio, aviso de fila via QZ Tray, reserva da série e conferência das vias. Retomada pelo mesmo arquivo, bloqueio de plano divergente e repetição explícita das vias faltantes.
- Backup completo com perfis e vínculos. Guia de oito páginas e testes de recuperação com dados fictícios.

## 4.2 · Entrega conjunta do Designer 4.1 e dos formulários 4.2

- Agrupamento, escala proporcional, menu de contexto, guias arrastáveis, margens, formatos comerciais, tabelas, nove símbolos adicionais e estilos de texto.
- Leitura local de um subconjunto de ZPL com prévia antes de criar um rascunho. Arquivos com comandos incompatíveis são recusados.
- Condições de visibilidade, preenchimento e destaque, máscaras, cálculos, datas, horários, validade em dias, concatenação, cópia de listas e séries locais.
- O backup completo inclui os contadores. A restauração conserva o maior número reservado de cada série. Os desenhos importados continuam como rascunhos.
- Formato de modelo 5 para os recursos novos. Leitura dos modelos anteriores preservada. Guia ilustrado com nove páginas, exemplo interativo e duas suítes adicionais.

## 4.0 · Estabilidade, acesso e recuperação

- O Designer cria uma cópia local após uma pausa na edição. Ao reabrir, o administrador recupera o desenho como um novo rascunho.
- A galeria guarda as últimas 15 substituições e exclusões no conjunto dos modelos. Favoritos e categorias podem mudar sem gastar entradas do histórico.
- A Administração exporta um único arquivo e aceita os arquivos separados da 3.9. A tela de conferência mostra o efeito da importação. Uma operação interrompida registra os dados anteriores para recuperação ao iniciar.
- A aba Acesso oferece senha opcional e modo simplificado. A senha e o preenchimento do operador ficam fora da cópia.
- A aba Impressora verifica a conexão e o nome da fila sem enviar uma etiqueta. O envio direto verifica se houve troca de fila durante a conexão.
- O cadastro de responsáveis verifica os dados existentes antes de gravar. A galeria mantém a versão publicada independente dos rascunhos.
- Novo guia ilustrado de cinco páginas e testes de recuperação, falta de espaço e migração.

## Versões anteriores

| Versão | Principais mudanças |
| --- | --- |
| 3.9 | Posição de impressão salva separadamente do desenho, com quatro orientações |
| 3.8 | Abas, campos e padrões por setor |
| 3.7 | Atalhos do teclado e edição de objetos |
| 3.6 | Réguas, guias, seleção múltipla, alinhamento e distribuição |
| 3.5 | Galeria com favoritos, categorias e cópia de vários modelos |
| 3.4 | Códigos de barras, QR Code, Data Matrix e imagens |
| 3.1 | Designer visual, rascunhos e publicação local |
| 2.x | Configurações do formulário, prévia, impressora padrão e modo escuro |

Para trocar de versão, siga o [guia de migração](docs/VALIDACAO.md). Os modelos importados exigem revisão e publicação no destino.
