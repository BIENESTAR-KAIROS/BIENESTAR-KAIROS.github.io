import { isAxiosError } from 'axios'
import { getApiErrorMessage } from '~/utils/helpers/http-errors'

const endpoint = '/admin/global-registration-grants'
type Confirmation = { action: 'add' | 'cancel'; email: string }

export function useGlobalRegistrationGrants() {
  const { $axios } = useNuxtApp()
  const pending = ref<string[]>([])
  const loading = ref(false)
  const saving = ref(false)
  const loadError = ref('')
  const error = ref('')
  const message = ref('')
  const existingUser = ref('')
  const email = ref('')
  const confirmation = ref<Confirmation | null>(null)
  const emailField = ref<HTMLInputElement | null>(null)
  const confirmationPanel = ref<HTMLElement | null>(null)

  async function load() {
    if (loading.value) return
    loading.value = true
    loadError.value = ''
    try {
      pending.value = (await $axios.get<string[]>(endpoint)).data
    } catch (cause) {
      loadError.value = getApiErrorMessage(
        cause,
        'No pudimos consultar los accesos globales pendientes.',
      )
    } finally {
      loading.value = false
    }
  }

  async function request(cancelEmail?: string) {
    if (saving.value || loading.value || confirmation.value) return
    error.value = ''
    message.value = ''
    existingUser.value = ''
    const address = cancelEmail ?? email.value.trim().toLowerCase()
    if (!cancelEmail && pending.value.includes(address)) {
      error.value = 'Este correo ya tiene un acceso global pendiente.'
      emailField.value?.focus()
      return
    }
    confirmation.value = {
      action: cancelEmail ? 'cancel' : 'add',
      email: address,
    }
    await nextTick()
    confirmationPanel.value?.focus()
  }

  async function close() {
    confirmation.value = null
    await nextTick()
    emailField.value?.focus()
  }

  async function confirm() {
    if (!confirmation.value || saving.value) return
    const { action, email: address } = confirmation.value
    saving.value = true
    try {
      await $axios.post(action === 'cancel' ? endpoint + '/cancel' : endpoint, {
        email: address,
      })
      if (action === 'add') email.value = ''
      message.value =
        action === 'add'
          ? `Se prerregistró a ${address}. El acceso se activará cuando verifique su correo.`
          : `Se canceló el acceso global pendiente de ${address}.`
    } catch (cause) {
      error.value = getApiErrorMessage(
        cause,
        'No pudimos guardar el cambio. Revisa el correo e inténtalo de nuevo.',
      )
      if (isAxiosError<{ userId?: string }>(cause))
        existingUser.value = cause.response?.data?.userId ?? ''
    } finally {
      await load()
      saving.value = false
      await close()
    }
  }

  return {
    emailField,
    confirmationPanel,
    grants: reactive({
      pending,
      loading,
      saving,
      loadError,
      error,
      message,
      existingUser,
      email,
      confirmation,
      load,
      request,
      close,
      confirm,
    }),
  }
}
