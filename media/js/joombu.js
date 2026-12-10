/**
 * JoomGallery Editor Button Plugin 'JoomBu'
 * Opens the JoomGallery image selector in a dialog and inserts the chosen image into the editor.
 */
import { JoomlaEditorButton } from 'editor-api';
import JoomlaDialog from 'joomla.dialog';

const options = Joomla.getOptions('plg_editors-xtd_joombu') || {};

const insert = async (editor, id, title) => {
  const response = await fetch(`${options.ajax}&id=${encodeURIComponent(id)}&type=detail`, { credentials: 'same-origin' });
  const json = await response.json();
  const result = json && json.data && json.data[0];

  if (!result || !result.url) {
    Joomla.renderMessages({ error: [(result && result.error) || 'JoomBu: image not found'] });
    return;
  }

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  editor.replaceSelection(`<img src="${esc(result.url)}" alt="${esc(title)}">`);
};

JoomlaEditorButton.registerAction('joombu', (editor) => {
  const dialog = new JoomlaDialog({
    popupType: 'iframe',
    src: options.modal,
    textHeader: options.title,
    popupButtons: [
      ...[['images', options.modal], ['upload', options.upload], ['category', options.category]]
        .filter(([, url]) => url)
        .map(([key, url]) => ({
          label: options.text[key],
          className: 'button btn btn-secondary',
          location: 'header',
          onClick: () => {
            dialog.querySelector('iframe').src = url;
          },
        })),
      {
      label: '',
      ariaLabel: 'Close',
      className: 'button-close btn-close',
      data: { buttonClose: '', dialogClose: '' },
      location: 'header',
      },
    ],
  });

  const hook = () => {
    const frame = dialog.querySelector('iframe');
    const doc = frame && frame.contentDocument;

    if (!doc) {
      return;
    }

    const form = doc.getElementById('adminForm');
    if (form && form.action.indexOf('required=') === -1) {
      form.action += (form.action.indexOf('?') === -1 ? '?' : '&') + 'required=1';
    }

    doc.querySelectorAll('.button-select[data-image-value="0"]').forEach((el) => el.closest('div') ? el.closest('div').remove() : el.remove());

    doc.querySelectorAll('.button-select:not([data-joombu])').forEach((el) => {
      el.setAttribute('data-joombu', '1');
      el.addEventListener('click', (e) => {
        e.preventDefault();
        const id = el.getAttribute('data-image-value');
        const title = el.getAttribute('data-image-title') || '';

        if (id && id !== '0') {
          insert(editor, id, title);
        }
        dialog.close();
      });
    });
  };

  dialog.addEventListener('joomla-dialog:load', () => {
    const frame = dialog.querySelector('iframe');
    hook();
    if (frame && !frame.dataset.joombu) {
      frame.dataset.joombu = '1';
      frame.addEventListener('load', hook);
    }
  });
  dialog.addEventListener('joomla-dialog:close', () => dialog.destroy());
  dialog.show();
});
