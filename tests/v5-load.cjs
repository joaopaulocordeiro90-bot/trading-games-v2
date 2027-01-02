require('../commercial-engine');require('../expert/engine');
globalThis.TGMulti=require('../campaign-multimodal-engine');require('../v5/course');require('../v5/engine');
module.exports={base:require('../data/guided/gameData.multimodal.json'),levels:[1,2,3].map(i=>require('../data/campaign/levels/level'+i+'.json'))};
