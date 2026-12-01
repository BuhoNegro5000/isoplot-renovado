import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url),{createStorage}=require('../desktop/storage.cjs')
test('Atomic storage serializes concurrent writes and recovers a valid backup',async()=>{
  const directory=await fs.mkdtemp(path.join(os.tmpdir(),'isoplot-storage-')),s=createStorage(directory)
  try{assert.equal((await s.get()).data,null);await Promise.all([s.set('{"value":1}'),s.set('{"value":2}'),s.set('{"value":3}')]);assert.equal(JSON.parse((await s.get()).data).value,3);await fs.writeFile(path.join(directory,'projects.json'),'corrupt');const recovered=await s.get();assert.equal(JSON.parse(recovered.data).value,2);assert.match(recovered.warning,/recuperó/);assert.throws(()=>s.set('invalid'))}finally{await fs.rm(directory,{recursive:true,force:true})}
})
