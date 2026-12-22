@echo off
rem Starts the local demo: API (3001), dashboard (5174) and Expo (8082), each in its own window.
rem Ports differ from the defaults because 3000/5173/8081 are used by another local project.
rem Supabase must already be running (Docker): cd backend ^&^& npx supabase start
rem Change LAN_IP if the laptop's Wi-Fi address changes (ipconfig) - the phone reaches the API through it.

set "LAN_IP=192.168.100.74"
set "ROOT=%~dp0"

start "Time Tracker - API :3001" cmd /k "cd /d "%ROOT%backend" && set "PORT=3001" && set "CORS_ORIGINS=http://localhost:5174,http://127.0.0.1:5174,http://localhost:8082" && set "PASSWORD_RESET_REDIRECT_URL=http://localhost:5174/reset-password" && node --env-file=.env dist/server.js"

start "Time Tracker - Dashboard :5174" cmd /k "cd /d "%ROOT%dashboard" && set "VITE_API_URL=http://localhost:3001" && node ..\node_modules\vite\bin\vite.js --port 5174 --strictPort"

start "Time Tracker - Expo :8082" cmd /k "cd /d "%ROOT%mobile" && set "EXPO_PUBLIC_API_URL=http://%LAN_IP%:3001" && set "REACT_NATIVE_PACKAGER_HOSTNAME=%LAN_IP%" && node ..\node_modules\expo\bin\cli start --port 8082"

echo Started. Dashboard: http://localhost:5174   Phone (Expo Go): exp://%LAN_IP%:8082
