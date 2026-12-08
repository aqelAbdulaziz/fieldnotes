<script setup>
import { computed, onMounted, ref } from 'vue'

const notes = ref([])
const query = ref('')
const editing = ref(null)
const title = ref('')
const content = ref('')
const loading = ref(true)
const busy = ref(false)
const error = ref('')
const message = ref('')
const deleteTarget = ref(null)
const dialog = ref(null)
const titleField = ref(null)

const visibleNotes = computed(() => {
  const term = query.value.trim().toLowerCase()
  return notes.value.filter(note => [note.title, note.content].some(value => value.toLowerCase().includes(term)))
})
const formatDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' })

async function request(path = '', options) {
  const response = await fetch('/api/notes' + path, options)
  if (response.status === 204) return
  const data = await response.json()
  if (!response.ok) throw new Error(data.error || 'Request failed.')
  return data
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    notes.value = await request()
  } catch (failure) {
    error.value = failure.message
  } finally {
    loading.value = false
  }
}

function reset() {
  editing.value = null
  title.value = ''
  content.value = ''
}

function edit(note) {
  error.value = ''
  message.value = ''
  editing.value = note.id
  title.value = note.title
  content.value = note.content
  titleField.value.focus()
}

async function save() {
  if (busy.value) return
  const id = editing.value
  busy.value = true
  error.value = ''
  message.value = ''
  try {
    const saved = await request(id === null ? '' : '/' + id, {
      method: id === null ? 'POST' : 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: title.value, content: content.value }),
    })
    notes.value = [saved, ...notes.value.filter(note => note.id !== saved.id)]
    reset()
    message.value = id === null ? 'Note created.' : 'Note updated.'
  } catch (failure) {
    error.value = failure.message
  } finally {
    busy.value = false
  }
}

function askToDelete(note) {
  deleteTarget.value = note
  dialog.value.showModal()
}

async function remove() {
  const note = deleteTarget.value
  if (!note || busy.value) return
  dialog.value.close()
  error.value = ''
  message.value = ''
  busy.value = true
  try {
    await request('/' + note.id, { method: 'DELETE' })
    notes.value = notes.value.filter(item => item.id !== note.id)
    if (editing.value === note.id) reset()
    message.value = 'Note deleted.'
  } catch (failure) {
    error.value = failure.message
  } finally {
    busy.value = false
  }
}

onMounted(load)
</script>

<template>
  <main>
    <header>
      <h1>Fieldnotes<span>.</span></h1>
      <p>Draft, edit, and find your notes in one place.</p>
    </header>

    <div class="feedback">
      <p v-if="message" role="status">{{ message }}</p>
      <p v-if="error" role="alert">{{ error }}</p>
    </div>

    <div class="workspace">
      <section class="editor" aria-labelledby="editor-title">
        <h2 id="editor-title">{{ editing === null ? 'New note' : 'Edit note' }}</h2>
        <form @submit.prevent="save">
          <label for="title">Title</label>
          <input id="title" ref="titleField" v-model="title" required maxlength="120" placeholder="Give your note a title">
          <label for="content">Content</label>
          <textarea id="content" v-model="content" required maxlength="10000" rows="8" placeholder="Start writing…"></textarea>
          <div class="actions">
            <button type="submit" class="primary" :disabled="busy">{{ editing === null ? 'Create note' : 'Save changes' }}</button>
            <button v-if="editing !== null" type="button" :disabled="busy" @click="reset">Cancel</button>
          </div>
        </form>
      </section>

      <section class="collection" aria-labelledby="notes-title">
        <div class="collection-header">
          <h2 id="notes-title">Your notes <small>{{ notes.length }}</small></h2>
          <label for="search" class="sr-only">Search notes</label>
          <input id="search" v-model="query" type="search" placeholder="Search notes">
        </div>
        <p v-if="loading" class="empty">Loading notes…</p>
        <div v-else-if="error && !notes.length" class="empty">
          <button type="button" @click="load">Reload notes</button>
        </div>
        <p v-else-if="!visibleNotes.length" class="empty">
          {{ query.trim() ? 'No notes match your search.' : 'No notes yet. Create your first note to get started.' }}
        </p>
        <div v-else class="notes">
          <article v-for="note in visibleNotes" :key="note.id" :class="{ selected: editing === note.id }">
            <time :datetime="note.updated_at">{{ formatDate.format(new Date(note.updated_at)) }}</time>
            <h3>{{ note.title }}</h3>
            <p class="note-content">{{ note.content }}</p>
            <div class="actions">
              <button type="button" :disabled="busy" :aria-label="'Edit ' + note.title" @click="edit(note)">Edit</button>
              <button type="button" class="danger" :disabled="busy" :aria-label="'Delete ' + note.title" @click="askToDelete(note)">Delete</button>
            </div>
          </article>
        </div>
      </section>
    </div>

    <dialog ref="dialog" aria-labelledby="delete-title">
      <h2 id="delete-title">Delete this note?</h2>
      <p>“{{ deleteTarget?.title }}” will be permanently removed.</p>
      <div class="actions">
        <button type="button" autofocus @click="dialog.close()">Cancel</button>
        <button type="button" class="destructive" @click="remove">Delete note</button>
      </div>
    </dialog>
  </main>
</template>
