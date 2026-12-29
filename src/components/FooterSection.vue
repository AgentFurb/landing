<script setup lang="ts">
const year = new Date().getFullYear()

// Update these URLs with your actual profiles.
const socials = [
  {
    name: 'GitHub',
    icon: ['fab', 'github'],
    url: 'https://github.com/AgentFurb',
  },
  {
    name: 'Instagram',
    icon: ['fab', 'instagram'],
    url: 'https://www.instagram.com/Agent_Furb',
  },
  {
    name: 'Bluesky',
    icon: ['fab', 'bluesky'],
    url: 'https://bsky.app/profile/agentfurb.bsky.social',
  },
  {
    name: 'Letterboxd',
    icon: ['fab', 'letterboxd'],
    url: 'https://letterboxd.com/Agent_Furb',
  },
  {
    name: 'Goodreads',
    icon: ['fab', 'goodreads-g'],
    url: 'https://www.goodreads.com/user/show/109120240-agent-furb',
  },
  {
    name: 'Twitter',
    icon: ['fab', 'twitter'],
    url: 'https://www.twitter.com/Agent_Furb',
  },
]
</script>

<template>
  <footer>
    <!-- Copyright and slogan -->
    <div class="footer-copy">
      <span> © {{ year }} Ferdy Hommeles. All rights reserved. </span>

      <span>
        Designed with purpose.
        <strong>Built for everyone.</strong>
      </span>
    </div>

    <!-- Social media -->
    <nav class="socials" aria-label="Social media">
      <a
        v-for="social in socials"
        :key="social.name"
        class="social"
        :href="social.url"
        target="_blank"
        rel="noopener noreferrer"
        :aria-label="`${social.name} (opens in a new tab)`"
      >
        <font-awesome-icon :icon="social.icon" />
        {{ social.name }}
      </a>
    </nav>
  </footer>
</template>
