const fs = require('fs');
const path = require('path');

async function main() {
  const root = __dirname;
  const { build } = await import('vite');

  await build({
    root,
    configFile: path.join(root, 'vite.config.ts'),
    logLevel: 'info'
  });

  const dist = path.join(root, 'dist');
  const logo = path.join(dist, 'assets', 'logo.svg');
  if (!fs.existsSync(logo)) {
    fs.mkdirSync(path.dirname(logo), { recursive: true });
    fs.copyFileSync(path.join(root, 'src', 'assets', 'logo.svg'), logo);
  }

  const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
  if (!html.includes('<title>Komari Monitor</title>') ||
      !html.includes('A simple server monitor tool.')) {
    throw new Error('dist/index.html 缺少 Komari 必需的占位符');
  }

  console.log('Vite build complete: dist/');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
