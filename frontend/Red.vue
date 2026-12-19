<script setup>
import {
  faWhatsapp,
  faFacebookF,
  faInstagram,
  faTiktok,
  faYoutube,
  faLinkedinIn,
  faXTwitter,
} from "@fortawesome/free-brands-svg-icons";
import { computed } from "vue";
const props = defineProps({ nombre: String, url: String, etiqueta: String });
const marcas = {
  WhatsApp: faWhatsapp,
  Facebook: faFacebookF,
  Instagram: faInstagram,
  TikTok: faTiktok,
  YouTube: faYoutube,
  LinkedIn: faLinkedinIn,
  X: faXTwitter,
};
const svg = computed(() => marcas[props.nombre].icon);
</script>
<template>
  <a
    class="red"
    :class="{ wa: nombre === 'WhatsApp' }"
    :href="url"
    :title="etiqueta || nombre"
    :aria-label="etiqueta || nombre"
    target="_blank"
    rel="noopener noreferrer"
  >
    <svg
      aria-hidden="true"
      width="21"
      height="21"
      :viewBox="'0 0 ' + svg[0] + ' ' + svg[1]"
      fill="currentColor"
    >
      <path :d="svg[4]" />
    </svg>
  </a>
</template>
<style scoped>
.red {
  width: 46px;
  height: 46px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: white;
  border: 1px solid #ffffff66;
  border-radius: 50%;
  background: #ffffff0d;
}
.red:hover,
.red:focus-visible {
  background: white;
  color: #15253e;
}
.wa {
  background: #168549;
  border-color: transparent;
}
.wa svg {
  width: 26px;
  height: 26px;
}
.wa:hover,
.wa:focus-visible {
  background: #116c3c;
  color: white;
}
</style>
