import {cp,mkdir,rm,writeFile} from 'node:fs/promises';
await rm('_pages',{recursive:true,force:true});
await mkdir('_pages',{recursive:true});
await cp('dist','_pages',{recursive:true,filter:source=>!/(^|\/)server($|\/)|(^|\/)\.openai($|\/)/.test(source)});
await cp('docs','_pages/docs',{recursive:true});
await writeFile('_pages/.nojekyll','');
console.log('Built GitHub Pages demo and project documentation in _pages/');
