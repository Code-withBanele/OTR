// Fixed rate for the prototype, not a live exchange quote.
const randPerDollar = 18
export const currency = 'ZAR'
export const usdToRand = (dollars: number) => dollars * randPerDollar

const formatter = new Intl.NumberFormat('en-ZA', { style: 'currency', currency })
export const money = (rand: number) => formatter.format(rand)
