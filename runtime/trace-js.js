// Transform source on the host. Only the resulting text goes into the sandbox.
// Acorn supplies source offsets, so code, comments and line breaks stay intact.
function instrumentJS(source, harness = '') {
  const tree = acorn.parse(source, {
    ecmaVersion: 'latest', sourceType: 'script', locations: true,
    preserveParens: true, allowHashBang: true
  })
  const quote = JSON.stringify
  const text = n => source.slice(n.start, n.end)
  const line = n => n.loc.start.line
  const isFunction = n => /^(FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/.test(n.type)
  let p = '__cwTrace'
  while (source.includes(p) || harness.includes(p)) p += '_'

  // All helpers are on one line to preserve source line numbers in stack traces.
  // Reading each name independently also covers a closure called before a later
  // let/const has been initialized. Never call a learner's toString on an object.
  const helpers = [
    'let '+p+'Depth=0;',
    'function '+p+'Read(entries){const vars={};',
    'for(let i=0;i<entries.length;i+=2){let v;',
    'try{v=entries[i+1]()}catch{continue}',
    'if(typeof v!=="function"&&entries[i]!=="__proto__")vars[entries[i]]=v;}return vars;}',
    'function '+p+'Step(n,vars,note){__cwLine(n);__cwStep(n,vars,note,'+p+'Depth)}',
    'function '+p+'Check(n,v,vars,loop){',
    'const note=loop?(v?"The test passed. Run the loop body.":"The test failed. Leave the loop."):',
    '(v?"The condition is true. Take the first branch.":"The condition is false. Skip the first branch.");',
    p+'Step(n,vars,note);return v;}',
    'function '+p+'Value(n,v,vars,note){'+p+'Step(n,vars,note);return v;}',
    'function '+p+'Return(n,v,vars){',
    'const brief=v===null?"null":typeof v==="number"||typeof v==="boolean"?""+v:',
    'typeof v==="string"&&v.length<42?\'"\'+v+\'"\':typeof v==="undefined"?"undefined":"the result";',
    p+'Step(n,vars,"Return "+brief+" to the caller.");return v;}',
    'function '+p+'Restore(n,v){__cwLine(n);return v;}'
  ].join('')

  function children(node) {
    const items = []
    for (const child of Object.values(node)) {
      if (Array.isArray(child)) {
        for (const item of child) if (item?.type) items.push(item)
      } else if (child?.type) items.push(child)
    }
    return items.sort((a,b) => a.start-b.start || b.end-a.end)
  }

  // Rewrite only the selected pieces of a node. The host never runs its code.
  function splice(node, edits) {
    let pos = node.start, result = ''
    for (const [item, replacement] of edits) {
      if (item.start < pos) continue
      result += source.slice(pos, item.start) + replacement
      pos = item.end
    }
    return result + source.slice(pos, node.end)
  }

  function bind(pattern, names) {
    if (!pattern) return
    switch (pattern.type) {
      case 'Identifier': names.add(pattern.name); break
      case 'RestElement': bind(pattern.argument, names); break
      case 'AssignmentPattern': bind(pattern.left, names); break
      case 'ObjectPattern':
        for (const prop of pattern.properties) bind(prop.type === 'RestElement' ? prop : prop.value, names)
        break
      case 'ArrayPattern':
        for (const item of pattern.elements) bind(item, names)
        break
      case 'VariableDeclaration':
        for (const item of pattern.declarations) bind(item.id, names)
        break
    }
  }
  function collectVar(node, names) {
    if (isFunction(node) || node.type === 'StaticBlock') return
    if (node.type === 'VariableDeclaration' && node.kind === 'var') bind(node, names)
    else for (const item of children(node)) collectVar(item, names)
  }
  function blockNames(parent, body) {
    const names = new Set(parent)
    for (const item of body) {
      if (item.type === 'VariableDeclaration') bind(item, names)
      else if (item.type === 'FunctionDeclaration' || item.type === 'ClassDeclaration') names.delete(item.id.name)
    }
    return names
  }
  function read(names) {
    if (!names.size) return '{}'
    return p+'Read(['+[...names].map(name => quote(name)+',()=>'+name).join(',')+'])'
  }
  const mark = n => '__cwLine('+line(n)+');'
  const step = (n, names, note) => p+'Step('+line(n)+','+read(names)+','+quote(note)+');'
  const branch = (n, names, loop) =>
    '(__cwLine('+line(n)+'),'+p+'Check('+line(n)+',('+walk(n,names)+'),'+read(names)+','+loop+'))'
  const ret = (n, value, names) => p+'Return('+line(n)+',('+value+'),'+read(names)+')'

  function sequence(node, names, prefix, suffix) {
    const body = node.body
    const first = body.find(item => !item.directive)
    const end = node.type === 'Program' ? node.end : node.end-1
    const start = first ? first.start : end
    const edits = [[{start, end:start}, ';'+prefix]]
    for (const item of body) if (!item.directive) edits.push([item, walk(item, names)])
    edits.push([{start:end, end}, suffix])
    return splice(node, edits)
  }

  function fn(node, outer, inferred) {
    const body = node.body
    const name = node.id?.name || inferred || 'the function'
    const scope = new Set(outer)
    for (const param of node.params) bind(param, scope)
    collectVar(body, scope)
    const block = body.type === 'BlockStatement'
    const names = block ? blockNames(scope,body.body) : scope
    const enter = p+'Depth++;try{'+step(node,names,'Enter '+name+' with the supplied inputs.')
    const leave = '}finally{'+p+'Depth--;}'
    let result
    if (block) {
      const close = {loc:{start:body.loc.end}}
      result = sequence(body,names,enter,';'+step(close,names,'The function ends and returns undefined.')+leave)
    } else {
      result = '{'+enter+'return '+ret(body,walk(body,names),names)+';'+leave+'}'
    }
    return splice(node, [[body,result]])
  }

  // Bare one-line bodies need braces so that our hooks stay inside the branch.
  function bodyOf(node, names, prefix='') {
    const value = walk(node,names)
    if (node.type === 'BlockStatement') return '{'+prefix+value.slice(1)
    return '{'+prefix+value+'}'
  }
  function loop(node, outer) {
    const names = new Set(outer)
    const head = node.init || node.left
    if (head?.type === 'VariableDeclaration') bind(head,names)
    const edits = []
    let prefix = ''
    if (node.type === 'ForInStatement' || node.type === 'ForOfStatement') {
      edits.push([node.right,walk(node.right,names)])
      prefix = step(node,names,node.type === 'ForInStatement'?'Read the next key.':'Read the next item.')
    } else {
      if (node.init) edits.push([node.init,plain(node.init,names)])
      if (node.test) edits.push([node.test,branch(node.test,names,true)])
      else prefix = step(node,names,'Start another trip through the loop.')
      if (node.update) {
        const part = node.update
        edits.push([part,'(__cwLine('+line(part)+'),'+p+'Value('+line(part)+',('+walk(part,names)+'),'+read(names)+',"Update the loop counter."))'])
      }
    }
    edits.push([node.body,bodyOf(node.body,names,prefix)])
    return splice(node,edits.sort((a,b)=>a[0].start-b[0].start))
  }

  function plain(node, names) {
    return splice(node,children(node).map(child => [child,walk(child,names)]))
  }
  function action(node) {
    if (node.type === 'VariableDeclaration') {
      const declared = new Set()
      bind(node,declared)
      const labels = [...declared].join(', ')
      return labels ? 'Set up '+labels+'.' : 'Set up the new values.'
    }
    const expr = node.expression
    if (expr.type === 'AssignmentExpression' || expr.type === 'UpdateExpression') {
      const target = text(expr.left || expr.argument).trim()
      return target.length < 46 ? 'Update '+target+'.' : 'Update the stored value.'
    }
    if (expr.type === 'CallExpression') {
      const method = text(expr.callee)
      if (method === 'console.log') return 'Show the result in Output.'
      if (/\.(push|pop|shift|unshift|splice|sort|reverse|fill)$/.test(method)) return 'Update the array with '+method.split('.').pop()+'().'
      return 'Finish the function call.'
    }
    return 'Evaluate this expression.'
  }
  function walk(node,names) {
    if (isFunction(node)) {
      const code = fn(node,names)
      return node.type === 'FunctionDeclaration' ? code+';'+step(node,names,'Define '+node.id.name+'. Its body runs when called.') : code
    }
    switch (node.type) {
      case 'BlockStatement': return plain(node,blockNames(names,node.body))
      case 'VariableDeclarator': {
        if (node.init && isFunction(node.init)) {
          return splice(node,[[node.init,fn(node.init,names,node.id.name)]])
        }
        return plain(node,names)
      }
      case 'VariableDeclaration':
      case 'ExpressionStatement':
        if (node.directive) return text(node)
        return mark(node)+plain(node,names)+';'+step(node,names,action(node))
      case 'IfStatement': {
        const edits = [[node.test,branch(node.test,names,false)],[node.consequent,bodyOf(node.consequent,names)]]
        if (node.alternate) edits.push([node.alternate,bodyOf(node.alternate,names)])
        return splice(node,edits)
      }
      case 'ConditionalExpression':
        return splice(node,[[node.test,branch(node.test,names,false)],[node.consequent,walk(node.consequent,names)],[node.alternate,walk(node.alternate,names)]])
      case 'ForStatement':
      case 'ForInStatement':
      case 'ForOfStatement':
      case 'DoWhileStatement':
      case 'WhileStatement': return loop(node,names)
      case 'BreakStatement': return step(node,names,'Leave this block.')+text(node)
      case 'ContinueStatement': return step(node,names,'Skip to the next loop check.')+text(node)
      case 'ReturnStatement': {
        const value = node.argument
        if (!value) return mark(node)+step(node,names,'Return undefined to the caller.')+text(node)
        return mark(node)+splice(node,[[value,ret(node,walk(value,names),names)]])
      }
      case 'ThrowStatement': return mark(node)+plain(node,names)
      case 'CatchClause': {
        const scope = new Set(names)
        bind(node.param,scope)
        return splice(node,[[node.body,bodyOf(node.body,scope,step(node,scope,'Handle the error.'))]])
      }
      case 'SwitchStatement': {
        const scope = blockNames(names,node.cases.flatMap(c=>c.consequent))
        return mark(node)+plain(node,scope)
      }
      case 'ChainExpression': return text(node)
      case 'CallExpression':
        return '(__cwLine('+line(node)+'),'+p+'Restore('+line(node)+',('+plain(node,names)+')))'
      default: return plain(node,names)
    }
  }

  const globals = blockNames([],tree.body)
  collectVar(tree,globals)
  const code = sequence(tree,globals,helpers,'')
  return harness ? code+'\n;'+harness : code
}
