/*
  js/dashboard_discounts.js (güncellendi)
  - applyDiscountsToDOM periyodik uygulaması ve storage event ile anlık yansıtma
  - table içindeki discount_badge rengini kırmızı (#ff4d4d) tutar
*/
function parsePriceText(txt){
    if(!txt) return NaN
    return Number(String(txt).replace(/\s/g,'').replace(' TL','').replace(',','.'))
}
function formatPrice(n){
    if(isNaN(n)) return n
    return Math.round(n*100)/100
}

function applyDiscountsToDOM(){
    try {
        const raw = localStorage.getItem("sma_discounts_v1")
        const discounts = raw ? JSON.parse(raw) : {}
        const now = Date.now()

        document.querySelectorAll('.actual_price').forEach(priceEl => {
            let container = priceEl.closest('tr') || priceEl.closest('.drink') || priceEl.parentElement
            if(!container) return
            const trigramSpan = container.querySelector('.trigram')
            if(!trigramSpan) return
            const trigram = trigramSpan.innerText.trim()
            const d = discounts[trigram]
            if(!priceEl.hasAttribute('data-original-price')){
                const rawVal = parsePriceText(priceEl.innerText)
                if(!isNaN(rawVal)) priceEl.setAttribute('data-original-price', formatPrice(rawVal))
            }
            const origAttr = priceEl.getAttribute('data-original-price')
            const orig = origAttr ? Number(origAttr) : parsePriceText(priceEl.innerText)

            if(d && d.expiry && Number(d.expiry) > now){
                const pct = Number(d.percent)
                const discounted = formatPrice(orig * (1 - pct/100))
                priceEl.innerText = discounted + " TL"
                let badge = container.querySelector('.discount_badge')
                if(!badge){
                    badge = document.createElement('div')
                    badge.className = 'discount_badge'
                    // kırmızı renk
                    badge.style.color = '#ff4d4d'
                    badge.style.marginLeft = '6px'
                    badge.style.fontSize = '0.9em'
                    if(container.querySelector('.infos')) container.querySelector('.infos').appendChild(badge)
                    else container.appendChild(badge)
                }
                badge.innerText = "-" + pct + "%"
            } else {
                if(orig !== undefined && !isNaN(orig)){
                    priceEl.innerText = formatPrice(orig) + " TL"
                }
                const badge = container.querySelector('.discount_badge')
                if(badge) badge.remove()
            }
        })
    } catch(e){
        // fail silently
    }
}

// per-1s fallback
setInterval(() => {
    applyDiscountsToDOM()
}, 1000)

// storage event -> anlık uygulama (başka sekmeden gelen değişiklikler için)
window.addEventListener('storage', (e) => {
    if(e.key === 'sma_discounts_v1' || e.key === null){
        applyDiscountsToDOM()
        // ayrıca dashboard page içindeki cheapest'i de tetikle (yeniden hesaplanması için)
        if(typeof update_cheapest === 'function'){
            try{ update_cheapest() }catch(e){}
        }
    }
})