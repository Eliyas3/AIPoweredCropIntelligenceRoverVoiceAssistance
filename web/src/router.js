import { useSyncExternalStore } from 'react'

// The server only knows "/", so every address of ours stands behind the hash: #/field
export const PAGES = ['start', 'leaf', 'field', 'crops', 'how']
// One step further on the same page: #/leaf/answer
const DEEPER = { leaf: ['rover', 'samples', 'answer', 'closer', 'steps'], field: ['closer'], crops: ['try'] }

export function readAddress(hash) {
  const [first = '', ...rest] = hash.replace(/^#\/?/, '').split('/')
  const page = first === '' ? 'start' : first
  if (page === 'parts' && import.meta.env.DEV) return { page, rest }
  const known = PAGES.includes(page) && (!DEEPER[page] || rest.length === 0 || (rest.length === 1 && DEEPER[page].includes(rest[0])))
  return known ? { page, rest } : { page: 'lost', rest: [] }
}

export const to = (page) => (page === 'start' ? '#/' : `#/${page}`)
export const go = (page) => { location.hash = to(page) }

const listen = (tell) => { addEventListener('hashchange', tell); return () => removeEventListener('hashchange', tell) }
export const useAddress = () => readAddress(useSyncExternalStore(listen, () => location.hash))
