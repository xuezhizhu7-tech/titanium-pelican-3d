import fs from 'node:fs'
import {build} from 'esbuild'
const {outputFiles:[file]}=await build({entryPoints:['main.js'],bundle:true,write:false,format:'iife',minify:true,legalComments:'none'})
const page=fs.readFileSync('page.html','utf8').replace('/*CODE*/',()=>file.text.replace(/<\/script/gi,'<\\/script'))
fs.writeFileSync('pelican.html',page+'\n<!--\n'+fs.readFileSync('node_modules/three/LICENSE','utf8')+'\n-->')
