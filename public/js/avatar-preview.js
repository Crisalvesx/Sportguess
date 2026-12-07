// Foto de perfil: mostra a prévia ao escolher o arquivo e barra arquivo inválido ou grande demais.
(() => {
  const input = document.getElementById('avatar')
  if (!input) return

  const box = document.getElementById('avatarPreviewBox')
  const err = document.getElementById('avatarError')
  const remove = document.getElementById('removeAvatar')
  const original = box.innerHTML
  const MAX_BYTES = 2 * 1024 * 1024
  const TYPES = ['image/jpeg', 'image/png', 'image/webp']

  input.addEventListener('change', () => {
    const file = input.files[0]
    err.hidden = true

    if (!file) {
      box.innerHTML = original
      return
    }
    if (!TYPES.includes(file.type) || file.size > MAX_BYTES) {
      input.value = ''
      err.textContent = 'A foto precisa ser JPG, PNG ou WebP e ter até 2 MB.'
      err.hidden = false
      box.innerHTML = original
      return
    }

    const img = document.createElement('img')
    img.className = 'avatar avatar-xl'
    img.alt = ''
    img.src = URL.createObjectURL(file)
    box.replaceChildren(img)
    if (remove) remove.checked = false
  })

  if (remove) {
    remove.addEventListener('change', () => {
      if (!remove.checked) return
      input.value = ''
      err.hidden = true
      box.innerHTML = original
    })
  }
})()
