// Publica dist/ en la rama gh-pages (dirección vieja de GitHub Pages).
// Ahí la app sólo muestra el aviso de mudanza (ver src/config.js).
import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const sh = (c, cwd = 'dist') => execSync(c, { cwd, stdio: 'inherit' });
const remote = execSync('git remote get-url origin').toString().trim();
writeFileSync('dist/.nojekyll', '');
sh('git init -q -b gh-pages');
sh('git add -A');
sh('git -c user.name=deploy -c user.email=deploy@localhost commit -q -m "deploy"');
sh(`git push -f ${remote} gh-pages`);
console.log('✓ Publicado en gh-pages');
