// Adapted from the MIT-licensed LNbits Bleskomat dashboard.
const {call, request, followTheme} = window.bleskatmBridge
const origin = new URL(location.href).origin
const defaults = () => ({
  name: 'My Bleskomat',
  fiat_currency: 'EUR',
  exchange_rate_provider: 'coinbase',
  fee: '0.00'
})
const error = e =>
  Quasar.Notify.create({
    type: 'negative',
    message: e.message || 'Request failed.'
  })
const columns = [
  ['api_key_id', 'API Key ID'],
  ['name', 'Name'],
  ['fiat_currency', 'Fiat Currency'],
  ['exchange_rate_provider', 'Exchange Rate Provider'],
  ['fee', 'Fee (%)']
].map(([field, label]) => ({name: field, align: 'left', field, label}))
const all = async path => {
  const rows = []
  for (;;) {
    const page = await call(path + '?limit=100&offset=' + rows.length)
    rows.push(...page.data)
    if (!page.data.length || rows.length >= page.total) return rows
  }
}
const app = Vue.createApp({
  render,
  data: () => ({
    wallets: [],
    bleskomats: [],
    history: [],
    loading: false,
    saving: false,
    timer: null,
    bleskomatsTable: {columns, pagination: {rowsPerPage: 10}},
    formDialog: {
      show: false,
      fiatCurrencies: [],
      exchangeRateProviders: [],
      data: defaults()
    }
  }),
  computed: {
    canSubmit() {
      const d = this.formDialog.data
      return !!(
        d.wallet &&
        d.name &&
        d.fiat_currency &&
        d.exchange_rate_provider &&
        d.fee !== ''
      )
    }
  },
  methods: {
    open(url) {
      return request({action: 'navigation.open_new_tab', url})
    },
    async load() {
      if (this.loading) return
      this.loading = true
      try {
        const [devices, history] = await Promise.all([
          all('/bleskomats'),
          all('/withdrawals')
        ])
        this.bleskomats = devices
        this.history = history
      } finally {
        this.loading = false
      }
    },
    async refresh(id) {
      await call('/withdrawals/' + id, 'POST', {})
      await this.load()
    },
    closeFormDialog() {
      this.formDialog.data = defaults()
    },
    async exportConfigFile(id) {
      await this.open(
        '/api/v1/ext/bleskatm/bleskomat/' + id + '/bleskomat.conf'
      )
      Quasar.Notify.create({
        message:
          'In the new tab, use Save As and save bleskomat.conf as plain text. Keep this key private.'
      })
    },
    openUpdateDialog(id) {
      this.formDialog.data = {...this.bleskomats.find(b => b.id === id)}
      this.formDialog.show = true
    },
    async sendFormData() {
      if (this.saving || !this.canSubmit) return
      this.saving = true
      try {
        const {id, wallet, name, fiat_currency, exchange_rate_provider, fee} =
          this.formDialog.data
        const check = await request({
          action: 'permissions.request_background_payment',
          grant: {
            walletId: wallet,
            maxAmount: 1000,
            destinationPolicy: 'external_allowed'
          }
        })
        if (
          !check.approved ||
          check.grant?.destination_policy !== 'external_allowed'
        )
          throw new Error('Review the ATM wallet permission first.')
        await call('/bleskomat' + (id ? '/' + id : ''), id ? 'PUT' : 'POST', {
          wallet,
          name,
          fiat_currency,
          exchange_rate_provider,
          fee,
          origin
        })
        this.formDialog.show = false
        await this.load()
      } finally {
        this.saving = false
      }
    },
    deleteBleskomat(id) {
      const device = this.bleskomats.find(b => b.id === id)
      Quasar.Dialog.create({
        message:
          'Are you sure you want to delete "' +
          device.name +
          '"? This revokes unpaid codes.',
        cancel: true
      }).onOk(async () => {
        try {
          await call('/bleskomat/' + id, 'DELETE')
          await this.load()
        } catch (e) {
          error(e)
        }
      })
    }
  },
  async mounted() {
    const options = await call('/options')
    this.wallets = options.wallets
    this.formDialog.fiatCurrencies = Object.keys(options.currencies).sort()
    this.formDialog.exchangeRateProviders = options.providers
    await this.load()
    this.timer = setInterval(() => this.load().catch(error), 20000)
  },
  beforeUnmount() {
    clearInterval(this.timer)
  }
})
app.use(Quasar, {plugins: {Notify: Quasar.Notify, Dialog: Quasar.Dialog}})
app.config.errorHandler = error
followTheme()
  .then(() => app.mount('#bleskatm'))
  .catch(e => {
    document.querySelector('#bleskatm').textContent = e.message
  })
