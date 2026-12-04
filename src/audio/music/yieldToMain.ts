/**
 * Gives the browser a chance to render and handle input between chunks of synthesis. Uses a message-channel task
 * (not a timer), so it is not clamped in background tabs and is not swallowed by fake timers in tests.
 */
export function yieldToMain(): Promise<void> {
  if (typeof MessageChannel === 'undefined') return Promise.resolve()
  return new Promise((resolve) => {
    const channel = new MessageChannel()
    channel.port1.onmessage = () => {
      channel.port1.close()
      resolve()
    }
    channel.port2.postMessage(0)
  })
}
