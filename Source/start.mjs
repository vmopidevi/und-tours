import {preload,upgradeTextures} from './materials.mjs';
async function begin(){
 const progress=window.walkProgress??(()=>{});
 progress(.12,'Preparing the quad');
 if(!window.WebGL2RenderingContext)throw Error('This browser does not support WebGL 2. Try opening the walk in Safari, Chrome or Firefox.');
 await preload((n,total)=>progress(.12+.55*n/total,'Loading the landscape'));
 progress(.70,'Building the scene');
 // Yield to the browser so the real loading state is visible before shader compilation.
 await (globalThis.scheduler?.yield?.() ?? new Promise(done=>setTimeout(done,0)));
 const {ready}=await import('./world.mjs');if(!await ready)return;
 if(typeof WEB_EDITION!=='undefined'&&WEB_EDITION)upgradeTextures();
}
begin().catch(err=>{console.error(err);if(window.walkError)window.walkError(err.message);else document.querySelector('#load p').textContent='Unable to start: '+err.message});
