const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const desktopDir = path.resolve(__dirname, '..');
const apiDir = path.join(desktopDir, '..', 'api');
const backendDist = path.join(desktopDir, 'backend-dist', 'TaxfoldAPI');
const python = process.env.PYTHON
  || path.join(apiDir, '.venv', ...(process.platform === 'win32' ? ['Scripts', 'python.exe'] : ['bin', 'python']));

// The backend source is private. The public repository only ships the compiled program.
if (!fs.existsSync(apiDir)) {
  if (fs.existsSync(backendDist)) {
    console.log(`Backend source not found; using the prebuilt program in ${backendDist}.`);
    return;
  }
  console.error(`Backend source not found and no prebuilt backend in ${backendDist}.`);
  console.error('Download the backend program from the Releases page and unpack it there (see README).');
  process.exit(1);
}

if (!fs.existsSync(python)) {
  console.error(`Python venv not found at ${python}. Create it first: see README "Backend Setup".`);
  process.exit(1);
}

function run(args, cwd) {
  const result = spawnSync(python, args, { cwd, stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status || 1);
}

run(['-m', 'pip', 'install', '-r', path.join(desktopDir, 'requirements-build.txt')], desktopDir);

run(
  [
    '-m', 'PyInstaller',
    '--name', 'TaxfoldAPI',
    '--noconfirm',
    '--clean',
    '--onedir',
    '--console',
    '--distpath', path.join(desktopDir, 'backend-dist'),
    '--workpath', path.join(desktopDir, '.pyinstaller-work'),
    '--specpath', path.join(desktopDir, '.pyinstaller-work'),
    // Loaded dynamically at runtime, so PyInstaller cannot detect them.
    '--hidden-import', 'aiosqlite',
    '--hidden-import', 'greenlet',
    '--hidden-import', 'openpyxl',
    '--collect-all', 'rapidocr_onnxruntime',
    '--collect-all', 'onnxruntime',
    '--collect-all', 'reportlab',
    '--hidden-import', 'pypdf',
    '--collect-all', 'pypdfium2',
    '--collect-all', 'pypdfium2_raw',
    '--hidden-import', 'PIL.Image',
    '--hidden-import', 'uvicorn.logging',
    '--hidden-import', 'uvicorn.loops.auto',
    '--hidden-import', 'uvicorn.loops.asyncio',
    '--hidden-import', 'uvicorn.protocols.http.auto',
    '--hidden-import', 'uvicorn.protocols.http.h11_impl',
    '--hidden-import', 'uvicorn.protocols.websockets.auto',
    '--hidden-import', 'uvicorn.lifespan.on',
    '--hidden-import', 'uvicorn.lifespan.off',
    '--paths', '.',
    'desktop_entry.py',
  ],
  apiDir,
);
