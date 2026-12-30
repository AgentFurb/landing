import { createApp } from 'vue'
import App from './App.vue'
import './assets/style.css'

import { library } from '@fortawesome/fontawesome-svg-core'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'

// Solid icons
import { faSun, faMoon, faArrowUpRightFromSquare, faClock } from '@fortawesome/free-solid-svg-icons'

// Social media icons
import {
  faGithub,
  faInstagram,
  faGoodreadsG,
  faTwitter,
  faLetterboxd,
  faBluesky,
} from '@fortawesome/free-brands-svg-icons'

// Register only the icons we use.
library.add(
  faSun,
  faMoon,
  faArrowUpRightFromSquare,
  faClock,
  faGithub,
  faInstagram,
  faGoodreadsG,
  faTwitter,
  faLetterboxd,
  faBluesky,
)

// Available website themes
export type Theme = 'light' | 'dark'

const app = createApp(App)

// Make the component available throughout the application.
app.component('font-awesome-icon', FontAwesomeIcon)

app.mount('#app')
