// SPDX-License-Identifier: AGPL-3.0-or-later
'use strict';
const fs=require('node:fs'),path=require('node:path');
const esbuild=require('esbuild');
process.chdir(path.join(__dirname,'..'));
const {metafile}=esbuild.buildSync({
 entryPoints:['src/server.cjs'],outfile:'dist/server.cjs',bundle:true,format:'cjs',platform:'node',
 target:'node20',charset:'utf8',legalComments:'eof',metafile:true,
 banner:{js:'// Guida MCP 1.1.0 · AGPL-3.0-or-later. See src, LICENSE and notices.'}
});
const roots=new Set();
for(const filename of Object.keys(metafile.inputs)){
 if(!filename.startsWith('node_modules/'))continue;
 const chunks=filename.split('node_modules/'),parts=chunks.pop().split('/');
 roots.add([...chunks,''].join('node_modules/')+parts.slice(0,parts[0].startsWith('@')?2:1).join('/'));
}
const notices=[];
for(const dir of [...roots].sort()){
 const pkg=JSON.parse(fs.readFileSync(dir+'/package.json'));
 const license=fs.readdirSync(dir).find(n=>/^licen[cs]e(?:\.md|\.txt)?$/i.test(n));
 if(!license)throw Error('Missing license for '+dir);
 notices.push([pkg.name+' '+pkg.version+' · '+pkg.license,fs.readFileSync(dir+'/'+license,'utf8')].join('\n\n'));
}
fs.writeFileSync('notices/Dependencies.txt',notices.join('\n\n--------------------\n\n'));
console.log('Bundled server with notices for',roots.size,'packages.');
