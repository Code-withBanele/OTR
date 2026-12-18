import { useEffect, useRef, useState } from 'react'
import { downloadInvoice, type Invoice } from './invoice'
import { currency, money } from './pricing'

const steps = ['Details', 'Delivery', 'Review']
const fields = [
  { id: 'name', label: 'Full name', autoComplete: 'name' },
  { id: 'email', label: 'Email address', autoComplete: 'email' },
  { id: 'phone', label: 'Phone number (optional)', autoComplete: 'tel' },
  { id: 'address', label: 'Street address', autoComplete: 'street-address' },
  { id: 'suburb', label: 'Suburb (optional)', autoComplete: 'address-level3' },
  { id: 'city', label: 'City or town', autoComplete: 'address-level2' },
] as const
const provinces = ['Eastern Cape', 'Free State', 'Gauteng', 'KwaZulu-Natal', 'Limpopo', 'Mpumalanga', 'North West', 'Northern Cape', 'Western Cape']
const methods = [{ name: 'Standard', time: '4–6 business days', price: 144 }, { name: 'Express', time: '1–2 business days', price: 324 }]
const action = 'inline-flex min-h-12 items-center justify-center bg-acid px-5 font-mono text-sm font-semibold uppercase transition-colors hover:bg-ink hover:text-white'
const back = 'inline-flex min-h-11 items-center font-mono text-sm uppercase underline underline-offset-4 hover:no-underline'
const field = 'min-h-11 w-full border border-black/30 bg-white px-3 text-sm'

export default function Checkout({ lines, order, onComplete, onBag }: { lines: Invoice['lines']; order: Invoice | null; onComplete: (order: Invoice) => void; onBag: () => void }) {
  const [step, setStep] = useState(0)
  const [details, setDetails] = useState({ name: '', email: '', phone: '', address: '', suburb: '', city: '', province: '', postal: '' })
  const [methodIndex, setMethod] = useState(0)
  const heading = useRef<HTMLHeadingElement>(null)
  const method = methods[methodIndex]
  const items = order?.lines ?? lines
  const subtotal = items.reduce((sum, line) => sum + line.price * line.quantity, 0)
  const shipping = order?.shipping ?? (step > 0 ? method.price : 0)
  useEffect(() => { heading.current?.focus() }, [step, order])

  if (!items.length) return <><h1 className="font-display text-6xl font-extrabold uppercase">Checkout</h1><p className="my-5 text-sm">Your bag is empty.</p><a href="#/shop" className={action}>Explore the drop</a></>

  return <>
    <p className="font-mono text-sm font-semibold uppercase tracking-widest">OTR® / South Africa</p>
    <h1 ref={heading} tabIndex={-1} className="mt-2 font-display text-6xl leading-none font-extrabold uppercase focus:outline-none sm:text-8xl">{order ? 'Invoice ready' : 'Checkout'}</h1>
    <p className="mt-4 text-sm leading-6 text-[#50504a]">{order ? `Reference ${order.id}. No order was placed or payment collected.` : 'Online ordering isn’t available yet. You can review delivery costs and download a pro forma invoice.'}</p>
    <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_minmax(300px,.65fr)] lg:gap-12">
      <div className="min-w-0">
        {order ? <div className="border border-black/20 bg-white p-5 sm:p-7">
          <h2 className="font-display text-4xl font-extrabold uppercase">Pro forma invoice</h2>
          <p className="mt-2 text-sm">Download an itemised Excel workbook with prices in rand and your delivery estimate.</p>
          <button type="button" onClick={() => downloadInvoice(order)} className={`${action} mt-5`}>Download Excel invoice</button>
          <div><a href="#/shop" className={`${back} mt-2`}>Continue shopping</a></div>
        </div> : <>
          <ol aria-label="Checkout progress" className="mb-6 grid grid-cols-3 border-b border-black/25">
            {steps.map((name, i) => <li key={name} aria-current={step === i ? 'step' : undefined} className={`border-b-2 px-1 py-3 font-mono text-sm ${step === i ? 'border-ink font-semibold' : 'border-transparent text-[#50504a]'}`}>{i + 1}. {name}{i < step && <span className="sr-only"> (complete)</span>}</li>)}
          </ol>
          <form key={step} onSubmit={(event) => {
            event.preventDefault()
            if (step < 2) setStep(step + 1)
            else onComplete({ id: `OTR-${crypto.randomUUID().slice(0, 8).toUpperCase()}`, date: new Date().toLocaleDateString('en-ZA', { timeZone: 'Africa/Johannesburg' }), customer: details.name.trim(), destination: `${details.city.trim()}, ${details.province} ${details.postal}, South Africa`, delivery: method.name, shipping: method.price, lines })
          }}>
            {step === 0 && <>
              <h2 className="mb-4 font-display text-3xl font-extrabold uppercase">Contact & delivery</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {fields.map(({ id, label, autoComplete }) => <label key={id} className={`grid gap-1.5 text-sm font-medium ${id === 'address' ? 'sm:col-span-2' : ''}`}>
                  {label}<input required={id !== 'phone' && id !== 'suburb'} maxLength={120} name={id} autoComplete={autoComplete} type={id === 'email' ? 'email' : id === 'phone' ? 'tel' : 'text'} placeholder={id === 'phone' ? '+27' : undefined} value={details[id]} onChange={(event) => setDetails({ ...details, [id]: event.target.value })} className={field} />
                </label>)}
                <label className="grid gap-1.5 text-sm font-medium">Province
                  <select required name="province" autoComplete="address-level1" value={details.province} onChange={(event) => setDetails({ ...details, province: event.target.value })} className={field}>
                    <option value="" disabled>Select a province</option>
                    {provinces.map((province) => <option key={province}>{province}</option>)}
                  </select>
                </label>
                <label className="grid gap-1.5 text-sm font-medium">Postal code
                  <input required name="postal" autoComplete="postal-code" inputMode="numeric" pattern="[0-9]{4}" title="Enter a four-digit postal code" aria-describedby="postal-hint" maxLength={4} value={details.postal} onChange={(event) => setDetails({ ...details, postal: event.target.value })} className={field} />
                  <span id="postal-hint" className="font-normal text-[#50504a]">Four digits, including any leading zero.</span>
                </label>
                <div className="grid content-start gap-1.5 text-sm font-medium">Country<span className="flex min-h-11 items-center border border-black/20 bg-[#efefe9] px-3">South Africa</span></div>
              </div>
            </>}
            {step === 1 && <fieldset>
              <legend className="mb-4 font-display text-3xl font-extrabold uppercase">Delivery method</legend>
              <p className="mb-3 text-sm text-[#50504a]">Estimated delivery times within South Africa.</p>
              <div className="grid gap-3">{methods.map((option, index) => <label key={option.name} className={`flex min-h-16 cursor-pointer items-center gap-3 border p-4 text-sm ${index === methodIndex ? 'border-ink bg-white' : 'border-black/25 hover:bg-white'}`}>
                <input type="radio" name="delivery" checked={methodIndex === index} onChange={() => setMethod(index)} className="accent-ink" />
                <span className="grow"><strong className="block">{option.name}</strong>{option.time}</span><span className="font-mono">{money(option.price)}</span>
              </label>)}</div>
            </fieldset>}
            {step === 2 && <div className="grid gap-5 text-sm">
              <section className="border border-black/20 bg-white p-5"><h2 className="mb-2 font-display text-3xl font-extrabold uppercase">Delivery address</h2><p className="wrap-anywhere leading-6">{details.name}<br />{details.email}{details.phone && <><br />{details.phone}</>}<br />{details.address}{details.suburb && <><br />{details.suburb}</>}<br />{details.city}, {details.province} {details.postal}<br />South Africa</p><p className="mt-3">{method.name} / {method.time}</p></section>
            </div>}
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <button className={action} type="submit">{step === 0 ? 'Continue to delivery' : step === 1 ? 'Review checkout' : 'Prepare invoice'}</button>
              <button className={back} type="button" onClick={() => step === 0 ? onBag() : setStep(step - 1)}>{step === 0 ? 'Back to bag' : 'Back'}</button>
            </div>
          </form>
        </>}
      </div>
      <aside className="h-fit min-w-0 border border-black/15 bg-[#efefe9] p-5 sm:p-6" aria-labelledby="order-summary">
        <h2 id="order-summary" className="font-display text-3xl font-extrabold uppercase">Checkout summary</h2>
        <ul className="mt-3 divide-y divide-black/15 border-y border-black/15">
          {items.map((line) => <li key={`${line.name}-${line.size}`} className="flex justify-between gap-4 py-3 text-sm"><div><strong>{line.name}</strong><p className="mt-1 text-[#50504a]">{line.size} / Qty {line.quantity}</p></div><span className="shrink-0 font-mono">{money(line.price * line.quantity)}</span></li>)}
        </ul>
        <dl className="mt-4 grid grid-cols-[1fr_auto] gap-2 text-sm"><dt>Subtotal</dt><dd className="text-right font-mono">{money(subtotal)}</dd><dt>Shipping</dt><dd className="text-right font-mono">{order || step > 0 ? money(shipping) : 'Next step'}</dd><dt className="font-bold">Total ({currency})</dt><dd aria-live="polite" className="text-right font-mono font-bold">{money(subtotal + shipping)}</dd></dl>
      </aside>
    </div>
  </>
}
