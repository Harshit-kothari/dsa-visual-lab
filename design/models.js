import {objectviews} from './objectviews.js';
import {dataviews} from './dataviews.js';
import {systemviews} from './systemviews.js';
import {deeperviews} from './deeperviews.js';
import {advancedviews} from './advancedviews.js';
import {aiviews} from './aiviews.js';
import {paper} from './drawing.js';

export const models={...objectviews,...deeperviews,...dataviews,...advancedviews,...systemviews,...aiviews};

// The narrative uses the worked example. The model can also replay a variant.
// Each SVG is rebuilt from its own inputs so playback is safe to rewind.
export function renderModel(host,lesson,step,choice,animate){
  const spec=models[lesson.id],value=spec.choices[choice];
  const g=paper(host,animate);
  const caption=spec.draw(g,value,step,step>=3);
  g.svg.setAttribute('aria-label',[spec.control,value,lesson.steps[step].label,caption].join('. '));
  return caption;
}
