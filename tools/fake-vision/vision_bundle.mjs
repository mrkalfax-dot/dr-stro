// A stand-in for the hand model, used only by tools/hand-test.py so the off-thread tracking path
// (worker start, frame transfer, results, fallback) can be tested without the real model.
export const FilesetResolver = { forVisionTasks: async () => ({ fake: true }) };
const POSE = [[.50,.80],[.42,.76],[.37,.70],[.34,.64],[.31,.59],[.45,.62],[.44,.54],[.43,.49],[.43,.45],[.50,.60],[.50,.51],[.50,.46],[.50,.42],[.55,.62],[.56,.54],[.57,.49],[.57,.45],[.59,.66],[.61,.60],[.62,.56],[.63,.52]];
export const HandLandmarker = {
  createFromOptions: async (fileset, opts) => {
    if (opts.delegate === 'FAILGPU') throw new Error('no gpu');
    return {
      close() {},
      detectForVideo(bitmap, ts) {
        const t = performance.now(); while (performance.now() - t < (self.__cost || 40));
        return { landmarks: [POSE.map(q => ({ x: q[0], y: q[1], z: 0 }))],
                 handednesses: [[{ categoryName: 'Right', score: 0.96 }]] };
      }
    };
  }
};
