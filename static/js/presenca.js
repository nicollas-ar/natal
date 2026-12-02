(() => {
  'use strict';
  const dialog = document.getElementById('euVou');
  if (!dialog) return;
  const form = document.getElementById('euVouForm');
  const ok = document.getElementById('euVouOk');
  const erro = document.getElementById('euVouErro');
  const outra = form.elements.outra;
  const enviar = form.querySelector('.eu-vou-enviar');
  const CHAVE = 'natal-eu-vou';
  const ler = () => {
    try {
      return JSON.parse(localStorage.getItem(CHAVE)) || [];
    } catch {
      return [];
    }
  };
  function mostrarConfirmados() {
    const nomes = ler();
    const el = document.getElementById('jaVou');
    const botao = document.querySelector('[data-eu-vou]');
    if (!el || !nomes.length) return;
    el.textContent = '✓ Confirmado: ' + nomes.join(', ');
    el.hidden = false;
    if (botao) botao.textContent = 'Confirmar mais alguém';
  }
  function abrir() {
    form.hidden = false;
    ok.hidden = true;
    erro.textContent = '';
    if (dialog.showModal) dialog.showModal();
    else dialog.setAttribute('open', '');
    document.body.classList.add('com-dialogo');
    setTimeout(() => form.elements.nome.focus({ preventScroll: true }), 60);
  }
  function fechar() {
    if (dialog.close) dialog.close();
    else dialog.removeAttribute('open');
  }
  dialog.addEventListener('close', () => document.body.classList.remove('com-dialogo'));
  // tocar fora do formulário fecha
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) fechar();
  });
  document.querySelectorAll('[data-eu-vou]').forEach((b) => b.addEventListener('click', abrir));
  dialog.querySelectorAll('[data-fechar]').forEach((b) => b.addEventListener('click', fechar));
  dialog.querySelector('[data-outra]').addEventListener('click', () => {
    form.reset();
    outra.hidden = true;
    abrir();
  });
  form.addEventListener('change', (e) => {
    if (e.target.name !== 'origem') return;
    outra.hidden = e.target.value !== 'outra';
    if (!outra.hidden) outra.focus();
  });
  function falha(msg, campo) {
    erro.textContent = msg;
    const el = campo === 'paroquia' ? (outra.hidden ? form.querySelector('[name=origem]') : outra) : form.elements[campo];
    if (el) el.focus();
  }
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    erro.textContent = '';
    const nome = form.elements.nome.value.trim();
    const idade = form.elements.idade.value.trim();
    const origem = form.querySelector('[name=origem]:checked');
    if (nome.length < 2) return falha('Digite o nome de quem vai.', 'nome');
    if (idade === '' || +idade < 0 || +idade > 110) return falha('Digite a idade (de 0 a 110).', 'idade');
    if (!origem) return falha('Escolha a paróquia de origem.', 'paroquia');
    const paroquia = origem.value === 'outra' ? outra.value.trim() : origem.value;
    if (paroquia.length < 2) return falha('Escreva o nome da paróquia.', 'paroquia');
    enviar.disabled = true;
    enviar.textContent = 'Enviando...';
    try {
      const r = await fetch('/api/presenca', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome, idade, paroquia, site: form.elements.site.value })
      });
      const dados = await r.json().catch(() => ({}));
      if (!r.ok) return falha(dados.erro || 'Não deu certo. Tente de novo.', dados.campo || 'nome');
      const nomes = ler();
      nomes.push(nome.split(' ')[0]);
      try {
        localStorage.setItem(CHAVE, JSON.stringify(nomes.slice(-12)));
      } catch {}
      mostrarConfirmados();
      document.getElementById('euVouOkTitulo').textContent = 'Oba, ' + (dados.nome || nome.split(' ')[0]) + '!';
      form.hidden = true;
      ok.hidden = false;
      ok.focus({ preventScroll: true });
      form.reset();
      outra.hidden = true;
    } catch {
      falha('Sem conexão agora. Confira a internet e tente de novo.', 'nome');
    } finally {
      enviar.disabled = false;
      enviar.textContent = 'Confirmar presença';
    }
  });
  mostrarConfirmados();
})();
