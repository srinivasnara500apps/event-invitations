<script setup>
import { useId } from 'vue'

defineProps({
  /** Accessible name; the illustration is decorative when empty. */
  label: { type: String, default: 'Lord Ganesha' },
})

// Unique gradient ids so several illustrations can coexist on one page.
const uid = useId()
const ids = { gold: `ganesha-gold-${uid}`, halo: `ganesha-halo-${uid}` }
</script>

<template>
  <svg
    viewBox="0 0 200 192"
    :role="label ? 'img' : undefined"
    :aria-label="label || undefined"
    :aria-hidden="label ? undefined : 'true'"
    focusable="false"
  >
    <defs>
      <linearGradient :id="ids.gold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#f3dc9b" />
        <stop offset=".45" stop-color="#d4af5f" />
        <stop offset="1" stop-color="#9a6f2a" />
      </linearGradient>
      <radialGradient :id="ids.halo" cx=".5" cy=".5" r=".5">
        <stop offset="0" stop-color="#fffaf0" stop-opacity="1" />
        <stop offset=".7" stop-color="#f1e3bc" stop-opacity=".5" />
        <stop offset="1" stop-color="#f1e3bc" stop-opacity="0" />
      </radialGradient>
    </defs>
    <g data-ganesha-halo>
    <!-- halo / prabhavali -->
    <circle cx="100" cy="96" r="92" :fill="`url(#${ids.halo})`"/>
    <circle cx="100" cy="96" r="84" fill="none" stroke="#b8893b" stroke-width=".8" stroke-dasharray="1 4" stroke-linecap="round"/>
    <circle cx="100" cy="96" r="78" fill="none" stroke="#b8893b" stroke-width=".6" opacity=".6"/>
    <path d="M180.0 96.0L188.0 96.0M179.8 110.1L183.7 110.8M175.2 123.4L182.7 126.1M170.1 136.5L173.6 138.5M161.3 147.4L167.4 152.6M152.1 158.0L154.6 161.1M140.0 165.3L144.0 172.2M127.7 172.1L129.1 175.9M113.9 174.8L115.3 182.7M100.0 177.0L100.0 181.0M86.1 174.8L84.7 182.7M72.3 172.1L70.9 175.9M60.0 165.3L56.0 172.2M47.9 158.0L45.4 161.1M38.7 147.4L32.6 152.6M29.9 136.5L26.4 138.5M24.8 123.4L17.3 126.1M20.2 110.1L16.3 110.8M20.0 96.0L12.0 96.0M20.2 81.9L16.3 81.2M24.8 68.6L17.3 65.9M29.9 55.5L26.4 53.5M38.7 44.6L32.6 39.4M47.9 34.0L45.4 30.9M60.0 26.7L56.0 19.8M72.3 19.9L70.9 16.1M86.1 17.2L84.7 9.3M100.0 15.0L100.0 11.0M113.9 17.2L115.3 9.3M127.7 19.9L129.1 16.1M140.0 26.7L144.0 19.8M152.1 34.0L154.6 30.9M161.3 44.6L167.4 39.4M170.1 55.5L173.6 53.5M175.2 68.6L182.7 65.9M179.8 81.9L183.7 81.2" stroke="#b8893b" stroke-width="1" stroke-linecap="round" opacity=".55"/>
    </g>
    <g data-ganesha-figure>
    <!-- head + ears + trunk silhouette -->
    <path :fill="`url(#${ids.gold})`" stroke="#7a5520" stroke-width="1" stroke-linejoin="round" d="
    M 70 62
    C 55 58, 30 60, 24 80
    C 18 100, 28 124, 46 132
    C 58 137, 70 128, 77 117
    C 82 112, 87 114, 88 120
    C 88 140, 89 160, 100 170
    C 110 179, 128 176, 134 162
    C 138 150, 130 142, 123 146
    C 118 149, 119 156, 124 157
    C 120 162, 110 162, 106 155
    C 102 148, 104 130, 112 120
    C 113 114, 118 112, 123 117
    C 130 128, 142 137, 154 132
    C 172 124, 182 100, 176 80
    C 170 60, 145 58, 130 62 Z"/>
    <!-- ear inner lines -->
    <path d="M68 70 C52 68 36 72 33 88 C30 104 38 118 52 124" fill="none" stroke="#7a5520" stroke-width=".9" opacity=".7"/>
    <path d="M132 70 C148 68 164 72 167 88 C170 104 162 118 148 124" fill="none" stroke="#7a5520" stroke-width=".9" opacity=".7"/>
    <!-- crown -->
    <path :fill="`url(#${ids.gold})`" stroke="#7a5520" stroke-width="1" stroke-linejoin="round" d="M69 55 L77 43 L123 43 L131 55 Z"/>
    <path d="M77 43 q5.75 6 11.5 0 q5.75 6 11.5 0 q5.75 6 11.5 0 q5.75 6 11.5 0" fill="none" stroke="#7a5520" stroke-width=".8"/>
    <path :fill="`url(#${ids.gold})`" stroke="#7a5520" stroke-width="1" stroke-linejoin="round" d="M79 43 L86 32 L114 32 L121 43 Z"/>
    <path d="M86 32 q4.7 5 9.3 0 q4.7 5 9.3 0 q4.7 5 9.4 0" fill="none" stroke="#7a5520" stroke-width=".8"/>
    <path :fill="`url(#${ids.gold})`" stroke="#7a5520" stroke-width="1" stroke-linejoin="round" d="M88 32 C89 23 95 17 100 11 C105 17 111 23 112 32 Z"/>
    <path d="M100 11 C98 8 98 5 100 2 C102 5 102 8 100 11 Z" fill="#d4af5f" stroke="#7a5520" stroke-width=".8"/>
    <circle cx="100" cy="24" r="2.4" fill="#8b1e2f" stroke="#f3dc9b" stroke-width=".6"/>
    <circle cx="100" cy="38" r="1.8" fill="#8b1e2f"/>
    <rect x="64" y="54" width="72" height="10" rx="3" :fill="`url(#${ids.gold})`" stroke="#7a5520" stroke-width="1"/>
    <circle cx="70" cy="59" r="1.5" fill="#8b1e2f"/><circle cx="77" cy="59" r="1.5" fill="#8b1e2f"/><circle cx="84" cy="59" r="1.5" fill="#8b1e2f"/><circle cx="91" cy="59" r="1.5" fill="#8b1e2f"/><circle cx="109" cy="59" r="1.5" fill="#8b1e2f"/><circle cx="116" cy="59" r="1.5" fill="#8b1e2f"/><circle cx="123" cy="59" r="1.5" fill="#8b1e2f"/><circle cx="130" cy="59" r="1.5" fill="#8b1e2f"/>
    <circle cx="100" cy="59" r="3.4" fill="#8b1e2f" stroke="#f3dc9b" stroke-width="1"/>
    <!-- forehead jewels -->
    <circle cx="72.0" cy="66.0" r="1.3" fill="#f8efd6" stroke="#7a5520" stroke-width=".4"/><circle cx="77.6" cy="68.9" r="1.3" fill="#f8efd6" stroke="#7a5520" stroke-width=".4"/><circle cx="83.2" cy="71.1" r="1.3" fill="#f8efd6" stroke="#7a5520" stroke-width=".4"/><circle cx="88.8" cy="72.7" r="1.3" fill="#f8efd6" stroke="#7a5520" stroke-width=".4"/><circle cx="94.4" cy="73.7" r="1.3" fill="#f8efd6" stroke="#7a5520" stroke-width=".4"/><circle cx="100.0" cy="74.0" r="1.3" fill="#f8efd6" stroke="#7a5520" stroke-width=".4"/><circle cx="105.6" cy="73.7" r="1.3" fill="#f8efd6" stroke="#7a5520" stroke-width=".4"/><circle cx="111.2" cy="72.7" r="1.3" fill="#f8efd6" stroke="#7a5520" stroke-width=".4"/><circle cx="116.8" cy="71.1" r="1.3" fill="#f8efd6" stroke="#7a5520" stroke-width=".4"/><circle cx="122.4" cy="68.9" r="1.3" fill="#f8efd6" stroke="#7a5520" stroke-width=".4"/><circle cx="128.0" cy="66.0" r="1.3" fill="#f8efd6" stroke="#7a5520" stroke-width=".4"/>
    <!-- ear jewels -->
    <circle cx="60" cy="73" r="1.1" fill="#f8efd6" opacity=".9"/><circle cx="48" cy="76" r="1.1" fill="#f8efd6" opacity=".9"/><circle cx="40" cy="84" r="1.1" fill="#f8efd6" opacity=".9"/><circle cx="37" cy="95" r="1.1" fill="#f8efd6" opacity=".9"/><circle cx="39" cy="106" r="1.1" fill="#f8efd6" opacity=".9"/><circle cx="45" cy="116" r="1.1" fill="#f8efd6" opacity=".9"/><circle cx="140" cy="73" r="1.1" fill="#f8efd6" opacity=".9"/><circle cx="152" cy="76" r="1.1" fill="#f8efd6" opacity=".9"/><circle cx="160" cy="84" r="1.1" fill="#f8efd6" opacity=".9"/><circle cx="163" cy="95" r="1.1" fill="#f8efd6" opacity=".9"/><circle cx="161" cy="106" r="1.1" fill="#f8efd6" opacity=".9"/><circle cx="155" cy="116" r="1.1" fill="#f8efd6" opacity=".9"/>
    <!-- namam tilak -->
    <path d="M95 68 C95 78 97.5 82 100 82 C102.5 82 105 78 105 68" fill="none" stroke="#fffdf8" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M100 69 V80" stroke="#b3121f" stroke-width="1.8" stroke-linecap="round"/>
    <!-- eyes -->
    <path d="M80 93 Q86 87 93 93 Q86 97 80 93 Z" fill="#fffdf8" stroke="#561019" stroke-width="1"/>
    <path d="M107 93 Q114 87 120 93 Q114 97 107 93 Z" fill="#fffdf8" stroke="#561019" stroke-width="1"/>
    <circle cx="87" cy="92.6" r="1.8" fill="#3d0a12"/><circle cx="113" cy="92.6" r="1.8" fill="#3d0a12"/>
    <path d="M78 87 Q86 81 94 86" fill="none" stroke="#561019" stroke-width="1" stroke-linecap="round"/>
    <path d="M106 86 Q114 81 122 87" fill="none" stroke="#561019" stroke-width="1" stroke-linecap="round"/>
    <!-- trunk folds -->
    <path d="M90 130 Q97 134 105 129 M90 139 Q96 143 104 138 M91 148 Q97 152 104 147" fill="none" stroke="#7a5520" stroke-width=".9" opacity=".75"/>
    <!-- tusk -->
    <path d="M110 121 C118 126 121 134 119 142 C116 136 111 130 107 127 Z" fill="#fffdf8" stroke="#7a5520" stroke-width=".9"/>
    </g>
  </svg>
</template>
