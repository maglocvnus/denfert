<script setup>
defineProps({
    corpus: String,
    sidebar: String,
    heading: String,
    novels: {
        type: Array,
        required: true
    }
});

</script>

<template>
    <section class="catalogue">
        <h1>{{ heading }}</h1>
        <p v-if="!novels.length">No works are available yet.</p>
        <p v-else>Select a novel to begin reading.</p>
        <div class="novel-list">
            <article
                v-for="novel in novels"
                :key="novel.id"
                class="novel-card"
            >
                <h2>{{ novel.title }}</h2>
                <p>
                    {{ novel.author?.name }}
                    <span v-if="novel.year">
                        ({{ novel.year }})
                    </span>
                </p>
                <RouterLink :to="{ name: corpus + '/entry', params: { id: novel.id }, state: { sidebar } }">
                    Read novel
                </RouterLink>
            </article>
        </div>
    </section>
</template>
