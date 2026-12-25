@echo off
setlocal
cd /d "%~dp0" || exit /b 1
python -X utf8 studio.py %*
exit /b %errorlevel%
