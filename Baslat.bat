@echo off
chcp 65001 >nul
title Findik'in Buyuk Yolculugu
set "PY=C:\Users\okazi\AppData\Local\Programs\KiroCrew\resources\backend-dist\kirocrew-backend\python.exe"
if not exist "%PY%" set "PY=python"
cd /d "%~dp0"
rem tarayiciyi server calistiktan sonra ac
start "" cmd /c "timeout /t 2 /nobreak >nul & start "" http://localhost:8412/"
"%PY%" -m http.server 8412 --bind 127.0.0.1
