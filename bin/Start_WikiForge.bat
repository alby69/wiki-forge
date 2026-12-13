@echo off
cd /d "%~dp0.."
title Wiki-Forge Launcher
set "UI_PORT=%WIKIFORGE_UI_PORT%"
if not defined UI_PORT set "UI_PORT=5173"
echo [1/3] Verifica di Docker in corso...
docker info >nul 2>&1
if errorlevel 1 (
    echo.
    echo [ERRORE] Docker non e installato o non e in esecuzione.
    echo Per favore, installa Docker Desktop da: https://www.docker.com/products/docker-desktop
    echo Dopo l'installazione, avvialo e fai di nuovo doppio click su questo file.
    echo.
    pause
    exit /b 1
)
echo [2/3] Download e build delle immagini (se necessario)...
docker compose build --pull
if errorlevel 1 (
    echo.
    echo [ERRORE] Build delle immagini fallito. Controlla l'output di Docker.
    pause
    exit /b 1
)
echo [3/3] Avvio di Wiki-Forge in background...
docker compose up -d
if errorlevel 1 (
    echo.
    echo [ERRORE] Avvio di Docker Compose fallito.
    docker compose ps -a
    pause
    exit /b 1
)
set "RUNNING_FILE=%TEMP%\wikiforge-running.txt"
set "ATTEMPTS=31"
:check_services
set "MISSING_SERVICE="
set "HAS_API="
set "HAS_UI="
set "HAS_KG_API="
set "HAS_WORKER="
set "HAS_MCP_SERVER="
docker compose ps --status=running --services > "%RUNNING_FILE%"
for /f "usebackq delims=" %%S in ("%RUNNING_FILE%") do (
    if "%%S"=="api" set "HAS_API=1"
    if "%%S"=="ui" set "HAS_UI=1"
    if "%%S"=="kg-api" set "HAS_KG_API=1"
    if "%%S"=="worker" set "HAS_WORKER=1"
    if "%%S"=="mcp-server" set "HAS_MCP_SERVER=1"
)
if not defined HAS_API set "MISSING_SERVICE=api"
if not defined HAS_UI set "MISSING_SERVICE=ui"
if not defined HAS_KG_API set "MISSING_SERVICE=kg-api"
if not defined HAS_WORKER set "MISSING_SERVICE=worker"
if not defined HAS_MCP_SERVER set "MISSING_SERVICE=mcp-server"
if not defined MISSING_SERVICE goto services_ready
set /a ATTEMPTS-=1
if %ATTEMPTS% LEQ 0 goto startup_failed
timeout /t 2 /nobreak >nul
goto check_services
:startup_failed
echo.
echo [ERRORE] Servizio '%MISSING_SERVICE%' non in esecuzione dopo 60 secondi.
docker compose logs --tail=40 %MISSING_SERVICE%
docker compose ps -a
del "%RUNNING_FILE%" >nul 2>&1
pause
exit /b 1
:services_ready
del "%RUNNING_FILE%" >nul 2>&1
echo.
echo Avvio del browser in corso...
start "" "http://localhost:%UI_PORT%"
echo.
echo Fatto! Wiki-Forge e ora in esecuzione.
echo Puoi chiudere questa finestra. L'app continuera a girare in background.
echo Per fermarla, usa il file "bin\Stop_WikiForge.bat".
timeout /t 5 >nul
