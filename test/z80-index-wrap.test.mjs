import test from 'node:test';
import assert from 'node:assert/strict';
import Z80 from '../Z80.js';

for(const [reg,prefix,other] of [['ix',0xdd,'iy'],['iy',0xfd,'ix']]){
  for(const [left,right,result,carry,half] of [
    [0xf7ba,0xfffa,0xf7b4,1,1],
    [0xffff,1,0,1,1],
    [0xf7b4,6,0xf7ba,0,0],
    [0x0fff,1,0x1000,0,1],
    [0x8000,0x8000,0,1,0]
  ]){
    test(reg+' ADD index,DE '+left.toString(16)+' + '+right.toString(16),()=>{
      const mem=new Uint8Array(65536);
      mem.set([prefix,0x19]);
      const cpu=new Z80({mem_read:a=>mem[a],mem_write:(a,v)=>{mem[a]=v;},io_read:()=>0,io_write:()=>{}});
      const state=cpu.getState();
      cpu.setState({...state,pc:0,[reg]:left,[other]:0x1234,d:right>>8,e:right&255,flags:{...state.flags,S:1,Z:1,P:1,N:1}});
      cpu.run_instruction();
      const end=cpu.getState();
      assert.equal(end[reg],result);
      assert.equal(end[other],0x1234);
      assert.equal(end.pc,2);
      for(const [flag,value] of Object.entries({C:carry,H:half,N:0,S:1,Z:1,P:1,X:(result>>11)&1,Y:(result>>13)&1}))assert.equal(end.flags[flag],value,flag);
    });
  }
}

import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

test('classic browser script exposes Z80 without CommonJS',()=>{
  const context={};
  context.window=context;
  runInNewContext(readFileSync(new URL('../Z80.js',import.meta.url),'utf8'),context);
  assert.equal(typeof context.Z80,'function');
  const mem=new Uint8Array(65536);
  mem.set([0xdd,0x19]);
  const cpu=new context.Z80({mem_read:a=>mem[a],mem_write:(a,v)=>{mem[a]=v;},io_read:()=>0,io_write:()=>{}});
  cpu.setState({...cpu.getState(),pc:0,ix:0xf7ba,d:0xff,e:0xfa});
  cpu.run_instruction();
  assert.equal(cpu.getState().ix,0xf7b4);
});
