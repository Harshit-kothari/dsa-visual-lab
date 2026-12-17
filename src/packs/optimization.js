import {packs as oneDimensional} from './optimization-dp1.js';
import {packs as twoDimensional} from './optimization-dp2.js';
import {packs as greedyAndIntervals} from './optimization-greedy.js';
import {packs as geometryAndBits} from './optimization-extras.js';
import {extendOptimization} from './optimization-variants.js';
import {extendOptimization2} from './optimization-variants2.js';
import {extendOptimization3} from './optimization-variants3.js';
import {extendOptimization4} from './optimization-variants4.js';

export const packs=[...oneDimensional,...twoDimensional,...greedyAndIntervals,...geometryAndBits];

// A mapping means the bundled algorithm genuinely implements this audited
// technique. Other local approaches remain available without claiming source coverage.
const sourceApproaches={
 'climbing-stairs':{table:'Dynamic Programming (Bottom-Up)',memo:'Dynamic Programming (Top-Down)'},
 'min-cost-climbing-stairs':{table:'Dynamic Programming (Bottom-Up)',rolling:'Dynamic Programming (Space Optimized)'},
 'house-robber':{rolling:'Dynamic Programming (Space Optimized)',memo:'Dynamic Programming (Top-Down)'},
 'house-robber-ii':{split:'Dynamic Programming (Space Optimized)',memo:'Dynamic Programming (Top-Down)'},
 'longest-palindromic-substring':{centers:'Two Pointers',table:'Dynamic Programming'},
 'palindromic-substrings':{centers:'Two Pointers',table:'Dynamic Programming'},
 'decode-ways':{table:'Dynamic Programming (Bottom-Up)',memo:'Dynamic Programming (Top-Down)'},
 'coin-change':{table:'Dynamic Programming (Bottom-Up)',bfs:'Breadth First Search'},
 'maximum-product-subarray':{extremes:"Kadane's Algorithm",enumerate:'Brute Force'},
 'word-break':{table:'Dynamic Programming (Hash Set)',memo:'Dynamic Programming (Top-Down)'},
 'longest-increasing-subsequence':{tails:'Dynamic Programming + Binary Search'},
 'partition-equal-subset-sum':{'subset-table':'Dynamic Programming (Space Optimized)','reachable-set':'Dynamic Programming (Hash Set)'},
 'unique-paths':{table:'Dynamic Programming (Bottom-Up)',rolling:'Dynamic Programming (Space Optimized)'},
 'longest-common-subsequence':{table:'Dynamic Programming (Bottom-Up)',memo:'Dynamic Programming (Top-Down)'},
 'best-time-to-buy-and-sell-stock-with-cooldown':{states:'Dynamic Programming (Space Optimized)',memo:'Dynamic Programming (Top-Down)'},
 'coin-change-ii':{table:'Dynamic Programming (Optimal)',memo:'Dynamic Programming (Top-Down)'},
 'target-sum':{counts:'Dynamic Programming (Space Optimized)',memo:'Dynamic Programming (Top-Down)'},
 'interleaving-string':{table:'Dynamic Programming (Bottom-Up)',memo:'Dynamic Programming (Top-Down)'},
 'longest-increasing-path-in-a-matrix':{memo:'Dynamic Programming (Top-Down)',layers:"Topological Sort (Kahn's Algorithm)"},
 'distinct-subsequences':{table:'Dynamic Programming (Bottom-Up)',rolling:'Dynamic Programming (Optimal)'},
 'edit-distance':{table:'Dynamic Programming (Bottom-Up)',memo:'Dynamic Programming (Top-Down)'},
 'burst-balloons':{'interval-table':'Dynamic Programming (Bottom-Up)',memo:'Dynamic Programming (Top-Down)'},
 'regular-expression-matching':{memo:'Dynamic Programming (Top-Down)',table:'Dynamic Programming (Bottom-Up)'},
 'maximum-subarray':{kadane:"Kadane's Algorithm",enumerate:'Brute Force'},
 'jump-game':{farthest:'Greedy',table:'Dynamic Programming (Bottom-Up)'},
 'jump-game-ii':{layers:'Breadth First Search (Greedy)',table:'Dynamic Programming (Bottom-Up)'},
 'gas-station':{reset:'Greedy',enumerate:'Brute Force'},
 'hand-of-straights':{counts:'Ordered Map','sorted-removal':'Sorting'},
 'merge-triplets-to-form-target-triplet':{'coordinate-coverage':'Greedy (Optimal)'},
 'partition-labels':{'last-occurrence':'Two Pointers (Greedy)'},
 'valid-parenthesis-string':{bounds:'Greedy',balances:'Dynamic Programming (Space Optimized)'},
 'insert-interval':{scan:'Linear Search'},
 'merge-intervals':{'sort-scan':'Sorting'},
 'non-overlapping-intervals':{'earliest-finish':'Greedy (Sort By End)','compatible-dp':'Dynamic Programming (Bottom-Up)'},
 'meeting-rooms':{neighbors:'Sorting',pairs:'Brute Force'},
 'meeting-rooms-ii':{sweep:'Sweep Line Algorithm'},
 'minimum-interval-to-include-each-query':{heap:'Min Heap',scan:'Brute Force'},
 'rotate-image':{'four-way':'Rotate By Four Cells'},
 'spiral-matrix':{boundaries:'Iteration (Optimal)',walk:'Iteration'},
 'set-matrix-zeroes':{sets:'Iteration',markers:'Iteration (Space Optimized)'},
 'happy-number':{seen:'Hash Set',floyd:'Fast And Slow Pointers - I'},
 'plus-one':{recursive:'Recursion'},
 'powx-n':{iterative:'Binary Exponentiation (Iterative)',recursive:'Binary Exponentiation (Recursive)'},
 'multiply-strings':{slots:'Multiplication','partial-rows':'Multiplication & Addition'},
 'detect-squares':{diagonals:'Hash Map - I','vertical-side':'Hash Map - II'},
 'single-number':{xor:'Bit Manipulation'},
 'number-of-1-bits':{'clear-lowest':'Bit Mask (Optimal)','scan-32':'Bit Mask - I'},
 'counting-bits':{'half-dp':'Bit Manipulation (DP)',independent:'Bit Manipulation - II'},
 'reverse-bits':{shift:'Bit Manipulation',string:'Brute Force'},
 'missing-number':{xor:'Bitwise XOR',sum:'Math'},
 'sum-of-two-integers':{'xor-carry':'Bit Manipulation (Optimal)','full-adder':'Bit Manipulation'},
 'reverse-integer':{digits:'Iteration',string:'Brute Force'}
};
for(const p of packs)for(const a of p.approaches){const heading=sourceApproaches[p.id]?.[a.id];if(heading)a.sourceApproach=heading;}
extendOptimization(packs);
extendOptimization2(packs);
extendOptimization3(packs);
extendOptimization4(packs);
