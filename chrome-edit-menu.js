'use strict';
// Native menu for trusted browser UI only (not the WebContentsViews of sites).
function editMenuTemplate(wc, params) {
  if (!params?.isEditable) return null;
  const flags = params.editFlags || {};
  const entry = (label, method, enabled, accelerator) => ({
    label, enabled: !!enabled, accelerator, registerAccelerator: false,
    click: () => { if (!wc.isDestroyed()) wc[method](); }
  });
  return [
    entry('Отменить', 'undo', flags.canUndo, 'Ctrl+Z'),
    entry('Повторить', 'redo', flags.canRedo, 'Ctrl+Y'),
    {type:'separator'},
    entry('Вырезать', 'cut', flags.canCut, 'Ctrl+X'),
    entry('Копировать', 'copy', flags.canCopy, 'Ctrl+C'),
    entry('Вставить', 'paste', flags.canPaste, 'Ctrl+V'),
    entry('Удалить', 'delete', flags.canDelete, 'Delete'),
    {type:'separator'},
    entry('Выделить всё', 'selectAll', flags.canSelectAll !== false, 'Ctrl+A')
  ];
}
function installChromeEditMenu(win, Menu) {
  const wc = win.webContents;
  wc.on('context-menu', (event, params) => {
    if (win.isDestroyed() || wc.isDestroyed()) return;
    const items = editMenuTemplate(wc, params);
    if (!items) return;
    event.preventDefault?.();
    Menu.buildFromTemplate(items).popup({window:win});
  });
}
module.exports = {editMenuTemplate, installChromeEditMenu};
