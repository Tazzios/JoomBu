/**
 * JoomGallery Editor Button Plugin 'JoomBu'
 * Opens the JoomGallery image selector in a dialog and inserts the chosen image into the editor.
 */
import { JoomlaEditorButton } from 'editor-api';
import JoomlaDialog from 'joomla.dialog';

const options = Joomla.getOptions('plg_editors-xtd_joombu') || {};

const insert = (editor, id, title, type) => {
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  // Site-relative URL: works in the front-end and, via the base tag, in the back-end editor.
  const src = `index.php?option=com_joomgallery&amp;view=image&amp;format=raw&amp;type=${encodeURIComponent(type)}&amp;id=${encodeURIComponent(id)}`;
  // 'url': plain image with its URL. 'tag': JoomGallery 4 tag, replaced by the image when the page is shown.
  if (options.mode === 'url') {
    editor.replaceSelection(`<img src="${src}" alt="${esc(title)}">`);
  } else {
    // The content plugin calls the detail size "image".
    editor.replaceSelection(`{joomgallery:${parseInt(id, 10)} type=${type === 'detail' ? 'image' : type}}`);
  }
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

  let type = options.type || 'thumbnail';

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

    if (!doc.getElementById('joombu-size') && doc.body && doc.getElementById('adminForm')) {
      const bar = doc.createElement('div');
      bar.className = 'd-flex align-items-center gap-2 p-2';
      const label = doc.createElement('label');
      label.htmlFor = 'joombu-size';
      label.textContent = options.text.size;
      const select = doc.createElement('select');
      select.id = 'joombu-size';
      select.className = 'form-select w-auto';
      ['thumbnail', 'detail', 'original'].forEach((t) => {
        const o = doc.createElement('option');
        o.value = t;
        o.textContent = options.text[t];
        o.selected = t === type;
        select.appendChild(o);
      });
      select.addEventListener('change', () => { type = select.value; });
      bar.append(label, select);
      doc.body.insertBefore(bar, doc.body.firstChild);
    }

    doc.querySelectorAll('.button-select[data-image-value="0"]').forEach((el) => el.closest('div') ? el.closest('div').remove() : el.remove());

    doc.querySelectorAll('.button-select:not([data-joombu])').forEach((el) => {
      el.setAttribute('data-joombu', '1');
      el.addEventListener('click', (e) => {
        e.preventDefault();
        const id = el.getAttribute('data-image-value');
        const title = el.getAttribute('data-image-title') || '';

        if (id && id !== '0') {
          insert(editor, id, title, type);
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
