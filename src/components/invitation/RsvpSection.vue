<script setup>
import { computed, reactive, ref, useId } from 'vue'
import { appConfig } from '@/config/app.config'
import { formatLongDate } from '@/utils/date'
import { buildWhatsAppUrl, openExternal } from '@/utils/links'
import { buildRsvpMessage, validateRsvp } from '@/utils/rsvp'
import SectionHeading from '@/components/ui/SectionHeading.vue'
import BaseIcon from '@/components/ui/BaseIcon.vue'

/**
 * RSVP over WhatsApp: the guest fills a short form and WhatsApp opens with a ready-to-send message
 * addressed to the family they choose. No data is stored by this site.
 */
const props = defineProps({
  rsvp: { type: Object, required: true },
  /** The occasion in a sentence: "the wedding of Sai and Lakshmi", "the 1st Birthday of Aarav". */
  occasion: { type: String, required: true },
  /** Placeholder of the message box: "Your wishes for the couple". */
  notePlaceholder: { type: String, default: 'Your wishes' },
  dateLabel: { type: String, required: true },
  timeZone: { type: String, required: true },
  locale: { type: String, default: 'en-IN' },
})

const uid = useId()
const fieldId = (name) => `rsvp-${name}-${uid}`
const maxGuests = appConfig.rsvp.maxGuests

const form = reactive({
  guestName: '',
  attending: true,
  guests: 1,
  contactId: props.rsvp.contacts[0]?.id ?? '',
  note: '',
})
const error = ref('')
const sent = ref(false)

const contact = computed(() => props.rsvp.contacts.find((c) => c.id === form.contactId) ?? props.rsvp.contacts[0])
const deadlineLabel = computed(() =>
  props.rsvp.deadline ? formatLongDate(props.rsvp.deadline, { timeZone: props.timeZone, locale: props.locale }) : '',
)

function changeGuests(delta) {
  form.guests = Math.min(maxGuests, Math.max(1, form.guests + delta))
}

function submit() {
  error.value = validateRsvp({ guestName: form.guestName, guests: form.guests, maxGuests })
  if (error.value) return
  if (!contact.value) {
    error.value = 'RSVP contact is not configured yet. Please reach out to the family directly.'
    return
  }

  const message = buildRsvpMessage({
    guestName: form.guestName,
    attending: form.attending,
    guests: form.guests,
    note: form.note,
    occasion: props.occasion,
    dateLabel: props.dateLabel,
  })
  openExternal(buildWhatsAppUrl({ phone: contact.value.whatsapp, message }))
  sent.value = true
}
</script>

<template>
  <section class="bg-ivory-200 px-5 py-16 sm:py-24" aria-labelledby="rsvp-title">
    <div class="mx-auto max-w-lg">
      <SectionHeading heading-id="rsvp-title" telugu="మీ రాక మాకు ఆనందం" eyebrow="Will you join us?" :title="rsvp.heading || 'Kindly RSVP'" />

      <p class="mt-6 text-center text-lg text-ink-soft" data-reveal="fade-up">{{ rsvp.message }}</p>
      <p v-if="deadlineLabel" class="mt-1 text-center text-base font-semibold text-maroon-700" data-reveal="fade-up">
        Kindly respond by {{ deadlineLabel }}
      </p>

      <form class="rsvp-card mt-8" novalidate data-reveal="fade-up" @submit.prevent="submit">
        <div class="field">
          <label :for="fieldId('name')" class="field__label">Your name</label>
          <input
            :id="fieldId('name')"
            v-model="form.guestName"
            type="text"
            name="name"
            autocomplete="name"
            maxlength="60"
            required
            class="field__input"
            placeholder="e.g. Ramesh & family"
            :aria-invalid="Boolean(error) && form.guestName.trim().length < 2"
            :aria-describedby="error ? fieldId('error') : undefined"
            data-rsvp-name
          />
        </div>

        <fieldset class="field">
          <legend class="field__label">Will you attend?</legend>
          <div class="grid grid-cols-2 gap-2">
            <label class="choice" :class="{ 'is-selected': form.attending }">
              <input v-model="form.attending" type="radio" :name="fieldId('attending')" :value="true" class="sr-only" />
              <BaseIcon name="check" :size="16" />
              Joyfully attending
            </label>
            <label class="choice" :class="{ 'is-selected': !form.attending }">
              <input v-model="form.attending" type="radio" :name="fieldId('attending')" :value="false" class="sr-only" data-rsvp-decline />
              Unable to attend
            </label>
          </div>
        </fieldset>

        <div v-if="form.attending" class="field">
          <span :id="fieldId('guests-label')" class="field__label">Number of guests</span>
          <div class="stepper" role="group" :aria-labelledby="fieldId('guests-label')">
            <button type="button" class="stepper__button" aria-label="Fewer guests" :disabled="form.guests <= 1" @click="changeGuests(-1)">−</button>
            <output class="stepper__value" aria-live="polite" data-rsvp-guests>{{ form.guests }}</output>
            <button type="button" class="stepper__button" aria-label="More guests" :disabled="form.guests >= maxGuests" @click="changeGuests(1)">+</button>
          </div>
        </div>

        <fieldset v-if="rsvp.contacts.length > 1" class="field">
          <legend class="field__label">Send RSVP to</legend>
          <div class="grid grid-cols-2 gap-2">
            <label v-for="c in rsvp.contacts" :key="c.id" class="choice" :class="{ 'is-selected': form.contactId === c.id }">
              <input v-model="form.contactId" type="radio" :name="fieldId('contact')" :value="c.id" class="sr-only" />
              {{ c.label }}
            </label>
          </div>
        </fieldset>

        <div class="field">
          <label :for="fieldId('note')" class="field__label">Blessings or message <span class="font-normal normal-case">(optional)</span></label>
          <textarea :id="fieldId('note')" v-model="form.note" rows="3" maxlength="300" class="field__input resize-none" :placeholder="notePlaceholder" />
        </div>

        <p v-if="error" :id="fieldId('error')" class="rounded-lg bg-maroon-500/10 px-3 py-2 text-base text-maroon-700" role="alert" data-rsvp-error>
          {{ error }}
        </p>

        <button type="submit" class="btn-ceremonial w-full" data-rsvp-submit>
          <BaseIcon name="whatsapp" :size="20" />
          Send RSVP on WhatsApp
        </button>

        <p v-if="sent" class="text-center text-base text-leaf-700" role="status" data-rsvp-sent>
          WhatsApp has opened with your RSVP to the {{ contact?.name || 'family' }}. Tap send to confirm. Thank you!
        </p>
      </form>
    </div>
  </section>
</template>

<style scoped>
.rsvp-card {
  display: grid;
  gap: 1.25rem;
  padding: 1.5rem 1.25rem;
  border: 1px solid rgb(184 137 59 / 0.45);
  border-radius: 1.25rem;
  background: var(--color-ivory-50);
  box-shadow: 0 20px 44px -28px color-mix(in srgb, var(--color-maroon-800) 55%, transparent);
}

.field {
  display: grid;
  gap: 0.45rem;
  min-width: 0;
}

.field__label {
  font-family: var(--font-display);
  font-size: 0.68rem;
  font-weight: 600;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: var(--color-gold-700);
}

.field__input {
  width: 100%;
  min-height: 3rem;
  padding: 0.7rem 0.9rem;
  border: 1px solid rgb(184 137 59 / 0.55);
  border-radius: 0.75rem;
  background: #fff;
  color: var(--color-ink);
  /* 16px+ prevents iOS Safari from zooming into the field. */
  font-size: 1.1rem;
  font-family: var(--font-serif);
}

.field__input:focus {
  outline: none;
  border-color: var(--color-maroon-500);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-maroon-500) 15%, transparent);
}

.field__input[aria-invalid='true'] {
  border-color: var(--color-maroon-500);
}

.choice {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  min-height: 3rem;
  padding: 0.5rem 0.6rem;
  border: 1px solid rgb(184 137 59 / 0.55);
  border-radius: 0.75rem;
  background: #fff;
  color: var(--color-ink);
  font-size: 1rem;
  line-height: 1.2;
  text-align: center;
  cursor: pointer;
  transition:
    background-color 200ms,
    border-color 200ms,
    color 200ms;
}

.choice:has(input:focus-visible) {
  outline: 2px solid var(--color-gold-500);
  outline-offset: 2px;
}

.choice.is-selected {
  border-color: var(--color-maroon-600);
  background: var(--color-maroon-700);
  color: var(--color-gold-100);
}

.stepper {
  display: flex;
  align-items: center;
  justify-content: space-between;
  max-width: 12rem;
  border: 1px solid rgb(184 137 59 / 0.55);
  border-radius: 999px;
  background: #fff;
}

.stepper__button {
  width: 3rem;
  height: 3rem;
  border-radius: 50%;
  font-size: 1.5rem;
  line-height: 1;
  color: var(--color-maroon-700);
}

.stepper__button:disabled {
  opacity: 0.3;
}

.stepper__value {
  font-family: var(--font-display);
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--color-maroon-700);
}
</style>
