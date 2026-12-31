import { Camera } from './Camera.jsx'

// kind: solid, dark, plain, or window (the one glass of the start page).
// busy: the button says what is happening and does not start it twice.
export function Button({ kind = 'solid', href, camera, busy, disabled, onClick, children, ...rest }) {
  const inside = <>{kind === 'window' && <i className="simple" />}{camera && <Camera />}<span>{busy || children}</span></>
  const shared = { className: `button ${kind}`, ...(kind === 'window' && { 'data-glass': 'main' }), ...rest }
  if (href) return <a href={href} {...shared}>{inside}</a>
  return <button type="button" disabled={disabled} aria-busy={busy ? true : undefined} onClick={busy ? undefined : onClick} {...shared}>{inside}</button>
}
