<script setup>
defineProps({
    sidebar: String,
    novels: {
        type: Array,
        required: true
    }
});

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
                <RouterLink :to="{ name: 'novel', params: { id: novel.id }, state: { sidebar } }">
                    Read novel
                </RouterLink>
            </article>
        </div>
    </section>
</template>
