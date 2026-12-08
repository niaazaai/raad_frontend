export type PaperCover = { src:string; width:number; height:number };

export const paperCovers:Record<string,PaperCover> = {
  AA: { src:'/assets/papers/aa.png', width:1254, height:1254 },
  AAA: { src:'/assets/papers/aaa.png', width:1199, height:1312 },
  AFM: { src:'/assets/papers/afm.png', width:1199, height:1312 },
  APM: { src:'/assets/papers/apm.png', width:1222, height:1287 },
  ATX: { src:'/assets/papers/atx.png', width:1199, height:1312 },
  BT: { src:'/assets/papers/bt.jpeg', width:1429, height:1071 },
  FA: { src:'/assets/papers/fa.jpeg', width:1429, height:1071 },
  FA1: { src:'/assets/papers/fa1.jpeg', width:1429, height:1071 },
  FM: { src:'/assets/papers/fm.jpeg', width:1432, height:955 },
  FR: { src:'/assets/papers/fr.png', width:1254, height:1254 },
  LW: { src:'/assets/papers/lw.jpeg', width:1429, height:1071 },
  MA: { src:'/assets/papers/ma.jpeg', width:1429, height:1071 },
  MA1: { src:'/assets/papers/ma1.jpeg', width:1429, height:1071 },
  PM: { src:'/assets/papers/pm.jpeg', width:1432, height:955 },
  SBL: { src:'/assets/papers/sbl.jpeg', width:1432, height:955 },
  SBR: { src:'/assets/papers/sbr.jpeg', width:1432, height:955 },
  TX: { src:'/assets/papers/tx.jpeg', width:1432, height:955 },
};

// These FIA subjects share illustrations with the closest supplied cover. Render their
// own code and title over the illustration so students never see another paper's label.
export const fiaCoverMatches:Record<string,{ illustration:string; lines:[string,string] }> = {
  FA2:{illustration:'FA1',lines:['Maintaining','Financial Records']},
  MA2:{illustration:'MA1',lines:['Managing Costs','and Finance']},
  FBT:{illustration:'BT',lines:['Business and','Technology']},
  FMA:{illustration:'MA',lines:['Management','Accounting']},
  FFA:{illustration:'FA',lines:['Financial','Accounting']},
};
