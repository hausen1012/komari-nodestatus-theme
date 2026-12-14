const fs = require('fs');
const os = require('os');
const path = require('path');
const { Client } = require('ssh2');

function escapeShSingleQuote(value) {
  return `'${String(value).replace(/'/g, `'\\''`)}'`;
}

function resolveHome(filePath) {
  if (!filePath) return '';
  if (filePath === '~') return os.homedir();
  if (filePath.startsWith('~/') || filePath.startsWith('~\\')) {
    return path.join(os.homedir(), filePath.slice(2));
  }
  return filePath;
}

function execRemote(conn, command) {
  return new Promise((resolve, reject) => {
    conn.exec(command, (err, stream) => {
      if (err) return reject(err);
      let stdout = '';
      let stderr = '';
      stream.on('close', (code) => {
        if (code === 0) {
          resolve({ stdout, stderr });
        } else {
          reject(new Error(`Remote command exited with code ${code}${stderr ? `: ${stderr.trim()}` : ''}`));
        }
      });
      stream.on('data', (data) => {
        stdout += data.toString();
      });
      stream.stderr.on('data', (data) => {
        stderr += data.toString();
      });
    });
  });
}

function uploadFile(conn, localPath, remotePath) {
  return new Promise((resolve, reject) => {
    conn.sftp((err, sftp) => {
      if (err) return reject(err);
      sftp.fastPut(localPath, remotePath, (putErr) => {
        if (putErr) return reject(putErr);
        resolve();
      });
    });
  });
}

async function main() {
  const root = __dirname;
  const configPath = path.join(root, 'deploy.config.json');
  const zipPath = path.join(root, 'nodestatus-theme.zip');

  if (!fs.existsSync(configPath)) {
    console.error(`Deploy config not found: ${configPath}`);
    console.error('Please copy deploy.config.example.json to deploy.config.json and fill in your SSH settings.');
    process.exit(1);
  }

  if (!fs.existsSync(zipPath)) {
    throw new Error(`Zip package not found: ${zipPath}. Run 'npm run zip' first.`);
  }

  const cfg = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  const host = String(cfg.host || '').trim();
  const username = String(cfg.user || '').trim();
  const port = Number(cfg.port) > 0 ? Number(cfg.port) : 22;
  const remoteDir = String(cfg.remoteDir || '').trim();
  const password = cfg.password ? String(cfg.password) : '';
  const identityFile = resolveHome(String(cfg.identityFile || '').trim());
  const passphrase = cfg.passphrase ? String(cfg.passphrase) : '';
  const cleanDist = cfg.cleanDist !== false;

  if (!host || host === 'your-server-ip-or-domain' || host === 'your-server-or-ssh-alias') {
    throw new Error("Please set 'host' in deploy.config.json");
  }
  if (!username) {
    throw new Error("Please set 'user' in deploy.config.json");
  }
  if (!remoteDir) {
    throw new Error("Please set 'remoteDir' in deploy.config.json");
  }
  if (!password && !identityFile) {
    throw new Error("Please set either 'password' or 'identityFile' in deploy.config.json");
  }

  const connectConfig = {
    host,
    port,
    username
  };

  if (password) {
    connectConfig.password = password;
  }
  if (identityFile) {
    if (!fs.existsSync(identityFile)) {
      throw new Error(`Identity file not found: ${identityFile}`);
    }
    connectConfig.privateKey = fs.readFileSync(identityFile);
    if (passphrase) {
      connectConfig.passphrase = passphrase;
    }
  }

  const conn = new Client();
  await new Promise((resolve, reject) => {
    conn.on('ready', resolve);
    conn.on('error', reject);
    conn.connect(connectConfig);
  });

  try {
    const remoteZip = `/tmp/nodestatus-theme-${Date.now()}.zip`;
    console.log(`Uploading ${zipPath} -> ${username}@${host}:${remoteZip} ...`);
    await uploadFile(conn, zipPath, remoteZip);

    const qRemoteDir = escapeShSingleQuote(remoteDir);
    const qRemoteZip = escapeShSingleQuote(remoteZip);
    const cleanCmd = cleanDist ? `rm -rf ${qRemoteDir}/dist && ` : '';

    const remoteCmd = [
      'set -e',
      `mkdir -p ${qRemoteDir}`,
      `${cleanCmd}if command -v unzip >/dev/null 2>&1; then`,
      `  unzip -o -q ${qRemoteZip} -d ${qRemoteDir}`,
      'elif command -v python3 >/dev/null 2>&1; then',
      `  python3 -c "import zipfile; zipfile.ZipFile(${qRemoteZip}).extractall(${qRemoteDir})"`,
      'else',
      '  echo "Neither \'unzip\' nor \'python3\' is installed on remote host." >&2',
      `  rm -f ${qRemoteZip}`,
      '  exit 1',
      'fi',
      `rm -f ${qRemoteZip}`
    ].join('\n');

    console.log(`Extracting to ${remoteDir} on ${username}@${host} ...`);
    await execRemote(conn, remoteCmd);
    console.log(`Deploy completed: ${username}@${host}:${remoteDir}`);
  } finally {
    conn.end();
  }
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
