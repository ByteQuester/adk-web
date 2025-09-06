const fs = require('fs');
const path = require('path');

// Configuration
const config = {
  distPath: path.join(__dirname, '..', 'dist'),
  pythonBrowserPath: process.env.ADK_PYTHON_PATH 
    ? path.join(process.env.ADK_PYTHON_PATH, 'src', 'google', 'adk', 'cli', 'browser')
    : path.join(__dirname, '..', '..', 'adk-python', 'src', 'google', 'adk', 'cli', 'browser'),
  backupPrefix: 'browser_backup_'
};

// Helper functions
function copyRecursiveSync(src, dest) {
  const exists = fs.existsSync(src);
  const stats = exists && fs.statSync(src);
  const isDirectory = exists && stats.isDirectory();
  
  if (isDirectory) {
    if (!fs.existsSync(dest)) {
      fs.mkdirSync(dest, { recursive: true });
    }
    fs.readdirSync(src).forEach(childItemName => {
      copyRecursiveSync(
        path.join(src, childItemName),
        path.join(dest, childItemName)
      );
    });
  } else {
    fs.copyFileSync(src, dest);
  }
}

function cleanDirectory(dir, excludePattern) {
  if (!fs.existsSync(dir)) return;
  
  const items = fs.readdirSync(dir);
  items.forEach(item => {
    if (excludePattern && item.match(excludePattern)) {
      return; // Skip backup directories
    }
    const itemPath = path.join(dir, item);
    const stats = fs.statSync(itemPath);
    if (stats.isDirectory()) {
      fs.rmSync(itemPath, { recursive: true });
    } else {
      fs.unlinkSync(itemPath);
    }
  });
}

// Main integration process
console.log('🚀 Starting ADK UI integration...');

// Check if dist directory exists
if (!fs.existsSync(config.distPath)) {
  console.error('❌ Error: dist directory not found. Please run "npm run build:prod" first.');
  process.exit(1);
}

// Create backup
const timestamp = new Date().toISOString().replace(/[:.]/g, '-').substring(0, 19);
const backupPath = path.join(
  path.dirname(config.pythonBrowserPath),
  `${config.backupPrefix}${timestamp}`
);

if (fs.existsSync(config.pythonBrowserPath)) {
  console.log(`💾 Creating backup at: ${backupPath}`);
  copyRecursiveSync(config.pythonBrowserPath, backupPath);
}

// Clean existing browser directory (except backups)
console.log('🧹 Cleaning browser directory...');
cleanDirectory(config.pythonBrowserPath, new RegExp(`^${config.backupPrefix}`));

// Copy new build
console.log('📋 Copying build to Python backend...');
copyRecursiveSync(config.distPath, config.pythonBrowserPath);

// Create runtime config
const configDir = path.join(config.pythonBrowserPath, 'assets', 'config');
fs.mkdirSync(configDir, { recursive: true });

const runtimeConfig = {
  apiUrl: "",
  wsUrl: ""
};

fs.writeFileSync(
  path.join(configDir, 'runtime-config.json'),
  JSON.stringify(runtimeConfig, null, 2)
);

console.log('✅ Integration complete!');
console.log('');
console.log('Next steps:');
console.log('1. Start the backend: adk api_server --allow_origins http://localhost:4200 <your-agent-path>');
console.log('2. Open http://localhost:8000 in your browser');

