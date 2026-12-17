import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {packs} from '../src/packs/foundations-windows.js';
import {execute} from '../src/trace.js';
import {dryRainStory,validateRainStory,rainSummary} from '../src/story-model.js';

const pack=packs.find(item=>item.id==='trapping-rain-water');
function capacity(height){return height.map((value,i)=>Math.min(Math.max(0,...height.slice(0,i+1)),Math.max(0,...height.slice(i)))-value);}
function checkRun(approach,height){
  const result=execute(pack,approach.id,{height}),stories=result.frames.filter(frame=>frame.story).map(frame=>frame.story);
  assert.ok(stories.length>=2,approach.id);
  assert.equal(stories[0].phase,'setup');assert.deepEqual(stories[0].water,height.map(()=>0));
  let previous;
  for(const frame of result.frames.filter(frame=>frame.story)){
    const story=frame.story;
    validateRainStory(story,height,{previous});
    assert.equal(story.total,frame.vars.total,'Displayed algorithm total agrees with visible water');
    if(previous)for(let i=0;i<height.length;i++)if(story.water[i]>previous.water[i]){
      assert.ok(['settle','layer'].includes(story.phase),'Water only grows at an algorithm fill decision');
      assert.ok(story.active.includes(i),'Every growing column belongs to this step');
    }
    previous=story;
  }
  const final=stories.at(-1),expected=capacity(height);
  assert.equal(final.phase,'complete');assert.deepEqual(final.water,expected,`${approach.id}: cell volumes`);
  validateRainStory(final,height,{expectedTotal:result.answer});
  assert.equal(result.answer,expected.reduce((sum,value)=>sum+value,0));
  return {result,stories};
}

test('all four rainwater methods fill actual column volumes on fixtures and boundaries',()=>{
  assert.equal(pack.approaches.length,4);
  const inputs=[[],[0],[7],[0,0],[1,2,3,4],[4,3,2,1],[3,0,3],[3,0,1,0,3],[5,3,4,0,5],[2,0,2,0,2],pack.input.height];
  for(const approach of pack.approaches)for(const height of inputs)checkRun(approach,height);
});

test('survey frames remain dry for unproved columns and two-pointer fill precedes movement',()=>{
  for(const id of ['prefix-suffix','brute-force']){
    const approach=pack.approaches.find(item=>item.id===id),{stories}=checkRun(approach,[3,0,3]);
    for(const story of stories.filter(story=>story.phase.endsWith('scan')))for(let i=0;i<story.water.length;i++)if(!story.settled[i])assert.equal(story.water[i],0);
  }
  const {stories}=checkRun(pack.approaches.find(item=>item.id==='two-pointers'),[3,0,3]);
  const fills=stories.filter(story=>story.phase==='settle');
  assert.equal(fills.length,3);
  for(const story of fills){assert.ok(story.current===story.left||story.current===story.right);assert.ok(story.settled[story.current]);}
  assert.equal(fills.find(story=>story.current===1).water[1],3);
});

test('stack basins fill layer by layer without double counting or early settlement',()=>{
  const {stories}=checkRun(pack.approaches.find(item=>item.id==='monotonic-stack'),[3,0,1,0,3]);
  const layers=stories.filter(story=>story.phase==='layer');
  assert.ok(layers.length>=3);
  assert.deepEqual(layers.at(-1).water,[0,3,2,3,0]);
  assert.ok(stories.filter(story=>story.phase!=='complete').every(story=>story.settled.every(value=>!value)));
  for(const story of layers)assert.equal(story.added,story.active.length*(story.leftMax===undefined?0:Math.min(story.leftMax,story.rightMax)-[3,0,1,0,3][story.current]));
});

test('rain scene traces agree with an independent oracle on generated elevation maps',()=>{
  let seed=1701;const random=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n;};
  for(let trial=0;trial<150;trial++){
    const height=Array.from({length:random(14)},()=>random(10));
    for(const approach of pack.approaches)checkRun(approach,height);
  }
});

test('scene validation rejects future fill, mismatched totals and mutation of settled columns',()=>{
  const dry=dryRainStory([2,0,2]);assert.equal(validateRainStory(dry,[2,0,2]),dry);
  assert.throws(()=>validateRainStory({...dry,water:[0,2,0],total:2},[2,0,2]),/initial pool/);
  assert.throws(()=>validateRainStory({...dry,total:1},[2,0,2]),/Claimed total/);
  const settled={...dry,phase:'settle',water:[0,2,0],settled:[false,true,false],total:2};
  assert.throws(()=>validateRainStory({...settled,water:[0,3,0],total:3},[2,0,2],{previous:settled}),/settled column/);
  assert.deepEqual(rainSummary(settled),{total:2,settledColumns:1,filledColumns:1,activeColumns:[]});
});

test('story frames are independent snapshots and do not change after the run ends',()=>{
  for(const approach of pack.approaches){
    const frames=[];approach.run({height:[3,0,3]},frame=>frames.push(frame));
    const stories=frames.filter(frame=>frame.story).map(frame=>frame.story);
    assert.deepEqual(stories[0].water,[0,0,0]);
    assert.equal(stories[0].settled.filter(Boolean).length,0);
    assert.notEqual(stories[0].water,stories.at(-1).water);
  }
});

test('every bundled problem has a unique authored narrative and a tailored prediction prompt',()=>{
  const catalog=JSON.parse(readFileSync(new URL('../data/catalog.json',import.meta.url),'utf8'));
  const narratives=JSON.parse(readFileSync(new URL('../data/story-profiles.json',import.meta.url),'utf8'));
  assert.equal(narratives.schemaVersion,1);
  assert.match(narratives.scope,/not a claim that a bespoke renderer is implemented/);
  assert.deepEqual(Object.keys(narratives.profiles).sort(),catalog.map(problem=>problem.id).sort());
  const identities=new Set(),predictions=new Set();
  for(const profile of Object.values(narratives.profiles)){
    assert.equal(profile.status,'authored-profile');
    assert.ok(profile.identity.length>5);assert.ok(profile.focus.length>40);
    assert.match(profile.prediction,/\?$/);assert.ok(profile.actors.length>=2);
    identities.add(profile.identity);predictions.add(profile.prediction);
  }
  assert.equal(identities.size,150);assert.equal(predictions.size,150);
});
