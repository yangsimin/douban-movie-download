export function openUrlByForm(url: string, method: 'get' | 'post', params: Record<string, string>) {
  const form = document.createElement('form')
  form.hidden = true

  for (const [key, value] of Object.entries(params))
    form.append(createInput(key, value))

  form.setAttribute('action', url)
  form.setAttribute('method', method)
  form.setAttribute('target', '_blank')

  document.body.append(form)
  form.submit()
  setTimeout(() => form.remove())
}

function createInput(name: string, value: string) {
  const input = document.createElement('input')
  input.name = name
  input.value = value
  return input
}
