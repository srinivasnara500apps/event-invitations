<script setup>
import SafeImage from './SafeImage.vue'

/**
 * An uploaded picture at the top of the invitation, in place of the Lord Ganesha drawing or the
 * occasion's emblem: the temple's deity, a family deity, or any picture the client chooses. Framed
 * like a mandapam arch on a soft halo; the hero's intro animates the halo and the picture.
 */
defineProps({
  src: { type: String, required: true },
  alt: { type: String, required: true },
})
</script>

<template>
  <div class="blessing-picture">
    <span class="blessing-picture__halo" data-ganesha-halo aria-hidden="true" />
    <div class="blessing-picture__arch" data-ganesha-figure>
      <SafeImage
        :src="src"
        :alt="alt"
        width="480"
        height="600"
        loading="eager"
        class="blessing-picture__image"
        img-class="h-full w-full object-cover"
      />
    </div>
  </div>
</template>

<style scoped>
.blessing-picture {
  position: relative;
  display: grid;
  place-items: center;
  width: min(56vw, 13rem);
}

.blessing-picture__halo {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 150%;
  aspect-ratio: 1;
  border-radius: 50%;
  translate: -50% -50%;
  background:
    radial-gradient(circle, transparent 0 60%, rgb(184 137 59 / 0.5) 60.4% 60.8%, transparent 61.2%),
    radial-gradient(circle, rgb(255 244 214 / 0.95) 0%, rgb(243 220 155 / 0.45) 45%, transparent 70%);
}

/* Dotted outer ring of the prabhavali. */
.blessing-picture__halo::after {
  content: '';
  position: absolute;
  inset: 12%;
  border: 1.5px dotted rgb(184 137 59 / 0.6);
  border-radius: 50%;
}

.blessing-picture__arch {
  position: relative;
  width: 100%;
  aspect-ratio: 4 / 5;
  padding: 6px;
  border-radius: 999px 999px 14px 14px;
  background: linear-gradient(160deg, #f3dc9b, #b8893b 45%, #8a6224 70%, #e4c989);
  box-shadow: 0 18px 40px -18px color-mix(in srgb, var(--color-maroon-800) 55%, transparent);
}

.blessing-picture__arch::after {
  content: '';
  position: absolute;
  inset: -9px;
  border: 1px solid rgb(184 137 59 / 0.55);
  border-radius: 999px 999px 18px 18px;
  pointer-events: none;
}

.blessing-picture__image {
  width: 100%;
  height: 100%;
  overflow: hidden;
  border-radius: 999px 999px 10px 10px;
  background: var(--color-ivory-200);
}

/* Deity pictures are usually full-length: keep the face in view when the sides are cropped. */
.blessing-picture__image :deep(img) {
  object-position: 50% 22%;
}
</style>
