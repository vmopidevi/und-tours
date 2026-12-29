// und.tours may appear in search. workers.dev, previews and other builds may not.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {home,robotsMeta,robotsRules,robotsTxt} from './search.mjs';
// What Cloudflare would send, following its published rules for _headers.
function robots(file,url){
  const {host,pathname}=new URL(url);let rule=null;const sent=[];
  for(const line of file.split('\n'))if(/^\S/.test(line))rule=line.trim();else{
    const m=line.match(/^\s+X-Robots-Tag: *(.+)$/i);if(!m)continue;
    const [,h,p]=rule.match(/^(?:https:\/\/([^/]+))?(\/.*)$/),re=(s,stop)=>new RegExp('^'+s.replace(/[.+?^${}()|[\]\\]/g,'\\$&').replace(/:[A-Za-z]\w*/g,`[^${stop}]+`).replace('*','.*')+'$');
    if((!h||re(h,'.').test(host))&&re(p,'/').test(pathname))sent.push(m[1]);
  }
  return sent.join(', ');
}
const pages=['/','/credits.html','/god-quad.jpg'],kept=['https://notre-dame-3d.minute-hand.workers.dev','https://1a2b3c4d-notre-dame-3d.minute-hand.workers.dev','https://test-notre-dame-3d.minute-hand.workers.dev'];
const proof=(headers,html,site)=>{for(const p of pages){
  for(const k of kept)assert.equal(robots(headers,k+p),'noindex',k+p+' could be listed');
  if(site===home)assert.equal(robots(headers,home+p),'',home+p+' is kept out of search');else assert.equal(robots(headers,site+p),'noindex');
}assert.equal(/<meta name="robots"/.test(html),site!==home)};
proof(robotsRules(home+'/'),robotsMeta(home+'/'),home);
proof(robotsRules('https://example.org/'),robotsMeta('https://example.org/'),'https://example.org');
assert(!/disallow/i.test(robotsTxt)&&/^User-agent: \*\nAllow: \/$/m.test(robotsTxt));
// The build itself, when there is one.
if(fs.existsSync('web-dist/index.html')){
  const read=f=>fs.readFileSync('web-dist/'+f,'utf8'),html=read('index.html'),site=html.match(/<link rel="canonical" href="([^"]+)\/">/)[1];
  proof(read('_headers'),html,site);assert.equal(read('robots.txt'),robotsTxt);
  assert(/<meta name="description" content="[^"]*\bunofficial\b/i.test(html),'the description must say unofficial');
  assert(!/noindex/.test(read('credits.html')));
  if(!process.env.SITE_URL)assert.equal(site,home);
}
console.log('Search passed: und.tours may be listed; workers.dev, previews and other builds are not.');
