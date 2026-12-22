// Rebuild the two self-contained, compressed web workers with npm ci && node build.cjs.
const fs=require('node:fs'), path=require('node:path'), zlib=require('node:zlib')
const esbuild=require('esbuild')
const source=name=>fs.readFileSync(path.join(__dirname,name),'utf8')
const pyRoot=path.dirname(require.resolve('pyodide'))
const pyfile=name=>fs.readFileSync(path.join(pyRoot,name),'utf8')
const outdir=path.resolve(__dirname,'../dist/runners')
fs.mkdirSync(outdir,{recursive:true})
function save(lang,contents){
  const bytes=zlib.gzipSync(contents,{level:9})
  fs.writeFileSync(path.join(outdir,lang+'.bin'),bytes)
  console.log(lang,bytes.length,'bytes')
}
const scripts=source('trace-js.js')+'\n'+source('javascript.js')
const js=esbuild.buildSync({
  stdin:{contents:scripts,resolveDir:__dirname},bundle:true,platform:'browser',format:'iife',
  target:'es2021',external:['fs'],minify:true,write:false,nodePaths:require.resolve.paths('acorn')
})
save('js',js.outputFiles[0].text)
const files={}
for(const file of ['pyodide.asm.wasm','python_stdlib.zip']){
  files[file]=fs.readFileSync(path.join(pyRoot,file)).toString('base64')
}
const py=[pyfile('pyodide.asm.js'),pyfile('pyodide.js').replace(/\/\/# sourceMappingURL=.*/g,''),
  'const pythonFiles='+JSON.stringify(files),
  'const pythonLock='+pyfile('pyodide-lock.json'),
  'const recorder='+JSON.stringify(source('trace_python.py')),source('python.js')].join('\n;\n')
save('py',py)
