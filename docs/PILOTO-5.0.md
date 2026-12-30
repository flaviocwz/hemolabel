# HemoLabel 5.0 · Roteiro do piloto

**Uso exclusivamente com dados fictícios, em um PC de teste.** A 4.7 continua separada. Os arquivos de trabalho do piloto, as etiquetas e a fila de impressão exigem proteção local. O [guia da equipe](../Guia-HemoLabel-5.0.pdf) traz as telas.

## Instalação e operação

Use o ZIP para Windows x64. Extraia a pasta inteira em disco local e execute `INICIAR_HEMOLABEL_5.bat`. O pacote inclui o executável e a licença do Node.js 24.24.0. A aplicação usa módulos nativos, sem instalação de pacotes ou servidor de rede. Use um navegador atual no Windows 10 ou 11. A impressora precisa do QZ Tray, de fila ZPL e do rolo adequados.

O serviço escuta apenas em `127.0.0.1:51747`. No primeiro uso, o inicializador abre o endereço com um código temporário após #. Trate-o como segredo até cadastrar o primeiro administrador. Se a aba fechar, use o endereço completo da janela de inicialização. Mantenha a janela aberta durante o uso. Ao final do exercício, confira os trabalhos pendentes, clique em Sair e encerre a janela. Se a porta já estiver ocupada, confira a instância existente.

As contas da aplicação compartilham a base do perfil do Windows que abriu o serviço. Trocar o perfil do Windows pode criar outro posto. Evite pastas de rede, de sincronização ou temporárias. Não compartilhe essa porta. A instalação atual atende a um único posto.

## Perfis e responsabilidades

- Uma conta com administração pode criar setores e contas, definir filas, redefinir senhas provisórias, desativar acessos, verificar eventos administrativos e gerar cópias. Ela não pode editar as próprias permissões. Mantenha um segundo administrador identificado para contingência. O piloto não possui senha de emergência.
- Cada permissão de setor permite consultar fichas daquele setor. Registrar permite confirmar os próprios dados ou criar uma revisão com motivo. Liberar permite confirmar a segunda etapa. Imprimir e Reimprimir autorizam o pedido correspondente e a conferência física. Cancelar encerra a ficha com motivo. Auditar abre o histórico do setor. A administração não recebe essas funções por padrão.
- As contas têm login e nome únicos e estáveis. Inclua uma matrícula em caso de homônimo. Troca obrigatória da senha provisória e bloqueio de um minuto após cinco falhas por conta no processo. O serviço utiliza Argon2id com salt individual, 19 MiB, duas passagens e paralelismo 1. Senhas de 12 a 128 caracteres. Sessões em memória expiram em cinco minutos de inatividade. Encerrar a sessão elimina a ficha da tela. Alterar o acesso invalida sessões afetadas.
- Uma conta identifica quem confirmou dentro do piloto. O banco local não prova quem esteve ao teclado. Não compartilhe senhas. Redefinições administrativas, acesso ao perfil do Windows, relógio do PC, dispositivos e filas precisam de controles independentes antes de qualquer implantação.

## Fichas e saída

O serviço valida as permissões, os campos e o estado de cada pedido. O nome é obtido da conta. Na agência transfusional, as duas etapas são obrigatórias, e a mesma pessoa pode receber ambas as permissões. A referência de exercício é única por setor e permanece fixa. Uma correção cria nova revisão e registra como autor quem confirma a correção. A liberação anterior continua apenas no histórico. Para uma referência errada, siga o procedimento de cancelamento. Recolha e concilie vias antigas antes de substituir fichas.

Os modelos Padrão e Moderno usam a base de 102 × 85 mm a 203 ou 300 DPI. Segmento + Bolsa mantém o desenho girado da 4.7 a 203 DPI e recebe duas marcas. A prévia usa o interpretador da 4.7. A marca do piloto pode cobrir parte dos dados. A saída oficial deve ser revisada em processo próprio. O sistema não avalia resultados clínicos nem autoriza intervenções.

O serviço gera o ZPL marcado a partir da revisão confirmada e grava um pedido numerado com evento em uma transação antes do envio. Um pedido repetido com a mesma chave não recebe novo ZPL de impressão. Uma ficha só pode ter um pedido em aberto. A resposta do QZ indica encaminhamento. Confira materialmente a saída e registre de zero até a quantidade solicitada. Justifique diferenças. Um pedido adicional para a mesma revisão exige Reimprimir e motivo, inclusive após contagem zero. A prévia também contém ZPL marcado. O serviço não controla envios feitos por outros programas. A TI deve controlar a fila e o acesso à impressora.

## Limites da migração

Administração → Aproveitar setor da 4.7 confere o formato e a soma do backup completo no navegador. Para um setor selecionado sugere nome, fila e até cinco campos do primeiro rascunho correspondente. Listas viram texto livre. Confira os tipos, rótulos, número de etapas e permissões. O modelo genérico tem de um a cinco campos e um ou dois atos. O esquema fica fixo após a criação. O piloto não transfere dados históricos, assinaturas, usuários, desenhos, regras, contadores, séries ou fórmulas. O Designer, as planilhas e os lotes da 4.7 ficam fora do caminho de emissão autenticado. Não use o fluxo antigo para contornar pendências.

## Banco e cópias

O diretório padrão é `%LOCALAPPDATA%\HemoLabel\Piloto-5`. O banco é `posto.sqlite` com chaves estrangeiras, diário WAL e sincronização FULL. Não copie o arquivo ativo isoladamente. Preserve a pasta inteira se houver falha. O primeiro início de cada dia com contas existentes gera uma cópia em `copias`. Para fazer outra imediatamente, use Administração → Criar cópia verificada. O programa cria o retrato com VACUUM INTO e verifica integridade, vínculos, versão e presença de administrador ativo. A aplicação não remove cópias antigas.

Essas cópias ficam no mesmo disco e não são criptografadas pelo aplicativo. Guarde outra cópia em um local separado, protegido e autorizado. Restrinja permissões, aplique proteção de disco e defina prazo de guarda e descarte com a instituição. Os eventos locais não são uma trilha externa inviolável. Quem controla o PC pode modificar os arquivos.

### Restauração de teste pela TI

Feche o piloto após conferir a fila. Em outro ambiente isolado, use uma cópia conhecida da própria instalação. No Prompt de Comando, dentro da pasta extraída, adapte os dois caminhos abaixo. O segundo deve apontar para uma pasta que ainda não existe.

```bat
posto\runtime\node.exe posto\server.js --restore "D:\Copia\manual-exemplo.sqlite" "C:\Teste\HemoLabelRecuperado"
posto\runtime\node.exe posto\server.js --data "C:\Teste\HemoLabelRecuperado"
```

O comando recusa substituir uma pasta existente. Confira as contas e permissões, o último número de pedido, as revisões e os trabalhos pendentes. Sessões abertas não são restauradas. Uma cópia antiga pode reativar acessos antigos. Revalide-os antes de retomar. A abertura com --data vale para aquela execução. Não altere o atalho de rotina nem substitua a base sem conciliação supervisionada.

## Conferência antes de avançar

- [ ] Reproduzir troca de plantão e acúmulo de funções com contas diferentes e dados fictícios. Conferir os dois nomes no papel e o terceiro responsável no histórico.
- [ ] Exercitar bloqueio por inatividade, senha provisória, desativação, permissões, revisão, cancelamento e justificativa de reimpressão.
- [ ] Usar Windows, QZ Tray, Zebra e mídia de teste. Conferir resolução, legibilidade, nomes longos, margens, corte, marcas e leitor onde houver códigos. Não liberar modelo sem revisão do responsável técnico.
- [ ] Interromper o posto antes e depois de enviar um pedido de teste. Conciliar papel e fila. Testar falta de energia controlada com a TI e restaurar em ambiente separado.
- [ ] Definir registro oficial, requisitos legais, privacidade, retenção, autenticação institucional, conta de serviço, contingência e auditoria independente. Documentar a decisão da gerência e do responsável técnico.

## Desenvolvimento

Use Node.js 24.24 x64 ou compatível com node:sqlite e crypto.argon2Sync. Para testar o código-fonte, execute `node posto/server.js --data PASTA_LOCAL_DE_TESTE`. Os arquivos HTML da raiz pertencem à versão 4.7. O servidor serve apenas uma lista explícita de recursos do piloto. `node tests/pilot-service.js` usa bases temporárias. `python tests/pilot.py` requer Playwright e Chromium. O QZ é simulado. O empacotador em `tools/package-pilot.py` recebe o ZIP oficial do Node.js para Windows x64 e o destino.
