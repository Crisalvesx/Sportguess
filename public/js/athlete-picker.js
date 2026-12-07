// Escolha do atleta no formulário de vídeo: busca no banco + na API, filtrando pela categoria.
(() => {
  const root = document.getElementById('picker')
  if (!root) return

  const $ = (id) => document.getElementById(id)
  const category = $('categoryId')
  const input = $('athleteSearch')
  const box = $('suggestions')
  const picked = $('picked')
  const err = $('pickError')
  const f = {
    athleteId: $('f_athleteId'),
    externalId: $('f_externalId'),
    name: $('f_name'),
    photoUrl: $('f_photoUrl'),
  }
  let timer = null
  let ctrl = null

  const slug = () => (category.selectedOptions[0] && category.selectedOptions[0].dataset.slug) || ''
  const tiny = (url) => (url ? url + '/tiny' : '')

  function clearPick() {
    Object.values(f).forEach((el) => (el.value = ''))
    picked.hidden = true
    picked.replaceChildren()
  }

  function renderPicked(p, manual) {
    picked.replaceChildren()
    if (p.photoUrl) {
      const img = document.createElement('img')
      img.src = tiny(p.photoUrl)
      img.alt = ''
      picked.appendChild(img)
    }
    const span = document.createElement('span')
    span.textContent = p.name + (manual ? ' (nome digitado, sem foto)' : '')
    picked.appendChild(span)
    picked.hidden = false
  }

  function setPick(p, manual) {
    f.athleteId.value = p.athleteId || ''
    f.externalId.value = p.externalId || ''
    f.name.value = p.name
    f.photoUrl.value = p.photoUrl || ''
    input.value = p.name
    err.hidden = true
    box.hidden = true
    renderPicked(p, manual)
  }

  function addMessage(text) {
    const div = document.createElement('div')
    div.className = 'empty'
    div.textContent = text
    box.appendChild(div)
  }

  function render(results, error, typed) {
    box.replaceChildren()
    for (const p of results) {
      const b = document.createElement('button')
      b.type = 'button'
      if (p.photoUrl) {
        const img = document.createElement('img')
        img.src = tiny(p.photoUrl)
        img.alt = ''
        b.appendChild(img)
      }
      const label = document.createElement('span')
      label.textContent = p.name + (p.team ? ' · ' + p.team : '') + (p.athleteId ? ' · já cadastrado' : '')
      b.appendChild(label)
      b.addEventListener('click', () => setPick(p, false))
      box.appendChild(b)
    }
    if (!results.length) addMessage('Nenhum atleta encontrado nessa categoria.')
    if (error) addMessage(error)

    const manual = document.createElement('button')
    manual.type = 'button'
    manual.textContent = 'Usar "' + typed + '" como nome (sem foto)'
    manual.addEventListener('click', () => setPick({ name: typed }, true))
    box.appendChild(manual)
    box.hidden = false
  }

  async function search() {
    const q = input.value.trim()
    if (q.length < 2) return (box.hidden = true)
    if (!slug()) {
      box.replaceChildren()
      addMessage('Escolha a categoria primeiro.')
      box.hidden = false
      return
    }
    if (ctrl) ctrl.abort()
    ctrl = new AbortController()
    try {
      const url = '/admin/atletas/buscar?categoria=' + encodeURIComponent(slug()) + '&q=' + encodeURIComponent(q)
      const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } })
      if (!res.ok) throw new Error('falhou')
      const data = await res.json()
      render(data.results || [], data.error, q)
    } catch (e) {
      if (e.name !== 'AbortError') render([], 'Não foi possível buscar agora.', q)
    }
  }

  input.addEventListener('input', () => {
    clearPick()
    clearTimeout(timer)
    timer = setTimeout(search, 400)
  })

  category.addEventListener('change', () => {
    clearPick()
    if (input.value.trim().length >= 2) search()
  })

  document.addEventListener('click', (e) => {
    if (!root.contains(e.target)) box.hidden = true
  })

  // bloqueia arquivo grande na hora de anexar (o servidor aceita até 25 MB)
  const fileInput = $('video')
  const fileErr = $('fileError')
  const MAX_BYTES = 25 * 1024 * 1024
  // mostra resolução, duração e tamanho do vídeo escolhido, com avisos para ajudar na visibilidade
  const fileInfo = $('fileInfo')
  function showInfo(text, ok) {
    fileInfo.textContent = text
    fileInfo.className = 'small mt-2 ' + (ok ? 'text-success' : 'text-warning')
    fileInfo.hidden = false
  }
  function describeVideo(file) {
    fileInfo.hidden = true
    if (!file) return
    const url = URL.createObjectURL(file)
    const probe = document.createElement('video')
    probe.preload = 'metadata'
    probe.muted = true
    probe.onloadedmetadata = () => {
      const w = probe.videoWidth
      const h = probe.videoHeight
      const seconds = Math.round(probe.duration)
      const warnings = []
      if (w < 640) warnings.push('Resolução baixa: prefira 1280×720 para o atleta ficar visível.')
      if (h > w) warnings.push('Vídeo vertical: aparece com barras nas laterais. Prefira horizontal (16:9).')
      if (seconds > 20) warnings.push('Vídeo longo (' + seconds + ' s): corte para 5 a 10 segundos.')
      const base = w + '×' + h + ' px · ' + seconds + ' s · ' + (file.size / 1048576).toFixed(1) + ' MB'
      showInfo(warnings.length ? base + ' — ' + warnings.join(' ') : base + ' ✓', warnings.length === 0)
      URL.revokeObjectURL(url)
    }
    probe.onerror = () => {
      showInfo('Não consegui ler esse vídeo no navegador. Prefira mp4 (H.264) ou webm.', false)
      URL.revokeObjectURL(url)
    }
    probe.src = url
  }

  fileInput.addEventListener('change', () => {
    const file = fileInput.files[0]
    if (file && file.size > MAX_BYTES) {
      fileInput.value = ''
      fileInfo.hidden = true
      fileErr.textContent =
        'Esse arquivo tem ' + (file.size / 1048576).toFixed(1) + ' MB e o limite é 25 MB. ' +
        'Corte o vídeo (5 a 8 segundos bastam) ou comprima antes de enviar.'
      fileErr.hidden = false
    } else {
      fileErr.hidden = true
      describeVideo(file)
    }
  })

  $('videoForm').addEventListener('submit', (e) => {
    if (!f.name.value && !f.athleteId.value) {
      e.preventDefault()
      err.hidden = false
      input.focus()
    }
  })

  // edição: já começa com o atleta atual escolhido
  if (root.dataset.athleteName) {
    setPick({
      athleteId: root.dataset.athleteId,
      name: root.dataset.athleteName,
      photoUrl: root.dataset.athletePhoto,
    }, false)
  }
})()
