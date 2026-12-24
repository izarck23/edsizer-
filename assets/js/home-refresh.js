(() => {
  "use strict";
  const search = document.getElementById('home-quick-search');
  if (search) {
    const openSearch = () => {
      const query = search.value.trim(); if (!query) return;
      document.querySelector('[data-workspace="templates"]')?.click();
      window.setTimeout(() => { const field = document.getElementById('template-search'); if (field) { field.value = query; field.dispatchEvent(new Event('input', { bubbles: true })); field.focus(); } }, 80);
    };
    search.addEventListener('keydown', event => { if (event.key === 'Enter') openSearch(); });
  }
  const list = document.getElementById('home-project-list');
  if (!list || !('indexedDB' in window)) return;
  let refreshToken = 0, previewDialog;
  const openWorkspace = workspace => document.querySelector(`[data-workspace="${workspace}"]`)?.click();
  const makePreviewDialog = () => {
    if (previewDialog) return previewDialog;
    previewDialog = document.createElement('dialog'); previewDialog.className = 'home-project-preview-dialog';
    previewDialog.innerHTML = '<form method="dialog"><button class="home-preview-close" aria-label="Close preview">×</button></form><div class="home-preview-dialog-body"><h2></h2><img alt=""></div>';
    previewDialog.addEventListener('click', event => { if (event.target === previewDialog) previewDialog.close(); });
    document.body.append(previewDialog); return previewDialog;
  };
  const openPreview = project => {
    if (!project.preview) return;
    const dialog = makePreviewDialog(); dialog.querySelector('h2').textContent = project.name;
    const image = dialog.querySelector('img'); image.src = project.preview; image.alt = `Preview of ${project.name}`;
    if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open','');
  };
  const openProject = async project => {
    if (project.projectType === 'store' || project.projectType === 'icon') {
      window.dispatchEvent(new CustomEvent('edsizer:open-project', { detail: project }));
      openWorkspace(project.projectType === 'store' ? 'store' : 'icons'); return;
    }
    try {
      const request = indexedDB.open('edsizer-studio', 2);
      request.onsuccess = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains('workspace')) { db.close(); return; }
        const tx = db.transaction('workspace', 'readwrite');
        tx.objectStore('workspace').put(project, 'current');
        tx.oncomplete = () => { db.close(); openWorkspace('editor'); window.setTimeout(() => document.getElementById('restore-local')?.click(), 180); };
        tx.onerror = () => db.close();
      };
    } catch (error) { console.warn('Could not open saved project:', error); }
  };
  const makeCard = project => {
    const card = document.createElement('article'); card.className = 'home-saved-project';
    const preview = document.createElement('button'); preview.type = 'button'; preview.className = 'home-project-preview'; preview.setAttribute('aria-label', `Preview ${project.name}`);
    if (project.preview) { const image = document.createElement('img'); image.src = project.preview; image.alt = ''; image.loading = 'lazy'; preview.append(image); }
    else { const mark = document.createElement('span'); mark.className = 'home-project-fallback'; mark.textContent = project.projectType === 'store' ? '▣' : project.projectType === 'icon' ? '◈' : '✦'; preview.append(mark); }
    preview.addEventListener('click', () => openPreview(project));
    const info = document.createElement('div'); info.className = 'home-saved-project-info';
    const title = document.createElement('strong'); title.textContent = project.name;
    const meta = document.createElement('small'); meta.textContent = `${project.kind}${project.stamp ? ` · ${project.stamp.toLocaleDateString()}` : ''}`;
    const actions = document.createElement('div'); actions.className = 'home-project-actions';
    const open = document.createElement('button'); open.type = 'button'; open.className = 'home-project-open'; open.textContent = 'Open project →';
    open.addEventListener('click', () => openProject(project));
    actions.append(open); info.append(title, meta, actions); card.append(preview, info); return card;
  };
  const refresh = () => {
    const token = ++refreshToken, request = indexedDB.open('edsizer-studio', 2);
    request.onsuccess = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('workspace')) { db.close(); return; }
      const names = ['workspace', ...(db.objectStoreNames.contains('projects') ? ['projects'] : [])];
      const tx = db.transaction(names, 'readonly'), workspace = tx.objectStore('workspace'), saved = [];
      let records = [];
      if (names.includes('projects')) {
        const all = tx.objectStore('projects').getAll(); all.onsuccess = () => { records = Array.isArray(all.result) ? all.result : []; };
      }
      const current = workspace.get('current'), storeCurrent = workspace.get('store-studio-v17');
      tx.oncomplete = () => {
        db.close(); if (token !== refreshToken) return;
        records.forEach(value => {
          if (!value || !value.id) return;
          const type = ['store','icon'].includes(value.projectType) ? value.projectType : 'image';
          const rawStamp = value.updatedAt || value.savedAt || value.createdAt, parsed = rawStamp ? new Date(rawStamp) : null;
          let preview = value.previewDataUrl || '';
          if (!preview && type === 'image' && typeof value.source === 'string' && value.source.startsWith('data:image/')) preview = value.source;
          if (!preview && type === 'store' && Array.isArray(value.slides)) preview = value.slides.find(slide => slide?.screenshot)?.screenshot || '';
          saved.push({ ...value, projectType: type, kind: type === 'store' ? 'Store Studio' : type === 'icon' ? 'Icon Studio' : 'Image Editor', name: String(value.name || value.filename || (type === 'store' ? 'Store screenshot set' : 'Image project')).replace(/\.[^.]+$/, '').trim(), stamp: parsed && !Number.isNaN(parsed.getTime()) ? parsed : null, preview });
        });
        // Compatibility with older V24.4 records that predate the project index.
        for (const [key, value] of [['current', current.result], ['store-studio-v17', storeCurrent.result]]) {
          if (!value) continue;
          const type = key === 'store-studio-v17' ? 'store' : 'image';
          const id = value.id || `legacy-${type}`;
          if (saved.some(item => item.id === id)) continue;
          const rawStamp = value.savedAt || value.updatedAt || value.createdAt, parsed = rawStamp ? new Date(rawStamp) : null;
          const preview = value.previewDataUrl || (type === 'image' ? value.source : value.slides?.find(slide => slide?.screenshot)?.screenshot) || '';
          saved.push({ ...value, id, projectType: type, kind: type === 'store' ? 'Store Studio' : type === 'icon' ? 'Icon Studio' : 'Image Editor', name: String(value.name || value.filename || (type === 'store' ? 'Store screenshot set' : 'Image project')).replace(/\.[^.]+$/, '').trim(), stamp: parsed && !Number.isNaN(parsed.getTime()) ? parsed : null, preview });
        }
        saved.sort((a,b) => (b.stamp?.getTime() || 0) - (a.stamp?.getTime() || 0));
        list.replaceChildren();
        if (!saved.length) {
          const empty = document.createElement('div'); empty.className = 'home-project-empty';
          empty.innerHTML = '<span class="home-empty-icon">▱</span><div><strong>Your next great project starts here.</strong><p>Saved and autosaved work will appear here as preview cards.</p></div><button type="button" data-go="store">Create your first project →</button>';
          list.append(empty); return;
        }
        saved.slice(0,12).forEach(project => list.append(makeCard(project)));
      };
      tx.onerror = () => db.close();
    };
    request.onerror = () => list.setAttribute('data-projects-status','unavailable');
  };
  refresh(); window.addEventListener('edsizer:projects-updated', refresh); window.addEventListener('focus', refresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
})();
