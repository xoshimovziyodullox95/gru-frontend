@echo off
rem ZUMO Biznes — local sinov: API (5055) va ilova (5180)
start "ZUMO Biznes API" cmd /k "cd /d %~dp0..\midnight-premium-backend && (if not exist node_modules\mongodb-memory-server npm i --no-save mongodb-memory-server@10) && node biz\devServer.js"
timeout /t 8 >nul
start "ZUMO Biznes App" cmd /k "cd /d %~dp0 && npx vite --port 5180"
timeout /t 6 >nul
start http://localhost:5180/biznes/
