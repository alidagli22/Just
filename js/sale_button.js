/*
 Modified js/sale_button.js
 - adds a small discount button in the DOM
 - supports displaying a discounted price (visual only)
 - keeps initial_price unchanged
*/
class SaleButton{
    constructor(trigram, fullname, initial_price, colour){
        this.trigram = trigram
        this.fullname = fullname
        this.initial_price = initial_price
        this.actual_price = initial_price
        this.colour = colour
        this.number_of_sales = 0
        this.discount = null // { percent, expiry } or null
    }

    html(){
        let bouton = document.createElement('div');
		bouton.id = this.trigram;
		bouton.className = "drink";
		bouton.setAttribute("trigram", this.trigram)
		bouton.setAttribute("actual_price", this.actual_price)
		bouton.setAttribute("disabled", "")

		bouton.innerHTML =
			"<div class='name'><span class='trigram'>" + this.trigram + "</span> - <span class='full_name'>" + this.fullname + "</span></div>" +
			"<div class='infos'><div class='prices'>" +
			"<span class='actual_price'>" + this.actual_price + " TL</span>" +
				"<div>" +
				"<div class='initial_price'>" + this.initial_price + " TL</div>" +
				"<div class='variation'>0%</div>" +
			"</div></div>" +
			"<div class='add_sale' style='background-color:" + this.colour + "'>0</div>" +
            "<div class='discount_button' style='cursor:pointer; padding:4px 6px; margin-left:6px; border-radius:6px; background:#222; color:#fff;'>%</div>" +
			"</div>"

        this.dom = bouton

        return bouton
    }

    update_dom(new_price){
        let el = document.getElementById(this.trigram)

        this.actual_price = new_price
        el.setAttribute("actual_price", this.actual_price)

        const rounded = round(new_price, 2)
        const actualPriceEl = el.querySelector('.actual_price')
        actualPriceEl.innerHTML = rounded + " TL"
        actualPriceEl.setAttribute('data-original-price', rounded)

        let variation = round((new_price / this.initial_price - 1) * 100, 1)
        let variation_sign
        variation > 0 ? variation_sign = "+" : variation_sign = ""
        el.querySelector('.variation').innerHTML = variation_sign + variation + "%"

        variation > 0 ? variation_sign = "positive" : variation_sign = "neutral"
        variation < 0 ? variation_sign = "negative" : ""
        el.querySelector('.variation').setAttribute("sign", variation_sign)

        this.number_of_sales = 0
        this.update_counter()
    }

    add_counter(){
        this.number_of_sales += 1
        this.update_counter()
    }

    update_counter(){
        let el = document.getElementById(this.trigram)
        el.querySelector(".add_sale").innerText = this.number_of_sales
    }

    showDiscount(percent, expiryTimestamp){
        this.discount = { percent: Number(percent), expiry: Number(expiryTimestamp) }
        const el = document.getElementById(this.trigram)
        if(!el) return
        const priceEl = el.querySelector('.actual_price')
        const orig = Number(priceEl.getAttribute('data-original-price') || this.actual_price)
        const discounted = round(orig * (1 - this.discount.percent / 100), 2)
        priceEl.innerText = discounted + " TL"
        let badge = el.querySelector('.discount_badge')
        if(!badge){
            badge = document.createElement('div')
            badge.className = 'discount_badge'
            badge.style.color = '#ffddcc'
            badge.style.marginLeft = '6px'
            badge.style.fontSize = '0.9em'
            el.querySelector('.infos').appendChild(badge)
        }
        badge.innerText = "-" + this.discount.percent + "%"
    }

    clearDisplayedDiscount(){
        this.discount = null
        const el = document.getElementById(this.trigram)
        if(!el) return
        const priceEl = el.querySelector('.actual_price')
        const orig = priceEl.getAttribute('data-original-price') || this.actual_price
        priceEl.innerText = orig + " TL"
        const badge = el.querySelector('.discount_badge')
        if(badge) badge.remove()
    }
}
