<script setup>
defineProps({ item: Object });
const paletas = [
  ["#b9cfd2", "#ca805d", "#925036"],
  ["#e7c5a5", "#f4d7af", "#ae704f"],
  ["#a8c8c3", "#f5edda", "#aca897"],
];
</script>
<template>
  <svg viewBox="0 0 420 215" class="foto" aria-hidden="true">
    <rect width="420" height="215" :fill="paletas[item.id % 3][0]" />
    <circle :cx="item.id % 2 ? 326 : 89" cy="56" r="31" fill="#fff1cb" />
    <path d="M0 134Q65 64 167 124T420 89V215H0" fill="#879786" />
    <path d="M0 143Q95 96 246 133T420 107V215H0" fill="#49685b" />
    <g :transform="item.id % 2 ? '' : 'translate(420 0) scale(-1 1)'">
      <g v-if="item.tipo !== 'Terreno'">
        <path d="M59 199V112L230 97L357 119V199" fill="#fff1db" />
        <path d="M230 97L357 119V199H230" fill="#b7a38a" />
        <path d="M83 197V137H181V197M269 197V136H331V197" fill="#263f40" />
        <path
          d="M112 136V197M152 136V197M300 136V197"
          stroke="#d2b797"
          stroke-width="4"
        />
        <path d="M55 112L230 95L360 117V126L230 110L55 123" fill="#fff6e5" />
        <g :fill="paletas[item.id % 3][1]">
          <path
            v-if="item.tipo === 'Departamento'"
            d="M121 120V14L238 2L324 23V124"
          />
          <path
            v-else-if="item.id % 3 === 1"
            d="M120 119V67L183 32L239 58L323 74V120"
          />
          <path v-else d="M120 116V58L238 40L324 61V124" />
        </g>
        <path d="M238 43L324 61V124L238 112" :fill="paletas[item.id % 3][2]" />
        <g
          v-for="i in item.tipo === 'Departamento' ? 2 : 1"
          :key="i"
          :transform="'translate(0 ' + -46 * (i - 1) + ')'"
        >
          <path
            d="M142 106V74L217 66V100M257 102V69L305 78V109"
            fill="#284245"
          />
          <path
            d="M162 72V105M190 70V103M280 72V109"
            stroke="#e4c69c"
            stroke-width="3"
          />
          <path
            d="M108 108L238 97L330 110V120L238 108L108 119"
            fill="#fff3df"
          />
        </g>
        <path d="M199 198V119H239V198" fill="#765039" />
        <path
          d="M200 121L239 116L357 131V146L239 129Z"
          fill="#492e1e"
          opacity=".25"
        />
      </g>
      <g
        v-for="x in [44, 374]"
        :key="x"
        :transform="'translate(' + x + ' ' + (x === 44 ? 63 : 98) + ')'"
      >
        <path
          d="M0 0Q14 60 5 145"
          stroke="#594b39"
          stroke-width="7"
          fill="none"
        />
        <path
          v-for="a in [-90, -45, 0, 45, 90, 140, 215]"
          :key="a"
          :transform="'rotate(' + a + ')'"
          d="M0 0Q-17 -43 37 -57Q9 -40 0 0"
          fill="#234d42"
        />
      </g>
      <path
        d="M0 172Q41 148 72 187Q109 167 146 201H280Q332 163 355 177Q386 151 420 158V215H0"
        fill="#274e41"
      />
      <path d="M133 215L195 197H247L319 215" fill="#d8b694" />
    </g>
  </svg>
</template>
