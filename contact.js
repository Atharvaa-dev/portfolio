(() => {
  // Web3Forms setup: paste the public form access key for the verified
  // portfolio inbox here. Never put an account password or private token here.
  const YOUR_ACCESS_KEY = '699db58a-39a5-4afe-bb6d-5c10a5872901';

  const form = document.querySelector('#contact form');
  const compose = form.querySelector('.compose');
  const sent = form.querySelector('.sent');
  const send = form.querySelector('.send');
  const status = form.querySelector('.send-status');
  const fields = [...form.querySelectorAll('.field input, .field textarea')];
  const message = form.elements.message;
  const counter = form.querySelector('.count');
  const email = document.querySelector('.email a');
  const copy = document.querySelector('.copy');
  const feedback = document.querySelector('.feedback');
  let submitting = false;
  let copyTimeout;

  document.querySelector('footer .year').textContent = new Date().getFullYear();

  const copyIcon = copy.querySelector('svg').cloneNode(true);
  copy.addEventListener('click', async () => {
    clearTimeout(copyTimeout);
    try {
      await navigator.clipboard.writeText(email.textContent);
      feedback.textContent = 'Email copied';
      copy.classList.add('copied');
      copy.querySelector('svg').innerHTML = '<path d="m5 12 4.5 4.5L19 7"/>';
    } catch {
      window.getSelection().selectAllChildren(email);
      feedback.textContent = 'Email selected. Choose Copy to save it.';
    }
    copyTimeout = setTimeout(() => {
      feedback.textContent = '';
      copy.classList.remove('copied');
      copy.querySelector('svg').replaceChildren(...copyIcon.cloneNode(true).childNodes);
    }, 2400);
  });

  function updateCount() {
    counter.textContent = message.value.length + ' / ' + message.maxLength;
    counter.classList.toggle('near-limit', message.value.length >= message.maxLength - 100);
  }

  function validate(field) {
    const value = field.value.trim();
    const required = {
      name: 'Enter your name.',
      email: 'Enter your email address.',
      message: 'Write a message before sending.'
    };
    let issue = '';
    if (!value) issue = required[field.name];
    else if (field.name === 'email' && (field.validity.typeMismatch || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))) {
      issue = 'Use an email like you@example.com.';
    } else if (value.length > field.maxLength) issue = 'Use up to ' + field.maxLength + ' characters.';
    field.setAttribute('aria-invalid', String(!!issue));
    document.getElementById(field.name + '-error').textContent = issue;
    return !issue;
  }

  function notify(text = '', problem = false) {
    status.classList.toggle('problem', problem);
    status.textContent = text;
    if (problem) {
      const direct = document.createElement('a');
      direct.href = email.href;
      direct.textContent = 'Email me directly';
      status.append(' ', direct, '.');
    }
  }

  function pending(busy) {
    submitting = busy;
    send.disabled = busy;
    send.querySelector('span').textContent = busy ? 'Sending…' : 'Send message';
    form.setAttribute('aria-busy', String(busy));
    fields.forEach(field => { field.readOnly = busy; });
  }

  function confirmSend() {
    form.reset();
    updateCount();
    fields.forEach(field => field.removeAttribute('aria-invalid'));
    compose.hidden = true;
    sent.hidden = false;
    const heading = sent.querySelector('h3');
    heading.focus({preventScroll: true});
    const rect = heading.getBoundingClientRect();
    if (rect.top < document.querySelector('header').offsetHeight || rect.bottom > innerHeight) {
      heading.scrollIntoView({ block: 'center' });
    }
    form.dispatchEvent(new Event('messagesent'));
  }

  for (const field of fields) {
    // Validate on submit, then clear each error as its field is corrected.
    // Inserting an error on blur can move a button during a tap.
    field.addEventListener('input', () => {
      if (field.getAttribute('aria-invalid') === 'true') validate(field);
      if (field === message) updateCount();
      if (status.textContent) notify();
    });
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submitting || compose.hidden || form.elements.botcheck.checked) return;
    notify();
    const invalid = fields.filter(field => !validate(field));
    if (invalid.length) {
      invalid[0].focus();
      return;
    }
    if (!YOUR_ACCESS_KEY) {
      notify('The form isn’t connected yet. Your draft is still here.', true);
      return;
    }
    const data = new FormData(form);
    fields.forEach(field => data.set(field.name, field.value.trim()));
    data.set('access_key', YOUR_ACCESS_KEY);
    data.set('subject', 'New message from Atharva’s portfolio');
    data.set('from_name', 'Atharva’s portfolio');
    pending(true);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    let confirmed = false;
    try {
      const response = await fetch(form.action, {
        method: 'POST', body: data, headers: { Accept: 'application/json' },
        signal: controller.signal, credentials: 'omit'
      });
      const result = await response.json();
      confirmed = response.ok && result.success === true;
      if (!confirmed) {
        notify(response.status === 429 ? 'Too many attempts. Please try later.' :
          'The service couldn’t send your message. Please try again.', true);
      }
    } catch {
      notify(controller.signal.aborted ? 'No confirmation arrived in time. Your draft is still here.' :
        'Couldn’t confirm delivery. Check your connection and try again.', true);
    } finally {
      clearTimeout(timeout);
      pending(false);
    }
    if (confirmed) confirmSend();
  });

  form.querySelector('.another').addEventListener('click', () => {
    sent.hidden = true;
    compose.hidden = false;
    fields[0].focus();
  });
  updateCount();
  form.noValidate = true;
  send.disabled = false;
})();
