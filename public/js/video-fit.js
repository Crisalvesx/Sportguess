// Ajusta o quadro ao formato do vídeo: horizontal (16:9) preenche o quadro;
// vídeo vertical (ex.: Shorts) aparece inteiro, com barras nas laterais, sem cortar o atleta.
(() => {
  const video = document.getElementById('video')
  if (!video) return
  const frame = video.closest('.player')
  if (!frame) return

  const fit = () => {
    if (!video.videoWidth) return
    frame.classList.toggle('is-portrait', video.videoHeight > video.videoWidth * 1.05)
  }

  video.addEventListener('loadedmetadata', fit) // dispara de novo a cada troca de cena
  if (video.readyState >= 1) fit()
})()
