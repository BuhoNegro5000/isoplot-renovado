import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import path from 'node:path'
const require=createRequire(import.meta.url),{resolveAsset}=require('../desktop/paths.cjs')
test('Desktop protocol resolves only packaged local assets',()=>{const root=path.resolve('out');assert.equal(resolveAsset(root,'isoplot://app/project?id=123'),path.join(root,'project.html'));assert.equal(resolveAsset(root,'isoplot://app/'),path.join(root,'index.html'));assert.throws(()=>resolveAsset(root,'https://evil.test/'));assert.throws(()=>resolveAsset(root,'isoplot://evil/'));assert.throws(()=>resolveAsset(root,'isoplot://app/%2e%2e%2f%2e%2e%2fsecret.txt'));assert.throws(()=>resolveAsset(root,'isoplot://app/%5csecret'))})
