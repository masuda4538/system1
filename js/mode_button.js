const mode_button = document.getElementById('mode_button');
let isDark = false;

mode_button.addEventListener('click', () => {
  isDark = !isDark;
  document.body.style.backgroundColor = isDark ? '#000000' : '#FFFFFF';
  document.body.style.color = isDark ? '#FFFFFF' : '#000000';
  mode_button.textContent = isDark ? '背景を白にする' : '背景を黒にする';
});