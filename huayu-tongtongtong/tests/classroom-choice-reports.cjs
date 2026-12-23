require('./fixtures/anonymous-projection-current.cjs').run({guest:true}).catch(e=>{console.error(e);process.exitCode=1});
