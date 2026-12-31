import { useSyncExternalStore } from 'react'

// The server only knows "/", so every address of ours stands behind the hash: #/field
export const PAGES = ['start', 'leaf', 'field', 'crops', 'how']

export function readAddress(hash) {
  const [first = '', ...rest] = hash.replace(/^#\/?/, '').split('/')
  const page = first === '' ? 'start' : first
  if (page === 'parts' && import.meta.env.DEV) return { page, rest }
  return PAGES.includes(page) ? { page, rest } : { page: 'lost', rest: [] }
}

export const to = (page) => (page === 'start' ? '#/' : `#/${page}`)

const listen = (tell) => { addEventListener('hashchange', tell); return () => removeEventListener('hashchange', tell) }
export const useAddress = () => readAddress(useSyncExternalStore(listen, () => location.hash))
