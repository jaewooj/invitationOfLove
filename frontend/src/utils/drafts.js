let opening;
function database() {
  if (!opening) opening = new Promise((resolve, reject) => {
    const request = indexedDB.open('invitation-of-love', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('drafts');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }).catch(error => { opening = null; throw error; });
  return opening;
}
async function operation(mode, action) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('drafts', mode);
    const request = action(transaction.objectStore('drafts'));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}
export const readDraft = key => operation('readonly', store => store.get(key));
export const saveDraft = (key, data) => operation('readwrite', store => store.put(data, key));
export const removeDraft = key => operation('readwrite', store => store.delete(key));
export function readOwned() {
  try { const value = JSON.parse(localStorage.getItem('invitation-owned-v1') || '[]'); return Array.isArray(value) ? value.filter(entry => entry && typeof entry.slug === 'string' && typeof entry.editToken === 'string') : []; } catch { return []; }
}
export function rememberInvitation(invitation) {
  try {
    const entries = readOwned().filter(entry => entry.slug !== invitation.slug);
    localStorage.setItem('invitation-owned-v1', JSON.stringify([invitation, ...entries]));
    return true;
  } catch { return false; }
}
