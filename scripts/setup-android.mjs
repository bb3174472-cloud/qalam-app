import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const templateDir = path.join(root, 'android-template');
const androidDir = path.join(root, 'android');

if (!fs.existsSync(androidDir)) {
  console.log('[setup-android] android/ folder not found. Run "npx cap add android" first.');
  process.exit(0);
}

function copyRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      copyRecursive(path.join(src, entry), path.join(dest, entry));
    }
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
    console.log(`[setup-android] Applied template -> ${path.relative(root, dest)}`);
  }
}

copyRecursive(templateDir, androidDir);

// Ensure RTL support & softInputMode in AndroidManifest.xml if generated fresh
const manifestPath = path.join(androidDir, 'app', 'src', 'main', 'AndroidManifest.xml');
if (fs.existsSync(manifestPath)) {
  let manifest = fs.readFileSync(manifestPath, 'utf8');
  if (!manifest.includes('android:supportsRtl')) {
    manifest = manifest.replace(
      '<application',
      '<application\n        android:supportsRtl="true"'
    );
  }
  if (!manifest.includes('android:windowSoftInputMode')) {
    manifest = manifest.replace(
      'android:name=".MainActivity"',
      'android:name=".MainActivity"\n            android:windowSoftInputMode="adjustResize"'
    );
  }
  fs.writeFileSync(manifestPath, manifest, 'utf8');
  console.log('[setup-android] Verified AndroidManifest.xml RTL & keyboard settings.');
}

console.log('[setup-android] Android project configuration complete.');
