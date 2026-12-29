// کامپایل story/*.ink → web/public/story/*.json
// از کامپایلر خالص JS بستهٔ inkjs استفاده می‌شود (inklecate باینری native
// ویندوز/مک است و روی لینوکس اجرا نمی‌شود).
import { Compiler, CompilerOptions } from 'inkjs/compiler/Compiler';
import { PosixFileHandler } from 'inkjs/compiler/FileHandler/PosixFileHandler';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const storyDir = path.join(root, 'story');
const outDir = path.join(root, 'web', 'public', 'story');
fs.mkdirSync(outDir, { recursive: true });

const files = fs.readdirSync(storyDir)
  .filter((f) => f.endsWith('.ink') && !f.startsWith('_'))
  .sort();

if (files.length === 0) {
  console.error('هیچ فایل سناریویی در story/ نیست.');
  process.exit(1);
}

let failed = false;
for (const file of files) {
  const name = file.replace(/\.ink$/, '');
  const src = fs.readFileSync(path.join(storyDir, file), 'utf8');
  const options = new CompilerOptions(null, [], false, null, new PosixFileHandler(storyDir));
  const compiler = new Compiler(src, options);
  let story;
  try {
    story = compiler.Compile();
  } catch (e) {
    console.error(`✗ ${name}: ${e.message}`);
    for (const err of compiler.errors) console.error(`    ${err}`);
    failed = true;
    continue;
  }
  for (const w of compiler.warnings) console.warn(`! ${name}: ${w}`);
  const json = story.ToJson();
  fs.writeFileSync(path.join(outDir, `${name}.json`), json);
  console.log(`✓ ${name}.json (${json.length} بایت)`);
}

process.exit(failed ? 1 : 0);
