<script setup>
defineProps({
    novels: {
        type: Array,
        required: true
    }
});
const emit = defineEmits(['select-novel']);
</script>

<template>
    <section class="catalogue">
        <h1>French Novel Collection</h1>
        <p>Select a novel to begin reading.</p>
        <div class="novel-list">
            <article
                v-for="novel in novels"
                :key="novel.id"
                class="novel-card"
            >
                <h2>{{ novel.title }}</h2>
                <p>
                    {{ novel.author }}
                    <span v-if="novel.year">
                        ({{ novel.year }})
                    </span>
                </p>
                <button
                    type="button"
                    @click="emit('select-novel', novel)"
                >
                    Read novel
                </button>
            </article>
        </div>
    </section>
</template>
