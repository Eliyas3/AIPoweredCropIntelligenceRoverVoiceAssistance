import { useId } from 'react'

// A number with its unit. The fault stands under it, in words.
export function NumberField({ label, unit, value, onChange, min, max, fault, disabled, help }) {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="entry">
        <input id={id} inputMode="decimal" autoComplete="off" value={value} disabled={disabled} onChange={(event) => onChange?.(event.target.value)}
          aria-invalid={fault ? true : undefined} aria-describedby={fault || help ? `${id}-say` : undefined} data-min={min} data-max={max} />
        {unit && <span>{unit}</span>}
      </div>
      {(fault || help) && <p id={`${id}-say`} className={fault ? 'fault' : undefined}>{fault || help}</p>}
    </div>
  )
}

// One of a few. Real radio buttons lie unseen in the words, for the keyboard and screen readers.
export function Choice({ label, options, value, onChange, disabled }) {
  const name = useId()
  return (
    <fieldset className="choice" disabled={disabled}>
      <legend>{label}</legend>
      <div>
        {options.map(([key, text]) => (
          <label key={key}>
            <input type="radio" name={name} value={key} checked={value === key} onChange={() => onChange?.(key)} />
            <span>{text}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
