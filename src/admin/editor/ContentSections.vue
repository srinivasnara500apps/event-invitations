<script setup>
import { computed } from 'vue'
import FormSection from '../components/FormSection.vue'
import TextField from '../fields/TextField.vue'
import LinesField from '../fields/LinesField.vue'
import NumberField from '../fields/NumberField.vue'
import SelectField from '../fields/SelectField.vue'
import CheckboxField from '../fields/CheckboxField.vue'
import DateTimeField from '../fields/DateTimeField.vue'
import ImageField from '../fields/ImageField.vue'
import AudioField from '../fields/AudioField.vue'
import RepeatableList from '../fields/RepeatableList.vue'
import BulkPhotoUpload from '../components/BulkPhotoUpload.vue'
import PersonFields from './PersonFields.vue'
import { newRowId } from '../form'
import { uploadKey, useUploads } from '../uploads'
import { optimizeImage } from '../../../server/lib/mediaUrl.js'
import { COMMON_TIME_ZONES, formatWeddingDate } from '../utils/time'
import { EVENT_GALLERY_CATEGORY_OPTIONS, EVENT_TYPE_COPY, FUNCTION_ICON_OPTIONS, GALLERY_CATEGORY_OPTIONS } from './sections'

/** Every part of the invitation the team can edit, in the order guests see it (couple or host first). */
const props = defineProps({
  timeZone: { type: String, default: 'Asia/Kolkata' },
  eventType: { type: String, default: 'wedding' },
})

const isWedding = computed(() => props.eventType === 'wedding')
const copy = computed(() => EVENT_TYPE_COPY[props.eventType] ?? EVENT_TYPE_COPY.wedding)
const categoryOptions = computed(() => (isWedding.value ? GALLERY_CATEGORY_OPTIONS : EVENT_GALLERY_CATEGORY_OPTIONS))
const dateDescription = computed(() =>
  isWedding.value
    ? 'The auspicious time drives the countdown and the calendar button. Enter it as the clock at the venue reads.'
    : "The main event's time drives the countdown and the calendar button. Enter it as the clock at the venue reads.",
)
const hints = computed(() =>
  isWedding.value
    ? {
        side: "e.g. Groom's Family",
        contact: "e.g. Bride's Family",
        hashtag: 'e.g. #SaiWedsLakshmi',
        previewTitle: 'Empty uses “Groom weds Bride · Wedding Invitation”.',
      }
    : {
        side: 'e.g. Hosts',
        contact: 'e.g. Family, Organisers',
        hashtag: 'e.g. #AaravTurnsOne',
        previewTitle: 'Empty uses “Occasion · Name · Invitation”.',
      },
)

const functionLabel = (row) =>
  [row.name || 'New function', row.start ? formatWeddingDate(row.start, props.timeZone) : ''].filter(Boolean).join(' · ')
const uploads = useUploads()
const uploadsOn = computed(() => Boolean(uploads?.enabled.value))

/** A gallery row's title: its upload while one runs, else its caption, description or file name. */
function photoLabel(row) {
  const task = uploads?.get(uploadKey(row, 'src'))
  if (task?.phase === 'error') return `${task.fileName} · upload failed, open to see why`
  if (task) return `${task.fileName} · ${task.phase === 'uploading' ? `uploading ${Math.round(task.progress * 100)}%` : 'waiting to upload'}`
  return row.caption || row.alt || (row.src ? row.src.split('/').pop() : 'New photo')
}
const photoThumb = (row) => (typeof row.src === 'string' && /^(https?:\/\/|\/(?!\/))\S+$/.test(row.src) ? optimizeImage(row.src, 80) : '')
const hostLabel = (row) => row.side || 'New family'
const contactLabel = (row) => [row.label || 'New contact', row.name].filter(Boolean).join(' · ')

const newFunction = () => ({ id: newRowId(), name: '', start: '' })
// No category yet: an untouched row must stay blank. The server files it under "couple" (weddings) or "highlights".
const newPhoto = () => ({ id: newRowId(), src: '' })
const newHost = () => ({ side: '', names: [], place: '' })
const newContact = () => ({ id: newRowId(), label: '', name: '', whatsapp: '' })
</script>

<template>
  <FormSection v-if="isWedding" id="sec-couple" title="Couple" description="The bride and groom, as shown in the invitation's couple section.">
    <h3 class="adm-subheading">Groom</h3>
    <PersonFields base="content.groom" who="groom" prefix-hint="e.g. Chi." relation-hint="e.g. Son of" />
    <h3 class="adm-subheading">Bride</h3>
    <PersonFields base="content.bride" who="bride" prefix-hint="e.g. Chi. La. Sow." relation-hint="e.g. Daughter of" />
  </FormSection>

  <FormSection
    v-else
    id="sec-host"
    :title="copy.section"
    description="Who the invitation is for and the occasion's name, shown large at the top and in its own section."
  >
    <div class="grid gap-4 sm:grid-cols-2">
      <TextField path="content.host.title" :label="copy.titleLabel" :hint="copy.titleHint" />
      <TextField path="content.host.titleTelugu" :label="`${copy.titleLabel} in Telugu`" lang="te" />
    </div>
    <div class="grid gap-4 sm:grid-cols-[9rem_1fr]">
      <TextField path="content.host.prefix" label="Prefix" hint="e.g. Chi., Sri" />
      <TextField path="content.host.displayName" :label="copy.hostLabel" required :hint="copy.hostHint" :maxlength="80" />
    </div>
    <div class="grid gap-4 sm:grid-cols-2">
      <TextField path="content.host.nameTelugu" label="Name in Telugu" lang="te" />
      <TextField path="content.host.tagline" label="Line under the name" hint="e.g. turns one!, at our new home in Kondapur" />
      <TextField path="content.host.relation" label="Relation" :hint="copy.relationHint" />
      <TextField path="content.host.family" label="Names after it" :hint="copy.familyHint" />
    </div>
    <TextField path="content.host.about" label="A few words" :rows="3" />
    <ImageField path="content.host.photo.src" label="Photo" name="photo" />
    <TextField path="content.host.photo.alt" label="Photo description" hint="Read aloud by screen readers." />
  </FormSection>

  <FormSection id="sec-muhurtham" :title="copy.date" :description="dateDescription">
    <div class="grid gap-4 sm:grid-cols-[1fr_9rem]">
      <TextField
        path="content.timeZone"
        label="Venue time zone"
        required
        list="adm-time-zones"
        hint="Changing it keeps every time as typed (06:48 stays 06:48)."
      />
      <TextField path="content.timeZoneLabel" label="Short name" hint="Shown after times, e.g. IST" :maxlength="12" />
      <datalist id="adm-time-zones">
        <option v-for="option in COMMON_TIME_ZONES" :key="option.zone" :value="option.zone">{{ option.label }}</option>
      </datalist>
    </div>
    <div class="grid gap-4 sm:grid-cols-[1fr_9rem]">
      <DateTimeField path="content.muhurtham.datetime" :label="isWedding ? 'Muhurtham date & time' : 'Date & time'" required />
      <NumberField
        path="content.muhurtham.durationMinutes"
        label="Duration (minutes)"
        :min="5"
        :max="1440"
        hint="For calendar entries."
      />
    </div>
    <div class="grid gap-4 sm:grid-cols-2">
      <TextField path="content.muhurtham.label" label="Heading" :hint="isWedding ? 'e.g. Sumuhurtham' : 'e.g. The Celebration'" />
      <TextField path="content.muhurtham.labelTelugu" label="Heading in Telugu" lang="te" />
      <TextField path="content.muhurtham.lagnam" label="Lagnam" hint="e.g. Vrishabha Lagnam" />
      <TextField path="content.muhurtham.samvatsaram" label="Samvatsaram" hint="e.g. Sri Parabhava Nama Samvatsaram" />
    </div>
    <TextField
      path="content.muhurtham.ritual"
      label="Ritual or programme"
      :hint="isWedding ? 'e.g. Jeelakarra Bellam & Mangalya Dharana' : 'e.g. Ganapathi Pooja, Cake cutting'"
    />
    <TextField path="content.muhurtham.note" label="Note for guests" :rows="2" hint="e.g. Kindly be seated by 10:15 AM." />
    <h3 class="adm-subheading">{{ isWedding ? 'Mangalya mantra' : 'Mantra' }}</h3>
    <div class="grid gap-4 sm:grid-cols-2">
      <LinesField path="content.muhurtham.mantra.telugu" label="Mantra in Telugu" lang="te" />
      <TextField path="content.muhurtham.mantra.meaning" label="Meaning" :rows="4" />
    </div>
  </FormSection>

  <FormSection
    id="sec-functions"
    title="Functions"
    description="Each ceremony gets its own card on the invitation, in this order. Leave the list empty to hide the section."
  >
    <RepeatableList
      path="content.functions"
      :item-label="functionLabel"
      :new-item="newFunction"
      add-label="Add function"
      empty-text="No functions yet."
      :max="20"
    >
      <template #default="{ itemPath }">
        <div class="space-y-4">
          <div class="grid gap-4 sm:grid-cols-2">
            <TextField :path="`${itemPath}.name`" label="Name" required :hint="copy.functions" />
            <TextField :path="`${itemPath}.nameTelugu`" label="Name in Telugu" lang="te" />
            <DateTimeField :path="`${itemPath}.start`" label="Starts" required />
            <DateTimeField :path="`${itemPath}.end`" label="Ends" />
            <SelectField :path="`${itemPath}.icon`" label="Icon" :options="FUNCTION_ICON_OPTIONS" placeholder="No icon" />
            <TextField :path="`${itemPath}.dressCode`" label="Dress code" hint="e.g. Yellow & green" />
          </div>
          <TextField :path="`${itemPath}.venue`" label="Where" hint="e.g. Main Hall, Sri Venkateswara Kalyana Vedika" />
          <TextField :path="`${itemPath}.description`" label="Description" :rows="2" />
          <CheckboxField :path="`${itemPath}.highlight`" label="Highlight this function" hint="Use for the main event." />
        </div>
      </template>
    </RepeatableList>
  </FormSection>

  <FormSection id="sec-venue" title="Venue" description="Where the event takes place. Leave the name empty to hide the section.">
    <TextField path="content.venue.name" label="Venue name" hint="e.g. Sri Venkateswara Kalyana Vedika" />
    <div class="grid gap-4 sm:grid-cols-2">
      <LinesField path="content.venue.addressLines" label="Address" :rows="3" />
      <LinesField path="content.venue.notes" label="Notes for guests" :rows="3" hint="One per line, e.g. parking." />
    </div>
    <TextField path="content.venue.landmark" label="Landmark" />
    <h3 class="adm-subheading">Map</h3>
    <div class="grid gap-4 sm:grid-cols-2">
      <NumberField
        path="content.venue.coordinates.lat"
        label="Latitude"
        step="any"
        :min="-90"
        :max="90"
        hint="In Google Maps, right-click the venue: the first number."
      />
      <NumberField path="content.venue.coordinates.lng" label="Longitude" step="any" :min="-180" :max="180" hint="The second number." />
    </div>
    <CheckboxField
      path="content.venue.showMapPreview"
      :default-value="true"
      label="Show a map on the invitation"
      hint="Needs the coordinates above or a Google Maps embed address."
    />
    <TextField
      path="content.venue.mapsUrl"
      label="Google Maps link"
      type="url"
      hint="Optional. Made from the coordinates when empty."
    />
    <TextField
      path="content.venue.directionsUrl"
      label="Directions link"
      type="url"
      hint="Optional. Made from the coordinates when empty."
    />
    <TextField
      path="content.venue.mapEmbedUrl"
      label="Google Maps embed address"
      type="url"
      hint="Optional. In Google Maps: Share → Embed a map, then copy only the address inside src=&quot;…&quot;."
    />
  </FormSection>

  <FormSection
    id="sec-gallery"
    title="Photos"
    :description="
      uploadsOn
        ? 'The gallery, in this order. Upload photos, or add ones already online by their address.'
        : 'The gallery, in this order. Uploads are not set up on this server, so add photos by their web address.'
    "
  >
    <BulkPhotoUpload v-if="uploadsOn" path="content.gallery" :max="60" :new-item="newPhoto" />
    <RepeatableList
      path="content.gallery"
      :item-label="photoLabel"
      :new-item="newPhoto"
      :add-label="uploadsOn ? 'Add by address' : 'Add photo'"
      empty-text="No photos yet. The gallery is hidden until one is added."
      :max="60"
    >
      <template #summary="{ item }">
        <img
          v-if="photoThumb(item)"
          :key="photoThumb(item)"
          :src="photoThumb(item)"
          alt=""
          class="h-7 w-7 flex-none rounded object-cover"
          loading="lazy"
          aria-hidden="true"
          @error="(event) => event.target.classList.add('invisible')"
        />
      </template>
      <template #default="{ itemPath }">
        <div class="space-y-4">
          <ImageField :path="`${itemPath}.src`" label="Photo address" name="gallery photo" required set-size />
          <div class="grid gap-4 sm:grid-cols-2">
            <TextField :path="`${itemPath}.caption`" label="Caption" />
            <SelectField
              :path="`${itemPath}.category`"
              label="Category"
              :options="categoryOptions"
              :default-value="isWedding ? 'couple' : 'event'"
              required
            />
          </div>
          <TextField :path="`${itemPath}.alt`" label="Photo description" hint="Read aloud by screen readers." />
          <div class="grid gap-4 sm:grid-cols-3">
            <TextField
              :path="`${itemPath}.thumb`"
              label="Thumbnail address"
              type="url"
              hint="Optional smaller copy. Not needed for uploaded photos."
            />
            <NumberField :path="`${itemPath}.width`" label="Width (px)" :min="1" hint="Keeps the layout steady." />
            <NumberField :path="`${itemPath}.height`" label="Height (px)" :min="1" />
          </div>
        </div>
      </template>
    </RepeatableList>
  </FormSection>

  <FormSection id="sec-family" title="Family message" description="A warm note from the family and the hosts' names.">
    <div class="grid gap-4 sm:grid-cols-2">
      <TextField path="content.familyMessage.heading" label="Heading" />
      <TextField path="content.familyMessage.headingTelugu" label="Heading in Telugu" lang="te" />
    </div>
    <TextField path="content.familyMessage.message" label="Message" :rows="4" />
    <h3 class="adm-subheading">Host families</h3>
    <RepeatableList
      path="content.familyMessage.hosts"
      :item-label="hostLabel"
      :new-item="newHost"
      add-label="Add family"
      empty-text="No host families listed."
      :max="6"
    >
      <template #default="{ itemPath }">
        <div class="grid gap-4 sm:grid-cols-2">
          <TextField :path="`${itemPath}.side`" label="Side" :hint="hints.side" />
          <TextField :path="`${itemPath}.place`" label="Place" />
          <div class="sm:col-span-2">
            <LinesField :path="`${itemPath}.names`" label="Names" :rows="3" hint="One person per line." />
          </div>
        </div>
      </template>
    </RepeatableList>
    <TextField path="content.familyMessage.compliments" label="Compliments line" />
  </FormSection>

  <FormSection
    id="sec-rsvp"
    title="RSVP"
    description="Guests reply on WhatsApp to these contacts. With no contacts the section is hidden."
  >
    <div class="grid gap-4 sm:grid-cols-2">
      <TextField path="content.rsvp.heading" label="Heading" />
      <DateTimeField path="content.rsvp.deadline" label="Reply by" />
    </div>
    <TextField path="content.rsvp.message" label="Message" :rows="2" />
    <h3 class="adm-subheading">Contacts</h3>
    <RepeatableList
      path="content.rsvp.contacts"
      :item-label="contactLabel"
      :new-item="newContact"
      add-label="Add contact"
      empty-text="No contacts yet."
      :max="6"
    >
      <template #default="{ itemPath }">
        <div class="grid gap-4 sm:grid-cols-3">
          <TextField :path="`${itemPath}.label`" label="Button label" required :hint="hints.contact" />
          <TextField :path="`${itemPath}.name`" label="Name" />
          <TextField
            :path="`${itemPath}.whatsapp`"
            label="WhatsApp number"
            required
            type="tel"
            inputmode="tel"
            hint="With country code, e.g. 91 98765 43210"
          />
        </div>
      </template>
    </RepeatableList>
  </FormSection>

  <FormSection
    id="sec-opening"
    title="Opening & blessings"
    description="The doors, the Ganesha blessing (or your own picture), the slokam and the opening lines. Filled with texts for the occasion on every new invitation."
  >
    <h3 class="adm-subheading">Doors</h3>
    <div class="grid gap-4 sm:grid-cols-3">
      <TextField path="content.entrance.welcomeTelugu" label="Welcome in Telugu" lang="te" />
      <TextField path="content.entrance.heading" label="Heading" />
      <TextField path="content.entrance.cta" label="Button text" />
    </div>
    <h3 class="adm-subheading">Blessings</h3>
    <p class="adm-hint -mt-2">
      Leave the invocation empty to show the occasion's emblem instead of Lord Ganesha. A picture replaces either of them.
    </p>
    <div class="grid gap-4 sm:grid-cols-2">
      <TextField path="content.blessings.deityTelugu" label="Invocation in Telugu" lang="te" hint="Match it to the picture, e.g. ఓం నమో వేంకటేశాయ" />
      <TextField path="content.blessings.deity" label="Invocation" />
      <TextField path="content.blessings.auspiciousTelugu" label="Auspicious words in Telugu" lang="te" />
      <TextField path="content.blessings.auspicious" label="Auspicious words" />
    </div>
    <div class="grid gap-4 sm:grid-cols-2">
      <ImageField
        path="content.blessings.image.src"
        label="Picture"
        name="blessing picture"
        hint="Optional: the temple's deity, a family deity or another picture, shown in place of the Lord Ganesha drawing. A tall (portrait) picture fits the arch best."
        address-hint="Optional: a full https:// address of a tall (portrait) picture, shown in place of the Lord Ganesha drawing."
      />
      <TextField path="content.blessings.image.alt" label="Picture description" hint="Read aloud by screen readers, e.g. Lord Venkateswara." />
    </div>
    <h3 class="adm-subheading">Slokam</h3>
    <TextField path="content.slokam.title" label="Title" />
    <div class="grid gap-4 sm:grid-cols-2">
      <LinesField path="content.slokam.telugu" label="Slokam in Telugu" lang="te" hint="One pada per line." />
      <LinesField path="content.slokam.transliteration" label="Transliteration" hint="One pada per line." />
    </div>
    <TextField path="content.slokam.meaning" label="Meaning" :rows="2" />
    <h3 class="adm-subheading">Invitation</h3>
    <div class="grid gap-4 sm:grid-cols-2">
      <TextField path="content.invitation.titleTelugu" label="Title in Telugu" lang="te" />
      <TextField path="content.invitation.title" label="Title" />
    </div>
    <TextField path="content.invitation.intro" label="Opening lines" :rows="3" />
  </FormSection>

  <FormSection id="sec-closing" title="Closing & music">
    <h3 class="adm-subheading">Closing</h3>
    <div class="grid gap-4 sm:grid-cols-2">
      <TextField path="content.closing.telugu" label="Closing in Telugu" lang="te" :rows="2" />
      <TextField path="content.closing.translation" label="Translation" :rows="2" />
      <TextField path="content.closing.signoff" label="Sign-off" />
      <TextField path="content.closing.hashtag" label="Hashtag" :hint="hints.hashtag" />
    </div>
    <h3 class="adm-subheading">Background music</h3>
    <AudioField
      path="content.music"
      label="Music address"
      hint="Only music you have the rights to use. Clear all music fields to turn music off."
    />
    <div class="grid gap-4 sm:grid-cols-[1fr_9rem]">
      <TextField path="content.music.title" label="Track name" />
      <NumberField path="content.music.volume" label="Volume" :min="0" :max="1" step="0.05" hint="0 to 1" />
    </div>
  </FormSection>

  <FormSection
    id="sec-share-card"
    title="Link preview"
    description="What WhatsApp and other apps show when the link is shared."
  >
    <TextField
      path="content.meta.title"
      label="Title"
      :hint="hints.previewTitle"
    />
    <TextField path="content.meta.description" label="Description" :rows="2" />
    <ImageField
      path="content.meta.image.src"
      label="Preview image"
      name="link preview image"
      hint="Upload any photo: it is cropped to 1200 × 630 around faces automatically. Empty uses an uploaded photo from the gallery, or the photo above."
      address-hint="JPEG or PNG, about 1200 × 630 pixels and under 300 KB. WhatsApp does not show SVG."
    />
    <div class="grid gap-4 sm:grid-cols-3">
      <NumberField
        path="content.meta.image.width"
        label="Width (px)"
        :min="1"
        :hint="uploadsOn ? 'Not needed for uploaded images.' : ''"
      />
      <NumberField path="content.meta.image.height" label="Height (px)" :min="1" />
      <TextField path="content.locale" label="Locale" hint="Date format, e.g. en-IN" />
    </div>
    <TextField path="content.meta.image.alt" label="Image description" />
  </FormSection>
</template>
