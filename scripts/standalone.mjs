import { build } from 'vite'
import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs'
import './copy-hands.mjs'

const { output } = await build({
  base:'./',
  build:{write:false,rollupOptions:{output:{inlineDynamicImports:true}}}
})
const js=output.find(x=>x.type==='chunk').code
const css=output.find(x=>x.fileName.endsWith('.css')).source
const b64=file=>readFileSync('public/'+file,'base64')
const root='mediapipe/hands/'
const hands=Object.fromEntries(readdirSync('public/'+root).map(name=>[name,b64(root+name)]))
const media='window.__MEDIAPIPE_ASSETS__={};for(const [name,data] of Object.entries('+JSON.stringify(hands)+')){'+
  'Object.defineProperty(window.__MEDIAPIPE_ASSETS__,name,{configurable:true,get(){'+
  'const type=name.endsWith(".js")?"text/javascript":name.endsWith(".wasm")?"application/wasm":"application/octet-stream";'+
  'const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));'+
  'const value=URL.createObjectURL(new Blob([bytes],{type}));'+
  'Object.defineProperty(this,name,{value});return value}})}'
const styles=css.replace(/(?:\.*\/)fonts\/[\w-]+\.woff2/g,path=>'data:font/woff2;base64,'+b64(path.slice(path.indexOf('fonts/'))))
const html=readFileSync('index.html','utf8')
  .replace('./favicon.png','data:image/png;base64,'+b64('favicon.png'))
  .replace('</head>',()=>'<style>'+styles+'</style></head>')
  .replace(/<script type="module".*?<\/script>/,()=>'<script>'+media+
    ';window.__OFFLINE_TRACK__="data:audio/mpeg;base64,'+b64('audio/silent-night-music-box.mp3')+
    '"</script><script type="module">'+js.replace(/<\/script/gi,'<\\/script')+'</script>')
mkdirSync('dist-single',{recursive:true})
writeFileSync('dist-single/广东圣诞树.html',html)
