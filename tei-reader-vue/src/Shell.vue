<script setup>
import { nextTick, provide, ref, watch } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const graphView = ref(false);
const choosing = ref(route.name === 'home');
const choice = ref(false);
provide('graphView', graphView);
const scrollPositions = new Map();
watch(() => route.fullPath, () => {
    choosing.value = false;
    scrollPositions.clear();
});

// Keep the same paragraph in sight when the navigation changes the text width.
async function switchView(graph) {
    if (graph === graphView.value) return;
    scrollPositions.set(graphView.value, window.scrollY);
    const anchor = [...document.querySelectorAll('#reader p')].find(el => {
        const box = el.getBoundingClientRect();
        return box.bottom > 65 && box.top < innerHeight;
    });
    const offset = anchor?.getBoundingClientRect().top;
    graphView.value = graph;
    await nextTick();
    if (anchor) window.scrollBy(0, anchor.getBoundingClientRect().top - offset);
    else window.scrollTo(0, scrollPositions.get(graph) ?? 0);
}
</script>

<template>
    <header class="global-bar">
        <RouterLink to="/" class="home">Res Maglocuni</RouterLink>
        <div v-if="!choosing" class="modes" role="group" aria-label="Browsing view">
            <button v-for="(label,i) in ['Table view','Graph view']" :key="label"
                :aria-pressed="graphView === !!i" @click="switchView(!!i)">{{ label }}</button>
        </div>
    </header>
    <main v-if="choosing" class="intro">
        <h1>Welcome to Res Maglocuni</h1>
        <p>Choose how to browse. You can switch views at any time.</p>
        <div class="choices">
            <button v-for="(label,i) in ['Table view','Graph view']" :key="label"
                :aria-pressed="choice === !!i" @click="choice = !!i">
                <svg viewBox="0 0 240 104" aria-hidden="true">
                    <g v-if="i">
                        <path d="M40 78L120 24L200 78M120 24V78" fill="none" stroke="#97a3aa"/>
                        <rect x="75" y="9" width="90" height="30" rx="6" fill="#dceaf6" stroke="#426e97"/>
                        <rect v-for="x in [5,85,165]" :key="x" :x="x" y="64" width="70" height="28" rx="6" fill="#dceee6" stroke="#36785d"/>
                    </g>
                    <g v-else>
                        <rect width="60" height="104" fill="#f0efe9"/>
                        <rect x="7" y="10" width="46" height="17" rx="3" fill="#dae5ef"/>
                        <path v-for="y in [19,41,63,85]" :key="y" :d="'M13 '+y+'h34m28 0h85m20 0h44'" stroke="#8296a4" stroke-width="4"/>
                    </g>
                </svg>
                <strong>{{ label }}</strong>
                {{ i ? 'Follow connections by clicking nodes.' : 'Browse menus and compare records.' }}
            </button>
        </div>
        <button class="go" @click="graphView = choice; choosing = false">Continue to Res Maglocuni →</button>
    </main>
    <RouterView v-else />
</template>

<style scoped>
.global-bar,.modes,.choices { display:flex; align-items:center; }
.global-bar { position:sticky; top:0; z-index:10; height:60px; padding:0 clamp(8px,3vw,28px); justify-content:space-between; background:#f0efe9; border-bottom:1px solid #dcdcd5; }
.home { font:1.65rem Georgia; color:#243c54; text-decoration:none; }
.modes,button { border:1px solid #d2d9db; border-radius:7px; background:#fffefa; }
button { color:#243c54; cursor:pointer; padding:10px; font: .9rem system-ui; }
.modes button { border:none; }
button:hover { background:#e5e7e5; }
.modes [aria-pressed=true] { background:#dae5ef; color:#123f6b; font-weight:600; }
.intro { text-align:center; color:#243c54; max-width:680px; padding:8vh 18px; }
h1 { margin:0; font-weight:400; }
p { font:1rem system-ui; }
.choices { gap:18px; margin:32px auto; align-items:stretch; }
.choices button { flex:1; padding:16px; text-align:left; }
.choices [aria-pressed=true] { outline:2px solid #315774; }
.choices [aria-pressed=true] strong::after { content:'✓'; float:right; }
strong { display:block; font:1.4rem Georgia; margin:14px 0 6px; }
svg { display:block; width:100%; background:#f8f7f4; }
.go { background:#243c54; color:white; padding:12px 22px; }
@media(max-width:420px){
    .home { font-size:clamp(1.05rem,5vw,1.3rem); }
    .modes button { padding:11px 6px; font-size:.8rem; }
}
@media(max-width:570px){ .choices { flex-direction:column; } svg { height:80px; } .intro {padding-top:4vh;} }
</style>
