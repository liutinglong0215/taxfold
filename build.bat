@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
set "ROOT=%cd%"

rem 国内镜像，避免从 GitHub、PyPI 下载超时
set "ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/"
set "ELECTRON_BUILDER_BINARIES_MIRROR=https://npmmirror.com/mirrors/electron-builder-binaries/"
if not defined PIP_INDEX_URL set "PIP_INDEX_URL=https://pypi.tuna.tsinghua.edu.cn/simple"

echo.
echo ===== Taxfold 一键打包 =====
echo.

echo [1/5] 检查运行环境
where node >nul 2>nul
if errorlevel 1 goto :no_node
rem 后端源码不公开时不需要 Python
if exist "%ROOT%\apps\api" (
    where python >nul 2>nul
    if errorlevel 1 goto :no_python
)
echo       Node.js 已安装

echo [2/5] 准备后端运行环境
if not exist "%ROOT%\apps\api" (
    echo       未找到后端源码，使用 apps\desktop\backend-dist 里已有的后端程序
    goto :step3
)
if not exist "%ROOT%\apps\api\.venv\Scripts\python.exe" (
    echo       首次运行，正在创建 Python 虚拟环境...
    pushd "%ROOT%\apps\api"
    python -m venv .venv
    if errorlevel 1 (popd & goto :fail)
    ".venv\Scripts\python.exe" -m pip install -r requirements.txt
    if errorlevel 1 (popd & goto :fail)
    popd
)
echo       后端环境已就绪

:step3
echo [3/5] 安装前端依赖
pushd "%ROOT%\apps\web"
call npm install --no-audit --no-fund
if errorlevel 1 (popd & goto :fail)
popd

echo [4/5] 安装打包工具
pushd "%ROOT%\apps\desktop"
call npm install --no-audit --no-fund
if errorlevel 1 (popd & goto :fail)

echo [5/5] 打包后端、前端并生成安装包，请耐心等待...
call npm run dist
if errorlevel 1 (popd & goto :fail)
popd

echo.
echo ===== 打包完成 =====
echo.
echo 安装包位置: %ROOT%\apps\desktop\release\
dir /b "%ROOT%\apps\desktop\release\*.exe"
echo.
pause
exit /b 0

:no_node
echo [错误] 没有找到 Node.js，请先安装 Node.js 18 或更高版本。
goto :fail
:no_python
echo [错误] 没有找到 Python，请先安装 Python 3.11 或更高版本，并勾选 Add to PATH。
goto :fail

:fail
echo.
echo [失败] 打包没有完成，请查看上面的错误信息。
pause
exit /b 1
