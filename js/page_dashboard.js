// js/page_dashboard.js  (güncellendi)
// - Başlangıçta veya geçersiz veride growth NaN olan yerler %0 olarak gösterilecek.
// - get_variation güvenli hesaplama yapar; update_prices_table ise NaN/Infinity durumlarında %0 kullanır.

var minuterie_display_new_curve = new Minuterie(20, display_new_curve)
var prices_listener = new ChangeListener("prices")
var new_sale_listener = new ChangeListener("new_sale")
var discounts_listener = new ChangeListener("discounts")
var prices_history
var indexes
var is_krach

// discounts verisini yükler (öncelik: data_get_information, fallback: localStorage)
function loadDiscountsRaw(){
    try{
        const fromData = data_get_information("discounts")
        if(fromData && Object.keys(fromData).length > 0) return fromData
    }catch(e){}
    try{
        const raw = localStorage.getItem("sma_discounts_v1")
        if(!raw) return {}
        return JSON.parse(raw)
    }catch(e){
        return {}
    }
}
// trigram için aktif indirim dönerse { percent, expiry } yoksa null döner
function getActiveDiscountFor(trigram){
    const discounts = loadDiscountsRaw()
    if(!discounts) return null
    const d = discounts[trigram]
    if(!d) return null
    if(Number(d.expiry) > Date.now()){
        return { percent: Number(d.percent), expiry: Number(d.expiry) }
    }
    return null
}
// tüm aktif indirimleri dizi olarak döner
function getAllActiveDiscounts(last_prices){
    const discountsRaw = loadDiscountsRaw() || {}
    const now = Date.now()
    const result = []
    for(const trigram in discountsRaw){
        const d = discountsRaw[trigram]
        if(!d) continue
        if(Number(d.expiry) <= now) continue
        const orig = Number(last_prices[trigram])
        if(isNaN(orig)) continue
        const discounted = round(orig * (1 - Number(d.percent)/100), 2)
        result.push({
            trigram: trigram,
            percent: Number(d.percent),
            expiry: Number(d.expiry),
            origPrice: orig,
            discountedPrice: discounted
        })
    }
    result.sort((a,b) => a.discountedPrice - b.discountedPrice)
    return result
}

init()

function init(){
    prices_listener.check()
    discounts_listener.check()
    prices_history = prices_listener.value["prices_history"]
    indexes = data_get_information("indexes")

    init_chart()
    update_cheapest()
    generate_price_display()

    // storage event: başka sekmeden admin değiştirirse anında güncelle
    window.addEventListener('storage', (e) => {
        if(e.key === 'sma_discounts_v1' || e.key === null){
            update_cheapest()
            update_prices_table()
        }
    })
}

setInterval(() => {
    minuterie_display_new_curve.check()

    if(prices_listener.check()){
        prices_history = prices_listener.value["prices_history"]
        indexes = data_get_information("indexes")
        is_krach = data_get_information("is_krach")

        add_new_prices_to_chart()
        update_cheapest()
        update_prices_table()
        krach_style()
    }

    if(discounts_listener.check()){
        update_cheapest()
        update_prices_table()
    }
}, 200)

setInterval(() => {
    if(new_sale_listener.check()){
        new_sale_animation(new_sale_listener.value[0], new_sale_listener.value[1])
    }
}, 30)

function get_last_prices(index = -1){
    let last_prices = {}
    for(trigram in prices_history){
        last_prices[trigram] = prices_history[trigram].at(index)
    }
    return last_prices
}

// Güvenli varyasyon hesaplama:
// - Eğer önceki değer yoksa veya 0/invalid ise varyasyon 0 kabul edilir.
// - Sonuç NaN/Infinity ise 0 atanır.
function get_variation(){
    let variation = {}
    let last_prices = get_last_prices()
    let last_last_prices = get_last_prices(-2)

    for(trigram in prices_history){
        const a_raw = last_prices[trigram]
        const b_raw = last_last_prices[trigram]

        const a = Number(a_raw)
        const b = Number(b_raw)

        // Eğer b geçerli bir sayı değil veya sıfırsa başlangıçta %0 göster
        if(!isFinite(b) || b === 0 || isNaN(b)){
            variation[trigram] = 0
            continue
        }

        let pct = round((a / b - 1) * 100, 2)
        if(!isFinite(pct) || isNaN(pct)) pct = 0
        variation[trigram] = pct
    }

    return variation
}

function formatRemaining(ms){
    const sec = Math.max(0, Math.floor(ms/1000))
    const m = Math.floor(sec/60)
    const s = sec % 60
    return (m.toString().padStart(2,'0') + ':' + s.toString().padStart(2,'0'))
}

function update_cheapest(){
    const last_prices = get_last_prices()
    const activeDiscounts = getAllActiveDiscounts(last_prices)
    const container = document.querySelector("#cheapest")
    if(!container) return

    if(!activeDiscounts || activeDiscounts.length === 0){
        container.innerHTML = ''
        return
    }

    let cardsHtml = "<div style='display:flex; gap:14px; align-items:stretch; flex-wrap:wrap; justify-content:center; width:100%;'>";
    const now = Date.now()
    for(const d of activeDiscounts){
        const fullName = default_prices[d.trigram] ? default_prices[d.trigram]["full_name"] : d.trigram
        const colorDot = default_prices[d.trigram] ? default_prices[d.trigram]['colour'] : '#999'
        const remaining = formatRemaining(d.expiry - now)
        cardsHtml +=
            "<div class='discount_card' style='background:rgba(255,255,255,0.03); padding:12px 14px; border-radius:10px; min-width:220px; display:flex; align-items:center; gap:12px; box-shadow: 0 1px 4px rgba(0,0,0,0.2);'>" +
                "<div style='flex:0 0 auto; display:flex; flex-direction:column; align-items:center;'>" +
                    "<span style='background:" + colorDot + "; width:18px; height:18px; border-radius:50%; display:inline-block;'></span>" +
                "</div>" +
                "<div style='flex:1 1 auto; display:flex; flex-direction:column; justify-content:center;'>" +
                    "<div style='font-size:20px; font-weight:800; color:#ffffff; text-align:left;'>" + fullName + " <span style='font-size:12px; font-weight:700; opacity:0.8; margin-left:8px;'>#" + d.trigram + "</span></div>" +
                    "<div style='font-size:12px; color:rgba(255,255,255,0.6); margin-top:6px;'>Kalan süre " + remaining + "</div>" +
                "</div>" +
                "<div style='flex:0 0 auto; display:flex; flex-direction:column; align-items:flex-end; justify-content:center;'>" +
                    "<div style='font-size:16px; color:#ff4d4d; font-weight:800;'>-" + d.percent + "%</div>" +
                    "<div style='font-size:20px; color:#ffffff; font-weight:900; margin-top:6px;'>" + d.discountedPrice + " TL</div>" +
                "</div>" +
            "</div>"
    }
    cardsHtml += "</div>"

    container.innerHTML = cardsHtml
}

function generate_price_display(){
    let last_prices = get_last_prices()
    let tableau = document.querySelector('#afficheur_prix tbody');
    tableau.innerHTML = ''

    for(let trigram in default_prices){
        const rawPrice = Number(last_prices[trigram])
        const discount = getActiveDiscountFor(trigram)
        let displayedPrice = rawPrice
        let badgeHtml = ''
        if(discount){
            displayedPrice = round(rawPrice * (1 - discount.percent/100), 2)
            badgeHtml = "<span class='discount_badge' style='color:#ff4d4d; margin-left:8px;'>-" + discount.percent + "%</span>"
        }
        tableau.innerHTML +=
            "<tr class='prix_" + trigram + "'>" +
                "<td style='color:" + default_prices[trigram]["colour"] + "'>&#11044;</td>" +
                "<td>" + default_prices[trigram]["full_name"] + "</td>" +
                "<td class='indice'>" + trigram + "</td>" +
                "<td class='prix'><span class='prix_val' data-original-price='" + round(rawPrice,2) + "'>" + displayedPrice + " TL</span>" + badgeHtml + "</td>" +
                "<td class='croissance'>0 %</td>" +
            "</tr>"
    }
}

function update_prices_table(){
    let last_prices = get_last_prices()
    let variation = get_variation()

    for(let trigram in default_prices){
        let trigram_el =  document.querySelector('#afficheur_prix .prix_' + trigram);
        if(!trigram_el) continue
        let trigram_el_price = trigram_el.querySelector('.prix');
        let trigram_el_price_val = trigram_el_price.querySelector('.prix_val')
        let trigram_el_variation = trigram_el.querySelector('.croissance');

        const rawPrice = Number(last_prices[trigram])
        const discount = getActiveDiscountFor(trigram)
        let displayedPrice = rawPrice
        if(discount){
            displayedPrice = round(rawPrice * (1 - discount.percent/100), 2)
            let badge = trigram_el.querySelector('.discount_badge')
            if(!badge){
                badge = document.createElement('span')
                badge.className = 'discount_badge'
                badge.style.color = '#ff4d4d'
                badge.style.marginLeft = '8px'
                trigram_el_price.appendChild(badge)
            }
            badge.innerText = "-" + discount.percent + "%"
        } else {
            const badge = trigram_el.querySelector('.discount_badge')
            if(badge) badge.remove()
        }

        if(trigram_el_price_val){
            trigram_el_price_val.setAttribute('data-original-price', round(rawPrice,2))
            trigram_el_price_val.innerText = displayedPrice + " TL"
        } else {
            trigram_el_price.innerHTML = "<span class='prix_val' data-original-price='" + round(rawPrice,2) + "'>" + displayedPrice + " TL</span>"
        }

        // güvenli growth gösterimi: NaN veya Infinity -> 0
        let pct = variation[trigram]
        if(!isFinite(pct) || isNaN(pct)) pct = 0
        let variation_sign = (pct > 0) ? "+" : ""
        trigram_el_variation.innerText = variation_sign + pct + "%"

        let growth_attr = (pct > 0) ? "positive" : "neutral"
        if(pct < 0) growth_attr = "negative"
        trigram_el.setAttribute("growth", growth_attr)
    }
}

function krach_style(){
    if(is_krach === true){
        document.querySelector("html").classList.add("active_krach")
    } else {
        document.querySelector("html").classList.remove("active_krach")
    }
}