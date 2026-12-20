'use strict';
const form = document.getElementById('request-form');
if (form) {
  const model = document.getElementById('model');
  const issue = document.getElementById('issue');
  const result = document.getElementById('result');
  const message = document.getElementById('message');
  const status = document.getElementById('status');
  const prefill = new URLSearchParams(location.search).get('model');
  if (prefill) model.value = prefill.slice(0, 80);
  const reset = () => { result.hidden = true; status.textContent = ''; };
  form.addEventListener('input', reset);
  document.querySelectorAll('[data-issue]').forEach((link) => {
    link.addEventListener('click', () => { issue.value = link.dataset.issue; reset(); });
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!model.value.trim()) { model.value = ''; model.reportValidity(); return; }
    message.value = `Здравствуйте! Нужен ремонт: ${model.value.trim()}. Проблема: ${issue.value}. Подскажите, пожалуйста, ориентировочную цену и срок.`;
    result.hidden = false;
    status.textContent = 'Сообщение готово, но ещё не отправлено.';
  });
  document.getElementById('copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(message.value); status.textContent = 'Текст скопирован. Вставьте его в SMS и отправьте.'; }
    catch { message.focus(); message.select(); status.textContent = 'Скопируйте выделенный текст вручную.'; }
  });
}
