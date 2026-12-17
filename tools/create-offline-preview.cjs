'use strict';
const fs=require('node:fs'), path=require('node:path');
const read=f=>fs.readFileSync(f,'utf8');
const types={'.woff2':'font/woff2','.webp':'image/webp','.svg':'image/svg+xml','.js':'text/javascript'};
const data=file=>'data:'+types[path.extname(file)]+';base64,'+fs.readFileSync(file).toString('base64');
const style=read('css/style.css').replace(/\.\.\/(fonts\/[\w-]+\.woff2)/g,(_,file)=>data(file));
const doc=read('index.html')
  .replace(/^\s*<link\b[^>]+rel="preload"[^>]*>/gm,'')
  .replace(/<link rel="stylesheet"[^>]*>/,()=>'<style>\n'+style+'\n</style>')
  .replace(/\s*<script src="js\/main\.js" defer(?:="[^"]*")?><\/script>/,'')
  .replace(/(images\/[\w-]+\.(?:webp|svg)|js\/enamel\.js)/g,data)
  .replace('</body>',()=>'<script>\n'+read('js/main.js')+'\n</script>\n</body>')
  .replace('</html>',()=>'<!--\n'+read('fonts/dm-sans-LICENSE.txt')+'\n'+read('fonts/instrument-serif-LICENSE.txt')+'\n-->\n</html>');
const out=process.argv[2];
if(!out) throw Error('Pass an output file path; run this from the project root.');
if(/<script src=|href="css\/|src(?:set)?="images\//.test(doc))throw Error('Found a nonembedded dependency.');
fs.writeFileSync(out,doc);
