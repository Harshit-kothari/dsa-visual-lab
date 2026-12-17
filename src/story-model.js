// Scene checks are separate from solving the algorithm. In particular this
// module never predicts the final water capacity in order to draw a lesson.
const phases = new Set(['setup','left-scan','right-scan','settle','layer','stack','complete']);
function requireStory(condition,message) { if(!condition) throw new Error(message); }

export function dryRainStory(height) {
  requireStory(Array.isArray(height)&&height.every(value=>Number.isFinite(value)&&value>=0),'Rain scene needs nonnegative heights.');
  return {type:'rainwater',phase:'setup',water:height.map(()=>0),settled:height.map(()=>false),current:null,active:[],left:null,right:null,total:0};
}

/** Validate only the claimed current state; never calculate unseen final fill. */
export function validateRainStory(story,height,{previous,expectedTotal}={}) {
  requireStory(Array.isArray(height),'Rain scene heights must be an array.');
  const n=height.length;
  requireStory(story?.type==='rainwater'&&phases.has(story.phase),'Unknown rain scene state.');
  requireStory(Array.isArray(story.water)&&story.water.length===n&&story.water.every(value=>Number.isSafeInteger(value)&&value>=0),'Water must contain one nonnegative integer amount per column.');
  requireStory(Array.isArray(story.settled)&&story.settled.length===n&&story.settled.every(value=>typeof value==='boolean'),'Settled flags must match the columns.');
  const validIndex=value=>Number.isInteger(value)&&value>=0&&value<n;
  requireStory(story.current===null||validIndex(story.current),'The active column does not exist.');
  requireStory(Array.isArray(story.active)&&story.active.every(validIndex),'Rain scene active columns are invalid.');
  for(const key of ['left','right']) requireStory(story[key]===null||(Number.isInteger(story[key])&&story[key]>=-1&&story[key]<=n),'A wall pointer is outside the supported boundary positions.');
  const total=story.water.reduce((sum,value)=>sum+value,0);
  requireStory(story.total===total,'Claimed total differs from the visible water.');
  if(previous){
    requireStory(previous.water.length===n,'Compared scenes have different elevation maps.');
    for(let i=0;i<n;i++){
      requireStory(story.water[i]>=previous.water[i],'Proved water cannot disappear between steps.');
      if(previous.settled[i]) requireStory(story.settled[i]&&story.water[i]===previous.water[i],'A settled column was changed later.');
    }
    if(story.added!==undefined) requireStory(story.added===total-previous.total,'The added-water label differs from the visible change.');
  }
  if(story.phase==='setup') requireStory(total===0&&story.settled.every(value=>!value),'The initial pool must be dry and undecided.');
  if(story.phase==='complete') requireStory(story.settled.every(Boolean),'A complete pool must settle every column.');
  if(expectedTotal!==undefined) requireStory(total===expectedTotal,'The finished scene differs from the computed answer.');
  return story;
}

export function rainSummary(story) {
  return {total:story.total,settledColumns:story.settled.filter(Boolean).length,filledColumns:story.water.filter(value=>value>0).length,activeColumns:[...story.active]};
}
