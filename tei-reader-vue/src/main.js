import { createApp } from 'vue'
import Shell from './Shell.vue'
import './style.css'
import router from './router.js'

const app = createApp(Shell).use(router)
router.isReady().then(() => app.mount('#app'))
