@echo off
cd /d "%~dp0"
set "ARVORE_COMMERCE_MODE=preview"
echo Iniciando Arvore dos Sonhos...
echo Quando aparecer Ready, abra http://127.0.0.1:3013
echo Mantenha esta janela aberta enquanto usa a loja.
node node_modules/next/dist/bin/next dev --hostname 127.0.0.1 --port 3013
pause
