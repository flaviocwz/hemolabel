# Conferência do HemoLabel

Para o piloto da 5.0, execute `node tests/pilot-service.js` e `python tests/pilot.py`. Os testes usam diretórios temporários. O segundo simula a impressão no Chromium. O restante deste arquivo refere-se à versão 4.7.

Execute a partir da raiz do código-fonte, com Python 3, Chromium disponível como `chromium` no PATH e os pacotes Playwright, Pillow, zxing-cpp, openpyxl e PyMuPDF. Cada teste inicia um servidor restrito a 127.0.0.1 em uma porta temporária e um perfil isolado. Os exemplos usam dados fictícios. Os comandos de impressão usam uma simulação.

```sh
python -m pip install playwright pillow zxing-cpp openpyxl pymupdf
python tests/designer.py
python tests/publication.py
python tests/gallery.py
python tests/layout.py
python tests/shortcuts.py
python tests/sectors.py
python tests/orientation.py
python tests/workspace.py
python tests/advanced.py
python tests/rules.py
python tests/batch.py
python tests/experience.py
python tests/units.py
python tests/maintenance.py
python tests/consolidation.py
```

| Arquivo | O que verifica |
| --- | --- |
| designer.py | Edição, importação, saída e interação |
| publication.py | Separação da versão publicada e códigos em ZPL |
| gallery.py | Exemplos, favoritos, filtros e restauração |
| layout.py | Réguas, guias, alinhamento e distribuição |
| shortcuts.py | Atalhos, foco e camadas bloqueadas |
| sectors.py | Formulários, abas, campos, padrões e publicação por setor |
| orientation.py | Rotação, dimensões, pixels, leitura dos códigos e fila simulada |
| workspace.py | Cópia automática, recuperação, senha, modo simplificado, troca de aba, diagnóstico, migração, falha de escrita e limite de histórico |
| advanced.py | Grupos, tabelas, edição proporcional, margens, guias, ZPL filtrado e formato 5 nas quatro posições |
| rules.py | Regras, máscaras, cálculos, datas, impressão simulada, reimpressão, falha, concorrência e restauração de séries |
| experience.py | Tutorial e ajuda, foco, validação, tela cheia, personalização, imagem, migração e dispositivos estreitos |
| consolidation.py | Treinamento, numeração isolada, ZPL marcado, restauração de versões, giro, zoom, revisão por setor, perfil, fila simulada e tela estreita |
| maintenance.py | Conferência sem gravação, integridade, formato anterior, relatório, lote pendente, simulação, falha de escrita e retomada do diário |
| units.py | Painel, agrupamento, cópias, seletor inicial, cancelamento de troca, filtros, aparência, séries, arquivo de setor, migração completa, reversão e telas estreitas |
| batch.py | Perfis, calibração, CSV, Excel, provas, lote, concorrência, falha, retomada e backup |

Para validar o PC e a impressora, use o [roteiro do setor](../docs/VALIDACAO.md).
