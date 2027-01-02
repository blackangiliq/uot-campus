import assert from 'node:assert/strict'
import {openGraphicsContext,contextProfiles,compatibilityURL,recoveryMessage} from '../src/renderCompatibility.js'
let attempts=[]
const gl={isContextLost:()=>false}
const valid={getContext(type,attributes){assert.equal(type,'webgl2');attempts.push(attributes);return attributes.powerPreference==='low-power'?gl:null}}
let result=openGraphicsContext(valid,true)
assert.equal(result.context,gl);assert.equal(attempts.length,2);assert(attempts.every(p=>!p.antialias))
assert(contextProfiles(false)[0].antialias);assert.equal(contextProfiles(false)[0].powerPreference,'high-performance')
assert(!contextProfiles(false,true)[0].antialias)
assert.equal(openGraphicsContext({getContext(){throw Error('blocked')}},true),null)
assert.equal(openGraphicsContext({getContext(){return {isContextLost:()=>true}}},true),null)
assert.equal(compatibilityURL('https://example.com/game/?a=4#cs',true),'https://example.com/game/?a=4&compat=1#cs')
assert.equal(compatibilityURL('https://example.com/game/?a=4&compat=1#cs',false),'https://example.com/game/?a=4#cs')
assert(recoveryMessage('context',true).includes('WebGL 2'));assert(!recoveryMessage('game-interface').includes('WebGL'))
console.log('PASS: mobile context retries, no WebGL2 / context loss, compatibility URLs and truthful diagnostics')
