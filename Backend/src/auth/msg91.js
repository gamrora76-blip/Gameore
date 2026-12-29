export function createWidget(env, transport) {
  return async function widget(action, fields) {
    const headers = { 'Content-Type': 'application/json' }
    const body = { widgetId: env.WIDGET_ID, ...fields }
    if (env.TOKEN_AUTH) body.tokenAuth = env.TOKEN_AUTH
    else headers.authkey = env.AUTHKEY
    const response = await transport('https://api.msg91.com/api/v5/widget/' + action, {
      method: 'POST', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(10000),
      redirect: 'error'
    })
    if (!response.ok) throw Error('MSG91 unavailable')
    const data = await response.json()
    return data.type === 'success' && typeof data.message === 'string' && data.message
  }

}
