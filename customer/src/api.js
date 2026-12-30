export async function api(path, body, signal) {
  const response = await fetch('/api/customer/' + path, {
    signal,
    ...(body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}),
  })
  if (response.status === 401 || response.status === 403) {
    location.replace('/#login')
    window.dispatchEvent(new Event('customer-signed-out'))
  }
  const data = await response.json()
  if (!response.ok) throw Error(data.error || 'Please try again.')
  return data
}
