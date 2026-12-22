// In the final mission players write expressions instead of choosing a line.
// This small evaluator accepts only the arithmetic shared by both languages.
const routes = [[-2,1,-3,4],[4,-2,-3],[1,2,3],[-5],[0,-1,1],[-3,6,-7,-1],[-1,-2,-3],[],[3,-6,4,-3],[-2,2,-2,2]]
const solution = ['charge + delta','charge < low','0 - low']

function routeLines(code,route) {
  const [add,test,finish]=code
  const stops='['+route.join(', ')+']'
  return {
    py:['route = '+stops,'charge = 0','low = 0','delta = 0','for delta in route:',
      '    charge = '+add,'    if '+test+':','        low = charge','print('+finish+')'],
    js:['let route = '+stops+';','let charge = 0;','let low = 0;','let delta = 0;','for (delta of route) {',
      '  charge = '+add+';','  if ('+test+') {','    low = charge;','  }','}','console.log('+finish+');']
  }
}
function calculate(expression,vars) {
  const text=expression.trim()
  if(!text || text.length>30 || /[+]{2}|-{2}/.test(text))throw Error('Write a short expression in each blank. Use one operator at a time.')
  const tokens=text.match(/[a-zA-Z]+|[0-9]+|[^\s]/g)
  let i=0
  function readNumber(){
    const sign=tokens[i]==='-' ? (i++,-1) : 1
    const term=tokens[i++]
    if(Object.hasOwn(vars,term)) return sign*vars[term]
    if(/^(0|[1-9][0-9]{0,3})$/.test(term)) return sign*Number(term)
    throw Error('Use a name from the program or a whole number up to 9999.')
  }
  let answer=readNumber()
  while(i<tokens.length) {
    const op=tokens[i++]
    if (op!=='+' && op!=='-') throw Error('Choose + or − between numbers and names.')
    const right=readNumber()
    answer+=op==='+'?right:-right
  }
  return answer
}
function checkCondition(input,vars){
  const parts=input.split(/(<=|>=|<|>)/)
  if(parts.length!==3)throw Error('Use one comparison in the middle blank, such as a < b.')
  const a=calculate(parts[0],vars), b=calculate(parts[2],vars)
  return {'<':a<b,'>':a>b,'<=':a<=b,'>=':a>=b}[parts[1]]
}
function follow(code,route){
  const vars={},steps=[]
  function record(line,note,extra={}){
    steps.push({id:'route',py:line,js:line===9?11:line,vars:{...vars},note,out:null,...extra})
  }
  vars.route=route
  record(1,'Negative stops cost energy. Positive stops give some back.')
  vars.charge=0
  record(2,'Start the running total at zero.')
  vars.low=0
  record(3,'Track the lowest total reached so far, starting at zero.')
  vars.delta=0
  record(4,'The next change in energy will go in delta.')
  for(const change of route){
    vars.delta=change
    record(5,'The next stop changes the charge by '+change+'.')
    const {route:ignored,...numbers}=vars
    vars.charge=calculate(code[0],numbers)
    record(6,'The first expression sets charge to '+vars.charge+'.')
    const pass=checkCondition(code[1],{...numbers,charge:vars.charge})
    record(7,pass?'The test passed. Update low.':'The test failed. Keep the previous low.',{pass})
    if(pass){
      vars.low=vars.charge
      record(8,'The saved low is now '+vars.low+'.')
    }
  }
  record(5,'No stops remain. Leave the loop.')
  const out=calculate(code[2],{charge:vars.charge,delta:vars.delta,low:vars.low})
  record(9,'The final expression gives a starting energy of '+out+'.',{out})
  return {...routeLines(code,route),steps}
}
function grade(inputs){
  const code=inputs.map(s=>s.replaceAll('−','-').trim())
  let first,failed,passed=0
  for(const route of routes){
    const result=follow(code,route)
    first??=result
    // Find the needed charge by working backwards from the last stop.
    const goal=route.reduceRight((need,delta)=>Math.max(0,need-delta),0)
    const out=result.steps.at(-1).out
    if(goal===out) passed++
    else if(!failed)failed={result,route,goal,out}
  }
  const data=failed?.result??first
  data.passed=!failed
  const report=passed+' of '+routes.length+' routes passed. '
  const message=report+(failed?'For ['+failed.route.join(', ')+'], your code gave '+failed.out+'. Byte needs '+failed.goal+'.':'Your rescue plan works on every test route!')
  return {data,message}
}
const rescue={
  title:'Rescue route', topic:'Final project', goal:'Find the least energy Byte needs for the trip.',
  ...follow(solution,routes[0]),test:'A new route has stops [2, −5, 1]. How much energy must Byte start with?',
  choices:['2','3','5'],correct:1,hint:'After the first two stops, the total is −3. What would bring it back to zero?',
  why:'Starting with 3 makes the charges 5, 0 and 1. Starting with any less runs the battery below zero.'
}

// In Advanced, repair one broken line before tracing the working code.
function repair(line,jsLine,task,hint,wrongPy,wrongJs) {
  return [{py:line,js:jsLine,task,hint,wrongPy,wrongJs}]
}
ADVANCED[0].puzzle=repair(4,4,'Stop at the first cell that holds at least 4 units. Which check works?','A cell containing exactly 4 should count.',
  ['if cells[i] > 4:','if cells[i] < 4:'],['if (cells[i] > 4) {','if (cells[i] < 4) {'])
ADVANCED[1].puzzle=repair(2,2,'Keep the original first value safe during a swap.','The first item lives at position 0.',
  ['saved = cells[1]','saved = 0'],['let saved = cells[1];','let saved = 0;'])
ADVANCED[2].puzzle=repair(5,5,'Count each slot exactly once.','Every visit increases count by one.',
  ['count = 1','count += row'],['count = 1;','count += row;'])
ADVANCED[3].puzzle=repair(4,4,'Remove the most recently added item and save it in taken.','The last item is on top. Reading it alone does not remove it.',
  ['taken = stack[0]','taken = stack[-1]'],['let taken = stack[0];','let taken = stack.at(-1);'])
ADVANCED[4].puzzle=repair(4,5,'Arrange n cells. Choose a first cell, then arrange the remaining cells.','There are n possible first choices. Multiply by the number of ways to arrange the rest.',
  ['return n + ways(n - 1)','return ways(n - 1)'],['return n + ways(n - 1);','return ways(n - 1);'])
