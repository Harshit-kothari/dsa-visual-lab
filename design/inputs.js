import {objectinputs} from './objectinputs.js';
import {datainputs} from './datainputs.js';
import {systeminputs} from './systeminputs.js';
import {extraInputs} from './workshops.js';

export const ranges={...objectinputs,...datainputs,...systeminputs,...extraInputs};

// A primary can be a bounded integer or an enumerated event. An optional
// second input changes the environment in which that event is replayed.
function read(value,min,max,fallback){
  if(min==='text'){
    const s=String(value??'').trim()||fallback;
    if(typeof s!=='string'||s.length>max||/[\u0000-\u001f]/.test(s))throw Error('Use up to '+max+' characters.');
    return s;
  }
  if(!/^-?\d+$/.test(String(value))||Number(value)<min||Number(value)>max)throw Error('Enter a whole number between '+min+' and '+max+'.');
  return Number(value);
}
export function validate(id,spec,value,extra){
  const [min,max,label,lo,hi,fallback]=ranges[id];
  if(min===null){
    if(!spec.choices.includes(value))throw Error('Choose an event.');
  }else value=read(value,min,max);
  return {value,extra:label?read(extra,lo,hi,fallback):undefined};
}
export function controls(id,spec,el,onChange){
  const [min,max,name,lo,hi,initial]=ranges[id],key='design-input-'+id;
  const editor=el('div','lab-editor'),row=el('div','lab-tools'),fields=el('div','lab-fields');
  const toggle=el('button','light','Custom input'),restore=el('button','light','Reset'),save=el('button','light','Save input');
  const status=el('small','lab-status'),presetLabel=el('label','model-input'),select=el('select');
  status.setAttribute('role','status');
  presetLabel.append(el('span','',spec.control),select);
  for(const [i,v] of spec.choices.entries())select.add(new Option(String(v),String(i)));
  if(min!==null)select.add(new Option('Custom','custom',false,false));
  function field(title,lower,upper,start){
    const label=el('label'),input=el('input');
    input.value=start;
    if(lower==='text')input.maxLength=upper;
    else{
      input.type='number';input.min=lower;input.max=upper;input.step=1;
      if(lower>=0)input.inputMode='numeric';
    }
    label.append(el('span','',title),input,el('small','',lower==='text'?'Up to '+upper+' characters':lower+' to '+upper));
    input.oninput=apply;
    input.onblur=()=>{if(lower==='text'&&!input.value.trim())input.value=start;};
    fields.append(label);
    return input;
  }
  const main=min===null?null:field(spec.control,min,max,spec.choices[0]);
  const second=name?field(name,lo,hi,initial):null;
  const buttons=el('div','input-actions');buttons.append(save,restore);
  fields.append(buttons,status);
  row.append(presetLabel,toggle);editor.append(row,fields);
  function expand(open){
    fields.hidden=!open;toggle.setAttribute('aria-expanded',String(open));
    toggle.textContent=open?'Hide inputs':'Custom input';
  }
  expand(false);
  toggle.onclick=()=>{if(!fields.hidden&&save.disabled){sync();apply();}expand(fields.hidden);};
  let current={value:spec.choices[0],extra:initial};
  function sync(){
    if(main)main.value=current.value;
    if(second)second.value=current.extra;
    const k=spec.choices.indexOf(current.value);
    select.value=k<0?'custom':String(k);
  }
  function apply(){
    let candidate;
    try{candidate=validate(id,spec,main?main.value:spec.choices[+select.value],second?.value);}
    catch(error){status.textContent=error.message+' Showing the last valid run.';status.classList.add('invalid');save.disabled=true;return;}
    save.disabled=false;status.classList.remove('invalid');status.textContent='';
    current=candidate;
    if(main){
      const index=spec.choices.indexOf(current.value);
      select.value=index<0?'custom':String(index);
    }
    onChange(current);
  }
  select.onchange=()=>{
    if(select.value==='custom'){expand(true);main.focus();main.select();return;}
    if(main)main.value=spec.choices[+select.value];
    apply();
  };
  save.onclick=()=>{
    sync();
    try{localStorage.setItem(key,JSON.stringify(current));status.textContent='Saved in this browser.';}
    catch{status.textContent='Storage unavailable. This run is temporary.';}
  };
  restore.onclick=()=>{
    try{localStorage.removeItem(key);}catch{}
    current={value:spec.choices[0],extra:initial};sync();apply();
    status.textContent='Original inputs restored.';
  };
  try{
    const saved=JSON.parse(localStorage.getItem(key));
    if(saved){current=validate(id,spec,saved.value,saved.extra);sync();expand(true);status.textContent='Restored saved input.';}
  }catch{}
  return {editor,initial:current};
}
