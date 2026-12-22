// Run with "node verify.cjs" after changing a mission.
const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const text=file=>fs.readFileSync('dist/'+file,'utf8')
const html=text('index.html')
const assets=[...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(match=>match[1])
for(const item of assets) assert(fs.existsSync('dist/'+item),item)
const files=assets.filter(name=>name.endsWith('.js'))
const code=files.map(text).join('\n')
new vm.Script(code)
const sandbox={}
const datafiles=files.filter(name=>!['landscape.js','game.js','scene.js','projects.js','project-runner.js','arcade.js','hop-scene.js'].includes(name))
vm.runInNewContext(datafiles.map(text).join('\n')+'\nthis.data={TRACES,BUILDER,ADVANCED,EXPERT,rescue,solution,lessons,routes,follow,grade}',sandbox)
const {TRACES,BUILDER,ADVANCED,EXPERT,rescue,solution,lessons,routes,follow,grade}=sandbox.data
const runs=[...TRACES.flat(),...BUILDER,...ADVANCED,...EXPERT,...routes.map(r=>follow(solution,r))]
const missions=[...lessons,...BUILDER,...ADVANCED,...EXPERT,rescue]
for(const level of missions){
  assert(level.title && level.goal && level.topic)
  assert(level.choices[level.correct]!==undefined)
  for(const p of level.puzzle||[]){
    for(const lang of ['py','js']){
      const choices=[level[lang][p[lang]-1],...p[lang==='py'?'wrongPy':'wrongJs']]
      assert.equal(new Set(choices.map(s=>s.trim())).size,3)
    }
  }
}
for(const run of runs){
  const last=run.steps.at(-1)
  for(const lang of ['py','js']){
    const prog=run[lang].join('\n')
    const args=lang==='py'?['python3','-c']:['node','-e']
    const printed=execFileSync(args[0],[args[1],prog],{encoding:'utf8',timeout:3000}).trim()
    assert.equal(printed,String(last.out),prog)
    for(const event of run.steps){
      assert(run[lang][event[lang]-1]?.trim(),prog)
      assert(event.vars)
      if(run.n===undefined)assert(event.note,prog)
    }
  }
}
assert(grade(solution).data.passed)
assert(grade(['delta + charge','low > charge','-low']).data.passed)
assert(!grade(['charge - delta','charge < low','-low']).data.passed)
assert.throws(()=>grade(['','charge < low','-low']))
assert.throws(()=>grade(['x','charge < low','-low']))
console.log('All '+runs.length+' runs verified in Python and Node. '+missions.length+' missions checked.')
