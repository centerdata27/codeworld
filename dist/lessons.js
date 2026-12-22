// An input number in each mission is editable. All available choices have real traces.
const lessons = [
  {
    title:'Power up Byte', topic:'Variables', goal:'Add a boost to charge Byte’s battery.',
    input:'Boost amount', line:2, initial:3,
    test:'If boost were 1 instead, what would the last line print?',
    choices:['1','3','5'], correct:1, hint:'Start with 2 units of power and add just 1.',
    why:'The original 2 plus the new boost of 1 makes 3. The name power now holds that sum.'
  },
  {
    title:'Make the jump', topic:'Conditions', goal:'Byte needs 5 units to jump. A jump costs 1.',
    input:'Extra power', line:2, initial:3,
    test:'Byte has exactly 5 units at the check. Does the jump happen?',
    choices:['Yes','No'], correct:0, hint:'The symbol >= means greater than or equal to.',
    why:'Exactly 5 passes the check. Byte jumps and uses 1 unit, leaving 4.'
  },
  {
    title:'Charge on repeat', topic:'Loops', goal:'Watch a loop add one unit at a time.',
    input:'Charging target', line:2, initial:4,
    test:'If the target were 3, how many times would the loop add 1?',
    choices:['2','4','3'], correct:2, hint:'Start at 0. Count each addition until power reaches 3.',
    why:'The loop adds 1 three times. The next check finds 3 is no longer below 3, so it stops.'
  },
  {
    title:'The shared pack', topic:'References', goal:'Change a battery through a second name.',
    input:'New first battery', line:3, initial:5,
    test:'If you change backup[0] to 4, what will pack[0] hold?',
    choices:['4','1','2'], correct:0, hint:'Trace the two names. They both lead to one container.',
    why:'Both names point to the same container. Changing the first item through either name affects both.'
  },
  {
    title:'Call for power', topic:'Functions', goal:'Follow a value into a function and back out.',
    input:'Power added inside charge', line:2, initial:3,
    test:'Which name still holds a number after the function has finished?',
    choices:['x','power','result'], correct:1, hint:'Look at the names inside charge and the one outside it.',
    why:'The function’s own names x and result disappear from view when it returns. The caller keeps the answer in power.'
  }
]

// Describe the step that just ran. Each explanation follows the current trace.
function explain(index, trace, step, lang) {
  if (!step) return 'No lines have run yet. Press <b>Step</b> to start.'
  const n = trace.n
  const power = step.vars.power
  const list = lang === 'py' ? 'list' : 'array'
  const print = lang === 'py' ? 'print' : 'console.log'
  const name = '<b>power</b>'
  switch (step.id) {
    case 'define':
      return '<b>charge</b> is a function. Its instructions wait until we call it.'
    case 'start':
      if (index===3) return '<b>pack</b> points to a '+list+'. The first item is at position <b>0</b>.'
      if (index===2) return 'The battery starts empty. The name '+name+' holds <b>0</b>.'
      return 'The variable '+name+' now holds <b>2</b>. A variable is a name for a value.'
    case 'boost':
      return 'A new variable, <em>boost</em>, holds <b>'+n+'</b>. The battery still has 2 units.'
    case 'add':
      if (index===2) return 'Add one unit. We replace '+(power-1)+' with <b>'+power+'</b>, then go back to check again.'
      return 'First add 2 + '+n+'. Then <b>=</b> replaces the old value of '+name+' with <b>'+power+'</b>.'
    case 'test':
      if (index===2) return 'Is '+power+' less than '+n+'? '+(step.pass?'Yes. Add one more unit.':'No. Leave the loop and print the value.')
      return 'Is '+power+' at least 5? '+(step.pass?'Yes. Byte can jump. The check itself uses no power.':'No. We skip the jump, so the battery stays at '+power+'.')
    case 'spend':
      return 'Byte jumps! We take 1 away from 5 and store <b>4</b> in '+name+'.'
    case 'alias':
      return '<em>backup</em> and <b>pack</b> now point to the same '+list+'. There’s still only one '+list+'.'
    case 'edit':
      return 'We used <em>backup</em> to set the first item to <b>'+n+'</b>. Look at the same item through <b>pack</b>.'
    case 'call':
      return 'Call <b>charge</b> with 2. Inside the function, <em>x</em> now holds that 2.'
    case 'local':
      return 'Inside <b>charge</b>, 2 + '+n+' gives <em>result</em> the value <b>'+(n+2)+'</b>. Outside, power is still 2.'
    case 'return':
      return 'Send <b>'+step.returned+'</b> back to the line that called <b>charge</b>. Next, the function’s local names go away.'
    case 'store':
      return 'Back in the main program, '+name+' gets the returned value, <b>'+power+'</b>.'
    case 'print':
      if(index===3) return '<b>pack[0]</b> reads the shared first item. The output is <b>'+step.out+'</b>.'
      return '<b>'+print+'</b> shows <b>'+step.out+'</b> in Output. Printing leaves the value in memory unchanged.'
  }
}
