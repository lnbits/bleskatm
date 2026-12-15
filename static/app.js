const render = (()=>{
const { createTextVNode: _createTextVNode, resolveComponent: _resolveComponent, withCtx: _withCtx, createVNode: _createVNode, createElementVNode: _createElementVNode, renderList: _renderList, Fragment: _Fragment, openBlock: _openBlock, createElementBlock: _createElementBlock, toDisplayString: _toDisplayString, createBlock: _createBlock, withModifiers: _withModifiers, createCommentVNode: _createCommentVNode, resolveDirective: _resolveDirective, withDirectives: _withDirectives } = Vue

const _hoisted_1 = { class: "row q-col-gutter-md" }
const _hoisted_2 = { class: "col-12 col-md-7 q-gutter-y-md" }
const _hoisted_3 = { class: "col-12 col-md-5 q-gutter-y-md" }
const _hoisted_4 = ["onClick"]
const _hoisted_5 = ["onClick"]
const _hoisted_6 = { class: "row q-mt-lg" }

return function render(_ctx, _cache) {
  const _component_q_btn = _resolveComponent("q-btn")
  const _component_q_card_section = _resolveComponent("q-card-section")
  const _component_q_card = _resolveComponent("q-card")
  const _component_q_th = _resolveComponent("q-th")
  const _component_q_tr = _resolveComponent("q-tr")
  const _component_q_tooltip = _resolveComponent("q-tooltip")
  const _component_q_td = _resolveComponent("q-td")
  const _component_q_table = _resolveComponent("q-table")
  const _component_q_separator = _resolveComponent("q-separator")
  const _component_q_expansion_item = _resolveComponent("q-expansion-item")
  const _component_q_item_label = _resolveComponent("q-item-label")
  const _component_q_item_section = _resolveComponent("q-item-section")
  const _component_q_item = _resolveComponent("q-item")
  const _component_q_list = _resolveComponent("q-list")
  const _component_q_select = _resolveComponent("q-select")
  const _component_q_input = _resolveComponent("q-input")
  const _component_q_form = _resolveComponent("q-form")
  const _component_q_dialog = _resolveComponent("q-dialog")
  const _directive_close_popup = _resolveDirective("close-popup")

  return (_openBlock(), _createElementBlock("div", _hoisted_1, [
    _createElementVNode("div", _hoisted_2, [
      _createVNode(_component_q_card, null, {
        default: _withCtx(() => [
          _createVNode(_component_q_card_section, null, {
            default: _withCtx(() => [
              _createVNode(_component_q_btn, {
                unelevated: "",
                color: "primary",
                onClick: $event => (_ctx.formDialog.show = true)
              }, {
                default: _withCtx(() => [...(_cache[0] || (_cache[0] = [
                  _createTextVNode("Add Bleskomat", -1 /* CACHED */)
                ]))]),
                _: 1 /* STABLE */
              }, 8 /* PROPS */, ["onClick"])
            ]),
            _: 1 /* STABLE */
          })
        ]),
        _: 1 /* STABLE */
      }),
      _createVNode(_component_q_card, null, {
        default: _withCtx(() => [
          _createVNode(_component_q_card_section, null, {
            default: _withCtx(() => [
              _cache[4] || (_cache[4] = _createElementVNode("div", { class: "row items-center no-wrap q-mb-md" }, [
                _createElementVNode("div", { class: "col" }, [
                  _createElementVNode("h5", { class: "text-subtitle1 q-my-none" }, "Bleskomats")
                ])
              ], -1 /* CACHED */)),
              _createVNode(_component_q_table, {
                dense: "",
                flat: "",
                rows: _ctx.bleskomats,
                "row-key": "id",
                loading: _ctx.loading,
                columns: _ctx.bleskomatsTable.columns,
                pagination: _ctx.bleskomatsTable.pagination,
                "onUpdate:pagination": $event => ((_ctx.bleskomatsTable.pagination) = $event)
              }, {
                header: _withCtx((props) => [
                  _createVNode(_component_q_tr, { props: props }, {
                    default: _withCtx(() => [
                      _createVNode(_component_q_th, { "auto-width": "" }),
                      (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(props.cols, (col) => {
                        return (_openBlock(), _createBlock(_component_q_th, {
                          key: col.name,
                          props: props
                        }, {
                          default: _withCtx(() => [
                            _createTextVNode(_toDisplayString(col.label), 1 /* TEXT */)
                          ]),
                          _: 2 /* DYNAMIC */
                        }, 1032 /* PROPS, DYNAMIC_SLOTS */, ["props"]))
                      }), 128 /* KEYED_FRAGMENT */)),
                      _createVNode(_component_q_th, { "auto-width": "" })
                    ]),
                    _: 2 /* DYNAMIC */
                  }, 1032 /* PROPS, DYNAMIC_SLOTS */, ["props"])
                ]),
                body: _withCtx((props) => [
                  _createVNode(_component_q_tr, { props: props }, {
                    default: _withCtx(() => [
                      _createVNode(_component_q_td, { "auto-width": "" }, {
                        default: _withCtx(() => [
                          _createVNode(_component_q_btn, {
                            flat: "",
                            dense: "",
                            size: "xs",
                            icon: "file_download",
                            "aria-label": "Export configuration",
                            color: "orange",
                            onClick: $event => (_ctx.exportConfigFile(props.row.id))
                          }, {
                            default: _withCtx(() => [
                              _createVNode(_component_q_tooltip, { "content-class": "bg-accent" }, {
                                default: _withCtx(() => [...(_cache[1] || (_cache[1] = [
                                  _createTextVNode("Export Configuration", -1 /* CACHED */)
                                ]))]),
                                _: 1 /* STABLE */
                              })
                            ]),
                            _: 1 /* STABLE */
                          }, 8 /* PROPS */, ["onClick"])
                        ]),
                        _: 2 /* DYNAMIC */
                      }, 1024 /* DYNAMIC_SLOTS */),
                      (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(props.cols, (col) => {
                        return (_openBlock(), _createBlock(_component_q_td, {
                          key: col.name,
                          props: props
                        }, {
                          default: _withCtx(() => [
                            _createTextVNode(_toDisplayString(col.value), 1 /* TEXT */)
                          ]),
                          _: 2 /* DYNAMIC */
                        }, 1032 /* PROPS, DYNAMIC_SLOTS */, ["props"]))
                      }), 128 /* KEYED_FRAGMENT */)),
                      _createVNode(_component_q_td, { "auto-width": "" }, {
                        default: _withCtx(() => [
                          _createVNode(_component_q_btn, {
                            flat: "",
                            dense: "",
                            size: "xs",
                            onClick: $event => (_ctx.openUpdateDialog(props.row.id)),
                            icon: "edit",
                            "aria-label": "Edit",
                            color: "light-blue"
                          }, {
                            default: _withCtx(() => [
                              _createVNode(_component_q_tooltip, { "content-class": "bg-accent" }, {
                                default: _withCtx(() => [...(_cache[2] || (_cache[2] = [
                                  _createTextVNode("Edit", -1 /* CACHED */)
                                ]))]),
                                _: 1 /* STABLE */
                              })
                            ]),
                            _: 1 /* STABLE */
                          }, 8 /* PROPS */, ["onClick"]),
                          _createVNode(_component_q_btn, {
                            flat: "",
                            dense: "",
                            size: "xs",
                            onClick: $event => (_ctx.deleteBleskomat(props.row.id)),
                            icon: "cancel",
                            "aria-label": "Delete",
                            color: "pink"
                          }, {
                            default: _withCtx(() => [
                              _createVNode(_component_q_tooltip, { "content-class": "bg-accent" }, {
                                default: _withCtx(() => [...(_cache[3] || (_cache[3] = [
                                  _createTextVNode("Delete", -1 /* CACHED */)
                                ]))]),
                                _: 1 /* STABLE */
                              })
                            ]),
                            _: 1 /* STABLE */
                          }, 8 /* PROPS */, ["onClick"])
                        ]),
                        _: 2 /* DYNAMIC */
                      }, 1024 /* DYNAMIC_SLOTS */)
                    ]),
                    _: 2 /* DYNAMIC */
                  }, 1032 /* PROPS, DYNAMIC_SLOTS */, ["props"])
                ]),
                _: 1 /* STABLE */
              }, 8 /* PROPS */, ["rows", "loading", "columns", "pagination", "onUpdate:pagination"])
            ]),
            _: 1 /* STABLE */
          })
        ]),
        _: 1 /* STABLE */
      })
    ]),
    _createElementVNode("div", _hoisted_3, [
      _createVNode(_component_q_card, null, {
        default: _withCtx(() => [
          _createVNode(_component_q_card_section, null, {
            default: _withCtx(() => [...(_cache[5] || (_cache[5] = [
              _createElementVNode("h6", { class: "text-subtitle1 q-my-none" }, "LNbits Bleskomat extension", -1 /* CACHED */)
            ]))]),
            _: 1 /* STABLE */
          }),
          _createVNode(_component_q_card_section, { class: "q-pa-none" }, {
            default: _withCtx(() => [
              _createVNode(_component_q_separator),
              _createVNode(_component_q_list, null, {
                default: _withCtx(() => [
                  _createVNode(_component_q_expansion_item, {
                    group: "extras",
                    icon: "swap_vertical_circle",
                    label: "Setup guide",
                    "content-inset-level": 0.5
                  }, {
                    default: _withCtx(() => [
                      _createVNode(_component_q_card, null, {
                        default: _withCtx(() => [
                          _createVNode(_component_q_card_section, null, {
                            default: _withCtx(() => [
                              _createElementVNode("p", null, [
                                _cache[6] || (_cache[6] = _createTextVNode(" This extension allows you to connect a Bleskomat ATM to an lnbits wallet. It will work with both the ", -1 /* CACHED */)),
                                _createElementVNode("a", {
                                  class: "text-secondary",
                                  href: "#",
                                  onClick: _withModifiers($event => (_ctx.open('https://github.com/samotari/bleskomat')), ["prevent"])
                                }, "open-source DIY Bleskomat ATM project", 8 /* PROPS */, _hoisted_4),
                                _cache[7] || (_cache[7] = _createTextVNode(" as well as the ", -1 /* CACHED */)),
                                _createElementVNode("a", {
                                  class: "text-secondary",
                                  href: "#",
                                  onClick: _withModifiers($event => (_ctx.open('https://www.bleskomat.com/')), ["prevent"])
                                }, "commercial Bleskomat ATM", 8 /* PROPS */, _hoisted_5),
                                _cache[8] || (_cache[8] = _createTextVNode(". ", -1 /* CACHED */))
                              ]),
                              _cache[9] || (_cache[9] = _createElementVNode("h5", { class: "text-subtitle1 q-my-none" }, " Connect Your Bleskomat ATM ", -1 /* CACHED */)),
                              _cache[10] || (_cache[10] = _createElementVNode("div", null, [
                                _createElementVNode("ol", null, [
                                  _createElementVNode("li", null, " Click the \"Add Bleskomat\" button on this page to begin. "),
                                  _createElementVNode("li", null, " Choose a wallet. This will be the wallet that is used to pay satoshis to your ATM customers. "),
                                  _createElementVNode("li", null, " Choose the fiat currency. This should match the fiat currency that your ATM accepts. "),
                                  _createElementVNode("li", null, " Pick an exchange rate provider. This is the API that will be used to query the fiat to satoshi exchange rate at the time your customer attempts to withdraw their funds. "),
                                  _createElementVNode("li", null, "Set your ATM's fee percentage."),
                                  _createElementVNode("li", null, "Click \"Add Bleskomat\" and review the wallet grant."),
                                  _createElementVNode("li", null, " Find the new Bleskomat in the list and then click the export icon to open your private configuration. Use Save As to save bleskomat.conf in plain text. "),
                                  _createElementVNode("li", null, " Copy the configuration file (\"bleskomat.conf\") to your ATM's SD card. "),
                                  _createElementVNode("li", null, " Restart Your Bleskomat ATM. It should automatically reload the configurations from the SD card. ")
                                ])
                              ], -1 /* CACHED */)),
                              _cache[11] || (_cache[11] = _createElementVNode("h5", { class: "text-subtitle1 q-my-none" }, "How does it work?", -1 /* CACHED */)),
                              _cache[12] || (_cache[12] = _createElementVNode("p", null, " Since the Bleskomat ATMs are designed to be offline, a cryptographic signing scheme is used to verify that the URL was generated by an authorized device. When one of your customers inserts fiat money into the device, a signed URL (lnurl-withdraw) is created and displayed as a QR code. Your customer scans the QR code with their lnurl-supporting mobile app, their mobile app communicates with the web API of lnbits to verify the signature, the fiat currency amount is converted to sats, the customer accepts the withdrawal, and finally lnbits will pay the customer from your lnbits wallet. ", -1 /* CACHED */))
                            ]),
                            _: 1 /* STABLE */
                          })
                        ]),
                        _: 1 /* STABLE */
                      }),
                      _createVNode(_component_q_btn, {
                        flat: "",
                        label: "Swagger API",
                        onClick: $event => (_ctx.open('/docs#/Blesk%20ATM'))
                      }, null, 8 /* PROPS */, ["onClick"])
                    ]),
                    _: 1 /* STABLE */
                  }),
                  (_ctx.history.length)
                    ? (_openBlock(), _createBlock(_component_q_expansion_item, {
                        key: 0,
                        icon: "receipt",
                        label: "Withdrawals"
                      }, {
                        default: _withCtx(() => [
                          _createVNode(_component_q_list, null, {
                            default: _withCtx(() => [
                              (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(_ctx.history, (row) => {
                                return (_openBlock(), _createBlock(_component_q_item, {
                                  key: row.id
                                }, {
                                  default: _withCtx(() => [
                                    _createVNode(_component_q_item_section, null, {
                                      default: _withCtx(() => [
                                        _createVNode(_component_q_item_label, null, {
                                          default: _withCtx(() => [
                                            _createTextVNode(_toDisplayString(row.device) + " · " + _toDisplayString(row.status), 1 /* TEXT */)
                                          ]),
                                          _: 2 /* DYNAMIC */
                                        }, 1024 /* DYNAMIC_SLOTS */),
                                        _createVNode(_component_q_item_label, { caption: "" }, {
                                          default: _withCtx(() => [
                                            _createTextVNode(_toDisplayString(row.amount_msat) + " msat", 1 /* TEXT */)
                                          ]),
                                          _: 2 /* DYNAMIC */
                                        }, 1024 /* DYNAMIC_SLOTS */)
                                      ]),
                                      _: 2 /* DYNAMIC */
                                    }, 1024 /* DYNAMIC_SLOTS */),
                                    (row.can_refresh)
                                      ? (_openBlock(), _createBlock(_component_q_item_section, {
                                          key: 0,
                                          side: ""
                                        }, {
                                          default: _withCtx(() => [
                                            _createVNode(_component_q_btn, {
                                              flat: "",
                                              dense: "",
                                              icon: "refresh",
                                              "aria-label": "Check payment",
                                              onClick: $event => (_ctx.refresh(row.id))
                                            }, null, 8 /* PROPS */, ["onClick"])
                                          ]),
                                          _: 2 /* DYNAMIC */
                                        }, 1024 /* DYNAMIC_SLOTS */))
                                      : _createCommentVNode("v-if", true)
                                  ]),
                                  _: 2 /* DYNAMIC */
                                }, 1024 /* DYNAMIC_SLOTS */))
                              }), 128 /* KEYED_FRAGMENT */))
                            ]),
                            _: 1 /* STABLE */
                          })
                        ]),
                        _: 1 /* STABLE */
                      }))
                    : _createCommentVNode("v-if", true)
                ]),
                _: 1 /* STABLE */
              })
            ]),
            _: 1 /* STABLE */
          })
        ]),
        _: 1 /* STABLE */
      })
    ]),
    _createVNode(_component_q_dialog, {
      modelValue: _ctx.formDialog.show,
      "onUpdate:modelValue": $event => ((_ctx.formDialog.show) = $event),
      position: "top",
      onHide: _ctx.closeFormDialog
    }, {
      default: _withCtx(() => [
        _createVNode(_component_q_card, { class: "q-pa-lg q-pt-xl lnbits__dialog-card" }, {
          default: _withCtx(() => [
            _createVNode(_component_q_form, {
              onSubmit: _ctx.sendFormData,
              class: "q-gutter-md"
            }, {
              default: _withCtx(() => [
                _createVNode(_component_q_select, {
                  filled: "",
                  dense: "",
                  "emit-value": "",
                  modelValue: _ctx.formDialog.data.wallet,
                  "onUpdate:modelValue": $event => ((_ctx.formDialog.data.wallet) = $event),
                  options: _ctx.wallets,
                  label: "Wallet *",
                  "map-options": "",
                  disable: !!_ctx.formDialog.data.id
                }, null, 8 /* PROPS */, ["modelValue", "onUpdate:modelValue", "options", "disable"]),
                _createVNode(_component_q_input, {
                  filled: "",
                  dense: "",
                  modelValue: _ctx.formDialog.data.name,
                  "onUpdate:modelValue": $event => ((_ctx.formDialog.data.name) = $event),
                  modelModifiers: { trim: true },
                  type: "text",
                  label: "Name *"
                }, null, 8 /* PROPS */, ["modelValue", "onUpdate:modelValue"]),
                _createVNode(_component_q_select, {
                  filled: "",
                  dense: "",
                  modelValue: _ctx.formDialog.data.fiat_currency,
                  "onUpdate:modelValue": $event => ((_ctx.formDialog.data.fiat_currency) = $event),
                  options: _ctx.formDialog.fiatCurrencies,
                  label: "Fiat Currency *"
                }, null, 8 /* PROPS */, ["modelValue", "onUpdate:modelValue", "options"]),
                _createVNode(_component_q_select, {
                  filled: "",
                  dense: "",
                  modelValue: _ctx.formDialog.data.exchange_rate_provider,
                  "onUpdate:modelValue": $event => ((_ctx.formDialog.data.exchange_rate_provider) = $event),
                  options: _ctx.formDialog.exchangeRateProviders,
                  label: "Exchange Rate Provider *"
                }, null, 8 /* PROPS */, ["modelValue", "onUpdate:modelValue", "options"]),
                _createVNode(_component_q_input, {
                  filled: "",
                  dense: "",
                  modelValue: _ctx.formDialog.data.fee,
                  "onUpdate:modelValue": $event => ((_ctx.formDialog.data.fee) = $event),
                  modelModifiers: { trim: true },
                  type: "text",
                  label: "Fee (%) *"
                }, null, 8 /* PROPS */, ["modelValue", "onUpdate:modelValue"]),
                _createElementVNode("div", _hoisted_6, [
                  (_ctx.formDialog.data.id)
                    ? (_openBlock(), _createBlock(_component_q_btn, {
                        key: 0,
                        unelevated: "",
                        color: "primary",
                        type: "submit",
                        loading: _ctx.saving
                      }, {
                        default: _withCtx(() => [...(_cache[13] || (_cache[13] = [
                          _createTextVNode("Update Bleskomat", -1 /* CACHED */)
                        ]))]),
                        _: 1 /* STABLE */
                      }, 8 /* PROPS */, ["loading"]))
                    : (_openBlock(), _createBlock(_component_q_btn, {
                        key: 1,
                        unelevated: "",
                        color: "primary",
                        disable: 
                _ctx.formDialog.data.wallet == null ||
                _ctx.formDialog.data.name == null ||
                _ctx.formDialog.data.fiat_currency == null ||
                _ctx.formDialog.data.exchange_rate_provider == null ||
                _ctx.formDialog.data.fee == null,
                        type: "submit",
                        loading: _ctx.saving
                      }, {
                        default: _withCtx(() => [...(_cache[14] || (_cache[14] = [
                          _createTextVNode("Add Bleskomat", -1 /* CACHED */)
                        ]))]),
                        _: 1 /* STABLE */
                      }, 8 /* PROPS */, ["disable", "loading"])),
                  _withDirectives((_openBlock(), _createBlock(_component_q_btn, {
                    flat: "",
                    color: "grey",
                    class: "q-ml-auto"
                  }, {
                    default: _withCtx(() => [...(_cache[15] || (_cache[15] = [
                      _createTextVNode("Cancel", -1 /* CACHED */)
                    ]))]),
                    _: 1 /* STABLE */
                  })), [
                    [_directive_close_popup]
                  ])
                ])
              ]),
              _: 1 /* STABLE */
            }, 8 /* PROPS */, ["onSubmit"])
          ]),
          _: 1 /* STABLE */
        })
      ]),
      _: 1 /* STABLE */
    }, 8 /* PROPS */, ["modelValue", "onUpdate:modelValue", "onHide"])
  ]))
}
})()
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
      if (this.saving) return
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
