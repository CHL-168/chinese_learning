// Network-isolated prep_drafts transport contract for browser fixtures.
// A save is optimistic by exact ID/revision and a read returns the entire
// acknowledged snapshot, just like the private teacher draft RPC.
const assert=require('node:assert/strict');
module.exports=function fixturePrepDrafts(){
 const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';let revision=0,snapshot=null;
 return {
  respond(x){
   if(x.p_action==='save'){
    assert.equal(x.p_id,revision?id:null);assert.equal(x.p_revision,revision||null);
    assert(x.p_data&&x.p_data.unit&&x.p_data.controls);assert.equal(x.p_data.saved,false);
    assert.equal(x.p_data.durablePrep,undefined,'private revision is envelope metadata, not draft payload');
    snapshot=structuredClone(x.p_data);return {id,revision:++revision};
   }
   if(x.p_action==='read'){assert.equal(x.p_id,id);assert(snapshot);return {id,revision,snapshot:structuredClone(snapshot)};}
   if(x.p_action==='list')return {items:snapshot?[{id,revision,title:snapshot.unit.title,step:snapshot.step||1}]:[]};
   throw Error('Unexpected mock prep_drafts action: '+x.p_action);
  },
  get revision(){return revision;},
  get snapshot(){return structuredClone(snapshot);}
 };
};
