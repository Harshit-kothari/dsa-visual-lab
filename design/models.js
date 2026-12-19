import {ranges} from './inputs.js';
import {extraModels} from './workshops.js';
import {objectviews} from './objectviews.js';
import {dataviews} from './dataviews.js';
import {systemviews} from './systemviews.js';
import {deeperviews} from './deeperviews.js';
import {advancedviews} from './advancedviews.js';
import {aiviews} from './aiviews.js';
import {paper} from './drawing.js';

export const models={...extraModels,...objectviews,...deeperviews,...dataviews,...advancedviews,...systemviews,...aiviews};

// The narrative uses the worked example. The model can also replay a variant.
// Each SVG is rebuilt from its own inputs so playback is safe to rewind.
export function renderModel(host,lesson,step,choice,animate,comparing=false){
  const spec=models[lesson.id],custom=typeof choice==='object';
  const value=custom?choice.value:spec.choices[choice];
  const g=paper(host,animate);
  g.comparing=comparing;
  const caption=spec.draw(g,value,step,step>=3,custom?choice.extra:undefined);
  const label=choice===0?lesson.steps[step].label:'Step '+(step+1);
  g.svg.setAttribute('aria-label',[spec.control,value,...(custom&&choice.extra!==undefined?[ranges[lesson.id][2],choice.extra]:[]),label,caption].join('. '));
  return caption;
}
