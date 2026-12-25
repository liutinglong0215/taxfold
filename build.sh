#!/usr/bin/env bash
# Taxfold 一键打包（macOS 或 Linux）。在项目根目录运行：bash build.sh
# 需要 Python 3.11+ 和 Node.js 18+。在 macOS 上缺少时会通过 Homebrew 自动安装
# （没有 Homebrew 时会先安装 Homebrew，这一步需要输入开机密码）。
set -euo pipefail
cd "$(dirname "$0")"

# 国内镜像，避免下载超时；已经设置过的话沿用原来的值
export ELECTRON_MIRROR="${ELECTRON_MIRROR:-https://npmmirror.com/mirrors/electron/}"
export ELECTRON_BUILDER_BINARIES_MIRROR="${ELECTRON_BUILDER_BINARIES_MIRROR:-https://npmmirror.com/mirrors/electron-builder-binaries/}"
export PIP_INDEX_URL="${PIP_INDEX_URL:-https://pypi.tuna.tsinghua.edu.cn/simple}"
export HOMEBREW_API_DOMAIN="${HOMEBREW_API_DOMAIN:-https://mirrors.ustc.edu.cn/homebrew-bottles/api}"
export HOMEBREW_BOTTLE_DOMAIN="${HOMEBREW_BOTTLE_DOMAIN:-https://mirrors.ustc.edu.cn/homebrew-bottles}"
export HOMEBREW_BREW_GIT_REMOTE="${HOMEBREW_BREW_GIT_REMOTE:-https://mirrors.ustc.edu.cn/brew.git}"

echo
echo "===== Taxfold 一键打包 ====="
echo

PYTHON=""
NEED_PYTHON=1
NEED_NODE=1

python_ok() {
  "$1" -c 'import sys; sys.exit(0 if sys.version_info >= (3, 11) else 1)' 2>/dev/null
}

node_ok() {
  command -v node >/dev/null 2>&1 \
    && [ "$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)" -ge 18 ]
}

find_python() {
  local candidate
  for candidate in python3 python3.13 python3.12 python3.11; do
    if command -v "$candidate" >/dev/null 2>&1 && python_ok "$candidate"; then
      PYTHON="$candidate"
      return 0
    fi
  done
  return 1
}

# 把 Homebrew 加到当前终端的 PATH 里，刚装完或没有配置过终端时需要
load_brew() {
  local dir
  for dir in /opt/homebrew /usr/local/Homebrew /home/linuxbrew/.linuxbrew; do
    if [ -x "$dir/bin/brew" ]; then
      eval "$("$dir/bin/brew" shellenv)"
      return 0
    fi
  done
  return 1
}

install_missing_tools() {
  if [ "$(uname)" != "Darwin" ] && ! command -v brew >/dev/null 2>&1 && ! load_brew; then
    echo "[错误] 缺少 Python 3.11 或 Node.js 18。Linux 上请先安装后再运行，例如："
    echo "       sudo apt install python3 python3-venv nodejs npm"
    exit 1
  fi
  if ! command -v brew >/dev/null 2>&1 && ! load_brew; then
    echo "      没有找到 Homebrew，正在安装（需要输入开机密码）..."
    if ! /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"; then
      echo "[失败] Homebrew 没有安装成功。请检查网络后重试，或者按 https://brew.sh 的说明手动安装。"
      exit 1
    fi
  fi
  load_brew
  echo "      正在通过 Homebrew 安装缺少的环境，请耐心等待..."
  if [ "$NEED_PYTHON" = "1" ] && [ "$NEED_NODE" = "1" ]; then
    brew install python node
  elif [ "$NEED_PYTHON" = "1" ]; then
    brew install python
  else
    brew install node
  fi
}

echo "[1/5] 检查运行环境"
if find_python; then NEED_PYTHON=0; fi
if node_ok; then NEED_NODE=0; fi

if [ "$NEED_PYTHON" = "1" ] || [ "$NEED_NODE" = "1" ]; then
  install_missing_tools
  find_python || { echo "[错误] 没有找到可用的 Python 3.11 或更高版本。"; exit 1; }
  node_ok || { echo "[错误] 没有找到可用的 Node.js 18 或更高版本。"; exit 1; }
fi
echo "      Python $($PYTHON --version 2>&1 | awk '{print $2}')、Node.js $(node --version) 已安装"

echo "[2/5] 准备后端运行环境"
if [ -d apps/api ]; then
  if [ ! -x apps/api/.venv/bin/python ]; then
    echo "      首次运行，正在创建 Python 虚拟环境..."
    "$PYTHON" -m venv apps/api/.venv
    apps/api/.venv/bin/python -m pip install -r apps/api/requirements.txt
  fi
  echo "      后端环境已就绪"
else
  # 后端源码不公开，使用已有的编译产物
  echo "      未找到后端源码，使用 apps/desktop/backend-dist 中已有的后端程序"
fi

echo "[3/5] 安装前端依赖"
(cd apps/web && npm install --no-audit --no-fund)

echo "[4/5] 安装打包工具"
(cd apps/desktop && npm install --no-audit --no-fund)

echo "[5/5] 打包后端、前端并生成安装包，请耐心等待..."
(cd apps/desktop && npm run dist)

echo
echo "===== 打包完成 ====="
echo
echo "安装包位置: $(pwd)/apps/desktop/release/"
ls apps/desktop/release | grep -E '\.(dmg|zip|AppImage|deb)$' || true
echo
