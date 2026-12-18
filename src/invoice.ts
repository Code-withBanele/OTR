import { strToU8, zipSync } from 'fflate'
import { currency } from './pricing'

export type Invoice = {
  id: string
  date: string
  customer: string
  destination: string
  delivery: string
  shipping: number
  lines: { name: string; size: string; quantity: number; price: number }[]
}

export function downloadInvoice(order: Invoice) {
  const subtotal = order.lines.reduce((sum, line) => sum + line.quantity * line.price, 0)
  const rows = [
    ['OFF THE RADAR — PRO FORMA INVOICE'],
    ['Not a tax invoice or proof of payment.'],
    ['Reference', order.id],
    ['Date', order.date],
    ['Customer', order.customer],
    ['Destination', order.destination],
    ['Delivery', order.delivery],
    [],
    ['Item', 'Size', 'Quantity', `Unit price (${currency})`, `Line total (${currency})`],
    ...order.lines.map((line) => [line.name, line.size, line.quantity, line.price, line.quantity * line.price]),
    [],
    [`Subtotal (${currency})`, '', '', '', subtotal],
    [`Shipping (${currency})`, '', '', '', order.shipping],
    [`Total (${currency})`, '', '', '', subtotal + order.shipping],
  ]
  const escape = (value: string) => value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const sheet = rows.map((row, i) => `<row r="${i + 1}">${row.map((value, j) => {
    const ref = `${String.fromCharCode(65 + j)}${i + 1}`
    return typeof value === 'number' ? `<c r="${ref}"><v>${value}</v></c>` : `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${escape(value)}</t></is></c>`
  }).join('')}</row>`).join('')
  const base = 'http://schemas.openxmlformats.org'
  const main = `${base}/spreadsheetml/2006/main`
  const rel = `${base}/officeDocument/2006/relationships`
  const packageRel = `${base}/package/2006/relationships`
  const files = zipSync({
    '[Content_Types].xml': strToU8(`<Types xmlns="${base}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`),
    '_rels/.rels': strToU8(`<Relationships xmlns="${packageRel}"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`),
    'xl/workbook.xml': strToU8(`<workbook xmlns="${main}" xmlns:r="${rel}"><sheets><sheet name="Invoice" sheetId="1" r:id="rId1"/></sheets></workbook>`),
    'xl/_rels/workbook.xml.rels': strToU8(`<Relationships xmlns="${packageRel}"><Relationship Id="rId1" Type="${rel}/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`),
    'xl/worksheets/sheet1.xml': strToU8(`<worksheet xmlns="${main}"><cols><col min="1" max="1" width="49" customWidth="1"/><col min="2" max="5" width="20" customWidth="1"/></cols><sheetData>${sheet}</sheetData></worksheet>`),
  })
  const url = URL.createObjectURL(new Blob([new Uint8Array(files)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `${order.id}-invoice.xlsx`
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
