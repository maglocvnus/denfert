from pathlib import Path
p=Path('src/components/KnowledgeGraph.vue')
s=p.read_text()
def part(start,end):return s[s.index(start):s.index(end,s.index(start))]
canvas="""<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue';
import cytoscape from 'cytoscape';
import { spreadLabels, authorPositions } from '../services/graphLayout.js';

const props = defineProps({
    graph: { type: Object, required: true },
    selectedId: String,
    authorId: String,
    loading: Boolean,
    error: String
});
const emit = defineEmits(['select', 'reset']);
const canvas = ref(null);
const labels = ref(false);
const visible = computed(() => props.graph);
const selected = computed(() => visible.value.nodes.find(n => n.id === props.selectedId));
"""+part('const links =','function select(id)')+"""function select(id) {
    if (id && selected.value?.id === id) highlight();
    emit('select', id);
}
"""+part('const singular','onMounted(async')+"""onMounted(() => {
"""+''.join(line[4:] for line in part('        cy = cytoscape','        graph.value = data;').splitlines(True))+"""    render();
});
"""+part('onBeforeUnmount(()','<template>')+"""<template>
"""+''.join(line[8:] for line in part('            <div class="sheet">','        </main>').splitlines(True))+"""</template>

<style scoped>
"""+part('header, .detail','</style>')+"""</style>
"""
canvas=canvas.replace('function layout() {\n    if (!cy?.nodes().length) return;',"""function layout() {
    if (!cy?.nodes().length) return;
    if (props.authorId) {
        const positions = authorPositions(visible.value, props.authorId);
        cy.nodes().positions(node => positions.get(node.id()));
        highlight();
        return;
    }""").replace('@click="reset"','''@click="emit('reset')"''').replace('>Rearrange</button>',""">{{ authorId ? 'Reset layout' : 'Rearrange' }}</button>""")
canvas=canvas.replace('aria-label="Interactive network. Use Find an entity in Filters to explore by keyboard."', ''':aria-label="authorId ? 'Author network. Use Select entity to explore by keyboard.' : 'Interactive network. Use Find an entity in Filters to explore by keyboard.'"''')
canvas=canvas.replace('header, .detail', '.detail').replace('h1,h2','h2').replace("    .network main { height: calc(100dvh - 78px); padding: 12px; gap: 10px; }\n    h1 { font-size: 1.55rem; }\n",'')
p.with_name('GraphCanvas.vue').write_text(canvas)
s=s[:s.index('const links =')]+s[s.index('function select(id)'):]
s=s[:s.index('const singular')]+"""onMounted(async () => {
    document.title = 'Knowledge Graph · Denfert';
    try {
        graph.value = await loadKnowledgeGraph();
    } catch (err) {
        error.value = err.message;
    } finally {
        loading.value = false;
    }
});
"""+s[s.index('</script>'):]
s=s[:s.index('            <div class="sheet">')]+"""            <GraphCanvas :graph="visible" :selected-id="selected?.id" :loading="loading" :error="error"
                @reset="reset" @select="select" />
"""+s[s.index('        </main>'):]
s=s[:s.index('header, .detail')]+"""header { display: flex; align-items: center; justify-content: space-between; }
h1 { margin: 0; font: 2rem Georgia, serif; text-align: left; }
small { color: #556979; font-size: .85rem; }
button { font: inherit; color: inherit; cursor: pointer; border: 1px solid #d2d9db; background: #fffefa; padding: 7px 11px; border-radius: 6px; }
button:hover { background: #e0ebf1; }
@media (max-width: 760px) {
    .network main { height: calc(100dvh - 78px); padding: 12px; gap: 10px; }
    h1 { font-size: 1.55rem; }
}
</style>
"""
s=s.replace('onBeforeUnmount, ','').replace("import cytoscape from 'cytoscape';\nimport { spreadLabels } from '../services/graphLayout.js';","import GraphCanvas from './GraphCanvas.vue';").replace('const canvas = ref(null);\n','').replace('const labels = ref(false);\n','').replace('    if (id && selected.value?.id === id) highlight();\n','')
p.write_text(s)
