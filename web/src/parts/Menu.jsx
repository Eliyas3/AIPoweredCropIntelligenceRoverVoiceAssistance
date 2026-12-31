import { to } from '../router.js'
import { words } from '../words.js'

const { menu, name } = words

export function Menu({ page }) {
  const link = (target, text, here = page === target) => <a href={to(target)} aria-current={here ? 'page' : undefined}><b>{text}</b></a>
  return (
    <header>
      <a className="name" href={to('start')}>{name}</a>
      <nav aria-label={menu.label} data-glass="menu">
        <i className="simple" />
        {link(page === 'leaf' ? 'leaf' : 'start', menu.leaf, page === 'start' || page === 'leaf')}
        {link('field', menu.field)}
        {link('crops', menu.crops)}
        {link('how', <><span className="long">{menu.how}</span><span className="short">{menu.howShort}</span></>)}
      </nav>
    </header>
  )
}
