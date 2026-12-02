exports.entry = "import {visualIdentityStudy} from '../balance/visualIdentityStudy'; window.visualIdentityStudy = visualIdentityStudy;";
exports.inspect = function inspectVisualIdentity() {
  const result = window.visualIdentityStudy((width,height) => Object.assign(document.createElement('canvas'),{width,height}));
  return {...result,fatal:__game.crash().fatal};
};
