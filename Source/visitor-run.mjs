// Bundles visitor-check.mjs with the real models and no pictures, then runs it.
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
const out=await build({entryPoints:[fileURLToPath(new URL('./visitor-check.mjs',import.meta.url))],bundle:true,write:false,platform:'node',format:'esm',loader:{'.webp':'empty','.bin':'dataurl'}});
try{await (await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'))).run()}
catch(error){error.stack=error.stack?.replace(/data:text\/javascript;base64,[\w+/=]+/g,'visitor-check');console.error(error.stack);process.exit(1)}
