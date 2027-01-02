const fs=require('node:fs'),path=require('node:path');
const src=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const marketData={base:JSON.parse(src('data/guided/gameData.multimodal.json')),levels:[1,2,3].map(i=>JSON.parse(src('data/campaign/levels/level'+i+'.json')))};
process.stdout.write(['commercial-engine.js','expert/engine.js','campaign-multimodal-engine.js','v5/course.js','v5/engine.js','v5/classroom.js'].map(src).join('\n;\n')+'\nconst marketData='+JSON.stringify(marketData)+';\n'+src('server/edge.js'));
