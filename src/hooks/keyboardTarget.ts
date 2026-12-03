/**
 * Returns true when the event target is a text-editable form control or contenteditable element.
 */
export function isTextEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  const tag = target.tagName
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true
  if (tag === 'INPUT') {
    const type = (target as HTMLInputElement).type
    return type !== 'range' && type !== 'button' && type !== 'checkbox' && type !== 'radio'
  }
  return false
}
