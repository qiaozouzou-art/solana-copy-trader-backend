@echo off
chcp 65001 >nul
echo.
echo ========================================
echo   Solana Copy Trader - 一键部署脚本
echo ========================================
echo.

:: 检查 Git 是否安装
where git >nul 2>nul
if %errorlevel% neq 0 (
    echo [错误] Git 未安装！
    echo 请访问 https://git-scm.com/download/win 下载安装
    echo 安装完成后，重新运行此脚本
    pause
    exit /b 1
)

echo [1/6] Git 已安装 ✓
echo.

:: 配置 Git 用户信息
set /p USERNAME="请输入你的 GitHub 用户名: "
set /p EMAIL="请输入你的邮箱: "

git config --global user.name "%USERNAME%"
git config --global user.email "%EMAIL%"

echo.
echo [2/6] Git 用户信息已配置 ✓
echo.

:: 初始化 Git
if not exist ".git" (
    git init
    echo [3/6] Git 仓库已初始化 ✓
) else (
    echo [3/6] Git 仓库已存在 ✓
)
echo.

:: 添加所有文件
git add -A
echo [4/6] 文件已添加 ✓
echo.

:: 提交代码
git commit -m "Initial commit: Solana Copy Trader Backend"
echo [5/6] 代码已提交 ✓
echo.

:: 设置远程仓库
echo 请确保你已在 GitHub 创建了仓库: %USERNAME%/solana-copy-trader-backend
echo.
set /p CONFIRM="仓库已创建? (y/n): "
if /i "%CONFIRM%" neq "y" (
    echo 请先在 GitHub 创建仓库后再运行此脚本
    pause
    exit /b 1
)

git remote remove origin 2>nul
git remote add origin https://github.com/%USERNAME%/solana-copy-trader-backend.git
git branch -M main

echo.
echo [6/6] 正在推送到 GitHub...
echo.
echo 当提示输入密码时，请输入你的 Personal Access Token（不是 GitHub 密码）
echo.

git push -u origin main

if %errorlevel% equ 0 (
    echo.
    echo ========================================
    echo   推送成功！
    echo ========================================
    echo.
    echo 下一步：
    echo 1. 访问 https://railway.app
    echo 2. 点击 "New Project"
    echo 3. 选择 "Deploy from GitHub repo"
    echo 4. 选择 solana-copy-trader-backend 仓库
    echo 5. 添加环境变量（参考 .env.production 文件）
    echo.
) else (
    echo.
    echo [错误] 推送失败，请检查：
    echo 1. GitHub 仓库是否已创建
    echo 2. Personal Access Token 是否正确
    echo 3. Token 是否有 repo 权限
    echo.
)

pause
