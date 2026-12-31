import {loadKnowledgeGraph,filterGraph,relations} from '../src/services/knowledgeGraph.js';
import fs from 'node:fs/promises';
global.fetch=async path=>new Response(await fs.readFile('public'+path))
let g=await loadKnowledgeGraph()
console.log(g.nodes.length,g.edges.length,g.nodes.filter(n=>!n.to))
let v=filterGraph(g,['person','character','collection','work'],Object.keys(relations))
console.log(v.nodes.length,v.edges.length,v.edges.map(e=>e.label))
