// Next five pending problems in the pinned distinct-company priority queue.
// Independent teaching algorithms; no downloaded editorial or executable code.
const requireValue = (condition, message) => { if (!condition) throw new Error(message); };
function integer(value, name, low = 0, high = 10000) { requireValue(Number.isSafeInteger(value) && value >= low && value <= high, `${name} must be an integer from ${low} through ${high}.`); return value; }
function array(value, name = 'nums', max = 30) { requireValue(Array.isArray(value) && value.length <= max, `${name} must be an array of at most ${max} values.`); return value.map(x => integer(x, name, -10000, 10000)); }
function text(value, name = 's', max = 100) { requireValue(typeof value === 'string' && [...value].length <= max, `${name} must contain at most ${max} characters.`); return value; }
function A(id, name, time, space, idea, steps, run) { return { id, name, time, space, idea, steps: steps.split('|'), sourceCode: run.toString(), run }; }
function P(id, title, difficulty, category, goal, input, fields, output, notes, approaches, tests, questions) {
  return {id,title,difficulty,category,summary:goal,input,sourceQuestion:`https://leetcode.com/problems/${id}/`,statement:{goal,input:Object.entries(fields).map(([name,description])=>({name,description})),output,notes},approaches,tests,questions:questions.map(([question,answer])=>({question,answer}))};
}
const frame = (emit, line, message, arrays, vars = {}, story) => emit({line,message,arrays,vars,...(story?{story}:{})});
function parentheses(s) { s=text(s);requireValue(/^[()]*$/.test(s),'Use only opening and closing parentheses.');return s; }

const validSpan = P('longest-valid-parentheses','Longest Valid Parentheses','Hard','Stack',
  'Find the length of the longest contiguous part of a parentheses string in which every opening bracket has a matching later closing bracket.',
  {s:')()())'}, {s:'A string made only of opening and closing parentheses.'}, 'The maximum length of a well-formed contiguous parentheses substring.', ['A subsequence with skipped characters is not a contiguous answer.'], [
    A('index-stack','Stack of unmatched boundary indices','O(n)','O(n)','An unmatched closing bracket resets the boundary. A matched closing bracket measures back to the last remaining unmatched index.',
      'Start with boundary index -1|Push each opening index|Pop for a closing bracket; reset an empty boundary|Measure the valid suffix and keep its longest length',({s},emit)=>{
        s=parentheses(s);const stack=[-1];let best=0,bestSpan=[];
        frame(emit,0,'The imaginary boundary lies just before the string.',{characters:[...s],stack},{best},{type:'bracket-span',current:-1,candidate:[],bestSpan});
        for(let i=0;i<s.length;i++){
          let candidate=[];
          if(s[i]==='(')stack.push(i);
          else{stack.pop();if(!stack.length)stack.push(i);else{candidate=[stack.at(-1)+1,i];const length=i-stack.at(-1);if(length>best){best=length;bestSpan=candidate.slice();}}}
          frame(emit,s[i]==='('?1:3,candidate.length?'This closing bracket completes a valid suffix after the remaining boundary.':'Keep an unmatched opening or reset the closing boundary.',{characters:[...s],stack},{best,boundary:stack.at(-1)},{type:'bracket-span',current:i,candidate,bestSpan});
        }return best;
      }),
    A('ending-dp','Length of the valid substring ending here','O(n)','O(n)','A closing bracket can attach to the opening just before the previous valid suffix, and can then join an earlier valid block.',
      'Create a zero length for every ending position|For a closing bracket jump over the previous valid suffix|If the preceding character opens, join it and an earlier block|Keep the largest ending length',({s},emit)=>{
        s=parentheses(s);const dp=Array(s.length).fill(0);let best=0,bestSpan=[];
        for(let i=0;i<s.length;i++){let candidate=[],opening=-1;if(s[i]===')'){const previous=i?dp[i-1]:0;opening=i-previous-1;if(opening>=0&&s[opening]==='('){dp[i]=previous+2+(opening>0?dp[opening-1]:0);candidate=[i-dp[i]+1,i];if(dp[i]>best){best=dp[i];bestSpan=candidate.slice();}}}frame(emit,2,'Only a matching opening before the previous valid block can extend this suffix.',{characters:[...s],endingLengths:dp},{best,opening},{type:'bracket-span',current:i,candidate,bestSpan});}return best;
      })
  ],[{input:{s:')()())'},expected:4},{input:{s:'(()'},expected:2},{input:{s:''},expected:0},{input:{s:'()(())'},expected:6},{input:{s:'(((('},expected:0}], [
    ['Why is -1 put on the stack first?','It is the boundary immediately before a valid substring beginning at index zero.'],
    ['What does an unmatched closing bracket change?','No valid contiguous substring can cross it, so it becomes the new boundary.'],
    ['Why does the DP jump over the previous valid suffix?','Its possible matching opening must occur just before that entire already-matched block.']
  ]);

function binaryMatrix(matrix) {requireValue(Array.isArray(matrix)&&matrix.length<=8&&matrix.every(Array.isArray),'Use a binary matrix of at most eight rows.');const width=matrix[0]?.length||0;requireValue(width<=8&&matrix.every(row=>row.length===width),'Use a rectangular matrix of at most eight columns.');return matrix.map(row=>row.map(value=>{requireValue([0,1,'0','1'].includes(value),'Matrix cells must be zero or one.');return Number(value);}));}
const square = P('maximal-square','Maximal Square','Medium','2-D Dynamic Programming',
  'Find the area of the largest axis-aligned square containing only one-valued cells in a rectangular binary matrix.',
  {matrix:[['1','0','1','0','0'],['1','0','1','1','1'],['1','1','1','1','1'],['1','0','0','1','0']]}, {matrix:'A rectangular binary grid, with each cell given as 0/1 or "0"/"1".'}, 'The number of cells in the largest all-one square, or zero when none exists.', ['The highlighted candidate is a square, not an arbitrary connected land shape.'], [
    A('corner-dp','Largest square ending at each corner','O(rows × columns)','O(rows × columns)','A one-valued corner can extend only the smallest square already established above, left and diagonally above-left.',
      'Create a padded zero boundary around the DP table|At a one cell use one plus the smallest of its three earlier neighbors|Record the largest proved side length and its corner|Return the square of that side length',({matrix},emit)=>{
        const grid=binaryMatrix(matrix),rows=grid.length,cols=grid[0]?.length||0,dp=Array.from({length:rows+1},()=>Array(cols+1).fill(0));let best=0,bestSquare=null;
        for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){if(grid[r][c])dp[r+1][c+1]=1+Math.min(dp[r][c+1],dp[r+1][c],dp[r][c]);const side=dp[r+1][c+1],candidate=side?{row:r-side+1,column:c-side+1,side}:null;if(side>best){best=side;bestSquare=candidate;}emit({line:2,message:side?'The three earlier neighbors certify this square’s side length.':'A zero cell cannot be the filled corner of a square.',matrix:grid,arrays:{cornerLengths:dp.slice(1).map(row=>row.slice(1))},vars:{row:r,column:c,side,bestArea:best*best},story:{type:'square-tiles',candidate,bestSquare,current:[r,c]}});}return best*best;
      }),
    A('grow-and-check','Grow squares and inspect every cell','O(rows × columns × min(rows,columns)³)','O(1) algorithm workspace','Try each top-left corner and increasing side length. A failed square makes every larger square from that corner fail.',
      'Choose a possible top-left corner|Grow the candidate by one row and column|Inspect every cell; stop growing when a zero is found|Keep the area of the largest completely checked square',({matrix},emit)=>{
        const grid=binaryMatrix(matrix),rows=grid.length,cols=grid[0]?.length||0;let best=0,bestSquare=null;
        for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)for(let side=1;r+side<=rows&&c+side<=cols;side++){let valid=true;for(let i=r;i<r+side&&valid;i++)for(let j=c;j<c+side;j++)if(!grid[i][j]){valid=false;break;}const candidate={row:r,column:c,side};if(valid&&side>best){best=side;bestSquare=candidate;}emit({line:2,message:valid?'Every cell in this candidate has now been checked.':'This candidate includes a zero, so larger squares from this corner cannot work.',matrix:grid,vars:{row:r,column:c,side,valid,bestArea:best*best},story:{type:'square-tiles',candidate,bestSquare,current:[r,c],valid}});if(!valid)break;}return best*best;
      })
  ],[{input:{matrix:[['1','0','1','0','0'],['1','0','1','1','1'],['1','1','1','1','1'],['1','0','0','1','0']]},expected:4},{input:{matrix:[[1,1],[1,1]]},expected:4},{input:{matrix:[[0,0]]},expected:0},{input:{matrix:[]},expected:0},{input:{matrix:[[]]},expected:0}], [
    ['Why take the minimum of three neighboring side lengths?','The new square is limited by the shortest supported edge and its filled diagonal interior.'],
    ['Why is the answer side × side?','The problem asks for area, and every square has equal row and column lengths.'],
    ['Can a larger square from the same corner recover after a zero is found?','No. That zero remains inside every larger candidate from that corner.']
  ]);

const reverseWords = P('reverse-words-in-a-string','Reverse Words in a String','Medium','Two Pointers',
  'Reverse the order of the words in a string and return them separated by single spaces, with no leading or trailing space.',
  {s:'  the sky is blue  '}, {s:'Text containing words and ASCII spaces. Other characters remain inside their word.'}, 'The words in reverse order with normalized single ASCII spaces.', ['This lab uses ASCII space separators and preserves all other Unicode characters inside words.'], [
    A('word-buffer','Collect words and reverse their order','O(n)','O(n)','Read complete words first, then build the answer from the end of that word list.',
      'Split on ASCII spaces and discard empty pieces|Visit the words from last to first|Join the collected words with single spaces|Return the normalized reversed sentence',({s},emit)=>{
        s=text(s);const words=s.split(' ').filter(Boolean),out=[];for(let i=words.length-1;i>=0;i--){out.push(words[i]);frame(emit,1,'Move this complete word onto the departure train.',{words,result:out},{current:i},{type:'word-train',order:words.map((_,j)=>j),output:out.slice(),current:i});}return out.join(' ');
      }),
    A('reverse-characters','Reverse the character buffer, then each word','O(n)','O(n) lab working buffer','Reverse the full normalized character sequence, then reverse each word to restore its internal character order.',
      'Compact spaces in a working character buffer|Reverse the complete character sequence|Reverse the characters inside each word|Return the buffer joined as a sentence',({s},emit)=>{
        s=text(s);const original=s.split(' ').filter(Boolean),chars=[...original.join(' ')];chars.reverse();frame(emit,1,'The entire buffer reverses; each word is temporarily backward.',{characters:chars,words:original},{phase:'whole-buffer'},{type:'word-train',characters:chars.slice(),output:[],current:-1});
        let start=0;for(let end=0;end<=chars.length;end++)if(end===chars.length||chars[end]===' '){let left=start,right=end-1;while(left<right){[chars[left],chars[right]]=[chars[right],chars[left]];left++;right--;}frame(emit,2,'Restore this word’s characters inside the reversed sentence.',{characters:chars,words:original},{start,end:end-1},{type:'word-train',characters:chars.slice(),output:chars.slice(0,end).join('').split(' ').filter(Boolean),current:start});start=end+1;}return chars.join('');
      })
  ],[{input:{s:'  the sky is blue  '},expected:'blue is sky the'},{input:{s:'a good   example'},expected:'example good a'},{input:{s:''},expected:''},{input:{s:'  '},expected:''},{input:{s:'😀 hello'},expected:'hello 😀'}], [
    ['Are the letters within each final word reversed?','No. Only word order changes; each word keeps its own character order.'],
    ['Why discard empty pieces after splitting?','Consecutive or edge spaces must not produce empty words in the answer.'],
    ['Why reverse each word after reversing the whole character buffer?','The first reversal changes both word order and character order; local reversals restore each word while keeping the new word order.']
  ]);

function rotationInput(input) {const nums=array(input.nums,'nums',24);integer(input.k,'k',0,1000);return {nums,k:nums.length?input.k%nums.length:0};}
const rotate = P('rotate-array','Rotate Array','Medium','Two Pointers',
  'Rotate an integer array to the right by k positions, wrapping values from the end back to the beginning.',
  {nums:[1,2,3,4,5,6,7],k:3}, {nums:'The integer sequence, including possible repeated values.',k:'The nonnegative number of positions to rotate right.'}, 'The rotated array with every original value preserved exactly once.', ['A full lap does not change the array. The lab keeps a working copy to preserve the caller’s input.'], [
    A('three-reversals','Reverse all, then reverse the two parts','O(n)','O(1) algorithm workspace; O(n) lab identity tracking','After reversing everything, reverse the first k and remaining n-k positions to restore the internal order of the two moved blocks.',
      'Reduce k modulo the array length|Reverse the whole working array|Reverse its first k and its remaining n-k positions|Return the right-rotated array',(input,emit)=>{
        const {nums,k}=rotationInput(input),order=nums.map((_,i)=>i);function reverse(left,right,phase){while(left<right){[nums[left],nums[right]]=[nums[right],nums[left]];[order[left],order[right]]=[order[right],order[left]];frame(emit,phase==='all'?1:2,'Swap these two seats while reversing the current block.',{nums},{left,right,k},{type:'rotation-wheel',order:order.slice(),active:[left,right],phase});left++;right--;}}
        reverse(0,nums.length-1,'all');reverse(0,k-1,'front');reverse(k,nums.length-1,'back');return nums;
      }),
    A('cycle-replacements','Carry one value around each index cycle','O(n)','O(1) algorithm workspace; O(n) lab identity tracking','Repeatedly move the carried value to index (current+k) modulo n until a cycle closes, then begin an untouched cycle.',
      'Reduce k modulo n and start an unvisited cycle|Move the carried value to its destination seat|Carry the displaced value until the cycle closes|Repeat until every value has moved',(input,emit)=>{
        const {nums,k}=rotationInput(input),order=nums.map((_,i)=>i);if(!nums.length||!k)return nums;let moved=0;
        for(let start=0;moved<nums.length;start++){let current=start,carried=nums[start],carriedId=order[start];order[start]=null;do{const next=(current+k)%nums.length,displaced=nums[next],displacedId=order[next];nums[next]=carried;order[next]=carriedId;carried=displaced;carriedId=displacedId;moved++;frame(emit,1,'The carried item lands; the displaced item becomes the next passenger.',{nums},{current,next,moved,k,carried},{type:'rotation-wheel',order:order.slice(),active:[next],carriedId,phase:'cycle'});current=next;}while(current!==start);}return nums;
      }),
    A('destination-buffer','Write each item to its destination in a buffer','O(n)','O(n)','Each original index has one destination, (i+k) modulo n, so a separate result can be filled directly.',
      'Allocate an empty result buffer|For every original index compute (i+k) modulo n|Write its value and identity into that destination|Return the completed buffer',(input,emit)=>{
        const {nums,k}=rotationInput(input),out=Array(nums.length).fill(null),order=Array(nums.length).fill(null);for(let i=0;i<nums.length;i++){const next=(i+k)%nums.length;out[next]=nums[i];order[next]=i;frame(emit,2,'Place this original item directly into its final destination seat.',{original:nums,nums:out},{current:i,next,k},{type:'rotation-wheel',order:order.slice(),active:[next],phase:'buffer'});}return out;
      })
  ],[{input:{nums:[1,2,3,4,5,6,7],k:3},expected:[5,6,7,1,2,3,4]},{input:{nums:[-1,-100,3,99],k:2},expected:[3,99,-1,-100]},{input:{nums:[],k:5},expected:[]},{input:{nums:[1,1,2],k:4},expected:[2,1,1]},{input:{nums:[1,2],k:0},expected:[1,2]}], [
    ['Why reduce k modulo n?','Every n moves makes one complete lap and leaves the same ordering.'],
    ['What distinguishes a cycle from the whole array?','Repeated destination jumps may return to the starting index before visiting every seat, so other cycles must also be processed.'],
    ['Why keep original identities when values repeat?','Equal values are different items; identities make their movement visible without pretending one duplicated value has moved twice.']
  ]);

function jobsInput(input) {const starts=array(input.startTime,'startTime',24),ends=array(input.endTime,'endTime',24),profits=array(input.profit,'profit',24);requireValue(starts.length===ends.length&&ends.length===profits.length,'The three job arrays must have equal lengths.');return starts.map((start,id)=>{requireValue(start>=0&&ends[id]>start&&profits[id]>=0,'Each job needs 0 <= start < end and a nonnegative profit.');return {id,start,end:ends[id],profit:profits[id]};});}
const jobs = P('maximum-profit-in-job-scheduling','Maximum Profit in Job Scheduling','Hard','1-D Dynamic Programming',
  'Choose a collection of nonoverlapping jobs that earns the greatest total profit. A job may start exactly when an earlier job ends.',
  {startTime:[1,2,3,3],endTime:[3,4,5,6],profit:[50,10,40,70]}, {startTime:'Job start times, with one entry for each job.',endTime:'Corresponding end times, each strictly later than its start.',profit:'Nonnegative profits corresponding to the same job indices.'}, 'The greatest total profit of any compatible job selection.', ['Jobs use half-open intervals: an end time equal to the next start time is compatible. Chosen witness paths shown by the lab require extra teaching storage.'], [
    A('end-time-dp','End-time ordering with binary-search compatibility','O(n log n)','O(n) core DP; extra lab witness storage','A prefix either skips its final job or takes it after the best prefix ending no later than its start.',
      'Sort jobs by increasing end time|Find how many earlier jobs end no later than the current start|Compare skipping with taking this job after that compatible prefix|Return the best value for the complete prefix',(input,emit)=>{
        const jobs=jobsInput(input).sort((a,b)=>a.end-b.end||a.id-b.id),dp=Array(jobs.length+1).fill(0),paths=Array.from({length:jobs.length+1},()=>[]);
        for(let i=1;i<=jobs.length;i++){const job=jobs[i-1];let left=0,right=i-1;while(left<right){const mid=Math.floor((left+right)/2);if(jobs[mid].end<=job.start)left=mid+1;else right=mid;}const compatible=left,take=job.profit+dp[compatible];if(take>dp[i-1]){dp[i]=take;paths[i]=[...paths[compatible],job.id];}else{dp[i]=dp[i-1];paths[i]=paths[i-1].slice();}frame(emit,2,'Compare the complete compatible take choice with the best skipped prefix.',{bestPrefix:dp},{current:i-1,compatible,take,skip:dp[i-1],best:dp[i]},{type:'job-timeline',jobs,active:job.id,chosen:paths[i],settled:i,order:'end'});}return dp.at(-1);
      }),
    A('start-time-memo','Memoized take-or-skip search in start order','O(n log n)','O(n) core memo and recursion; extra lab witnesses','Taking a job jumps to the first job starting at or after its end; skipping advances to the next start-ordered job.',
      'Sort jobs by increasing start time|Memoize the best profit beginning at each position|Compare taking the job and jumping with skipping it|Return the cached result from position zero',(input,emit)=>{
        const jobs=jobsInput(input).sort((a,b)=>a.start-b.start||a.id-b.id),memo=new Map(),paths=new Map();
        function best(i){if(i===jobs.length)return 0;if(memo.has(i))return memo.get(i);let left=i+1,right=jobs.length;while(left<right){const mid=Math.floor((left+right)/2);if(jobs[mid].start<jobs[i].end)left=mid+1;else right=mid;}const next=left,take=jobs[i].profit+best(next),skip=best(i+1),value=Math.max(take,skip);memo.set(i,value);paths.set(i,take>skip?[jobs[i].id,...(paths.get(next)||[])]:[...(paths.get(i+1)||[])]);frame(emit,2,'Both suffix choices are now known, so cache this take-or-skip decision.',{knownStarts:[...memo.keys()],bestSuffix:[...memo.values()]},{current:i,next,take,skip,best:value},{type:'job-timeline',jobs,active:jobs[i].id,chosen:paths.get(i),settled:[...memo.keys()],order:'start'});return value;}
        return best(0);
      })
  ],[{input:{startTime:[1,2,3,3],endTime:[3,4,5,6],profit:[50,10,40,70]},expected:120},{input:{startTime:[1,2,3,4,6],endTime:[3,5,10,6,9],profit:[20,20,100,70,60]},expected:150},{input:{startTime:[],endTime:[],profit:[]},expected:0},{input:{startTime:[1,1,1],endTime:[2,3,4],profit:[5,6,4]},expected:6},{input:{startTime:[1,2],endTime:[2,3],profit:[5,7]},expected:12}], [
    ['Why can an end time equal the next start time?','The intervals are half-open; finishing one job at that time leaves the next job’s start available.'],
    ['Why is choosing the highest-profit individual job insufficient?','Several compatible smaller jobs may earn more together than one large overlapping job.'],
    ['What does a cached suffix or prefix value guarantee?','It is the best compatible total for that entire already-evaluated subproblem, so later decisions can reuse it.']
  ]);

export const packs = [validSpan,square,reverseWords,rotate,jobs];
