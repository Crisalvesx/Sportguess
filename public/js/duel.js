// Modo 2 Jogadores: palpites alternados na mesma tela, placar e troca de cenas.
(() => {
  const root = document.getElementById('duel')
  if (!root) return

  const $ = (id) => document.getElementById(id)
  const csrf = root.dataset.csrf
  let st = JSON.parse(root.dataset.state)
  let picked = null
  let suggestTimer = null
  let suggestCtrl = null

  async function post(url, body) {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-CSRF-TOKEN': csrf,
      },
      body: JSON.stringify(body || {}),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(data.error || 'Algo deu errado. Tente de novo.')
    return data
  }

  function setBlur(px) {
    $('video').style.filter = `blur(${px}px)`
    $('blurtag').textContent = `● Blur: ${px}px`
  }

  function setMsg(text, ok) {
    const el = $('msg')
    el.textContent = text
    el.className = 'fw-semibold mt-3 ' + (ok ? 'text-success' : 'text-danger')
  }

  function pulse(cls) {
    root.classList.remove('fx-good', 'fx-bad')
    void root.offsetWidth
    root.classList.add(cls)
    root.addEventListener('animationend', () => root.classList.remove(cls), { once: true })
  }

  function showAnswer(athlete) {
    if (!athlete) return
    $('answerName').textContent = athlete.name
    const photo = $('answerPhoto')
    if (athlete.photoUrl) {
      photo.src = athlete.photoUrl
      photo.hidden = false
    } else {
      photo.hidden = true
    }
    $('answer').hidden = false
  }

  // desenha placar, vez, banner e botão a partir do estado do servidor
  function render() {
    for (const i of [0, 1]) {
      $('score' + i).textContent = st.score[i]
      $('misses' + i).textContent = `Erros na cena: ${st.misses[i]}/${st.maxMisses}`
      $('pips' + i)
        .querySelectorAll('.pip')
        .forEach((pip, n) => pip.classList.toggle('on', st.score[i] > n))
      $('player' + i).classList.toggle('is-active', !st.finished && st.turn === i)
    }
    $('banner').hidden = !st.lastChance
    $('bannerName').textContent = st.names[1]
    $('scene').textContent = $('scene').textContent.replace(/Cena \d+/, `Cena ${st.scene}`)

    const locked = st.sceneDone || st.finished
    $('guess').disabled = locked
    $('guess').placeholder = locked ? '' : `Vez de ${st.names[st.turn]}: digite o atleta...`
    $('btn').textContent = st.finished ? 'Ver resultado' : st.sceneDone ? 'Próxima cena →' : 'Confirmar ➤'
  }

  // ---------- sugestões enquanto digita ----------
  const box = $('suggest')

  function hideSuggestions() {
    box.hidden = true
    box.replaceChildren()
  }

  function renderSuggestions(list) {
    box.replaceChildren()
    if (!list.length) return hideSuggestions()
    for (const p of list) {
      const b = document.createElement('button')
      b.type = 'button'
      b.textContent = p.name
      b.addEventListener('mousedown', (e) => {
        e.preventDefault()
        picked = p
        $('guess').value = p.name
        hideSuggestions()
        $('guess').focus()
      })
      box.appendChild(b)
    }
    box.hidden = false
  }

  $('guess').addEventListener('input', () => {
    picked = null
    clearTimeout(suggestTimer)
    const q = $('guess').value.trim()
    if (st.sceneDone || st.finished || q.length < 3) return hideSuggestions()

    suggestTimer = setTimeout(async () => {
      if (suggestCtrl) suggestCtrl.abort()
      suggestCtrl = new AbortController()
      try {
        const res = await fetch('/jogar/sugestoes?modo=duelo&q=' + encodeURIComponent(q), {
          signal: suggestCtrl.signal,
          headers: { Accept: 'application/json' },
        })
        if (!res.ok) return hideSuggestions()
        const data = await res.json()
        renderSuggestions(data.results || [])
      } catch (e) {
        // sem sugestões o jogador continua digitando livremente
      }
    }, 400)
  })

  $('guess').addEventListener('blur', () => setTimeout(hideSuggestions, 150))

  // ---------- palpite e próxima cena ----------
  async function sendGuess() {
    const guess = $('guess').value.trim()
    if (guess.length < 2) return setMsg('Digite pelo menos 2 letras.', false)

    const externalId = picked && picked.name === guess ? picked.externalId : ''
    const r = await post('/duelo/palpite', { guess, externalId })
    picked = null
    hideSuggestions()
    $('guess').value = ''

    st = r
    setBlur(r.blur)
    showAnswer(r.athlete)
    render()

    const who = st.names[r.by]
    if (r.event === 'hit') {
      pulse('fx-good')
      setMsg(`${who} acertou! +1 ponto`, true)
    } else {
      pulse('fx-bad')
      if (st.sceneDone) setMsg('Ninguém acertou essa cena.', false)
      else setMsg(`${who} errou. Agora é a vez de ${st.names[st.turn]}.`, false)
    }
    if (st.finished) setMsg('Fim do duelo! Veja o resultado.', true)
    if (!locked()) $('guess').focus()
  }

  const locked = () => st.sceneDone || st.finished

  async function nextScene() {
    const r = await post('/duelo/proxima')
    if (r.finished) {
      window.location.href = r.redirect
      return
    }
    st = r
    $('video').src = r.videoUrl
    $('video').play().catch(() => {})
    setBlur(r.blur)
    $('answer').hidden = true
    setMsg('', true)
    render()
    $('guess').focus()
  }

  $('guessForm').addEventListener('submit', async (e) => {
    e.preventDefault()
    $('btn').disabled = true
    try {
      if (st.finished) window.location.href = '/duelo/resultado'
      else if (st.sceneDone) await nextScene()
      else await sendGuess()
    } catch (err) {
      setMsg(err.message, false)
    } finally {
      $('btn').disabled = false
    }
  })

  render()
  if (!locked()) $('guess').focus()
})()
