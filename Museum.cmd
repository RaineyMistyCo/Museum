@echo off
setlocal
pushd "%~dp0"
if not exist "windows\bin" mkdir "windows\bin"
"%SystemRoot%\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /out:"windows\bin\Museum.exe" "windows\Museum.cs"
if errorlevel 1 (
  popd
  exit /b 1
)
start "" "windows\bin\Museum.exe"
popd
