"""Uso: python tools/package-pilot.py node-v24.24.0-win-x64.zip CAMINHO-DO-PACOTE.zip"""
import hashlib
import sys
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
runtime, destination = map(Path, sys.argv[1:])
version = "node-v24.24.0-win-x64"
# https://nodejs.org/dist/v24.24.0/SHASUMS256.txt
if hashlib.sha256(runtime.read_bytes()).hexdigest() != "97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc":
    raise ValueError("O ZIP do Node.js difere do pacote oficial esperado")
prefix = "HemoLabel-5.0-Piloto/"
public = [
    "LEIA-ME-5.0.txt", "INICIAR_HEMOLABEL_5.bat", "Guia-HemoLabel-5.0.pdf",
    "docs/PILOTO-5.0.md", "assets/hemolabel.svg", "assets/hemolabel-escuro.svg",
    "js/preview.js", "js/backup-format.js", "js/qz-tray.js", "js/LICENCA-QZ.txt",
    "posto/accounts.js", "posto/database.js", "posto/forms.js", "posto/labels.js",
    "posto/schema.sql", "posto/server.js", "posto/workflow.js", "posto/web/index.html",
    "posto/web/management.js", "posto/web/app.js", "posto/web/tickets.js", "posto/web/ui.css",
]
with ZipFile(runtime) as source, ZipFile(destination, "w", ZIP_DEFLATED, compresslevel=7) as archive:
    for item in public:
        archive.write(root/item, prefix+item)
    for item in ["node.exe", "LICENSE"]:
        archive.writestr(prefix+"posto/runtime/"+item,source.read(version+"/"+item))
with ZipFile(destination) as archive:
    if archive.testzip() is not None:
        raise ValueError("Erro de compactação")
    print(len(archive.namelist()), "arquivos conferidos")
print(hashlib.sha256(destination.read_bytes()).hexdigest(), destination.name)
